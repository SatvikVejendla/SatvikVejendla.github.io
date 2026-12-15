"use client";

import { animate, useInView } from "motion/react";
import { useEffect, useRef, type CSSProperties } from "react";
import { courseworkFor, EDUCATION, STATS, type Degree } from "@/lib/data";
import { useApp } from "@/lib/store";
import { Chip, Logo, RoomHeader, Sheet, useNarrow } from "./shared";

function Count({ to }: { to: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useInView(ref);
  useEffect(() => {
    if (!seen || !ref.current) return;
    const el = ref.current;
    const c = animate(0, to, {
      duration: 1.2,
      delay: 0.2,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => (el.textContent = String(Math.round(v))),
    });
    return () => c.stop();
  }, [seen, to]);
  return <span ref={ref}>0</span>;
}

function Stats({ className = "" }: { className?: string }) {
  return (
    <dl className={`grid grid-cols-4 border-y border-white/10 ${className}`}>
      {STATS.map((s, i) => (
        <div key={s.label} className={`py-3 ${i ? "border-l border-white/10 pl-4" : ""}`}>
          <dd className="wide text-[clamp(26px,2.4vw,40px)] leading-none font-extrabold tabular-nums">
            <Count to={Number(s.value)} />
            <span className="ml-1 font-mono text-[12px] font-normal tracking-normal text-ember-2">{s.unit}</span>
          </dd>
          <dt className="label mt-2 !text-[9.5px]">{s.label}</dt>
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
      onPointerEnter={() => set({ school: i, hover: `rom-${i}` })}
      onPointerLeave={() => set({ hover: null })}
      className={`panel pointer-events-auto p-5 md:p-6 ${on ? "panel-brand" : ""}`}
      style={{ "--brand": d.color } as CSSProperties}
    >
      <div className="flex items-start gap-4">
        <Logo src={d.logo} alt={d.short} size={42} scale={d.logoScale ?? 1} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10.5px] transition-colors duration-300" style={{ color: on ? d.color : undefined }}>
              U{20 + i}
            </span>
            <span className="label">{d.span}</span>
            {live && (
              <Chip tone="ember">
                <span className="led !size-[5px]" /> In progress
              </Chip>
            )}
          </div>
          <h3 className="mt-1.5 text-[17px] leading-tight font-semibold text-ink md:text-[18px]">{d.school}</h3>
          <p className="mt-0.5 text-[14px] text-ink-2">{d.degree}</p>
        </div>
      </div>
      {d.honors.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {d.honors.map((h) => (
            <Chip key={h} tone="ember">
              {h}
            </Chip>
          ))}
        </div>
      )}
      <div className="mt-4 border-t border-white/[0.08] pt-3.5">
        <div className="label mb-2.5 flex justify-between">
          <span>Coursework</span>
          <span>
            <span className="text-ember-2">■</span> graduate level
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {courses.map((c) => (
            <Chip key={c.name} tone={c.grad ? "default" : "quiet"}>
              {c.grad && <span className="text-[8px] text-ember-2">■</span>}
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
        <RoomHeader n={5} className="absolute top-20 left-5" size="text-[40px]">
          Still <em>learning</em>
        </RoomHeader>
        <Sheet>
          <Stats />
          <div className="mt-5 space-y-3">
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
        style={{ background: "linear-gradient(90deg, rgb(6 6 7 / 0.95) 0%, rgb(6 6 7 / 0.8) 36%, transparent 54%)" }}
      />
      <div
        className="scroll-thin pointer-events-auto absolute top-[12vh] bottom-[6.2rem] left-[5vw] w-[min(600px,42vw)] overflow-y-auto pr-3"
        data-scroll
      >
        <RoomHeader n={5}>
          Still <em>learning</em>
        </RoomHeader>
        <Stats className="rise mt-7" />
        <div className="rise-2 mt-5 space-y-3">
          {EDUCATION.map((d, i) => (
            <School key={d.school} d={d} i={i} />
          ))}
        </div>
      </div>
    </section>
  );
}
