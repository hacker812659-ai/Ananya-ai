import React, { useEffect, useState } from "react";
import {
  BatteryCharging,
  BatteryMedium,
  Bell,
  BellOff,
  Bluetooth,
  Compass,
  Flashlight,
  Mail,
  MessageCircle,
  Moon,
  Phone,
  Plane,
  Search,
  Sun,
  Vibrate,
  Volume2,
  Wifi,
  Youtube,
} from "lucide-react";
import type { PhoneState, RingMode } from "../types";

interface PhoneControlPanelProps {
  phoneState: PhoneState;
  onUpdatePhone: (patch: Partial<PhoneState>) => void;
  onQuickCommand: (command: string) => void;
}

export const PhoneControlPanel: React.FC<PhoneControlPanelProps> = ({
  phoneState,
  onUpdatePhone,
  onQuickCommand,
}) => {
  const [clock, setClock] = useState(() =>
    new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  );
  const [dialInput, setDialInput] = useState("");
  const [messageInput, setMessageInput] = useState("");

  useEffect(() => {
    const timer = window.setInterval(() => {
      setClock(
        new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        })
      );
    }, 15000);
    return () => window.clearInterval(timer);
  }, []);

  const cycleRingMode = () => {
    const order: RingMode[] = ["ring", "vibrate", "silent"];
    const next = order[(order.indexOf(phoneState.ringMode) + 1) % order.length];
    onUpdatePhone({ ringMode: next });
  };

  const toggleAirplane = () => {
    const next = !phoneState.airplaneMode;
    onUpdatePhone({
      airplaneMode: next,
      wifi: next ? false : phoneState.wifi,
      bluetooth: next ? false : phoneState.bluetooth,
    });
  };

  const cleanPhone = dialInput.replace(/[^\d+]/g, "");
  const encodedMsg = encodeURIComponent(messageInput.trim() || "Hey!");

  return (
    <div className="flex flex-col gap-6">
      {/* Live Device Strip */}
      <div className="flex items-center justify-between text-xs text-[#B8AAB0] border-b border-white/[0.08] pb-3">
        <span className="font-mono tabular-nums text-sm font-medium text-[#F7F1F3]">
          {clock}
        </span>
        <div className="flex items-center gap-3 font-mono tabular-nums">
          <span>{phoneState.airplaneMode ? "Airplane" : phoneState.wifi ? "Wi-Fi 5G" : "Mobile"}</span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1 text-[#F7F1F3]">
            {phoneState.isCharging ? (
              <BatteryCharging className="h-4 w-4 text-[#E6B89C]" />
            ) : (
              <BatteryMedium className="h-4 w-4 text-[#E86F82]" />
            )}
            {phoneState.batteryLevel}%
          </span>
        </div>
      </div>

      {/* 6 Quick Control Tiles */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-[#F7F1F3]">
            Quick Controls
          </h3>
          <span className="text-xs text-[#B8AAB0]">Voice &amp; tap synced</span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <ToggleTile
            label="Wi-Fi"
            stateLabel={phoneState.wifi ? "Connected" : "Off"}
            active={phoneState.wifi}
            icon={<Wifi className="h-4 w-4" />}
            onClick={() =>
              onUpdatePhone({
                wifi: !phoneState.wifi,
                airplaneMode: phoneState.wifi ? phoneState.airplaneMode : false,
              })
            }
          />
          <ToggleTile
            label="Bluetooth"
            stateLabel={phoneState.bluetooth ? "Ready" : "Off"}
            active={phoneState.bluetooth}
            icon={<Bluetooth className="h-4 w-4" />}
            onClick={() =>
              onUpdatePhone({
                bluetooth: !phoneState.bluetooth,
                airplaneMode: phoneState.bluetooth
                  ? phoneState.airplaneMode
                  : false,
              })
            }
          />
          <ToggleTile
            label="Flashlight"
            stateLabel={phoneState.flashlight ? "Shining" : "Off"}
            active={phoneState.flashlight}
            icon={<Flashlight className="h-4 w-4" />}
            onClick={() =>
              onUpdatePhone({ flashlight: !phoneState.flashlight })
            }
          />
          <ToggleTile
            label="Do Not Disturb"
            stateLabel={phoneState.dnd ? "Active" : "Off"}
            active={phoneState.dnd}
            icon={<Moon className="h-4 w-4" />}
            onClick={() => onUpdatePhone({ dnd: !phoneState.dnd })}
          />
          <ToggleTile
            label="Sound"
            stateLabel={
              phoneState.ringMode === "ring"
                ? "Ring"
                : phoneState.ringMode === "vibrate"
                  ? "Vibrate"
                  : "Silent"
            }
            active={phoneState.ringMode === "ring"}
            icon={
              phoneState.ringMode === "ring" ? (
                <Bell className="h-4 w-4" />
              ) : phoneState.ringMode === "vibrate" ? (
                <Vibrate className="h-4 w-4" />
              ) : (
                <BellOff className="h-4 w-4" />
              )
            }
            onClick={cycleRingMode}
          />
          <ToggleTile
            label="Airplane"
            stateLabel={phoneState.airplaneMode ? "On" : "Off"}
            active={phoneState.airplaneMode}
            icon={<Plane className="h-4 w-4" />}
            onClick={toggleAirplane}
          />
        </div>
      </div>

      {/* Brightness & Volume Sliders */}
      <div className="space-y-4 pt-1 border-t border-white/[0.08]">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-2 text-[#F7F1F3] font-medium">
              <Sun className="h-4 w-4 text-[#E6B89C]" />
              Display Brightness
            </span>
            <span className="font-mono tabular-nums text-[#B8AAB0]">
              {phoneState.brightness}%
            </span>
          </div>
          <input
            type="range"
            min={20}
            max={100}
            value={phoneState.brightness}
            onChange={(e) =>
              onUpdatePhone({ brightness: Number(e.target.value) })
            }
            aria-label="Display Brightness"
            className="w-full aanya-slider"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-2 text-[#F7F1F3] font-medium">
              <Volume2 className="h-4 w-4 text-[#E86F82]" />
              Voice &amp; Media Volume
            </span>
            <span className="font-mono tabular-nums text-[#B8AAB0]">
              {phoneState.volume}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={phoneState.volume}
            onChange={(e) => onUpdatePhone({ volume: Number(e.target.value) })}
            aria-label="Voice and Media Volume"
            className="w-full aanya-slider"
          />
        </div>
      </div>

      {/* Quick Call / WhatsApp / SMS Launcher */}
      <div className="space-y-3 pt-4 border-t border-white/[0.08]">
        <h3 className="text-sm font-semibold text-[#F7F1F3]">
          Quick Call &amp; Message
        </h3>
        <div className="space-y-2">
          <input
            type="text"
            value={dialInput}
            onChange={(e) => setDialInput(e.target.value)}
            placeholder="Phone number or email (e.g. +919876543210)"
            className="w-full min-h-[44px] rounded-xl bg-[#110E12] border border-white/[0.08] px-3.5 text-sm text-[#F7F1F3] placeholder:text-[#7E7077] focus:outline-none focus:border-[#E86F82]/60"
          />
          <input
            type="text"
            value={messageInput}
            onChange={(e) => setMessageInput(e.target.value)}
            placeholder="Optional quick message..."
            className="w-full min-h-[44px] rounded-xl bg-[#110E12] border border-white/[0.08] px-3.5 text-sm text-[#F7F1F3] placeholder:text-[#7E7077] focus:outline-none focus:border-[#E86F82]/60"
          />
        </div>

        <div className="grid grid-cols-4 gap-2">
          <a
            href={cleanPhone ? `tel:${cleanPhone}` : "#"}
            onClick={(e) => {
              if (!cleanPhone) {
                e.preventDefault();
                onQuickCommand("Kisi ko call lagane ke liye number pucho mujhse");
              }
            }}
            className="min-h-[44px] rounded-xl bg-[#261F28] hover:bg-[#322936] text-[#F7F1F3] text-xs font-medium flex flex-col items-center justify-center gap-1 py-2 transition-colors"
          >
            <Phone className="h-4 w-4 text-[#E86F82]" />
            <span>Call</span>
          </a>
          <a
            href={
              cleanPhone
                ? `https://wa.me/${cleanPhone.replace(/\+/g, "")}?text=${encodedMsg}`
                : `https://wa.me/?text=${encodedMsg}`
            }
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] rounded-xl bg-[#261F28] hover:bg-[#322936] text-[#F7F1F3] text-xs font-medium flex flex-col items-center justify-center gap-1 py-2 transition-colors"
          >
            <MessageCircle className="h-4 w-4 text-[#E6B89C]" />
            <span>WhatsApp</span>
          </a>
          <a
            href={
              cleanPhone
                ? `sms:${cleanPhone}?body=${encodedMsg}`
                : `sms:?body=${encodedMsg}`
            }
            className="min-h-[44px] rounded-xl bg-[#261F28] hover:bg-[#322936] text-[#F7F1F3] text-xs font-medium flex flex-col items-center justify-center gap-1 py-2 transition-colors"
          >
            <MessageCircle className="h-4 w-4 text-[#F7F1F3]" />
            <span>SMS</span>
          </a>
          <a
            href={
              dialInput.includes("@")
                ? `mailto:${dialInput}?body=${encodedMsg}`
                : `mailto:?body=${encodedMsg}`
            }
            className="min-h-[44px] rounded-xl bg-[#261F28] hover:bg-[#322936] text-[#F7F1F3] text-xs font-medium flex flex-col items-center justify-center gap-1 py-2 transition-colors"
          >
            <Mail className="h-4 w-4 text-[#F7F1F3]" />
            <span>Email</span>
          </a>
        </div>
      </div>

      {/* App Shortcuts */}
      <div className="space-y-2.5 pt-4 border-t border-white/[0.08]">
        <h3 className="text-sm font-semibold text-[#F7F1F3]">App Shortcuts</h3>
        <div className="grid grid-cols-3 gap-2">
          <a
            href="https://www.youtube.com"
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] px-3 py-2 rounded-xl bg-[#221C24] hover:bg-[#2E2631] text-xs font-medium text-[#F7F1F3] flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Youtube className="h-3.5 w-3.5 text-[#E86F82]" />
            <span>YouTube</span>
          </a>
          <a
            href="https://www.google.com/maps"
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] px-3 py-2 rounded-xl bg-[#221C24] hover:bg-[#2E2631] text-xs font-medium text-[#F7F1F3] flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Compass className="h-3.5 w-3.5 text-[#E6B89C]" />
            <span>Maps</span>
          </a>
          <a
            href="https://www.google.com"
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] px-3 py-2 rounded-xl bg-[#221C24] hover:bg-[#2E2631] text-xs font-medium text-[#F7F1F3] flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Search className="h-3.5 w-3.5 text-[#F7F1F3]" />
            <span>Google</span>
          </a>
        </div>
      </div>
    </div>
  );
};

interface ToggleTileProps {
  label: string;
  stateLabel: string;
  active: boolean;
  icon: React.ReactNode;
  onClick: () => void;
}

const ToggleTile: React.FC<ToggleTileProps> = ({
  label,
  stateLabel,
  active,
  icon,
  onClick,
}) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    className={`min-h-[64px] p-3.5 rounded-2xl text-left flex items-center gap-3 transition-colors cursor-pointer border ${
      active
        ? "bg-[#E86F82]/16 border-[#E86F82]/45 text-[#F7F1F3]"
        : "bg-[#221C24] border-white/[0.06] text-[#B8AAB0] hover:bg-[#2B232E]"
    }`}
  >
    <span
      className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${
        active
          ? "bg-[#E86F82] text-[#110E12]"
          : "bg-white/[0.06] text-[#B8AAB0]"
      }`}
    >
      {icon}
    </span>
    <span className="min-w-0 flex-1">
      <span className="block text-xs font-semibold text-[#F7F1F3] truncate">
        {label}
      </span>
      <span className="block text-[11px] text-[#B8AAB0] mt-0.5 truncate">
        {stateLabel}
      </span>
    </span>
  </button>
);
