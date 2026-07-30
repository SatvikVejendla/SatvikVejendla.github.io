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
      transition={{
        duration: region === "cache" ? 0.22 : 0.4,
        ease: EASE,
      }}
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

/**
 * The block identifier every section wears.
 *
 * `lg` and `xl` are for sections where the tag *is* the heading rather than a
 * label above one — it has to carry the weight of a title on its own.
 */
const TAG_BASE = "font-mono uppercase leading-none";
const TAG_SIZE = {
  sm: "text-[0.5625rem] tracking-[0.24em]",
  lg: "text-[0.68rem] tracking-[0.16em] sm:text-[0.9rem] sm:tracking-[0.18em]",
  xl: "text-[0.8rem] tracking-[0.14em] sm:text-[1.15rem] sm:tracking-[0.15em]",
} as const;

export function Tag({
  region,
  align = "left",
  note,
  size = "sm",
}: {
  region: RegionId;
  align?: "left" | "center";
  /** Trailing qualifier, e.g. which part of the block is on screen. */
  note?: string;
  size?: keyof typeof TAG_SIZE;
}) {
  const r = REGIONS[region];
  const cls = `${TAG_BASE} ${TAG_SIZE[size]}`;
  return (
    <div
      className={`flex flex-wrap items-center ${
        size === "sm" ? "gap-2" : "gap-x-3 gap-y-1.5"
      } ${align === "center" ? "justify-center" : ""}`}
    >
      <span className={`${cls} tabular`} style={{ color: r.color }}>
        {r.code}
      </span>
      <span className={`${cls} text-faint`}>{r.block}</span>
      {note && (
        <>
          <span className={`${cls} text-faint/60`}>·</span>
          <span className={`${cls} text-dim`}>{note}</span>
        </>
      )}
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
      className="inline-flex items-center border px-1.5 py-[2px] text-[9.5px] tracking-wide text-dim sm:px-2 sm:py-[3px] sm:text-[10px]"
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
const BULLET_SIZE = {
  sm: { list: "gap-2", text: "text-[12.5px]", dot: "mt-[7px]" },
  lg: {
    list: "gap-2.5 lg:gap-4",
    text: "text-[13.5px] lg:text-[17px]",
    dot: "mt-[7px] lg:mt-[11px]",
  },
} as const;

export function Bullets({
  items,
  color,
  className = "",
  size = "sm",
}: {
  items: readonly string[];
  color: string;
  className?: string;
  size?: keyof typeof BULLET_SIZE;
}) {
  const v = BULLET_SIZE[size];
  return (
    <ul className={`flex flex-col ${v.list} ${className}`}>
      {items.map((b, i) => (
        <li
          key={i}
          className={`flex gap-2.5 leading-relaxed text-dim ${v.text}`}
        >
          <span
            className={`size-1 shrink-0 ${v.dot}`}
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
