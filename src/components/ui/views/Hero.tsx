"use client";

import type { CSSProperties } from "react";
import { EDUCATION, EXPERIENCE, IDENTITY } from "@/lib/data";
import { goToId, step } from "@/lib/nav";
import type { ViewId } from "@/lib/views";
import { useNarrow } from "./shared";

/** A trace off the board, pointing sideways the way the rooms go by. */
function ScrollCue({ narrow }: { narrow: boolean }) {
  // The phone's is drawn shorter rather than shrunk, so its line stays as thick.
  const w = narrow ? 350 : 530;
  const trace = narrow ? "M12 9H92L118 35H252L265 22H348" : "M12 9H150L176 35H406L419 22H528";
  const head = `M${w - 26} 22H${w - 2}M${w - 13} 11L${w - 2} 22L${w - 13} 33`;
  return (
    <button
      onClick={() => step(1)}
      aria-label="Next section"
      className="group pointer-events-auto block w-full py-1 text-ember"
    >
      <svg viewBox={`0 0 ${w} 44`} className="block h-auto w-full overflow-visible" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round">
        <path d={trace} className="stroke-white/20 transition-colors duration-200 group-hover:stroke-white/45" />
        <path d={trace} pathLength={1} className="cue-run" style={{ "--lit": 0.22, "--gone": -1.03 } as CSSProperties} />
        <path d={trace} pathLength={1} className="cue-run stroke-[#ffc9ae]" style={{ "--lit": 0.05, "--gone": -1.2 } as CSSProperties} />
        <circle cx="6.5" cy="9" r="5" />
        <g className="transition-transform duration-200 group-hover:translate-x-1.5">
          <path d={head} />
          <path d={head} className="cue-land stroke-[#ffc9ae]" />
        </g>
      </svg>
    </button>
  );
}

/** Illinois orange, a touch brighter than its chip so it reads as type on black. */
const ILLINI = "#FF5F05";

/** Where I am right now, in that place's own color. Takes you to its room. */
function Current({ k, place, what, color, to }: { k: string; place: string; what: string; color: string; to: ViewId }) {
  return (
    <button
      onClick={() => goToId(to)}
      className="group pointer-events-auto border-l border-white/15 pl-[1.6em] pr-[2.6em] pt-[1.1em] text-left leading-none first:border-l-0 first:pl-0 last:pr-0 max-md:pl-[1em] max-md:pr-[1em]"
    >
      <span className="block text-ink-2">{k}</span>
      <span
        className="wide mt-[0.22em] block text-[2.55em] font-extrabold leading-none transition-[filter] duration-200 group-hover:brightness-125 max-md:text-[2.1em]"
        style={{ color }}
      >
        {place}
      </span>
      <span className="mt-[0.65em] block text-[1.03em] leading-tight text-ink md:whitespace-nowrap">{what}</span>
    </button>
  );
}

export function Hero() {
  const narrow = useNarrow();
  const now = EXPERIENCE.find((j) => j.active);
  const school = EDUCATION[0];

  return (
    <section className="absolute inset-0">
      <div
        className="absolute inset-0"
        style={{
          background: narrow
            ? "linear-gradient(0deg, rgb(6 6 7 / 0.97) 32%, rgb(6 6 7 / 0.45) 60%, transparent 78%)"
            : "linear-gradient(90deg, rgb(6 6 7 / 0.94) 0%, rgb(6 6 7 / 0.7) 30%, transparent 50%)",
        }}
      />

      <div className="absolute inset-x-5 bottom-28 md:inset-x-auto md:bottom-auto md:left-[5vw] md:top-1/2 md:w-[max(40vw,24rem)] md:-translate-y-1/2">
        <div className="label rise flex items-center gap-2.5 !text-ink-2">
          <span className="led" />
          {IDENTITY.roles.join("  /  ")}
        </div>

        <h1 className="display rise-2 mt-5 text-[min(52px,13.2vw)] md:mt-[2.6vh] md:text-[clamp(52px,min(7.4vw,13.6vh),190px)]">
          Satvik
          <br />
          <em>Vejendla</em>
        </h1>

        <p className="rise mt-6 max-w-[29em] text-[15.5px] leading-relaxed text-ink-2 md:mt-[3.2vh] md:text-[clamp(16px,min(1.25vw,2.1vh),25px)]">
          {IDENTITY.blurb} <span className="block text-ink">{IDENTITY.known}</span>
        </p>

        <div className="rise mt-6 md:mt-[4vh] md:w-max">
          {/* A short phone has no room for these under the board. */}
          <div className="flex w-full border-t border-white/15 text-[clamp(14px,min(1.12vw,1.85vh),25px)] max-md:[@media(max-height:760px)]:hidden">
            {now && <Current k="Now" place={now.short} what={now.role} color={now.color} to="work" />}
            <Current k="Studying" place={school.short} what={school.degree} color={ILLINI} to="education" />
          </div>
          <div className="mt-5 md:mt-[4vh]">
            <ScrollCue narrow={narrow} />
          </div>
        </div>
      </div>
    </section>
  );
}
