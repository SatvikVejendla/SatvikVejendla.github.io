"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import { EDUCATION, EXPERIENCE, IDENTITY } from "@/lib/data";
import { goToId, step } from "@/lib/nav";
import type { ViewId } from "@/lib/views";
import { useNarrow } from "./shared";

/** Points sideways, the way the rooms go by: a light runs down the line and sets off the arrow at its end. */
function ScrollCue({ narrow }: { narrow: boolean }) {
  return (
    <button
      onClick={() => step(1)}
      aria-label="Next section"
      className="group pointer-events-auto flex w-full items-center gap-4 py-2 text-left"
    >
      <span className="label shrink-0 !text-[clamp(12px,min(0.95vw,1.55vh),17px)] !text-ink transition-colors group-hover:!text-ember-2">
        {narrow ? "Swipe" : "Scroll"}
      </span>
      <span className="relative h-[2px] flex-1 overflow-hidden bg-white/15 transition-colors duration-300 group-hover:bg-ember/60">
        <span className="scroll-cue absolute inset-y-0 left-0 w-[30%] bg-gradient-to-r from-transparent to-ember" />
      </span>
      <svg
        viewBox="0 0 40 20"
        className="-ml-1 h-[clamp(18px,2.4vh,28px)] shrink-0 text-ember transition-transform duration-300 group-hover:translate-x-1.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
      >
        {[0, 1, 2].map((k) => (
          <path key={k} d={`M${3 + k * 12} 2l8 8-8 8`} className="cue-chevron" style={{ animationDelay: `${1.32 + k * 0.13}s` }} />
        ))}
      </svg>
    </button>
  );
}

/** What I'm up to, on one line. Takes you to its room. */
function Current({ k, mark, title, place, to }: { k: string; mark: ReactNode; title: string; place: string; to: ViewId }) {
  return (
    <button
      onClick={() => goToId(to)}
      className="group pointer-events-auto col-span-full grid grid-cols-subgrid items-center text-left leading-none"
    >
      <span className="text-ember-2 max-md:col-span-full max-md:mb-[0.45em]">{k}</span>
      <span className="grid w-[2.5em] place-items-center">{mark}</span>
      <span className="whitespace-nowrap text-ink transition-colors group-hover:text-ember-2">
        {title}
        <span className="text-[#77756f] max-md:hidden">, {place}</span>
      </span>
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
          <div className="wide grid w-max grid-cols-[auto_1fr] gap-x-[0.85em] gap-y-[1.05em] max-md:gap-y-[1.3em] text-[clamp(14px,min(1.3vw,2.15vh),29px)] font-bold max-md:text-[min(16px,3.7vw)] md:grid-cols-[auto_auto_1fr] max-md:[@media(max-height:760px)]:hidden">
            {now && (
              <Current
                k="Now"
                mark={<Image src="/aws-light.png" alt="" width={320} height={192} className="w-[2.35em]" />}
                title={now.role}
                place={now.short}
                to="work"
              />
            )}
            <Current
              k="Studying"
              mark={<Image src="/uiuc-mark.png" alt="" width={98} height={140} className="h-[1.75em] w-auto" />}
              title={school.degree}
              place={school.short}
              to="education"
            />
          </div>
          <div className="mt-5 md:mt-[4vh]">
            <ScrollCue narrow={narrow} />
          </div>
        </div>
      </div>
    </section>
  );
}
