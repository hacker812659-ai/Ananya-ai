export type CompanionTone = "romantic" | "caring" | "playful";
export type CompanionLanguage = "hinglish" | "english" | "hindi";
export type MoodType = "happy" | "romantic" | "tired" | "stressed" | "sleepy";
export type RingMode = "ring" | "vibrate" | "silent";
export type AmbientTrackId = "midnight_rain" | "velvet_lofi" | "starlight_chimes";

export interface CompanionProfile {
  userName: string;
  nickname: string;
  wakeWord: string;
  tone: CompanionTone;
  language: CompanionLanguage;
  voiceEnabled: boolean;
  wakeSoundEnabled: boolean;
}

export interface PhoneState {
  wifi: boolean;
  bluetooth: boolean;
  flashlight: boolean;
  dnd: boolean;
  airplaneMode: boolean;
  ringMode: RingMode;
  brightness: number;
  volume: number;
  batteryLevel: number;
  isCharging: boolean;
}

export interface TimerItem {
  id: string;
  label: string;
  totalSeconds: number;
  remainingSeconds: number;
  running: boolean;
  finished: boolean;
}

export interface AlarmItem {
  id: string;
  time: string; // HH:MM
  label: string;
  enabled: boolean;
}

export interface ReminderItem {
  id: string;
  text: string;
  timeLabel: string;
  category: "care" | "personal" | "work";
  done: boolean;
}

export interface NoteItem {
  id: string;
  title: string;
  body: string;
  updatedAt: string;
  pinned?: boolean;
}

export interface CareState {
  waterGlasses: number;
  waterGoal: number;
  meals: {
    breakfast: boolean;
    lunch: boolean;
    dinner: boolean;
  };
  mood: MoodType;
  lastCheckIn: string;
}

export interface QuickLinkAction {
  label: string;
  href: string;
  description: string;
}

export interface ToolExecutionReceipt {
  category: string;
  summary: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  timestamp: string;
  receipts?: ToolExecutionReceipt[];
  quickLinks?: QuickLinkAction[];
  isError?: boolean;
}

export interface AanyaAction {
  name: string;
  args: Record<string, unknown>;
}

export interface MusicState {
  playing: boolean;
  track: AmbientTrackId;
}

export interface CalculatorState {
  expression: string;
  display: string;
}

export const AMBIENT_TRACKS: Array<{
  id: AmbientTrackId;
  title: string;
  subtitle: string;
}> = [
  {
    id: "midnight_rain",
    title: "Midnight Rain & Keys",
    subtitle: "Soft raindrop hush with warm evening chords",
  },
  {
    id: "velvet_lofi",
    title: "Velvet Dusk Lo-Fi",
    subtitle: "Gentle slow romantic progressions",
  },
  {
    id: "starlight_chimes",
    title: "Starlight Calm",
    subtitle: "Dreamy ambient drone & glass harmonics",
  },
];
