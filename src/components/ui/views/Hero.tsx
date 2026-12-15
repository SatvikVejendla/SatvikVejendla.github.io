"use client";

import { EDUCATION, EXPERIENCE, IDENTITY } from "@/lib/data";
import { step } from "@/lib/nav";
import { VIEWS } from "@/lib/views";
import { pad, Spec, useNarrow } from "./shared";

/** A track with a hot segment running down it: scroll (or click) for the next part. */
function ScrollCue({ narrow }: { narrow: boolean }) {
  const next = VIEWS[1];
  return (
    <button onClick={() => step(1)} className="group pointer-events-auto flex items-center gap-4 text-left" aria-label={`Next: ${next.label}`}>
      <span className="relative h-12 w-px overflow-hidden bg-white/15">
        <span className="scroll-cue absolute inset-x-0 top-0 h-4 bg-ember shadow-[0_0_10px_rgb(255_90_31/0.9)]" />
      </span>
      <span className="leading-tight">
        <span className="label block !text-ink-2 transition-colors group-hover:!text-ink">
          {narrow ? "Swipe up" : "Scroll"} to fly in
        </span>
        <span className="label mt-1 block">
          Next · <span className="text-ember">{pad(2)}</span> {next.label} — {next.part}
        </span>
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

        <div className="rise mt-8 hidden max-w-[30rem] space-y-2.5 md:block">
          {now && <Spec k="Now" v={`${now.role.replace("Software Development Engineer", "SDE")}, ${now.short}`} />}
          <Spec k="Studying" v={`M.S. Computer Science, ${school.short}`} />
        </div>

        <div className="rise-2 mt-9 md:mt-12">
          <ScrollCue narrow={narrow} />
        </div>
      </div>
    </section>
  );
}
