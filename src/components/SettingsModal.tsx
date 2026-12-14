import React, { useState } from "react";
import { X } from "lucide-react";
import type {
  CompanionLanguage,
  CompanionProfile,
  CompanionTone,
} from "../types";

interface SettingsModalProps {
  profile: CompanionProfile;
  onSave: (next: CompanionProfile) => void;
  onClearChat: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  profile,
  onSave,
  onClearChat,
  onClose,
}) => {
  const [draft, setDraft] = useState<CompanionProfile>(profile);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...draft,
      wakeWord: draft.wakeWord.trim() || "Hey Aanya",
      nickname: draft.nickname.trim() || "Jaan",
      userName: draft.userName.trim() || "Love",
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Personalize Aanya"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-sm p-0 sm:p-4"
    >
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-[#1A151B] border border-white/[0.1] p-6 max-h-[90vh] overflow-y-auto">
        <div className="sm:hidden w-10 h-1.5 rounded-full bg-white/20 mx-auto mb-4" />
        <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#F7F1F3]">
              Personalize Aanya
            </h2>
            <p className="text-xs text-[#B8AAB0] mt-0.5">
              Customize her wake phrase, affection style, and voice language
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="min-h-[44px] min-w-[44px] rounded-xl hover:bg-white/[0.06] flex items-center justify-center text-[#B8AAB0] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#D5C6CC]">
                Your Name
              </span>
              <input
                type="text"
                value={draft.userName}
                onChange={(e) =>
                  setDraft({ ...draft, userName: e.target.value })
                }
                placeholder="e.g. Aarav"
                className="w-full min-h-[44px] rounded-xl bg-[#110E12] border border-white/[0.1] px-3.5 text-sm text-[#F7F1F3] focus:outline-none focus:border-[#E86F82]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#D5C6CC]">
                What Aanya Calls You
              </span>
              <input
                type="text"
                value={draft.nickname}
                onChange={(e) =>
                  setDraft({ ...draft, nickname: e.target.value })
                }
                placeholder="e.g. Jaan, Babu, Love"
                className="w-full min-h-[44px] rounded-xl bg-[#110E12] border border-white/[0.1] px-3.5 text-sm text-[#F7F1F3] focus:outline-none focus:border-[#E86F82]"
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[#D5C6CC]">
              Wake Word Phrase
            </span>
            <input
              type="text"
              value={draft.wakeWord}
              onChange={(e) => setDraft({ ...draft, wakeWord: e.target.value })}
              placeholder="Hey Aanya"
              className="w-full min-h-[44px] rounded-xl bg-[#110E12] border border-white/[0.1] px-3.5 text-sm text-[#F7F1F3] focus:outline-none focus:border-[#E86F82]"
            />
          </label>

          <div className="space-y-2">
            <span className="text-xs font-medium text-[#D5C6CC]">
              Conversation Tone
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: "romantic", label: "Romantic" },
                  { id: "caring", label: "Deeply Caring" },
                  { id: "playful", label: "Playful" },
                ] as Array<{ id: CompanionTone; label: string }>
              ).map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setDraft({ ...draft, tone: option.id })}
                  className={`min-h-[44px] rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                    draft.tone === option.id
                      ? "bg-[#E86F82]/20 border-[#E86F82] text-[#F7F1F3]"
                      : "bg-[#110E12] border-white/[0.08] text-[#B8AAB0]"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-medium text-[#D5C6CC]">
              Language Preference
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: "hinglish", label: "Hinglish" },
                  { id: "english", label: "English" },
                  { id: "hindi", label: "Hindi" },
                ] as Array<{ id: CompanionLanguage; label: string }>
              ).map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setDraft({ ...draft, language: option.id })}
                  className={`min-h-[44px] rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                    draft.language === option.id
                      ? "bg-[#E86F82]/20 border-[#E86F82] text-[#F7F1F3]"
                      : "bg-[#110E12] border-white/[0.08] text-[#B8AAB0]"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <span className="text-sm text-[#F7F1F3]">
              Spoken Voice Replies
            </span>
            <button
              type="button"
              onClick={() =>
                setDraft({ ...draft, voiceEnabled: !draft.voiceEnabled })
              }
              className={`min-h-[38px] px-4 rounded-xl text-xs font-medium cursor-pointer ${
                draft.voiceEnabled
                  ? "bg-[#E86F82] text-[#110E12]"
                  : "bg-white/[0.08] text-[#B8AAB0]"
              }`}
            >
              {draft.voiceEnabled ? "On" : "Muted"}
            </button>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-white/[0.08] gap-3">
            <button
              type="button"
              onClick={() => {
                onClearChat();
                onClose();
              }}
              className="min-h-[44px] px-4 rounded-xl text-xs font-medium text-[#F2A3B0] hover:bg-[#3A2229] transition-colors cursor-pointer"
            >
              Reset Chat
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-4 rounded-xl text-xs font-medium text-[#B8AAB0] hover:text-[#F7F1F3] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[44px] px-5 rounded-xl bg-[#E86F82] hover:bg-[#EE8192] text-[#110E12] text-sm font-semibold cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
