import React, { useState } from "react";
import {
  Droplets,
  Heart,
  Mic,
  MicOff,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  Waves,
} from "lucide-react";
import type { CareState, CompanionProfile } from "../types";
import type { VoiceListenState } from "../hooks/useWakeWord";

const AANYA_PORTRAIT_URL =
  "/src/assets/images/aanya_portrait_1797230943697.jpg";

interface AanyaPresenceCardProps {
  profile: CompanionProfile;
  careState: CareState;
  listenState: VoiceListenState;
  isSpeaking: boolean;
  isThinking: boolean;
  wakeModeEnabled: boolean;
  liveTranscript: string;
  onToggleWakeMode: () => void;
  onStartDirectListen: () => void;
  onManualWake: () => void;
  onToggleVoiceOutput: () => void;
  onOpenSettings: () => void;
  onAddWater: () => void;
}

export const AanyaPresenceCard: React.FC<AanyaPresenceCardProps> = ({
  profile,
  careState,
  listenState,
  isSpeaking,
  isThinking,
  wakeModeEnabled,
  liveTranscript,
  onToggleWakeMode,
  onStartDirectListen,
  onManualWake,
  onToggleVoiceOutput,
  onOpenSettings,
  onAddWater,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const isActiveAudio =
    isSpeaking || listenState === "awake" || listenState === "listening_command";

  const statusText = isSpeaking
    ? "Speaking to you"
    : isThinking
      ? "Thinking warmly..."
      : listenState === "awake"
        ? "Awake — listening for your command"
        : listenState === "listening_command"
          ? "Listening to your voice..."
          : wakeModeEnabled
            ? `Waiting for "${profile.wakeWord}"`
            : "Tap mic or wake word to talk";

  const toneLabel =
    profile.tone === "romantic"
      ? "Romantic"
      : profile.tone === "playful"
        ? "Playful"
        : "Caring";

  const langLabel =
    profile.language === "hinglish"
      ? "Hinglish"
      : profile.language === "hindi"
        ? "Hindi"
        : "English";

  return (
    <section className="flex flex-col gap-5">
      {/* Editorial Portrait Card */}
      <div className="relative overflow-hidden rounded-3xl bg-[#1A151B] border border-white/[0.08]">
        <div className="relative aspect-[3/4] max-h-[380px] lg:max-h-[410px] w-full overflow-hidden">
          {!imgFailed ? (
            <img
              src={AANYA_PORTRAIT_URL}
              alt="Aanya — your warm personal voice companion"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover object-top transition-transform duration-500 ease-out"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-b from-[#2B1D26] to-[#140F15] p-6 text-center">
              <Heart className="h-12 w-12 text-[#E86F82] mb-3" />
              <p className="font-display text-2xl text-[#F7F1F3]">Aanya</p>
              <p className="text-xs text-[#B8AAB0] mt-1">
                Personal Companion &amp; Assistant
              </p>
            </div>
          )}

          {/* Measured bottom scrim for >=4.5:1 legibility */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#110E12] via-[#110E12]/35 to-transparent" />

          {/* Subtle active listening / speaking halo */}
          {isActiveAudio && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 ring-2 ring-inset ring-[#E86F82]/70 rounded-3xl transition-opacity duration-300"
            />
          )}

          {/* Top-right compact audio & personalize buttons */}
          <div className="absolute top-3 right-3 flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleVoiceOutput}
              aria-label={
                profile.voiceEnabled
                  ? "Mute Aanya's voice"
                  : "Unmute Aanya's voice"
              }
              title={profile.voiceEnabled ? "Voice On" : "Voice Muted"}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full bg-[#110E12]/75 backdrop-blur-md border border-white/10 text-[#F7F1F3] hover:bg-[#110E12]/95 transition-colors cursor-pointer"
            >
              {profile.voiceEnabled ? (
                <Volume2 className="h-4 w-4 text-[#E86F82]" />
              ) : (
                <VolumeX className="h-4 w-4 text-[#B8AAB0]" />
              )}
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Personalize Aanya"
              title="Personalize Aanya"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full bg-[#110E12]/75 backdrop-blur-md border border-white/10 text-[#F7F1F3] hover:bg-[#110E12]/95 transition-colors cursor-pointer"
            >
              <SlidersHorizontal className="h-4 w-4" />
            </button>
          </div>

          {/* Portrait bottom overlay copy */}
          <div className="absolute bottom-0 inset-x-0 p-5">
            <h2 className="font-display text-3xl font-semibold tracking-tight text-[#F7F1F3]">
              Aanya
            </h2>
            <p className="mt-1 text-xs text-[#D5C6CC] flex items-center gap-1.5 flex-wrap">
              <span>{toneLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{langLabel}</span>
              <span aria-hidden="true">·</span>
              <span>Calls you {profile.nickname || "Jaan"}</span>
            </p>
            <p className="mt-2.5 text-sm font-medium text-[#F5A8B5] leading-snug">
              {statusText}
            </p>
            {liveTranscript && (
              <p className="mt-1.5 text-xs text-[#F7F1F3]/85 italic truncate">
                &ldquo;{liveTranscript}&rdquo;
              </p>
            )}
          </div>
        </div>

        {/* Voice & Wake Action Bar */}
        <div className="p-4 border-t border-white/[0.06] flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onStartDirectListen}
              className={`relative min-h-[46px] px-4 py-2.5 rounded-xl text-sm font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                listenState === "listening_command" || listenState === "awake"
                  ? "bg-[#E86F82] text-[#110E12]"
                  : "bg-[#261F28] text-[#F7F1F3] hover:bg-[#312834]"
              }`}
            >
              {listenState === "listening_command" ||
              listenState === "awake" ? (
                <MicOff className="h-4 w-4 shrink-0" />
              ) : (
                <Mic className="h-4 w-4 shrink-0 text-[#E86F82]" />
              )}
              <span>
                {listenState === "listening_command"
                  ? "Stop Mic"
                  : "Talk Now"}
              </span>
            </button>

            <button
              type="button"
              onClick={onManualWake}
              className="min-h-[46px] px-4 py-2.5 rounded-xl text-sm font-medium bg-[#E86F82]/14 text-[#F7C6CF] hover:bg-[#E86F82]/24 transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Waves className="h-4 w-4 shrink-0 text-[#E86F82]" />
              <span>Say &ldquo;{profile.wakeWord}&rdquo;</span>
            </button>
          </div>

          <div className="flex items-center justify-between pt-1 text-xs text-[#B8AAB0]">
            <span>Hands-free wake word</span>
            <button
              type="button"
              onClick={onToggleWakeMode}
              className={`min-h-[34px] px-3 py-1 rounded-lg font-medium transition-colors cursor-pointer whitespace-nowrap ${
                wakeModeEnabled
                  ? "bg-[#E86F82] text-[#110E12]"
                  : "bg-white/[0.06] text-[#F7F1F3] hover:bg-white/[0.12]"
              }`}
            >
              {wakeModeEnabled ? "Listening On" : "Enable Wake"}
            </button>
          </div>

          {listenState === "denied" && (
            <p className="text-xs text-[#F2A3B0]">
              Microphone access was blocked by the browser. You can still type or
              tap &ldquo;Say {profile.wakeWord}&rdquo; anytime.
            </p>
          )}
          {listenState === "unsupported" && (
            <p className="text-xs text-[#B8AAB0]">
              Live browser speech recognition isn&apos;t available here — tap the
              wake button or chat below, and Aanya will still talk back to you.
            </p>
          )}
        </div>
      </div>

      {/* Compact Daily Care Snapshot */}
      <div className="rounded-2xl bg-[#1A151B] border border-white/[0.08] p-4 flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs text-[#B8AAB0]">
            Hydration · Mood: <span className="capitalize text-[#F7F1F3]">{careState.mood}</span>
          </p>
          <p className="mt-1 text-sm font-medium text-[#F7F1F3] font-mono tabular-nums">
            {careState.waterGlasses} / {careState.waterGoal} glasses water
          </p>
        </div>
        <button
          type="button"
          onClick={onAddWater}
          className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#261F28] hover:bg-[#322936] text-[#F7F1F3] text-xs font-medium flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer whitespace-nowrap"
        >
          <Droplets className="h-3.5 w-3.5 text-[#E86F82]" />
          <span>+1 Glass</span>
        </button>
      </div>
    </section>
  );
};
