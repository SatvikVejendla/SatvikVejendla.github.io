"use client";

import { animate, useInView } from "motion/react";
import { useEffect, useRef } from "react";
import { courseworkFor, EDUCATION, STATS, type Degree } from "@/lib/data";
import { useApp } from "@/lib/store";
import { Chip, Logo, RoomHeader, Sheet, spot, useNarrow } from "./shared";

function Count({ to }: { to: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useInView(ref);
  useEffect(() => {
    if (!seen || !ref.current) return;
    const el = ref.current;
    const c = animate(0, to, {
      duration: 1.4,
      delay: 0.25,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => (el.textContent = String(Math.round(v))),
    });
    return () => c.stop();
  }, [seen, to]);
  return <span ref={ref}>0</span>;
}

function Stats({ className = "" }: { className?: string }) {
  return (
    <dl className={`grid grid-cols-2 gap-x-8 gap-y-5 sm:grid-cols-4 ${className}`}>
      {STATS.map((s) => (
        <div key={s.label}>
          <dd className="display text-[clamp(40px,3.8vw,64px)] tabular-nums">
            <Count to={Number(s.value)} />
            <span className="ml-1 font-sans text-[14px] tracking-normal text-ember-2">{s.unit}</span>
          </dd>
          <dt className="label mt-1">{s.label}</dt>
        </div>
      ))}
    </dl>
  );
}

function School({ d, i }: { d: Degree; i: number }) {
  const school = useApp((s) => s.school);
  const set = useApp((s) => s.set);
  const courses = courseworkFor(d.short);
  const live = /present/i.test(d.span);
  const on = school === i;

  return (
    <article
      onPointerMove={spot}
      onPointerEnter={() => set({ school: i, hover: `l2-${i}` })}
      onPointerLeave={() => set({ school: null, hover: null })}
      className={`spot glass pointer-events-auto relative rounded-[26px] p-6 transition-[border-color,transform] duration-300 md:p-7 ${on ? "!border-ember/40 md:-translate-y-1" : ""}`}
    >
      <div className="flex items-start gap-4">
        <Logo src={d.logo} alt={d.short} size={48} scale={d.logoScale ?? 1} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="label">{d.span}</span>
            {live && (
              <Chip tone="ember">
                <span className="live-dot !size-[5px]" /> In progress
              </Chip>
            )}
          </div>
          <h3 className="mt-2 text-[19px] leading-tight font-medium tracking-tight text-ink md:text-[21px]">
            {d.school}
          </h3>
          <p className="mt-1 font-serif text-[18px] text-ink-2 italic">{d.degree}</p>
        </div>
      </div>

      {d.honors.length > 0 && (
        <div className="mt-5 flex flex-wrap gap-1.5">
          {d.honors.map((h) => (
            <Chip key={h} tone="ember">
              ✦ {h}
            </Chip>
          ))}
        </div>
      )}

      <div className="mt-5 border-t border-white/[0.07] pt-4">
        <div className="label mb-3 flex justify-between">
          <span>Coursework</span>
          <span>
            <span className="text-ember-2">◆</span> graduate level
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {courses.map((c) => (
            <Chip key={c.name} tone={c.grad ? "default" : "quiet"}>
              {c.grad && <span className="text-[9px] text-ember-2">◆</span>}
              {c.name}
            </Chip>
          ))}
        </div>
      </div>
    </article>
  );
}

export function Education() {
  const narrow = useNarrow();

  if (narrow) {
    return (
      <section className="absolute inset-0">
        <RoomHeader n={5} kicker="Education" className="absolute top-20 left-5">
          Still <em>learning</em>
        </RoomHeader>
        <Sheet>
          <Stats />
          <div className="mt-6 space-y-3">
            {EDUCATION.map((d, i) => (
              <School key={d.school} d={d} i={i} />
            ))}
          </div>
        </Sheet>
      </section>
    );
  }

  return (
    <section className="absolute inset-0">
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, rgb(5 5 6 / 0.95) 0%, rgb(5 5 6 / 0.7) 22%, transparent 40%, transparent 50%, rgb(5 5 6 / 0.92) 72%)",
        }}
      />
      <div className="absolute top-[13vh] right-[5vw] left-[5vw] flex items-start justify-between gap-10">
        <RoomHeader n={5} kicker="Education">
          Still <em>learning</em>
        </RoomHeader>
        <Stats className="rise mt-6 max-w-[620px] flex-1" />
      </div>
      <div className="rise-2 absolute right-[5vw] bottom-[6.4rem] left-[5vw] grid grid-cols-2 items-end gap-4">
        {EDUCATION.map((d, i) => (
          <School key={d.school} d={d} i={i} />
        ))}
      </div>
    </section>
  );
}
