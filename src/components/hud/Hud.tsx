"use client";

import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { IDENTITY } from "@/lib/data";
import { LAST_STOP, rangeOf } from "@/lib/journey";
import { REGIONS, REGION_ORDER } from "@/lib/regions";
import { useApp } from "@/lib/store";
import { goToRegion } from "../useJourney";

/**
 * The journey track, drawn across the top bar.
 *
 * Each region is as wide as the share of the scroll it occupies, so Projects
 * is visibly the long stretch. It reads as progress, not as a menu — clicking
 * a segment is a shortcut, but scrolling is the path.
 */
function Track() {
  const index = useApp((s) => s.index);
  const region = useApp((s) => s.region);

  return (
    <nav
      aria-label="Journey progress"
      className="pointer-events-auto flex min-w-0 flex-1 items-end gap-1.5 px-4 lg:px-8"
    >
      {REGION_ORDER.map((id) => {
        const r = REGIONS[id];
        const [start, end] = rangeOf(id);
        const span = end - start + 1;
        const on = region === id;
        const fill = on
          ? (index - start + 1) / span
          : index > end
            ? 1
            : 0;

        return (
          <button
            key={id}
            type="button"
            onClick={() => goToRegion(id)}
            className="group min-w-0 cursor-pointer"
            style={{ flexGrow: span, flexBasis: 0 }}
            title={`${r.label} — ${r.block}`}
          >
            <div
              className="hud-label hidden truncate text-left transition-all duration-500 lg:block"
              style={{
                color: on ? r.color : undefined,
                opacity: on ? 1 : 0.34,
              }}
            >
              {r.label}
            </div>
            <div className="mt-1.5 h-[2px] w-full overflow-hidden bg-white/12">
              <div
                className="h-full transition-[width] duration-500"
                style={{
                  width: `${Math.max(0, Math.min(1, fill)) * 100}%`,
                  background: on ? r.color : "#3d5268",
                  boxShadow: on ? `0 0 8px ${r.color}` : undefined,
                }}
              />
            </div>
          </button>
        );
      })}
    </nav>
  );
}

function TopBar() {
  const region = useApp((s) => s.region);
  const index = useApp((s) => s.index);
  const r = REGIONS[region];

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-end gap-2 border-b border-white/8 bg-gradient-to-b from-void/92 to-transparent px-4 pb-2.5 pt-3 sm:px-6">
      <div className="flex min-w-0 shrink-0 items-center gap-2.5 pb-0.5">
        <span
          className="size-1.5 shrink-0 rounded-full transition-colors duration-500"
          style={{ background: r.color, boxShadow: `0 0 10px ${r.color}` }}
        />
        <span className="hud-label truncate text-ink">{IDENTITY.device}</span>
      </div>

      <Track />

      <div className="flex shrink-0 items-center gap-3 pb-0.5">
        <span
          className="hud-label hidden transition-colors duration-500 md:inline"
          style={{ color: r.color }}
        >
          {r.block}
        </span>
        <span className="hud-label tabular text-faint">
          {String(index + 1).padStart(2, "0")}/
          {String(LAST_STOP + 1).padStart(2, "0")}
        </span>
      </div>
    </div>
  );
}

/** A hairline across the very bottom showing overall scroll position. */
function ScrollBar() {
  const [pct, setPct] = useState(0);

  useEffect(() => {
    const on = () => {
      const max = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight,
      );
      setPct((window.scrollY / max) * 100);
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
    };
  }, []);

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-px bg-white/8">
      <div
        className="h-full bg-[color:var(--accent)]"
        style={{ width: `${pct}%`, boxShadow: "0 0 8px var(--accent)" }}
      />
    </div>
  );
}

export function Hud() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.9, delay: 0.2 }}
      className="pointer-events-none fixed inset-0 z-40"
    >
      <TopBar />
      <ScrollBar />
    </motion.div>
  );
}
