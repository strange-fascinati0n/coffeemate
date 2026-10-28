// Animated level ring with title and EXP to the next level.
"use client";

import { useEffect, useState } from "react";
import type { LevelInfo } from "../levels";

export function LevelRing({
  info,
  exp,
  size = 120,
}: {
  info: LevelInfo;
  exp: number;
  size?: number;
}) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(info.progress));
    return () => cancelAnimationFrame(id);
  }, [info.progress]);

  const r = 44;
  const c = 2 * Math.PI * r;
  return (
    <div className="flex items-center gap-4">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden>
          <circle cx="50" cy="50" r={r} fill="none" stroke="var(--muted)" strokeWidth="9" />
          <circle
            cx="50"
            cy="50"
            r={r}
            fill="none"
            stroke="var(--brand)"
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - shown)}
            style={{ transition: "stroke-dashoffset 900ms cubic-bezier(.2,.8,.2,1)" }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[11px] text-muted-foreground">Level</span>
          <span className="text-3xl leading-none font-semibold tabular-nums">{info.level}</span>
        </div>
      </div>
      <div className="min-w-0">
        <p className="text-lg leading-tight font-semibold">{info.title}</p>
        <p className="text-sm text-muted-foreground tabular-nums">
          {exp.toLocaleString("en-PH")} EXP
        </p>
        {info.expToNext !== null ? (
          <p className="mt-1 text-sm">
            <span className="font-medium tabular-nums">
              {info.expToNext.toLocaleString("en-PH")} EXP
            </span>{" "}
            <span className="text-muted-foreground">to Level {info.level + 1}</span>
          </p>
        ) : (
          <p className="mt-1 text-sm font-medium text-gold-ink">Max level</p>
        )}
      </div>
    </div>
  );
}
