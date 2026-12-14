import { useCallback, useEffect, useRef, useState } from "react";

export type VoiceListenState =
  | "idle"
  | "standby"
  | "awake"
  | "listening_command"
  | "unsupported"
  | "denied";

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      0: { transcript: string };
    };
  };
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

interface SpeechRecognitionCtor {
  new (): SpeechRecognitionInstance;
}

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function matchWakePhrase(transcript: string, wakeWord: string): {
  matched: boolean;
  remainder: string;
} {
  const cleanTranscript = transcript.toLowerCase().trim();
  const cleanWake = wakeWord.toLowerCase().trim();

  // Build flexible variants for Indian English/Hindi speech recognition
  const variants = new Set<string>([cleanWake]);
  if (cleanWake.includes("aanya")) {
    variants.add(cleanWake.replace("aanya", "anya"));
    variants.add(cleanWake.replace("aanya", "ania"));
    variants.add(cleanWake.replace("aanya", "aania"));
    variants.add("hey aanya");
    variants.add("hey anya");
    variants.add("suno aanya");
    variants.add("suno anya");
    variants.add("aanya");
    variants.add("anya");
  }

  for (const variant of variants) {
    if (!variant) continue;
    const idx = cleanTranscript.indexOf(variant);
    if (idx !== -1) {
      const after = cleanTranscript
        .slice(idx + variant.length)
        .replace(/^[,.\s!?-]+/, "")
        .trim();
      return { matched: true, remainder: after };
    }
  }
  return { matched: false, remainder: "" };
}

export function useWakeWord(options: {
  wakeWord: string;
  isSpeaking: boolean;
  onWakeDetected: (immediateCommand?: string) => void;
  onCommandCaptured: (command: string) => void;
}) {
  const { wakeWord, isSpeaking, onWakeDetected, onCommandCaptured } = options;

  const [listenState, setListenState] = useState<VoiceListenState>(() =>
    getSpeechRecognitionCtor() ? "idle" : "unsupported"
  );
  const [liveTranscript, setLiveTranscript] = useState("");
  const [wakeModeEnabled, setWakeModeEnabled] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const modeRef = useRef<"standby" | "direct" | "awaiting_command">("standby");
  const wakeModeRef = useRef(false);
  const isSpeakingRef = useRef(isSpeaking);
  const wakeWordRef = useRef(wakeWord);
  const restartTimerRef = useRef<number | null>(null);
  const awakeTimeoutRef = useRef<number | null>(null);

  const onWakeRef = useRef(onWakeDetected);
  const onCommandRef = useRef(onCommandCaptured);

  useEffect(() => {
    isSpeakingRef.current = isSpeaking;
  }, [isSpeaking]);

  useEffect(() => {
    wakeWordRef.current = wakeWord;
  }, [wakeWord]);

  useEffect(() => {
    onWakeRef.current = onWakeDetected;
    onCommandRef.current = onCommandCaptured;
  }, [onWakeDetected, onCommandCaptured]);

  const clearTimers = useCallback(() => {
    if (restartTimerRef.current !== null) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    if (awakeTimeoutRef.current !== null) {
      window.clearTimeout(awakeTimeoutRef.current);
      awakeTimeoutRef.current = null;
    }
  }, []);

  const stopRecognition = useCallback(() => {
    clearTimers();
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.abort();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
  }, [clearTimers]);

  const startRecognition = useCallback(
    (mode: "standby" | "direct" | "awaiting_command") => {
      const Ctor = getSpeechRecognitionCtor();
      if (!Ctor) {
        setListenState("unsupported");
        return;
      }

      stopRecognition();
      modeRef.current = mode;

      const recognition = new Ctor();
      recognition.lang = "en-IN";
      recognition.interimResults = true;
      recognition.continuous = mode === "standby";

      recognition.onstart = () => {
        if (mode === "standby") {
          setListenState("standby");
        } else if (mode === "awaiting_command") {
          setListenState("awake");
        } else {
          setListenState("listening_command");
        }
      };

      recognition.onresult = (event) => {
        if (isSpeakingRef.current) return;

        let interim = "";
        let finalChunk = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const text = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalChunk += text + " ";
          } else {
            interim += text;
          }
        }

        const combined = (finalChunk || interim).trim();
        if (combined) {
          setLiveTranscript(combined);
        }

        if (modeRef.current === "standby") {
          const checkText = finalChunk.trim() || interim.trim();
          const { matched, remainder } = matchWakePhrase(
            checkText,
            wakeWordRef.current
          );
          if (matched) {
            // If user already spoke full command in final chunk after wake word
            if (finalChunk.trim() && remainder.length >= 2) {
              setLiveTranscript("");
              onWakeRef.current(remainder);
            } else if (finalChunk.trim() || remainder.length === 0) {
              // Wake up and wait for command
              setLiveTranscript("");
              modeRef.current = "awaiting_command";
              setListenState("awake");
              onWakeRef.current(undefined);

              if (awakeTimeoutRef.current !== null) {
                window.clearTimeout(awakeTimeoutRef.current);
              }
              awakeTimeoutRef.current = window.setTimeout(() => {
                if (modeRef.current === "awaiting_command") {
                  modeRef.current = "standby";
                  setListenState(wakeModeRef.current ? "standby" : "idle");
                }
              }, 9000);
            }
          }
        } else if (finalChunk.trim()) {
          const captured = finalChunk.trim();
          setLiveTranscript("");
          if (awakeTimeoutRef.current !== null) {
            window.clearTimeout(awakeTimeoutRef.current);
            awakeTimeoutRef.current = null;
          }

          // Strip accidental repeated wake word at start
          const { matched, remainder } = matchWakePhrase(
            captured,
            wakeWordRef.current
          );
          const cleanCommand = matched && remainder ? remainder : captured;

          if (modeRef.current === "direct") {
            stopRecognition();
            setListenState(wakeModeRef.current ? "standby" : "idle");
          } else {
            modeRef.current = "standby";
            setListenState(wakeModeRef.current ? "standby" : "idle");
          }
          onCommandRef.current(cleanCommand);
        }
      };

      recognition.onerror = (event) => {
        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          wakeModeRef.current = false;
          setWakeModeEnabled(false);
          setListenState("denied");
          stopRecognition();
        } else if (event.error !== "no-speech" && event.error !== "aborted") {
          // Transient error; will restart if in wake mode
        }
      };

      recognition.onend = () => {
        recognitionRef.current = null;
        if (wakeModeRef.current && !isSpeakingRef.current) {
          restartTimerRef.current = window.setTimeout(() => {
            if (wakeModeRef.current && !isSpeakingRef.current) {
              startRecognition("standby");
            }
          }, 450);
        } else if (!wakeModeRef.current) {
          setListenState((prev) =>
            prev === "denied" || prev === "unsupported" ? prev : "idle"
          );
        }
      };

      recognitionRef.current = recognition;
      try {
        recognition.start();
      } catch {
        // already starting
      }
    },
    [stopRecognition]
  );

  // Pause recognition while Aanya speaks, resume standby afterwards
  useEffect(() => {
    if (isSpeaking) {
      if (recognitionRef.current) {
        stopRecognition();
      }
    } else if (wakeModeRef.current && !recognitionRef.current) {
      restartTimerRef.current = window.setTimeout(() => {
        if (wakeModeRef.current && !isSpeakingRef.current) {
          startRecognition("standby");
        }
      }, 350);
    }
  }, [isSpeaking, startRecognition, stopRecognition]);

  useEffect(() => {
    return () => {
      stopRecognition();
    };
  }, [stopRecognition]);

  const toggleWakeMode = useCallback(() => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setListenState("unsupported");
      return;
    }
    if (wakeModeRef.current) {
      wakeModeRef.current = false;
      setWakeModeEnabled(false);
      stopRecognition();
      setListenState("idle");
      setLiveTranscript("");
    } else {
      wakeModeRef.current = true;
      setWakeModeEnabled(true);
      startRecognition("standby");
    }
  }, [startRecognition, stopRecognition]);

  const startDirectCommand = useCallback(() => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setListenState("unsupported");
      return;
    }
    if (listenState === "listening_command") {
      stopRecognition();
      setListenState(wakeModeRef.current ? "standby" : "idle");
      return;
    }
    startRecognition("direct");
  }, [listenState, startRecognition, stopRecognition]);

  return {
    listenState,
    liveTranscript,
    wakeModeEnabled,
    toggleWakeMode,
    startDirectCommand,
    isSupported: listenState !== "unsupported",
  };
}
