"use client";

import { FAVORITES, PERSONAL_BLURB } from "@/lib/data";
import { useApp } from "@/lib/store";
import { RoomHeader, Sheet, spot, useNarrow } from "./shared";

function Favorites({ className = "" }: { className?: string }) {
  const fav = useApp((s) => s.fav);
  const set = useApp((s) => s.set);
  return (
    <div className={`grid grid-cols-2 gap-2.5 lg:grid-cols-4 ${className}`}>
      {FAVORITES.map((f, i) => {
        const on = fav === i;
        return (
          <article
            key={f.reg}
            onPointerMove={spot}
            onPointerEnter={() => set({ fav: i, hover: `reg-${i}` })}
            onPointerLeave={() => set({ fav: null, hover: null })}
            className={`spot glass pointer-events-auto relative flex min-h-[124px] flex-col justify-between gap-4 rounded-[20px] p-4 transition-[border-color,transform] duration-300 ${on ? "!border-ember/50 -translate-y-1" : ""}`}
          >
            <div className="flex items-center justify-between">
              <span className="label">{f.label}</span>
              <span className={`font-mono text-[10px] ${on ? "text-ember" : "text-ink-3"}`}>{f.reg}</span>
            </div>
            <p className="display text-[clamp(21px,1.75vw,28px)] leading-[1.02]">{f.value}</p>
          </article>
        );
      })}
    </div>
  );
}

export function Life() {
  const narrow = useNarrow();

  const copy = (
    <div className="space-y-4">
      {PERSONAL_BLURB.map((p, i) => (
        <p key={i} className="text-[15.5px] leading-relaxed text-ink-2 md:text-[16.5px]">
          {p}
        </p>
      ))}
    </div>
  );

  if (narrow) {
    return (
      <section className="absolute inset-0">
        <RoomHeader n={6} kicker="Off the clock" className="absolute top-20 left-5">
          When I&apos;m <em>not compiling</em>
        </RoomHeader>
        <Sheet>
          {copy}
          <Favorites className="mt-6" />
        </Sheet>
      </section>
    );
  }

  return (
    <section className="absolute inset-0">
      <div
        className="absolute inset-0"
        style={{
          background: "linear-gradient(90deg, rgb(5 5 6 / 0.94) 0%, rgb(5 5 6 / 0.7) 40%, transparent 60%)",
        }}
      />
      <div className="absolute top-[13vh] left-[5vw] w-[min(680px,46vw)]">
        <RoomHeader n={6} kicker="Off the clock">
          When I&apos;m
          <br />
          <em>not compiling</em>
        </RoomHeader>
        <div className="rise mt-7 max-w-[560px]">{copy}</div>
        <div className="rise-2 mt-9">
          <div className="label mb-3">Register file · always resident</div>
          <Favorites />
        </div>
      </div>
    </section>
  );
}
