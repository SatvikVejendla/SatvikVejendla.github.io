"use client";

import { EDUCATION, EXPERIENCE, IDENTITY } from "@/lib/data";
import { goToId, step } from "@/lib/nav";
import type { ViewId } from "@/lib/views";
import { Logo, useNarrow } from "./shared";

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

/** What I'm up to: a mark, the thing itself, and where. Takes you to its room. */
function Current({
  k,
  title,
  sub,
  logo,
  scale,
  alt,
  to,
}: {
  k: string;
  title: string;
  sub: string;
  logo?: string;
  scale?: number;
  alt: string;
  to: ViewId;
}) {
  return (
    <button onClick={() => goToId(to)} className="group pointer-events-auto flex w-full items-center gap-4 py-[clamp(9px,1.5vh,18px)] text-left">
      <Logo src={logo} alt={alt} size={52} scale={scale ?? 1} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 font-mono text-[clamp(11.5px,min(0.88vw,1.4vh),16px)] leading-none text-ember-2">
          <span className="led !size-[5px]" />
          {k}
        </span>
        <span className="wide mt-[0.35em] block text-[clamp(16px,min(1.4vw,2.35vh),28px)] leading-[1.1] font-bold text-ink transition-colors group-hover:text-ember-2">
          {title}
        </span>
        <span className="mt-[0.25em] block text-[clamp(14px,min(1.08vw,1.8vh),21px)] leading-snug text-ink-2">{sub}</span>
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

        <div className="rise mt-5 max-w-[34rem] md:mt-[2.6vh] md:max-w-[max(34rem,34vw)]">
          {/* A short phone has no room for these under the board. */}
          <div className="divide-y divide-white/10 border-y border-white/10 max-md:[@media(max-height:760px)]:hidden">
            {now && (
              <Current
                k="Now"
                title={now.role}
                sub={`${now.short} · GPU-accelerated vector search`}
                logo={now.logo}
                scale={now.logoScale}
                alt={now.short}
                to="work"
              />
            )}
            <Current
              k="Studying"
              title={school.degree}
              sub={school.school}
              logo={school.logo}
              scale={school.logoScale}
              alt={school.short}
              to="education"
            />
          </div>
          <div className="mt-3 md:mt-[2.4vh]">
            <ScrollCue narrow={narrow} />
          </div>
        </div>
      </div>
    </section>
  );
}
