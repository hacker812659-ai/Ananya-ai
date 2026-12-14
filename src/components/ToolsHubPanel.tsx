import React, { useState } from "react";
import {
  AlarmClock,
  Calculator,
  CheckSquare,
  Music,
  Pause,
  Play,
  Plus,
  RotateCcw,
  SkipForward,
  Square,
  StickyNote,
  Timer,
  Trash2,
} from "lucide-react";
import {
  AMBIENT_TRACKS,
  type AlarmItem,
  type AmbientTrackId,
  type CalculatorState,
  type MusicState,
  type NoteItem,
  type ReminderItem,
  type TimerItem,
} from "../types";

const AMBIENT_ART_URL =
  "/src/assets/images/ambient_evening_art_1797230945236.jpg";

export type ToolSubTab = "timers" | "notes" | "music" | "calc";

interface ToolsHubPanelProps {
  activeSubTab: ToolSubTab;
  onChangeSubTab: (tab: ToolSubTab) => void;
  timers: TimerItem[];
  alarms: AlarmItem[];
  reminders: ReminderItem[];
  notes: NoteItem[];
  musicState: MusicState;
  calcState: CalculatorState;
  onAddTimer: (minutes: number, seconds: number, label: string) => void;
  onToggleTimer: (id: string) => void;
  onResetTimer: (id: string) => void;
  onDeleteTimer: (id: string) => void;
  onAddAlarm: (time: string, label: string) => void;
  onToggleAlarm: (id: string) => void;
  onDeleteAlarm: (id: string) => void;
  onAddReminder: (text: string, timeLabel: string, category: "care" | "personal" | "work") => void;
  onToggleReminder: (id: string) => void;
  onDeleteReminder: (id: string) => void;
  onAddNote: (title: string, body: string) => void;
  onDeleteNote: (id: string) => void;
  onControlMusic: (action: "play" | "pause" | "next", track?: AmbientTrackId) => void;
  onUpdateCalc: (next: CalculatorState) => void;
}

function formatClockSeconds(total: number): string {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function evaluateSafeMath(expr: string): string {
  const cleaned = expr.replace(/[^0-9+\-*/().%\s]/g, "").trim();
  if (!cleaned) return "0";
  try {
    // Simple safe arithmetic evaluator via Function limited to numeric/operator characters
    const val = Function(`"use strict"; return (${cleaned});`)() as unknown;
    if (typeof val === "number" && Number.isFinite(val)) {
      return String(Number(val.toFixed(6)));
    }
    return "Error";
  } catch {
    return "Error";
  }
}

export const ToolsHubPanel: React.FC<ToolsHubPanelProps> = ({
  activeSubTab,
  onChangeSubTab,
  timers,
  alarms,
  reminders,
  notes,
  musicState,
  calcState,
  onAddTimer,
  onToggleTimer,
  onResetTimer,
  onDeleteTimer,
  onAddAlarm,
  onToggleAlarm,
  onDeleteAlarm,
  onAddReminder,
  onToggleReminder,
  onDeleteReminder,
  onAddNote,
  onDeleteNote,
  onControlMusic,
  onUpdateCalc,
}) => {
  const [newAlarmTime, setNewAlarmTime] = useState("07:00");
  const [newAlarmLabel, setNewAlarmLabel] = useState("Good Morning");
  const [newReminderText, setNewReminderText] = useState("");
  const [newReminderTime, setNewReminderTime] = useState("Today");
  const [newNoteTitle, setNewNoteTitle] = useState("");
  const [newNoteBody, setNewNoteBody] = useState("");
  const [artFailed, setArtFailed] = useState(false);

  const currentTrackObj =
    AMBIENT_TRACKS.find((t) => t.id === musicState.track) || AMBIENT_TRACKS[0];

  const handleCalcKey = (key: string) => {
    if (key === "C") {
      onUpdateCalc({ expression: "", display: "0" });
      return;
    }
    if (key === "⌫") {
      const nextExpr = calcState.expression.slice(0, -1);
      onUpdateCalc({
        expression: nextExpr,
        display: nextExpr || "0",
      });
      return;
    }
    if (key === "=") {
      const result = evaluateSafeMath(calcState.expression || calcState.display);
      onUpdateCalc({
        expression: result === "Error" ? "" : result,
        display: result,
      });
      return;
    }
    const nextExpr =
      calcState.expression === "0" && /[0-9]/.test(key)
        ? key
        : calcState.expression + key;
    onUpdateCalc({ expression: nextExpr, display: nextExpr });
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Tool Sub-Tabs (Interactive Segmented Control) */}
      <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#110E12] border border-white/[0.06]">
        {(
          [
            { id: "timers", label: "Clock", icon: <Timer className="h-3.5 w-3.5" /> },
            { id: "notes", label: "Tasks", icon: <StickyNote className="h-3.5 w-3.5" /> },
            { id: "music", label: "Music", icon: <Music className="h-3.5 w-3.5" /> },
            { id: "calc", label: "Calc", icon: <Calculator className="h-3.5 w-3.5" /> },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChangeSubTab(tab.id)}
            className={`min-h-[40px] px-2 py-1.5 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              activeSubTab === tab.id
                ? "bg-[#28202B] text-[#F7F1F3]"
                : "text-[#B8AAB0] hover:text-[#F7F1F3]"
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* TIMERS & ALARMS */}
      {activeSubTab === "timers" && (
        <div className="space-y-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#F7F1F3]">
                Countdown Timers
              </h3>
              <div className="flex items-center gap-1.5">
                {[1, 5, 15].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => onAddTimer(mins, 0, `${mins} Min Timer`)}
                    className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#261F28] hover:bg-[#322936] text-xs font-mono tabular-nums text-[#F7F1F3] cursor-pointer whitespace-nowrap"
                  >
                    +{mins}m
                  </button>
                ))}
              </div>
            </div>

            {timers.length === 0 ? (
              <p className="text-xs text-[#B8AAB0] py-3">
                No active timers. Tap a preset above or tell Aanya &ldquo;5 minute ka timer laga do.&rdquo;
              </p>
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {timers.map((t) => (
                  <div
                    key={t.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xl font-mono tabular-nums font-medium text-[#F7F1F3]">
                        {formatClockSeconds(t.remainingSeconds)}
                      </p>
                      <p className="text-xs text-[#B8AAB0] truncate">
                        {t.label} {t.finished ? "· Done" : t.running ? "· Running" : "· Paused"}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleTimer(t.id)}
                        aria-label={t.running ? "Pause timer" : "Start timer"}
                        className="min-h-[40px] min-w-[40px] rounded-xl bg-[#261F28] hover:bg-[#322936] flex items-center justify-center text-[#F7F1F3] cursor-pointer"
                      >
                        {t.running ? (
                          <Pause className="h-4 w-4 text-[#E86F82]" />
                        ) : (
                          <Play className="h-4 w-4 text-[#E86F82]" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onResetTimer(t.id)}
                        aria-label="Reset timer"
                        className="min-h-[40px] min-w-[40px] rounded-xl bg-[#261F28] hover:bg-[#322936] flex items-center justify-center text-[#B8AAB0] cursor-pointer"
                      >
                        <RotateCcw className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteTimer(t.id)}
                        aria-label="Delete timer"
                        className="min-h-[40px] min-w-[40px] rounded-xl bg-[#261F28] hover:bg-[#3A2229] flex items-center justify-center text-[#B8AAB0] hover:text-[#F5A8B5] cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-3 pt-4 border-t border-white/[0.08]">
            <h3 className="text-sm font-semibold text-[#F7F1F3] flex items-center gap-2">
              <AlarmClock className="h-4 w-4 text-[#E6B89C]" />
              Alarms
            </h3>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newAlarmTime) return;
                onAddAlarm(newAlarmTime, newAlarmLabel.trim() || "Alarm");
                setNewAlarmLabel("");
              }}
              className="flex items-center gap-2"
            >
              <input
                type="time"
                value={newAlarmTime}
                onChange={(e) => setNewAlarmTime(e.target.value)}
                aria-label="Alarm time"
                className="min-h-[44px] rounded-xl bg-[#110E12] border border-white/[0.08] px-2.5 text-sm font-mono tabular-nums text-[#F7F1F3] focus:outline-none focus:border-[#E86F82]/60"
              />
              <input
                type="text"
                value={newAlarmLabel}
                onChange={(e) => setNewAlarmLabel(e.target.value)}
                placeholder="Label..."
                className="min-h-[44px] flex-1 min-w-0 rounded-xl bg-[#110E12] border border-white/[0.08] px-3 text-sm text-[#F7F1F3] placeholder:text-[#7E7077] focus:outline-none focus:border-[#E86F82]/60"
              />
              <button
                type="submit"
                aria-label="Add alarm"
                className="min-h-[44px] min-w-[44px] rounded-xl bg-[#E86F82] text-[#110E12] flex items-center justify-center hover:bg-[#EE8192] transition-colors cursor-pointer shrink-0"
              >
                <Plus className="h-4 w-4" />
              </button>
            </form>

            <div className="divide-y divide-white/[0.06]">
              {alarms.map((a) => (
                <div
                  key={a.id}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p
                      className={`text-lg font-mono tabular-nums font-medium ${
                        a.enabled ? "text-[#F7F1F3]" : "text-[#7E7077]"
                      }`}
                    >
                      {a.time}
                    </p>
                    <p className="text-xs text-[#B8AAB0] truncate">{a.label}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleAlarm(a.id)}
                      className={`min-h-[34px] px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                        a.enabled
                          ? "bg-[#E86F82]/20 text-[#F7C6CF]"
                          : "bg-white/[0.06] text-[#B8AAB0]"
                      }`}
                    >
                      {a.enabled ? "On" : "Off"}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteAlarm(a.id)}
                      aria-label="Delete alarm"
                      className="min-h-[40px] min-w-[40px] rounded-xl hover:bg-white/[0.06] flex items-center justify-center text-[#B8AAB0] hover:text-[#F5A8B5] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* REMINDERS & NOTES */}
      {activeSubTab === "notes" && (
        <div className="space-y-6">
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-[#F7F1F3]">Reminders</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newReminderText.trim()) return;
                onAddReminder(
                  newReminderText.trim(),
                  newReminderTime.trim() || "Today",
                  "personal"
                );
                setNewReminderText("");
              }}
              className="flex flex-col gap-2"
            >
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newReminderText}
                  onChange={(e) => setNewReminderText(e.target.value)}
                  placeholder="Add a reminder..."
                  className="min-h-[44px] flex-1 min-w-0 rounded-xl bg-[#110E12] border border-white/[0.08] px-3 text-sm text-[#F7F1F3] placeholder:text-[#7E7077] focus:outline-none focus:border-[#E86F82]/60"
                />
                <input
                  type="text"
                  value={newReminderTime}
                  onChange={(e) => setNewReminderTime(e.target.value)}
                  placeholder="When"
                  className="min-h-[44px] w-24 rounded-xl bg-[#110E12] border border-white/[0.08] px-2.5 text-xs text-[#F7F1F3] placeholder:text-[#7E7077] focus:outline-none focus:border-[#E86F82]/60"
                />
                <button
                  type="submit"
                  aria-label="Add reminder"
                  className="min-h-[44px] min-w-[44px] rounded-xl bg-[#E86F82] text-[#110E12] flex items-center justify-center hover:bg-[#EE8192] cursor-pointer shrink-0"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </form>

            {reminders.length === 0 ? (
              <p className="text-xs text-[#B8AAB0] py-2">
                All caught up. Ask Aanya to remind you about anything!
              </p>
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {reminders.map((r) => (
                  <div
                    key={r.id}
                    className="py-2.5 flex items-start justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => onToggleReminder(r.id)}
                      className="flex items-start gap-2.5 text-left min-w-0 flex-1 py-1 cursor-pointer"
                    >
                      {r.done ? (
                        <CheckSquare className="h-4 w-4 text-[#E86F82] mt-0.5 shrink-0" />
                      ) : (
                        <Square className="h-4 w-4 text-[#8F7F87] mt-0.5 shrink-0" />
                      )}
                      <span className="min-w-0">
                        <span
                          className={`block text-sm leading-snug ${
                            r.done
                              ? "line-through text-[#7E7077]"
                              : "text-[#F7F1F3]"
                          }`}
                        >
                          {r.text}
                        </span>
                        <span className="block text-xs text-[#B8AAB0] mt-0.5">
                          {r.timeLabel} · {r.category}
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteReminder(r.id)}
                      aria-label="Delete reminder"
                      className="min-h-[40px] min-w-[40px] rounded-xl hover:bg-white/[0.06] flex items-center justify-center text-[#B8AAB0] hover:text-[#F5A8B5] cursor-pointer shrink-0"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-3 pt-4 border-t border-white/[0.08]">
            <h3 className="text-sm font-semibold text-[#F7F1F3]">
              Personal Notes
            </h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newNoteTitle.trim() && !newNoteBody.trim()) return;
                onAddNote(
                  newNoteTitle.trim() || "Quick Note",
                  newNoteBody.trim() || newNoteTitle.trim()
                );
                setNewNoteTitle("");
                setNewNoteBody("");
              }}
              className="space-y-2"
            >
              <input
                type="text"
                value={newNoteTitle}
                onChange={(e) => setNewNoteTitle(e.target.value)}
                placeholder="Note title..."
                className="w-full min-h-[42px] rounded-xl bg-[#110E12] border border-white/[0.08] px-3 text-sm text-[#F7F1F3] placeholder:text-[#7E7077] focus:outline-none focus:border-[#E86F82]/60"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newNoteBody}
                  onChange={(e) => setNewNoteBody(e.target.value)}
                  placeholder="Write a thought or ask Aanya to save a note..."
                  className="min-h-[42px] flex-1 min-w-0 rounded-xl bg-[#110E12] border border-white/[0.08] px-3 text-sm text-[#F7F1F3] placeholder:text-[#7E7077] focus:outline-none focus:border-[#E86F82]/60"
                />
                <button
                  type="submit"
                  className="min-h-[42px] px-4 rounded-xl bg-[#261F28] hover:bg-[#322936] text-xs font-medium text-[#F7F1F3] cursor-pointer whitespace-nowrap"
                >
                  Save
                </button>
              </div>
            </form>

            <div className="space-y-2.5">
              {notes.map((n) => (
                <div
                  key={n.id}
                  className="rounded-xl bg-[#110E12] border border-white/[0.06] p-3.5 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#F7F1F3] truncate">
                      {n.title}
                    </p>
                    <p className="text-xs text-[#C8B9C0] mt-1 leading-relaxed">
                      {n.body}
                    </p>
                    <p className="text-[11px] text-[#7E7077] mt-1.5">
                      {n.updatedAt}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteNote(n.id)}
                    aria-label="Delete note"
                    className="min-h-[36px] min-w-[36px] rounded-lg hover:bg-white/[0.06] flex items-center justify-center text-[#8F7F87] hover:text-[#F5A8B5] cursor-pointer shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ROMANTIC AMBIENT MUSIC PLAYER */}
      {activeSubTab === "music" && (
        <div className="space-y-5">
          <div className="overflow-hidden rounded-2xl bg-[#110E12] border border-white/[0.08]">
            <div className="relative aspect-square max-h-[210px] w-full overflow-hidden">
              {!artFailed ? (
                <img
                  src={AMBIENT_ART_URL}
                  alt="Warm evening candle, tea cup, and rose petals by a rainy window"
                  referrerPolicy="no-referrer"
                  onError={() => setArtFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="h-full w-full flex items-center justify-center bg-gradient-to-br from-[#2B1D26] to-[#110E12]">
                  <Music className="h-10 w-10 text-[#E86F82]" />
                </div>
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#110E12] via-[#110E12]/30 to-transparent" />
              <div className="absolute bottom-3 left-4 right-4">
                <p className="font-display text-lg font-semibold text-[#F7F1F3]">
                  {currentTrackObj.title}
                </p>
                <p className="text-xs text-[#D5C6CC] mt-0.5">
                  {currentTrackObj.subtitle}
                </p>
              </div>
            </div>

            <div className="p-4 flex items-center justify-between gap-3">
              <span className="text-xs text-[#B8AAB0]">
                {musicState.playing ? "Playing live ambient audio" : "Paused"}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onControlMusic(musicState.playing ? "pause" : "play")
                  }
                  aria-label={musicState.playing ? "Pause music" : "Play music"}
                  className="min-h-[44px] px-4 rounded-xl bg-[#E86F82] text-[#110E12] text-xs font-semibold flex items-center gap-1.5 hover:bg-[#EE8192] transition-colors cursor-pointer whitespace-nowrap"
                >
                  {musicState.playing ? (
                    <>
                      <Pause className="h-4 w-4" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" />
                      <span>Play</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onControlMusic("next")}
                  aria-label="Next track"
                  className="min-h-[44px] min-w-[44px] rounded-xl bg-[#261F28] hover:bg-[#322936] text-[#F7F1F3] flex items-center justify-center cursor-pointer"
                >
                  <SkipForward className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="divide-y divide-white/[0.06]">
            {AMBIENT_TRACKS.map((track) => {
              const isSelected = track.id === musicState.track;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => onControlMusic("play", track.id)}
                  className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-white/[0.02] transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-medium truncate ${
                        isSelected ? "text-[#F5A8B5]" : "text-[#F7F1F3]"
                      }`}
                    >
                      {track.title}
                    </p>
                    <p className="text-xs text-[#B8AAB0] truncate">
                      {track.subtitle}
                    </p>
                  </div>
                  <span className="text-xs text-[#B8AAB0] shrink-0">
                    {isSelected && musicState.playing ? "Playing" : "Play"}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* CALCULATOR */}
      {activeSubTab === "calc" && (
        <div className="space-y-3">
          <div className="rounded-2xl bg-[#110E12] border border-white/[0.08] p-4 text-right">
            <p className="text-xs font-mono tabular-nums text-[#B8AAB0] min-h-[18px] truncate">
              {calcState.expression || "Ready"}
            </p>
            <p className="text-3xl font-mono tabular-nums font-semibold text-[#F7F1F3] mt-1 truncate">
              {calcState.display}
            </p>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {[
              "C",
              "(",
              ")",
              "/",
              "7",
              "8",
              "9",
              "*",
              "4",
              "5",
              "6",
              "-",
              "1",
              "2",
              "3",
              "+",
              "0",
              ".",
              "⌫",
              "=",
            ].map((key) => {
              const isOp = ["/", "*", "-", "+", "="].includes(key);
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleCalcKey(key)}
                  className={`min-h-[48px] rounded-xl font-mono text-base font-medium transition-colors cursor-pointer ${
                    key === "="
                      ? "bg-[#E86F82] text-[#110E12] hover:bg-[#EE8192]"
                      : isOp
                        ? "bg-[#2C2129] text-[#F5A8B5] hover:bg-[#382934]"
                        : "bg-[#221C24] text-[#F7F1F3] hover:bg-[#2E2631]"
                  }`}
                >
                  {key}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
