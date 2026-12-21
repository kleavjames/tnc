"use client";

import { useEffect, useState } from "react";

const EVENT_START_MS = Date.parse("2027-02-27T10:00:00+08:00");

type Remaining = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  started: boolean;
};

function getRemaining(now: number): Remaining {
  const diff = Math.max(0, EVENT_START_MS - now);
  const totalSeconds = Math.floor(diff / 1000);

  return {
    days: Math.floor(totalSeconds / 86_400),
    hours: Math.floor((totalSeconds % 86_400) / 3_600),
    minutes: Math.floor((totalSeconds % 3_600) / 60),
    seconds: totalSeconds % 60,
    started: diff === 0,
  };
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}

export function Countdown() {
  const [remaining, setRemaining] = useState<Remaining | null>(null);

  useEffect(() => {
    const tick = () => setRemaining(getRemaining(Date.now()));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  if (remaining?.started) {
    return (
      <p className="m-0 rounded-[20px] bg-[#161A26] px-6 py-7 font-display text-[clamp(32px,6vw,48px)] leading-none text-[#EAE7E2] uppercase">
        The conference has started
      </p>
    );
  }

  const units = [
    {
      key: "days",
      label: remaining?.days === 1 ? "Day" : "Days",
      value: remaining === null ? "--" : String(remaining.days),
    },
    {
      key: "hours",
      label: "Hours",
      value: remaining === null ? "--" : pad(remaining.hours),
    },
    {
      key: "minutes",
      label: "Minutes",
      value: remaining === null ? "--" : pad(remaining.minutes),
    },
    {
      key: "seconds",
      label: "Seconds",
      value: remaining === null ? "--" : pad(remaining.seconds),
    },
  ] as const;

  return (
    <div
      className="overflow-hidden rounded-[20px] bg-[#161A26] text-[#EAE7E2]"
      role="timer"
      aria-label="Countdown to BNDC 2027"
    >
      <p className="m-0 border-b border-[rgba(234,231,226,0.16)] px-5 py-3.5 text-[13px] font-bold tracking-[0.16em] text-[#F2A72C] uppercase">
        Conference starts in
      </p>
      <div className="grid grid-cols-4">
        {units.map((unit, index) => (
          <div
            key={unit.key}
            className={`flex flex-col items-center gap-2 px-1.5 py-5 sm:px-3 sm:py-6 ${
              index > 0 ? "border-l border-[rgba(234,231,226,0.16)]" : ""
            }`}
          >
            <span className="font-display text-[clamp(36px,8vw,68px)] leading-none tabular-nums">
              {unit.value}
            </span>
            <span className="text-[10px] font-bold tracking-[0.08em] text-[#F2A72C] uppercase sm:text-[12px] sm:tracking-[0.12em]">
              {unit.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
