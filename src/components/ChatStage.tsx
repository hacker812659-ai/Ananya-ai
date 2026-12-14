import React, { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Check,
  Mic,
  MicOff,
  SendHorizontal,
  Volume2,
} from "lucide-react";
import type { ChatMessage } from "../types";
import type { VoiceListenState } from "../hooks/useWakeWord";

interface ChatStageProps {
  messages: ChatMessage[];
  isThinking: boolean;
  isSpeaking: boolean;
  listenState: VoiceListenState;
  wakeWord: string;
  onSendMessage: (text: string) => void;
  onStartDirectListen: () => void;
  onReplayVoice: (text: string) => void;
}

const QUICK_PROMPTS = [
  "Kuch pyaari si baat karo na",
  "Flashlight on karo aur brightness 65% karo",
  "5 minute ka chai timer laga do",
  "Romantic evening music chala do",
  "Maine abhi 1 glass paani pi liya",
  "Thoda tired feel ho raha hai",
];

export const ChatStage: React.FC<ChatStageProps> = ({
  messages,
  isThinking,
  isSpeaking,
  listenState,
  wakeWord,
  onSendMessage,
  onStartDirectListen,
  onReplayVoice,
}) => {
  const [draft, setDraft] = useState("");
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isThinking]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || isThinking) return;
    onSendMessage(draft.trim());
    setDraft("");
  };

  const isListening =
    listenState === "listening_command" || listenState === "awake";

  return (
    <section className="flex flex-col h-[calc(100vh-148px)] lg:h-[calc(100vh-108px)] min-h-[520px] rounded-3xl bg-[#1A151B] border border-white/[0.08] overflow-hidden">
      {/* Quiet Conversation Header */}
      <div className="px-5 py-4 border-b border-white/[0.06] flex items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-xl font-semibold text-[#F7F1F3] truncate">
            Talk with Aanya
          </h1>
          <p className="text-xs text-[#B8AAB0] mt-0.5 truncate">
            Say &ldquo;{wakeWord}&rdquo; or give any phone, timer, care, or romantic command
          </p>
        </div>
        <span className="text-xs text-[#B8AAB0] shrink-0 whitespace-nowrap">
          {isSpeaking ? "Speaking" : isThinking ? "Replying..." : "Ready"}
        </span>
      </div>

      {/* Scrollable Message Feed */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-5">
        {messages.map((msg) => {
          const isUser = msg.role === "user";
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
            >
              <div
                className={`max-w-[88%] sm:max-w-[80%] rounded-2xl px-4 py-3 text-[15px] leading-relaxed ${
                  msg.isError
                    ? "bg-[#3A1E26] border border-[#E86F82]/40 text-[#FFD9DF]"
                    : isUser
                      ? "bg-[#35212C] text-[#F7F1F3]"
                      : "bg-[#231D25] text-[#F7F1F3]"
                }`}
              >
                <p className="whitespace-pre-wrap">{msg.text}</p>

                {/* Inline Executed Tool Receipts (Zero-pill clean text list) */}
                {msg.receipts && msg.receipts.length > 0 && (
                  <div className="mt-3 pt-2.5 border-t border-white/[0.08] space-y-1">
                    {msg.receipts.map((rc, idx) => (
                      <p
                        key={`${rc.category}-${idx}`}
                        className="text-xs text-[#E6B89C] flex items-center gap-1.5"
                      >
                        <Check className="h-3.5 w-3.5 shrink-0 text-[#E86F82]" />
                        <span className="font-medium text-[#F7F1F3]">
                          {rc.category}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{rc.summary}</span>
                      </p>
                    ))}
                  </div>
                )}

                {/* Clickable Quick Links when Aanya triggers call / WhatsApp / YouTube / Maps */}
                {msg.quickLinks && msg.quickLinks.length > 0 && (
                  <div className="mt-3 pt-2.5 border-t border-white/[0.08] flex flex-wrap gap-2">
                    {msg.quickLinks.map((link, idx) => (
                      <a
                        key={`${link.label}-${idx}`}
                        href={link.href}
                        target={
                          link.href.startsWith("http") ? "_blank" : undefined
                        }
                        rel={
                          link.href.startsWith("http")
                            ? "noopener noreferrer"
                            : undefined
                        }
                        className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#E86F82] text-[#110E12] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#EE8192] transition-colors whitespace-nowrap"
                      >
                        <span>{link.label}</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    ))}
                  </div>
                )}
              </div>

              {/* Quiet Unboxed Timestamp & Replay Affordance */}
              <div className="mt-1.5 px-1 flex items-center gap-2 text-[11px] text-[#8F7F87]">
                <span>{isUser ? "You" : "Aanya"}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{msg.timestamp}</span>
                {!isUser && !msg.isError && (
                  <>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => onReplayVoice(msg.text)}
                      aria-label="Hear Aanya say this again"
                      className="inline-flex items-center gap-1 text-[#C8B9C0] hover:text-[#E86F82] transition-colors cursor-pointer"
                    >
                      <Volume2 className="h-3 w-3" />
                      <span>Listen</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}

        {isThinking && (
          <div className="flex flex-col items-start">
            <div className="rounded-2xl bg-[#231D25] px-4 py-3 text-sm text-[#D5C6CC]">
              Aanya is replying...
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Quick Prompts Strip */}
      <div className="px-4 sm:px-5 pt-2.5 pb-1 border-t border-white/[0.06] overflow-x-auto">
        <div className="flex items-center gap-2 w-max">
          {QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => onSendMessage(prompt)}
              disabled={isThinking}
              className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#231D25] hover:bg-[#2F2632] text-xs text-[#D5C6CC] hover:text-[#F7F1F3] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>
      </div>

      {/* Voice + Text Composer */}
      <form
        onSubmit={handleSubmit}
        className="p-3.5 sm:p-4 flex items-center gap-2.5"
      >
        <button
          type="button"
          onClick={onStartDirectListen}
          aria-label={isListening ? "Stop voice input" : "Speak to Aanya"}
          className={`min-h-[48px] min-w-[48px] rounded-2xl flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
            isListening
              ? "bg-[#E86F82] text-[#110E12]"
              : "bg-[#261F28] text-[#F7F1F3] hover:bg-[#322936]"
          }`}
        >
          {isListening ? (
            <MicOff className="h-5 w-5" />
          ) : (
            <Mic className="h-5 w-5 text-[#E86F82]" />
          )}
        </button>

        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Bol do ya likh do — jaise 'DND on karo' ya 'I miss you'..."
          className="min-h-[48px] flex-1 min-w-0 rounded-2xl bg-[#110E12] border border-white/[0.09] px-4 text-sm text-[#F7F1F3] placeholder:text-[#7E7077] focus:outline-none focus:border-[#E86F82]/60"
        />

        <button
          type="submit"
          disabled={!draft.trim() || isThinking}
          aria-label="Send message"
          className="min-h-[48px] min-w-[48px] rounded-2xl bg-[#E86F82] hover:bg-[#EE8192] disabled:bg-[#2B222C] disabled:text-[#6E5F67] text-[#110E12] flex items-center justify-center transition-colors cursor-pointer shrink-0"
        >
          <SendHorizontal className="h-5 w-5" />
        </button>
      </form>
    </section>
  );
};
