"use client";

import { animate, useInView } from "motion/react";
import { useEffect, useRef, type CSSProperties } from "react";
import { courseworkFor, EDUCATION, STATS, type Degree } from "@/lib/data";
import { useApp } from "@/lib/store";
import { Chip, Logo, RoomHeader, Sheet, useNarrow, usePin } from "./shared";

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

/**
 * A school's classes, fanned out on a cable from the side of its ROM when it's
 * picked: the chip reads out what it was loaded with.
 */
function Classes() {
  const school = useApp((s) => s.school);
  const refs = usePin<HTMLDivElement>(
    EDUCATION.map((_, i) => `rom-${i}-out`),
    (el, p) => {
      // Laid flat on the board, in line with its chip.
      el.style.transform = `matrix(1, ${p.rise}, ${p.lean}, 1, ${p.x}, ${p.y}) translateY(-50%)`;
      el.style.visibility = p.on ? "visible" : "hidden";
    },
  );
  return (
    <>
      {EDUCATION.map((d, i) => {
        const on = school === i;
        const list = courseworkFor(d.short);
        return (
          <div
            key={d.short}
            ref={(el) => {
              refs.current[i] = el;
            }}
            aria-hidden={!on}
            className="pointer-events-none absolute top-0 left-0 origin-top-left whitespace-nowrap"
          >
            {/* A soft shadow, or the traces running behind strike the words through. */}
            <span
              className={`absolute -inset-y-4 -right-4 left-5 rounded-full bg-[#0b0c0c]/90 blur-[10px] ${on ? "opacity-100 transition-opacity duration-300" : "opacity-0"}`}
            />
            {/* Out of the pins, then up and down the trunk. */}
            <span
              className={`absolute top-1/2 right-full h-px w-[5vh] origin-left bg-ember ${on ? "scale-x-100 transition-transform duration-200 ease-out" : "scale-x-0"}`}
            />
            <span
              className={`absolute inset-y-[0.7em] left-0 w-px bg-ember text-[clamp(13px,min(1.2vw,1.95vh),20px)] ${on ? "scale-y-100 transition-transform delay-100 duration-300 ease-out" : "scale-y-0"}`}
            />
            <ul className="relative text-[clamp(13px,min(1.2vw,1.95vh),20px)] leading-[1.4]">
              {list.map((c, k) => (
                <li
                  key={c.name}
                  style={on ? { transitionDelay: `${160 + Math.abs(k - (list.length - 1) / 2) * 35}ms` } : undefined}
                  className={`flex items-center ${on ? "translate-x-0 opacity-100 transition-all duration-300 ease-out" : "-translate-x-2 opacity-0"}`}
                >
                  <span className="h-px w-4 bg-ember" />
                  <span className={`mr-2.5 ml-2 size-[7px] ${c.grad ? "bg-ember-2" : "border border-white/45"}`} />
                  <span className="font-medium text-ink [text-shadow:0_1px_10px_#000]">{c.name}</span>
                </li>
              ))}
            </ul>
            <p className={`label absolute top-full left-6 mt-2 flex items-center gap-2 !text-[10.5px] ${on ? "opacity-100 transition-opacity delay-300 duration-300" : "opacity-0"}`}>
              <span className="size-[7px] bg-ember-2" /> graduate level
            </p>
          </div>
        );
      })}
    </>
  );
}

function School({ d, i, classes = false }: { d: Degree; i: number; classes?: boolean }) {
  const school = useApp((s) => s.school);
  const set = useApp((s) => s.set);
  const courses = courseworkFor(d.short);
  const live = /present/i.test(d.span);
  const on = school === i;

  return (
    <article
      onPointerEnter={() => set({ school: i, hover: `rom-${i}` })}
      onPointerLeave={() => set({ hover: null })}
      className={`panel pointer-events-auto p-5 md:p-[clamp(14px,2.6vh,24px)] ${on ? "panel-fill" : ""}`}
      style={{ "--brand": d.color } as CSSProperties}
    >
      <div className="flex items-start gap-4">
        <Logo src={d.logo} alt={d.short} size={42} scale={d.logoScale ?? 1} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10.5px] text-ember">U{20 + i}</span>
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
      {classes && (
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
      )}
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
              <School key={d.school} d={d} i={i} classes />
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
        style={{ background: "linear-gradient(90deg, rgb(6 6 7 / 0.95) 0%, rgb(6 6 7 / 0.8) min(36%, calc(5vw + 446px)), transparent min(54%, calc(5vw + 706px)))" }}
      />
      <div
        className="scroll-thin pointer-events-auto absolute top-[12vh] bottom-[6.2rem] left-[5vw] w-[min(600px,42vw)] overflow-y-auto pr-3"
        data-scroll
      >
        <RoomHeader n={5} size="text-[clamp(40px,min(4.6vw,7.2vh),76px)]">
          Still <em>learning</em>
        </RoomHeader>
        <Stats className="rise mt-[clamp(14px,3vh,28px)]" />
        <div className="rise-2 mt-5 space-y-3">
          {EDUCATION.map((d, i) => (
            <School key={d.school} d={d} i={i} />
          ))}
        </div>
      </div>
      <Classes />
    </section>
  );
}
