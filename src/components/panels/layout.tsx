"use client";

import { motion } from "motion/react";
import type { CSSProperties, ReactNode } from "react";
import { REGIONS, type RegionId } from "@/lib/regions";

export const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Every section is a full-screen fixed layer. There is no shared panel box —
 * each one composes its own layout around the block the camera has framed.
 *
 * Two fades are in play:
 *  - this wrapper cross-fades when the journey crosses into a new region;
 *  - `Settle` fades content that changes from stop to stop *within* a region,
 *    driven by `--settle`, so text clears out while the camera is travelling.
 */
export function Section({
  region,
  children,
}: {
  region: RegionId;
  children: ReactNode;
}) {
  return (
    <motion.section
      key={region}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4, ease: EASE }}
      className="pointer-events-none fixed inset-0 z-30"
      aria-label={REGIONS[region].label}
    >
      {children}
    </motion.section>
  );
}

const SETTLE: CSSProperties = { opacity: "var(--settle, 1)" };

export function Settle({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className} style={SETTLE}>
      {children}
    </div>
  );
}

/** The small block identifier every section wears. */
export function Tag({
  region,
  align = "left",
}: {
  region: RegionId;
  align?: "left" | "center";
}) {
  const r = REGIONS[region];
  return (
    <div
      className={`flex items-center gap-2 ${
        align === "center" ? "justify-center" : ""
      }`}
    >
      <span className="hud-label tabular" style={{ color: r.color }}>
        {r.code}
      </span>
      <span className="hud-label text-faint">{r.block}</span>
    </div>
  );
}

export function Chip({
  children,
  color,
}: {
  children: ReactNode;
  color?: string;
}) {
  return (
    <span
      className="inline-flex items-center border px-2 py-[3px] text-[10px] tracking-wide text-dim"
      style={{
        borderColor: color ? `${color}55` : "#ffffff1f",
        color: color ?? undefined,
        background: color ? `${color}12` : "transparent",
      }}
    >
      {children}
    </span>
  );
}

/** A bullet rendered as a retired instruction. */
export function Bullets({
  items,
  color,
  className = "",
}: {
  items: readonly string[];
  color: string;
  className?: string;
}) {
  return (
    <ul className={`flex flex-col gap-2 ${className}`}>
      {items.map((b, i) => (
        <li
          key={i}
          className="flex gap-2.5 text-[12.5px] leading-relaxed text-dim"
        >
          <span
            className="mt-[7px] size-1 shrink-0"
            style={{ background: color, boxShadow: `0 0 6px ${color}` }}
          />
          <span>{b}</span>
        </li>
      ))}
    </ul>
  );
}

/** Dark backing so copy stays readable over the lit die. */
export function Scrim({
  from = "top",
  height = "62%",
}: {
  from?: "top" | "bottom";
  height?: string;
}) {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-0"
      style={{
        [from]: 0,
        height,
        background: `linear-gradient(to ${
          from === "top" ? "bottom" : "top"
        }, rgba(4,6,11,0.93) 0%, rgba(4,6,11,0.72) 45%, transparent 100%)`,
      }}
    />
  );
}

export function Card({
  children,
  className = "",
  accent,
}: {
  children: ReactNode;
  className?: string;
  accent?: string;
}) {
  return (
    <div
      className={`hud-panel scanlines ${className}`}
      style={accent ? ({ "--accent": accent } as CSSProperties) : undefined}
    >
      {children}
    </div>
  );
}
