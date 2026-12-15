"use client";

import { EDUCATION, EXPERIENCE, IDENTITY } from "@/lib/data";
import { step } from "@/lib/nav";
import { Spec, useNarrow } from "./shared";

/**
 * Built like the spec rows above it so it lines up with them: a label, a
 * hairline with a hot segment running along it, and where it takes you.
 */
function ScrollCue({ narrow }: { narrow: boolean }) {
  return (
    <button
      onClick={() => step(1)}
      aria-label="Next section"
      className="group pointer-events-auto flex w-full items-center gap-3 text-left"
    >
      <span className="label shrink-0 !text-ink-2 transition-colors group-hover:!text-ink">{narrow ? "Swipe" : "Scroll"}</span>
      <span className="relative h-px flex-1 overflow-hidden bg-white/15">
        <span className="scroll-cue absolute inset-y-0 left-0 w-1/4 bg-gradient-to-r from-transparent via-ember to-transparent" />
      </span>
      <span className="flex items-center gap-2 text-[13.5px] text-ink transition-colors group-hover:text-ember-2">
        Explore
        <svg viewBox="0 0 12 12" className="cue-bob size-3" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M6 1.5v8M2.5 6.5 6 10l3.5-3.5" />
        </svg>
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

      <div className="absolute inset-x-5 bottom-28 md:inset-x-auto md:bottom-auto md:left-[5vw] md:top-1/2 md:w-[min(560px,40vw)] md:-translate-y-[46%]">
        <div className="label rise flex items-center gap-2.5 !text-ink-2">
          <span className="led" />
          {IDENTITY.roles.join("  /  ")}
        </div>

        <h1 className="display rise-2 mt-5 text-[clamp(52px,7.4vw,124px)] md:mt-7">
          Satvik
          <br />
          <em>Vejendla</em>
        </h1>

        <p className="rise mt-6 max-w-[30rem] text-[15.5px] leading-relaxed text-ink-2 md:mt-8 md:text-[17px]">
          {IDENTITY.blurb}{" "}
          <span className="text-ink">I write CUDA, train models, and build the systems around them.</span>
        </p>

        <div className="rise mt-8 max-w-[30rem] space-y-2.5 md:mt-9">
          <div className="hidden space-y-2.5 md:block">
            {now && <Spec k="Now" v={`${now.role.replace("Software Development Engineer", "SDE")}, ${now.short}`} />}
            <Spec k="Studying" v={`M.S. Computer Science, ${school.short}`} />
          </div>
          <div className="pt-3 md:pt-5">
            <ScrollCue narrow={narrow} />
          </div>
        </div>
      </div>
    </section>
  );
}
