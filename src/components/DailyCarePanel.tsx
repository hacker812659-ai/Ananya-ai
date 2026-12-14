import React from "react";
import {
  Check,
  Coffee,
  Droplets,
  HeartHandshake,
  Minus,
  Plus,
  Utensils,
} from "lucide-react";
import type { CareState, MoodType } from "../types";

interface DailyCarePanelProps {
  careState: CareState;
  nickname: string;
  onUpdateCare: (patch: Partial<CareState>) => void;
  onAskCareCheckIn: () => void;
  onAddCareReminder: (text: string, timeLabel: string) => void;
}

const MOODS: Array<{ id: MoodType; label: string; note: string }> = [
  { id: "happy", label: "Happy", note: "Feeling bright & light" },
  { id: "romantic", label: "Romantic", note: "Missing you close" },
  { id: "tired", label: "Tired", note: "Need gentle rest" },
  { id: "stressed", label: "Stressed", note: "Need calm & support" },
  { id: "sleepy", label: "Sleepy", note: "Ready to wind down" },
];

const CARE_NUDGES = [
  { text: "Drink a warm glass of water", time: "In 30 min" },
  { text: "Rest eyes away from screen for 5 minutes", time: "In 1 hour" },
  { text: "Stretch shoulders and take 5 deep breaths", time: "This evening" },
  { text: "Put phone on DND and sleep on time", time: "Tonight 11:00 PM" },
];

export const DailyCarePanel: React.FC<DailyCarePanelProps> = ({
  careState,
  nickname,
  onUpdateCare,
  onAskCareCheckIn,
  onAddCareReminder,
}) => {
  const pct = Math.min(
    100,
    Math.round((careState.waterGlasses / Math.max(1, careState.waterGoal)) * 100)
  );
  const circumference = 2 * Math.PI * 30;
  const dashOffset = circumference - (pct / 100) * circumference;

  const toggleMeal = (meal: "breakfast" | "lunch" | "dinner") => {
    onUpdateCare({
      meals: {
        ...careState.meals,
        [meal]: !careState.meals[meal],
      },
    });
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Hydration Ring & Controls */}
      <div className="flex items-center justify-between gap-4 pb-5 border-b border-white/[0.08]">
        <div className="flex items-center gap-4">
          <div className="relative h-[74px] w-[74px] shrink-0 flex items-center justify-center">
            <svg className="h-[74px] w-[74px] -rotate-90" viewBox="0 0 74 74">
              <circle
                cx="37"
                cy="37"
                r="30"
                fill="none"
                stroke="rgba(247,232,236,0.09)"
                strokeWidth="6"
              />
              <circle
                cx="37"
                cy="37"
                r="30"
                fill="none"
                stroke="#E86F82"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-all duration-300"
              />
            </svg>
            <span className="absolute font-mono tabular-nums text-sm font-semibold text-[#F7F1F3]">
              {pct}%
            </span>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[#F7F1F3] flex items-center gap-1.5">
              <Droplets className="h-4 w-4 text-[#E86F82]" />
              Daily Hydration
            </h3>
            <p className="text-xs text-[#B8AAB0] mt-1 font-mono tabular-nums">
              {careState.waterGlasses} of {careState.waterGoal} glasses today
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() =>
              onUpdateCare({
                waterGlasses: Math.max(0, careState.waterGlasses - 1),
              })
            }
            aria-label="Remove one glass of water"
            className="min-h-[44px] min-w-[44px] rounded-xl bg-[#221C24] hover:bg-[#2E2631] text-[#F7F1F3] flex items-center justify-center cursor-pointer"
          >
            <Minus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() =>
              onUpdateCare({ waterGlasses: careState.waterGlasses + 1 })
            }
            aria-label="Add one glass of water"
            className="min-h-[44px] min-w-[44px] rounded-xl bg-[#E86F82] hover:bg-[#EE8192] text-[#110E12] flex items-center justify-center cursor-pointer"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Meals Check-In */}
      <div className="space-y-3 pb-5 border-b border-white/[0.08]">
        <h3 className="text-sm font-semibold text-[#F7F1F3] flex items-center gap-2">
          <Utensils className="h-4 w-4 text-[#E6B89C]" />
          Meals Check-in
        </h3>
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { key: "breakfast", label: "Breakfast" },
              { key: "lunch", label: "Lunch" },
              { key: "dinner", label: "Dinner" },
            ] as const
          ).map((m) => {
            const done = careState.meals[m.key];
            return (
              <button
                key={m.key}
                type="button"
                onClick={() => toggleMeal(m.key)}
                className={`min-h-[46px] px-3 py-2 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 border transition-colors cursor-pointer whitespace-nowrap ${
                  done
                    ? "bg-[#E86F82]/16 border-[#E86F82]/45 text-[#F7F1F3]"
                    : "bg-[#221C24] border-white/[0.06] text-[#B8AAB0] hover:text-[#F7F1F3]"
                }`}
              >
                {done ? (
                  <Check className="h-3.5 w-3.5 text-[#E86F82]" />
                ) : (
                  <Coffee className="h-3.5 w-3.5 opacity-70" />
                )}
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Mood Selector */}
      <div className="space-y-3 pb-5 border-b border-white/[0.08]">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[#F7F1F3]">
            How are you feeling, {nickname || "Jaan"}?
          </h3>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {MOODS.map((m) => {
            const selected = careState.mood === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onUpdateCare({ mood: m.id })}
                className={`min-h-[48px] px-3 py-2 rounded-xl text-left border transition-colors cursor-pointer ${
                  selected
                    ? "bg-[#E86F82]/18 border-[#E86F82]/50 text-[#F7F1F3]"
                    : "bg-[#221C24] border-white/[0.06] text-[#B8AAB0] hover:text-[#F7F1F3]"
                }`}
              >
                <span className="block text-xs font-semibold text-[#F7F1F3]">
                  {m.label}
                </span>
                <span className="block text-[11px] text-[#B8AAB0] truncate mt-0.5">
                  {m.note}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Ask Aanya for a Heartfelt Care Check-In */}
      <button
        type="button"
        onClick={onAskCareCheckIn}
        className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-[#E86F82] hover:bg-[#EE8192] text-[#110E12] text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
      >
        <HeartHandshake className="h-4 w-4" />
        <span>Ask Aanya to Check On Me</span>
      </button>

      {/* Quick Care Nudges to Schedule */}
      <div className="space-y-2">
        <p className="text-xs text-[#B8AAB0]">
          Tap to schedule a caring reminder
        </p>
        <div className="divide-y divide-white/[0.06]">
          {CARE_NUDGES.map((item) => (
            <button
              key={item.text}
              type="button"
              onClick={() => onAddCareReminder(item.text, item.time)}
              className="w-full py-2.5 flex items-center justify-between gap-3 text-left hover:bg-white/[0.02] transition-colors cursor-pointer"
            >
              <span className="text-xs text-[#F7F1F3]">{item.text}</span>
              <span className="text-[11px] text-[#E86F82] shrink-0 whitespace-nowrap">
                + {item.time}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
