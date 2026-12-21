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
      <p className="m-0 font-display text-[34px] leading-none uppercase">
        The conference has started
      </p>
    );
  }

  const units = [
    {
      key: "days",
      label: remaining?.days === 1 ? "day" : "days",
      value: remaining === null ? "--" : String(remaining.days),
    },
    {
      key: "hours",
      label: "hours",
      value: remaining === null ? "--" : pad(remaining.hours),
    },
    {
      key: "minutes",
      label: "min",
      value: remaining === null ? "--" : pad(remaining.minutes),
    },
    {
      key: "seconds",
      label: "sec",
      value: remaining === null ? "--" : pad(remaining.seconds),
    },
  ] as const;

  return (
    <div
      className="flex flex-col gap-3"
      role="timer"
      aria-label="Countdown to BNDC 2027"
    >
      <p className="m-0 text-[13px] font-bold tracking-[0.18em] text-[#5A5D66] uppercase">
        Conference starts in
      </p>
      <div className="flex flex-wrap gap-x-6 gap-y-3">
        {units.map((unit) => (
          <div key={unit.key} className="flex min-w-14 flex-col gap-1">
            <span className="font-display text-[clamp(36px,5vw,52px)] leading-none tabular-nums">
              {unit.value}
            </span>
            <span className="text-[11px] font-bold tracking-[0.14em] text-[#5A5D66] uppercase">
              {unit.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
