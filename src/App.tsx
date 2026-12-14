import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Flashlight,
  Heart,
  MessageCircleHeart,
  Smartphone,
  Wrench,
} from "lucide-react";
import {
  AMBIENT_TRACKS,
  type AanyaAction,
  type AlarmItem,
  type AmbientTrackId,
  type CalculatorState,
  type CareState,
  type ChatMessage,
  type CompanionProfile,
  type MoodType,
  type MusicState,
  type NoteItem,
  type PhoneState,
  type QuickLinkAction,
  type ReminderItem,
  type RingMode,
  type TimerItem,
  type ToolExecutionReceipt,
} from "./types";
import {
  ambientPlayer,
  playAlarmChime,
  playWakeChime,
  speakAsAanya,
  speakQuickBrowserGreeting,
  stopAanyaSpeech,
} from "./utils/audioEngine";
import { useWakeWord } from "./hooks/useWakeWord";
import { AanyaPresenceCard } from "./components/AanyaPresenceCard";
import { ChatStage } from "./components/ChatStage";
import { PhoneControlPanel } from "./components/PhoneControlPanel";
import { ToolsHubPanel, type ToolSubTab } from "./components/ToolsHubPanel";
import { DailyCarePanel } from "./components/DailyCarePanel";
import { SettingsModal } from "./components/SettingsModal";

type DockTab = "phone" | "tools" | "care";
type MobileTab = "companion" | "phone" | "tools" | "care";

const STORAGE_KEY = "aanya_companion_state_v1";

const DEFAULT_PROFILE: CompanionProfile = {
  userName: "Love",
  nickname: "Jaan",
  wakeWord: "Hey Aanya",
  tone: "romantic",
  language: "hinglish",
  voiceEnabled: true,
  wakeSoundEnabled: true,
};

const DEFAULT_PHONE: PhoneState = {
  wifi: true,
  bluetooth: true,
  flashlight: false,
  dnd: false,
  airplaneMode: false,
  ringMode: "ring",
  brightness: 92,
  volume: 80,
  batteryLevel: 86,
  isCharging: false,
};

const DEFAULT_CARE: CareState = {
  waterGlasses: 3,
  waterGoal: 8,
  meals: {
    breakfast: true,
    lunch: false,
    dinner: false,
  },
  mood: "romantic",
  lastCheckIn: "Just now",
};

const DEFAULT_ALARMS: AlarmItem[] = [
  { id: "a1", time: "07:00", label: "Good Morning Jaan", enabled: true },
  { id: "a2", time: "23:00", label: "Time to rest & sleep", enabled: false },
];

const DEFAULT_REMINDERS: ReminderItem[] = [
  {
    id: "r1",
    text: "Drink a glass of water & stretch",
    timeLabel: "In 1 hour",
    category: "care",
    done: false,
  },
  {
    id: "r2",
    text: "Evening walk & relax without phone",
    timeLabel: "Today 7:00 PM",
    category: "personal",
    done: false,
  },
];

const DEFAULT_NOTES: NoteItem[] = [
  {
    id: "n1",
    title: "From Aanya",
    body: "Chahe din kitna bhi busy ho, apna khayal rakhna mat bhoolna. Main hamesha yahin hoon tumhare liye.",
    updatedAt: "Today",
    pinned: true,
  },
];

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function makeInitialMessages(nickname: string): ChatMessage[] {
  return [
    {
      id: "welcome-1",
      role: "assistant",
      text: `Hey ${nickname}, aa gaye tum? Main kab se tumhara wait kar rahi thi. Bas "Hey Aanya" bolo ya neeche likho — chahe pyaar bhari baat karni ho, phone control karna ho, timer lagana ho ya music sunna ho, main sab sambhal lungi.`,
      timestamp: nowTimeLabel(),
    },
  ];
}

function loadSavedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as {
      profile?: CompanionProfile;
      phoneState?: PhoneState;
      careState?: CareState;
      alarms?: AlarmItem[];
      reminders?: ReminderItem[];
      notes?: NoteItem[];
      messages?: ChatMessage[];
    };
  } catch {
    return null;
  }
}

export function App() {
  const saved = useRef(loadSavedState()).current;

  const [profile, setProfile] = useState<CompanionProfile>(
    saved?.profile || DEFAULT_PROFILE
  );
  const [phoneState, setPhoneState] = useState<PhoneState>(
    saved?.phoneState || DEFAULT_PHONE
  );
  const [careState, setCareState] = useState<CareState>(
    saved?.careState || DEFAULT_CARE
  );
  const [alarms, setAlarms] = useState<AlarmItem[]>(
    saved?.alarms || DEFAULT_ALARMS
  );
  const [timers, setTimers] = useState<TimerItem[]>([]);
  const [reminders, setReminders] = useState<ReminderItem[]>(
    saved?.reminders || DEFAULT_REMINDERS
  );
  const [notes, setNotes] = useState<NoteItem[]>(saved?.notes || DEFAULT_NOTES);
  const [messages, setMessages] = useState<ChatMessage[]>(
    saved?.messages && saved.messages.length > 0
      ? saved.messages
      : makeInitialMessages(saved?.profile?.nickname || DEFAULT_PROFILE.nickname)
  );

  const [musicState, setMusicState] = useState<MusicState>({
    playing: false,
    track: "midnight_rain",
  });
  const [calcState, setCalcState] = useState<CalculatorState>({
    expression: "",
    display: "0",
  });

  const [desktopDockTab, setDesktopDockTab] = useState<DockTab>("phone");
  const [mobileTab, setMobileTab] = useState<MobileTab>("companion");
  const [toolSubTab, setToolSubTab] = useState<ToolSubTab>("timers");
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [isThinking, setIsThinking] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [wakeBanner, setWakeBanner] = useState<string | null>(null);

  const triggeredAlarmMinuteRef = useRef<string>("");

  // Persist user data cleanly to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          profile,
          phoneState,
          careState,
          alarms,
          reminders,
          notes,
          messages: messages.slice(-40),
        })
      );
    } catch {
      // storage quota ignored
    }
  }, [profile, phoneState, careState, alarms, reminders, notes, messages]);

  // Read live browser Battery API if available
  useEffect(() => {
    const nav = navigator as unknown as {
      getBattery?: () => Promise<{
        level: number;
        charging: boolean;
        addEventListener: (type: string, cb: () => void) => void;
      }>;
    };
    if (!nav.getBattery) return;

    let active = true;
    nav
      .getBattery()
      .then((battery) => {
        if (!active) return;
        const sync = () => {
          setPhoneState((prev) => ({
            ...prev,
            batteryLevel: Math.round(battery.level * 100),
            isCharging: battery.charging,
          }));
        };
        sync();
        battery.addEventListener("levelchange", sync);
        battery.addEventListener("chargingchange", sync);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  // Sync volume slider with live ambient music player
  useEffect(() => {
    ambientPlayer.setVolume(phoneState.volume);
  }, [phoneState.volume]);

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      ambientPlayer.stop();
      stopAanyaSpeech();
    };
  }, []);

  const updatePhone = useCallback((patch: Partial<PhoneState>) => {
    setPhoneState((prev) => ({ ...prev, ...patch }));
  }, []);

  const updateCare = useCallback((patch: Partial<CareState>) => {
    setCareState((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleControlMusic = useCallback(
    (action: "play" | "pause" | "next", track?: AmbientTrackId) => {
      setMusicState((prev) => {
        if (action === "pause") {
          ambientPlayer.stop();
          return { ...prev, playing: false };
        }
        let targetTrack = track || prev.track;
        if (action === "next") {
          const idx = AMBIENT_TRACKS.findIndex((t) => t.id === prev.track);
          targetTrack = AMBIENT_TRACKS[(idx + 1) % AMBIENT_TRACKS.length].id;
        }
        ambientPlayer.play(targetTrack, phoneState.volume);
        return { playing: true, track: targetTrack };
      });
    },
    [phoneState.volume]
  );

  // Live 1-second timer countdown tick
  useEffect(() => {
    const hasRunning = timers.some((t) => t.running && !t.finished);
    if (!hasRunning) return;

    const interval = window.setInterval(() => {
      setTimers((prev) =>
        prev.map((t) => {
          if (!t.running || t.finished) return t;
          const next = t.remainingSeconds - 1;
          if (next <= 0) {
            playAlarmChime(phoneState.volume);
            const alertText = `${profile.nickname || "Jaan"}, tumhara "${t.label}" timer complete ho gaya hai!`;
            setMessages((msgs) => [
              ...msgs,
              {
                id: `timer-done-${Date.now()}`,
                role: "assistant",
                text: alertText,
                timestamp: nowTimeLabel(),
                receipts: [{ category: "Timer Done", summary: t.label }],
              },
            ]);
            if (profile.voiceEnabled) {
              speakQuickBrowserGreeting(alertText, phoneState.volume);
            }
            return { ...t, remainingSeconds: 0, running: false, finished: true };
          }
          return { ...t, remainingSeconds: next };
        })
      );
    }, 1000);

    return () => window.clearInterval(interval);
  }, [timers, phoneState.volume, profile.nickname, profile.voiceEnabled]);

  // Live alarm checker every 15s
  useEffect(() => {
    const interval = window.setInterval(() => {
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(
        now.getMinutes()
      ).padStart(2, "0")}`;
      if (triggeredAlarmMinuteRef.current === hhmm) return;

      const matched = alarms.find((a) => a.enabled && a.time === hhmm);
      if (matched) {
        triggeredAlarmMinuteRef.current = hhmm;
        playAlarmChime(phoneState.volume);
        const alarmMsg = `Uth jao ${profile.nickname || "Jaan"}, ${matched.time} baj gaye — "${matched.label}" alarm baj raha hai.`;
        setMessages((msgs) => [
          ...msgs,
          {
            id: `alarm-ring-${Date.now()}`,
            role: "assistant",
            text: alarmMsg,
            timestamp: nowTimeLabel(),
            receipts: [
              { category: "Alarm", summary: `${matched.time} · ${matched.label}` },
            ],
          },
        ]);
        if (profile.voiceEnabled) {
          speakQuickBrowserGreeting(alarmMsg, phoneState.volume);
        }
      }
    }, 15000);
    return () => window.clearInterval(interval);
  }, [alarms, phoneState.volume, profile.nickname, profile.voiceEnabled]);

  // Execute structured tool calls returned by Gemini server
  const applyAanyaActions = useCallback(
    (
      actions: AanyaAction[]
    ): {
      receipts: ToolExecutionReceipt[];
      quickLinks: QuickLinkAction[];
    } => {
      const receipts: ToolExecutionReceipt[] = [];
      const quickLinks: QuickLinkAction[] = [];

      for (const action of actions) {
        const args = action.args || {};

        switch (action.name) {
          case "controlPhoneSetting": {
            const setting = String(args.setting || "");
            if (setting === "wifi" && typeof args.booleanValue === "boolean") {
              updatePhone({ wifi: args.booleanValue });
              receipts.push({
                category: "Wi-Fi",
                summary: args.booleanValue ? "Turned On" : "Turned Off",
              });
              setDesktopDockTab("phone");
            } else if (
              setting === "bluetooth" &&
              typeof args.booleanValue === "boolean"
            ) {
              updatePhone({ bluetooth: args.booleanValue });
              receipts.push({
                category: "Bluetooth",
                summary: args.booleanValue ? "Turned On" : "Turned Off",
              });
              setDesktopDockTab("phone");
            } else if (
              setting === "flashlight" &&
              typeof args.booleanValue === "boolean"
            ) {
              updatePhone({ flashlight: args.booleanValue });
              receipts.push({
                category: "Flashlight",
                summary: args.booleanValue ? "Shining On" : "Turned Off",
              });
              setDesktopDockTab("phone");
            } else if (
              setting === "dnd" &&
              typeof args.booleanValue === "boolean"
            ) {
              updatePhone({ dnd: args.booleanValue });
              receipts.push({
                category: "Do Not Disturb",
                summary: args.booleanValue ? "Enabled" : "Disabled",
              });
              setDesktopDockTab("phone");
            } else if (
              setting === "airplaneMode" &&
              typeof args.booleanValue === "boolean"
            ) {
              updatePhone({
                airplaneMode: args.booleanValue,
                wifi: args.booleanValue ? false : phoneState.wifi,
                bluetooth: args.booleanValue ? false : phoneState.bluetooth,
              });
              receipts.push({
                category: "Airplane Mode",
                summary: args.booleanValue ? "Enabled" : "Disabled",
              });
              setDesktopDockTab("phone");
            } else if (setting === "ringMode" && args.stringValue) {
              const mode = String(args.stringValue) as RingMode;
              if (["ring", "vibrate", "silent"].includes(mode)) {
                updatePhone({ ringMode: mode });
                receipts.push({
                  category: "Sound Mode",
                  summary: mode.charAt(0).toUpperCase() + mode.slice(1),
                });
                setDesktopDockTab("phone");
              }
            } else if (
              setting === "brightness" &&
              typeof args.numberValue === "number"
            ) {
              const level = Math.max(20, Math.min(100, Math.round(args.numberValue)));
              updatePhone({ brightness: level });
              receipts.push({
                category: "Brightness",
                summary: `Set to ${level}%`,
              });
              setDesktopDockTab("phone");
            } else if (
              setting === "volume" &&
              typeof args.numberValue === "number"
            ) {
              const level = Math.max(0, Math.min(100, Math.round(args.numberValue)));
              updatePhone({ volume: level });
              receipts.push({
                category: "Volume",
                summary: `Set to ${level}%`,
              });
              setDesktopDockTab("phone");
            }
            break;
          }

          case "setTimer": {
            const mins = Math.max(0, Number(args.minutes) || 0);
            const secs = Math.max(0, Number(args.seconds) || 0);
            const total = Math.max(5, Math.round(mins * 60 + secs));
            const label = String(args.label || `${mins || 1} Min Timer`);
            setTimers((prev) => [
              {
                id: `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                label,
                totalSeconds: total,
                remainingSeconds: total,
                running: true,
                finished: false,
              },
              ...prev,
            ]);
            setDesktopDockTab("tools");
            setToolSubTab("timers");
            receipts.push({
              category: "Timer Started",
              summary: `${label} (${mins}m${secs ? ` ${secs}s` : ""})`,
            });
            break;
          }

          case "setAlarm": {
            const time = String(args.time || "07:00");
            const label = String(args.label || "Aanya Alarm");
            setAlarms((prev) => [
              {
                id: `a-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                time,
                label,
                enabled: true,
              },
              ...prev,
            ]);
            setDesktopDockTab("tools");
            setToolSubTab("timers");
            receipts.push({
              category: "Alarm Set",
              summary: `${time} · ${label}`,
            });
            break;
          }

          case "addReminder": {
            const text = String(args.text || "");
            if (text) {
              const timeLabel = String(args.timeLabel || "Today");
              const category = (["care", "personal", "work"].includes(
                String(args.category)
              )
                ? args.category
                : "personal") as "care" | "personal" | "work";
              setReminders((prev) => [
                {
                  id: `r-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                  text,
                  timeLabel,
                  category,
                  done: false,
                },
                ...prev,
              ]);
              setDesktopDockTab("tools");
              setToolSubTab("notes");
              receipts.push({
                category: "Reminder Added",
                summary: `${text} (${timeLabel})`,
              });
            }
            break;
          }

          case "addNote": {
            const title = String(args.title || "Note");
            const body = String(args.body || "");
            if (body) {
              setNotes((prev) => [
                {
                  id: `n-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                  title,
                  body,
                  updatedAt: nowTimeLabel(),
                },
                ...prev,
              ]);
              setDesktopDockTab("tools");
              setToolSubTab("notes");
              receipts.push({
                category: "Note Saved",
                summary: title,
              });
            }
            break;
          }

          case "controlMusic": {
            const musicAction = String(args.action || "play") as
              | "play"
              | "pause"
              | "next";
            const track = args.track as AmbientTrackId | undefined;
            handleControlMusic(musicAction, track);
            setDesktopDockTab("tools");
            setToolSubTab("music");
            receipts.push({
              category: "Ambient Music",
              summary:
                musicAction === "pause"
                  ? "Paused"
                  : musicAction === "next"
                    ? "Switched to next track"
                    : "Playing soothing audio",
            });
            break;
          }

          case "logCareActivity": {
            const careType = String(args.type || "");
            if (careType === "water") {
              const addCount = Math.max(1, Number(args.waterGlasses) || 1);
              setCareState((prev) => ({
                ...prev,
                waterGlasses: prev.waterGlasses + addCount,
                lastCheckIn: nowTimeLabel(),
              }));
              setDesktopDockTab("care");
              receipts.push({
                category: "Hydration Logged",
                summary: `+${addCount} glass water`,
              });
            } else if (careType === "meal" && args.mealName) {
              const m = String(args.mealName).toLowerCase();
              if (m === "breakfast" || m === "lunch" || m === "dinner") {
                setCareState((prev) => ({
                  ...prev,
                  meals: { ...prev.meals, [m]: true },
                  lastCheckIn: nowTimeLabel(),
                }));
                setDesktopDockTab("care");
                receipts.push({
                  category: "Meal Logged",
                  summary: m.charAt(0).toUpperCase() + m.slice(1),
                });
              }
            } else if (careType === "mood" && args.mood) {
              const mood = String(args.mood).toLowerCase() as MoodType;
              if (
                ["happy", "romantic", "tired", "stressed", "sleepy"].includes(
                  mood
                )
              ) {
                setCareState((prev) => ({
                  ...prev,
                  mood,
                  lastCheckIn: nowTimeLabel(),
                }));
                setDesktopDockTab("care");
                receipts.push({
                  category: "Mood Updated",
                  summary: mood.charAt(0).toUpperCase() + mood.slice(1),
                });
              }
            }
            break;
          }

          case "calculateMath": {
            const expression = String(args.expression || "");
            const result = String(args.result || "0");
            setCalcState({ expression, display: result });
            setDesktopDockTab("tools");
            setToolSubTab("calc");
            receipts.push({
              category: "Calculator",
              summary: `${expression} = ${result}`,
            });
            break;
          }

          case "openQuickAction": {
            const actionType = String(args.actionType || "search");
            const target = String(args.target || "").trim();
            const message = String(args.message || "").trim();
            const cleanDigits = target.replace(/[^\d+]/g, "");

            if (actionType === "call") {
              quickLinks.push({
                label: `Call ${target}`,
                href: `tel:${cleanDigits || target}`,
                description: "Launch phone dialer",
              });
            } else if (actionType === "whatsapp") {
              const url = cleanDigits
                ? `https://wa.me/${cleanDigits.replace(/\+/g, "")}?text=${encodeURIComponent(message)}`
                : `https://wa.me/?text=${encodeURIComponent(message || target)}`;
              quickLinks.push({
                label: `Open WhatsApp (${target})`,
                href: url,
                description: "Open WhatsApp message",
              });
            } else if (actionType === "sms") {
              quickLinks.push({
                label: `Send SMS to ${target}`,
                href: `sms:${cleanDigits || target}?body=${encodeURIComponent(message)}`,
                description: "Open SMS app",
              });
            } else if (actionType === "email") {
              quickLinks.push({
                label: `Email ${target}`,
                href: `mailto:${target}?body=${encodeURIComponent(message)}`,
                description: "Compose email",
              });
            } else if (actionType === "youtube") {
              quickLinks.push({
                label: `YouTube: ${target}`,
                href: `https://www.youtube.com/results?search_query=${encodeURIComponent(target)}`,
                description: "Search on YouTube",
              });
            } else if (actionType === "maps") {
              quickLinks.push({
                label: `Maps: ${target}`,
                href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(target)}`,
                description: "Open in Google Maps",
              });
            } else {
              quickLinks.push({
                label: `Search: ${target}`,
                href: `https://www.google.com/search?q=${encodeURIComponent(target)}`,
                description: "Open web search",
              });
            }

            receipts.push({
              category: "Quick Action Ready",
              summary: `${actionType.toUpperCase()} · ${target}`,
            });
            break;
          }

          default:
            break;
        }
      }

      return { receipts, quickLinks };
    },
    [handleControlMusic, phoneState.bluetooth, phoneState.wifi, updatePhone]
  );

  const speakReply = useCallback(
    (text: string) => {
      if (!profile.voiceEnabled) return;
      speakAsAanya({
        text,
        tone: profile.tone,
        volumePercent: phoneState.volume,
        onStart: () => setIsSpeaking(true),
        onEnd: () => setIsSpeaking(false),
      });
    },
    [phoneState.volume, profile.tone, profile.voiceEnabled]
  );

  const sendMessage = useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      if (!text) return;

      stopAanyaSpeech();
      setIsSpeaking(false);

      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: "user",
        text,
        timestamp: nowTimeLabel(),
      };

      const historySnapshot = messages
        .filter((m) => !m.isError)
        .slice(-12)
        .map((m) => ({ role: m.role, text: m.text }));

      setMessages((prev) => [...prev, userMsg]);
      setIsThinking(true);
      setMobileTab("companion");

      try {
        const res = await fetch("/api/aanya/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: text,
            history: historySnapshot,
            profile,
            phoneState,
            careState,
            localTime: new Date().toLocaleString(),
          }),
        });

        const data = (await res.json()) as {
          reply?: string;
          actions?: AanyaAction[];
          error?: string;
        };

        if (!res.ok) {
          throw new Error(data.error || "Could not reach Aanya right now.");
        }

        const actions = Array.isArray(data.actions) ? data.actions : [];
        const { receipts, quickLinks } = applyAanyaActions(actions);
        const replyText =
          data.reply?.trim() ||
          `Haan ${profile.nickname}, maine kar diya. Aur kuch chahiye?`;

        const assistantMsg: ChatMessage = {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: replyText,
          timestamp: nowTimeLabel(),
          receipts: receipts.length > 0 ? receipts : undefined,
          quickLinks: quickLinks.length > 0 ? quickLinks : undefined,
        };

        setMessages((prev) => [...prev, assistantMsg]);
        setIsThinking(false);
        speakReply(replyText);
      } catch (err) {
        const errorText =
          err instanceof Error
            ? err.message
            : "Something went wrong connecting to Aanya.";
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: "assistant",
            text: errorText,
            timestamp: nowTimeLabel(),
            isError: true,
          },
        ]);
        setIsThinking(false);
      }
    },
    [applyAanyaActions, careState, messages, phoneState, profile, speakReply]
  );

  // Wake-word trigger handler
  const handleWakeDetected = useCallback(
    (immediateCommand?: string) => {
      playWakeChime(phoneState.volume);
      setWakeBanner(`"${profile.wakeWord}" heard — Aanya is awake`);
      window.setTimeout(() => setWakeBanner(null), 3500);

      if (immediateCommand) {
        void sendMessage(immediateCommand);
      } else if (profile.voiceEnabled) {
        const greeting =
          profile.language === "english"
            ? `Yes ${profile.nickname}, I'm right here. Tell me.`
            : `Haan ${profile.nickname}, bolo na... main sun rahi hoon.`;
        setIsSpeaking(true);
        speakQuickBrowserGreeting(greeting, phoneState.volume, () =>
          setIsSpeaking(false)
        );
      }
    },
    [
      phoneState.volume,
      profile.language,
      profile.nickname,
      profile.voiceEnabled,
      profile.wakeWord,
      sendMessage,
    ]
  );

  const {
    listenState,
    liveTranscript,
    wakeModeEnabled,
    toggleWakeMode,
    startDirectCommand,
  } = useWakeWord({
    wakeWord: profile.wakeWord,
    isSpeaking,
    onWakeDetected: handleWakeDetected,
    onCommandCaptured: (cmd) => {
      void sendMessage(cmd);
    },
  });

  // One-tap manual wake word button (works even without mic permission)
  const handleManualWake = () => {
    playWakeChime(phoneState.volume);
    setWakeBanner(`"${profile.wakeWord}" triggered — listening`);
    window.setTimeout(() => setWakeBanner(null), 3500);
    const greeting =
      profile.language === "english"
        ? `Hey ${profile.nickname}, I'm awake! What can I do for you?`
        : `Haan ${profile.nickname}, main jaag gayi! Bolo kya karoon tumhare liye?`;

    setMessages((prev) => [
      ...prev,
      {
        id: `wake-${Date.now()}`,
        role: "assistant",
        text: greeting,
        timestamp: nowTimeLabel(),
        receipts: [
          { category: "Wake Word", summary: `"${profile.wakeWord}" activated` },
        ],
      },
    ]);
    if (profile.voiceEnabled) {
      speakReply(greeting);
    }
    startDirectCommand();
  };

  // Brightness dimmer overlay calculation
  const dimOpacity = Math.max(0, Math.min(0.58, ((100 - phoneState.brightness) / 100) * 0.65));

  return (
    <div className="min-h-screen bg-[#110E12] text-[#F7F1F3] flex flex-col relative">
      {/* Live Screen Brightness Overlay (controlled by slider & Aanya voice) */}
      {dimOpacity > 0.01 && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-40 bg-black transition-opacity duration-300"
          style={{ opacity: dimOpacity }}
        />
      )}

      {/* Live Flashlight / Screen Torch Overlay */}
      {phoneState.flashlight && (
        <div
          role="region"
          aria-label="Flashlight active"
          className="fixed inset-0 z-50 bg-[#FFF9EE] flex flex-col items-center justify-end pb-14 px-6 transition-opacity duration-200"
        >
          <div className="rounded-2xl bg-[#110E12]/90 text-[#F7F1F3] px-6 py-4 shadow-2xl flex items-center gap-4">
            <Flashlight className="h-5 w-5 text-[#E6B89C]" />
            <span className="text-sm font-medium">
              Flashlight is shining
            </span>
            <button
              type="button"
              onClick={() => updatePhone({ flashlight: false })}
              className="min-h-[42px] px-4 rounded-xl bg-[#E86F82] text-[#110E12] text-xs font-semibold hover:bg-[#EE8192] cursor-pointer whitespace-nowrap"
            >
              Turn Off
            </button>
          </div>
        </div>
      )}

      {/* Wake Word Toast Banner */}
      {wakeBanner && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-40 rounded-2xl bg-[#261B23]/95 backdrop-blur-md border border-[#E86F82]/45 px-5 py-2.5 text-xs font-medium text-[#F7F1F3] shadow-xl whitespace-nowrap">
          {wakeBanner}
        </div>
      )}

      {/* Top Navigation Bar — 3-Zone Contract */}
      <header className="sticky top-0 z-30 h-[56px] lg:h-[64px] bg-[#110E12]/90 backdrop-blur-md border-b border-white/[0.08]">
        <div className="max-w-[1400px] h-full mx-auto px-4 lg:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setMobileTab("companion");
            }}
            className="font-display text-2xl font-semibold tracking-tight text-[#F7F1F3] whitespace-nowrap shrink-0"
          >
            Aanya
          </a>

          {/* Zone 2: 4 Clean Single-Line Nav Links (Desktop) */}
          <nav
            aria-label="Primary sections"
            className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#B8AAB0]"
          >
            <button
              type="button"
              onClick={() => setDesktopDockTab("phone")}
              className={`hover:text-[#F7F1F3] transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 ${
                desktopDockTab === "phone"
                  ? "text-[#F7F1F3] border-b border-[#E86F82]"
                  : ""
              }`}
            >
              Phone Control
            </button>
            <button
              type="button"
              onClick={() => {
                setDesktopDockTab("tools");
                setToolSubTab("timers");
              }}
              className={`hover:text-[#F7F1F3] transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 ${
                desktopDockTab === "tools"
                  ? "text-[#F7F1F3] border-b border-[#E86F82]"
                  : ""
              }`}
            >
              All Tools
            </button>
            <button
              type="button"
              onClick={() => setDesktopDockTab("care")}
              className={`hover:text-[#F7F1F3] transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 ${
                desktopDockTab === "care"
                  ? "text-[#F7F1F3] border-b border-[#E86F82]"
                  : ""
              }`}
            >
              Daily Care
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="hover:text-[#F7F1F3] transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5"
            >
              Personalize
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={toggleWakeMode}
              className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                wakeModeEnabled
                  ? "bg-[#E86F82] text-[#110E12] hover:bg-[#EE8192]"
                  : "bg-[#261F28] text-[#F7F1F3] hover:bg-[#322936] border border-white/[0.08]"
              }`}
            >
              {wakeModeEnabled ? "Wake Listening On" : "Start Wake Word"}
            </button>
          </div>
        </div>
      </header>

      {/* Main Responsive Workspace: 3-Column Studio on Desktop, Clean Tabbed Views on Mobile */}
      <main
        id="top"
        className="flex-1 w-full max-w-[1400px] mx-auto px-4 lg:px-6 pt-4 lg:pt-5 pb-20 lg:pb-6"
      >
        <div className="grid grid-cols-1 lg:grid-cols-[310px_minmax(0,1fr)_370px] gap-5 items-start">
          {/* Left Column: Aanya Portrait & Wake Controls */}
          <div
            className={
              mobileTab === "companion" ? "block" : "hidden lg:block"
            }
          >
            <AanyaPresenceCard
              profile={profile}
              careState={careState}
              listenState={listenState}
              isSpeaking={isSpeaking}
              isThinking={isThinking}
              wakeModeEnabled={wakeModeEnabled}
              liveTranscript={liveTranscript}
              onToggleWakeMode={toggleWakeMode}
              onStartDirectListen={startDirectCommand}
              onManualWake={handleManualWake}
              onToggleVoiceOutput={() => {
                if (profile.voiceEnabled) stopAanyaSpeech();
                setProfile((p) => ({ ...p, voiceEnabled: !p.voiceEnabled }));
              }}
              onOpenSettings={() => setSettingsOpen(true)}
              onAddWater={() =>
                updateCare({ waterGlasses: careState.waterGlasses + 1 })
              }
            />
          </div>

          {/* Center Column: Conversation & Command Stage */}
          <div
            className={
              mobileTab === "companion" ? "block" : "hidden lg:block"
            }
          >
            <ChatStage
              messages={messages}
              isThinking={isThinking}
              isSpeaking={isSpeaking}
              listenState={listenState}
              wakeWord={profile.wakeWord}
              onSendMessage={(text) => {
                void sendMessage(text);
              }}
              onStartDirectListen={startDirectCommand}
              onReplayVoice={speakReply}
            />
          </div>

          {/* Right Column: Phone Controls, All Tools, and Daily Care Dock */}
          <aside
            className={`${
              mobileTab !== "companion" ? "block" : "hidden lg:block"
            } rounded-3xl bg-[#1A151B] border border-white/[0.08] p-5 lg:max-h-[calc(100vh-108px)] lg:overflow-y-auto`}
          >
            {/* Desktop Dock Segmented Switcher */}
            <div className="hidden lg:grid grid-cols-3 gap-1 p-1 mb-5 rounded-xl bg-[#110E12] border border-white/[0.06]">
              {(
                [
                  { id: "phone", label: "Phone" },
                  { id: "tools", label: "All Tools" },
                  { id: "care", label: "Care" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setDesktopDockTab(tab.id)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    desktopDockTab === tab.id
                      ? "bg-[#E86F82] text-[#110E12] font-semibold"
                      : "text-[#B8AAB0] hover:text-[#F7F1F3]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Active Panel Content (responsive to both Desktop Dock & Mobile Tab) */}
            {((mobileTab === "phone" && typeof window !== "undefined") ||
              desktopDockTab === "phone") && (
              <div
                className={
                  mobileTab === "phone"
                    ? "block"
                    : desktopDockTab === "phone"
                      ? "hidden lg:block"
                      : "hidden"
                }
              >
                <PhoneControlPanel
                  phoneState={phoneState}
                  onUpdatePhone={updatePhone}
                  onQuickCommand={(cmd) => {
                    void sendMessage(cmd);
                  }}
                />
              </div>
            )}

            <div
              className={
                mobileTab === "tools"
                  ? "block"
                  : desktopDockTab === "tools"
                    ? "hidden lg:block"
                    : "hidden"
              }
            >
              <ToolsHubPanel
                activeSubTab={toolSubTab}
                onChangeSubTab={setToolSubTab}
                timers={timers}
                alarms={alarms}
                reminders={reminders}
                notes={notes}
                musicState={musicState}
                calcState={calcState}
                onAddTimer={(mins, secs, label) => {
                  const total = Math.max(10, mins * 60 + secs);
                  setTimers((prev) => [
                    {
                      id: `t-${Date.now()}`,
                      label,
                      totalSeconds: total,
                      remainingSeconds: total,
                      running: true,
                      finished: false,
                    },
                    ...prev,
                  ]);
                }}
                onToggleTimer={(id) =>
                  setTimers((prev) =>
                    prev.map((t) =>
                      t.id === id && !t.finished
                        ? { ...t, running: !t.running }
                        : t
                    )
                  )
                }
                onResetTimer={(id) =>
                  setTimers((prev) =>
                    prev.map((t) =>
                      t.id === id
                        ? {
                            ...t,
                            remainingSeconds: t.totalSeconds,
                            running: false,
                            finished: false,
                          }
                        : t
                    )
                  )
                }
                onDeleteTimer={(id) =>
                  setTimers((prev) => prev.filter((t) => t.id !== id))
                }
                onAddAlarm={(time, label) =>
                  setAlarms((prev) => [
                    { id: `a-${Date.now()}`, time, label, enabled: true },
                    ...prev,
                  ])
                }
                onToggleAlarm={(id) =>
                  setAlarms((prev) =>
                    prev.map((a) =>
                      a.id === id ? { ...a, enabled: !a.enabled } : a
                    )
                  )
                }
                onDeleteAlarm={(id) =>
                  setAlarms((prev) => prev.filter((a) => a.id !== id))
                }
                onAddReminder={(text, timeLabel, category) =>
                  setReminders((prev) => [
                    {
                      id: `r-${Date.now()}`,
                      text,
                      timeLabel,
                      category,
                      done: false,
                    },
                    ...prev,
                  ])
                }
                onToggleReminder={(id) =>
                  setReminders((prev) =>
                    prev.map((r) =>
                      r.id === id ? { ...r, done: !r.done } : r
                    )
                  )
                }
                onDeleteReminder={(id) =>
                  setReminders((prev) => prev.filter((r) => r.id !== id))
                }
                onAddNote={(title, body) =>
                  setNotes((prev) => [
                    {
                      id: `n-${Date.now()}`,
                      title,
                      body,
                      updatedAt: nowTimeLabel(),
                    },
                    ...prev,
                  ])
                }
                onDeleteNote={(id) =>
                  setNotes((prev) => prev.filter((n) => n.id !== id))
                }
                onControlMusic={handleControlMusic}
                onUpdateCalc={setCalcState}
              />
            </div>

            <div
              className={
                mobileTab === "care"
                  ? "block"
                  : desktopDockTab === "care"
                    ? "hidden lg:block"
                    : "hidden"
              }
            >
              <DailyCarePanel
                careState={careState}
                nickname={profile.nickname}
                onUpdateCare={updateCare}
                onAskCareCheckIn={() => {
                  void sendMessage(
                    `Mera aaj ka care check-in karo na — abhi mera mood ${careState.mood} hai aur maine ${careState.waterGlasses} glass paani piya hai.`
                  );
                }}
                onAddCareReminder={(text, timeLabel) => {
                  setReminders((prev) => [
                    {
                      id: `r-${Date.now()}`,
                      text,
                      timeLabel,
                      category: "care",
                      done: false,
                    },
                    ...prev,
                  ]);
                  setDesktopDockTab("tools");
                  setToolSubTab("notes");
                  setMobileTab("tools");
                }}
              />
            </div>
          </aside>
        </div>
      </main>

      {/* Mobile Fixed Thumb-Zone Bottom Tab Bar (< lg only) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-16 bg-[#110E12]/95 backdrop-blur-md border-t border-white/[0.08] grid grid-cols-4 items-center"
      >
        {(
          [
            {
              id: "companion",
              label: "Aanya",
              icon: <MessageCircleHeart className="h-5 w-5" />,
            },
            {
              id: "phone",
              label: "Phone",
              icon: <Smartphone className="h-5 w-5" />,
            },
            {
              id: "tools",
              label: "Tools",
              icon: <Wrench className="h-5 w-5" />,
            },
            {
              id: "care",
              label: "Care",
              icon: <Heart className="h-5 w-5" />,
            },
          ] as const
        ).map((item) => {
          const active = mobileTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setMobileTab(item.id);
                if (item.id !== "companion") {
                  setDesktopDockTab(item.id);
                }
              }}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                active ? "text-[#E86F82]" : "text-[#B8AAB0]"
              }`}
            >
              {item.icon}
              <span className="text-[11px] font-medium tracking-tight">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Personalization Settings Modal */}
      {settingsOpen && (
        <SettingsModal
          profile={profile}
          onSave={setProfile}
          onClearChat={() =>
            setMessages(makeInitialMessages(profile.nickname || "Jaan"))
          }
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </div>
  );
}

export default App;
