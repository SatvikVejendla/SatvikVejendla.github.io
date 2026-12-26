"use client";

import { animate, useInView } from "motion/react";
import { useEffect, useRef, type CSSProperties } from "react";
import { courseworkFor, EDUCATION, STATS, type Degree } from "@/lib/data";
import { useApp } from "@/lib/store";
import { Chip, Logo, RoomHeader, Sheet, SheetHeader, useNarrow, usePin } from "./shared";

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
        <div key={s.label} className={`py-3 md:py-[clamp(8px,1.5vh,18px)] ${i ? "border-l border-white/10 pl-4 max-md:pl-3" : ""}`}>
          <dd className="wide text-[26px] leading-none md:text-[clamp(26px,min(2.9vw,4.5vh),54px)] font-extrabold tabular-nums">
            <Count to={Number(s.value)} />
            <span className="ml-1 font-mono text-[12px] font-normal tracking-normal md:text-[clamp(12px,min(1.05vw,1.7vh),19px)] text-ember-2">{s.unit}</span>
          </dd>
          <dt className="label mt-2 !text-[9.5px] max-md:!tracking-[0.02em] md:mt-[1vh] md:!text-[clamp(9.5px,min(0.78vw,1.3vh),14px)]">{s.label}</dt>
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
                  {/* The branch runs right up to a plain class; a graduate one has a diamond in the way. */}
                  <span className={`h-px bg-ember ${c.grad ? "w-4" : "mr-2 w-[calc(1.5rem+0.85em)]"}`} />
                  {c.grad && <span className="mr-[calc(0.5rem+0.125em)] ml-[calc(0.5rem+0.125em)] size-[0.6em] rotate-45 bg-ember" />}
                  <span className="font-medium text-ink">{c.name}</span>
                </li>
              ))}
            </ul>
            <p className={`label absolute top-full left-6 mt-2 flex items-center gap-2.5 !text-[11px] !text-ink-2 ${on ? "opacity-100 transition-opacity delay-300 duration-300" : "opacity-0"}`}>
              <span className="size-[7px] rotate-45 bg-ember" /> graduate level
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
  const ref = useRef<HTMLElement>(null);
  const was = useRef(school);

  // In the phone's sheet, bring the picked school up; the first one brings the counters with it.
  useEffect(() => {
    if (was.current === school) return;
    was.current = school;
    if (on && classes) ref.current?.closest("[data-scroll]")?.scrollTo({ top: i ? ref.current.offsetTop - 16 : 0, behavior: "smooth" });
  }, [school, on, classes, i]);

  return (
    <article
      ref={ref}
      onPointerEnter={(e) => e.pointerType === "mouse" && set({ school: i, hover: `rom-${i}` })}
      onClick={() => set({ school: i })}
      onPointerLeave={() => set({ hover: null })}
      className={`panel pointer-events-auto p-5 md:p-[clamp(12px,2.1vh,28px)] ${on ? "panel-fill" : ""}`}
      style={{ "--brand": d.color } as CSSProperties}
    >
      <div className="flex items-start gap-4">
        <Logo src={d.logo} alt={d.short} size={classes ? 42 : 54} scale={d.logoScale ?? 1} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="label md:!text-[clamp(11px,min(0.88vw,1.4vh),18px)]">{d.span}</span>
            {live && (
              <Chip tone="ember">
                <span className="led !size-[5px]" /> In progress
              </Chip>
            )}
          </div>
          <h3 className={`mt-1.5 text-[17px] leading-tight font-semibold text-ink md:mt-[0.9vh] md:text-[clamp(16px,min(1.5vw,2.5vh),34px)] md:leading-[1.08] md:text-balance md:font-bold md:uppercase ${classes ? "" : "wide"}`}>{d.school.replace(" —", "\u00a0—")}</h3>
          <p className="mt-0.5 text-[14px] text-ink-2 md:mt-[0.6vh] md:text-[clamp(15px,min(1.25vw,2.1vh),27px)] md:leading-snug">{d.degree}</p>
        </div>
      </div>
      {d.honors.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5 md:mt-[1.5vh]">
          {d.honors.map((h) => (
            <Chip key={h} tone="ember" className="md:!text-[clamp(11px,min(0.88vw,1.45vh),18px)]">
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
              <span className="mr-1 inline-block size-[7px] rotate-45 bg-ember-2" /> graduate level
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {courses.map((c) => (
              <Chip key={c.name} tone={c.grad ? "default" : "quiet"}>
                {c.grad && <span className="mr-0.5 size-[7px] shrink-0 rotate-45 bg-ember-2" />}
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
        <SheetHeader n={5}>
          Still <em>learning</em>
        </SheetHeader>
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
    <section className="absolute inset-0 [--col:min(42vw,calc(25vw+240px))]">
      <div
        className="absolute inset-0"
        style={{ background: "linear-gradient(90deg, rgb(6 6 7 / 0.95) 0%, rgb(6 6 7 / 0.8) calc(5vw + var(--col) * 0.72), transparent calc(5vw + var(--col) * 1.12))" }}
      />
      <div
        className="scroll-thin pointer-events-auto absolute top-[10.5vh] bottom-[5.6rem] left-[5vw] w-[var(--col)] overflow-y-auto pr-3"
        data-scroll
      >
        <RoomHeader n={5} bare size="text-[clamp(40px,min(5.4vw,8.4vh),112px)]">
          Still <em>learning</em>
        </RoomHeader>
        <Stats className="rise mt-[clamp(12px,2.4vh,32px)]" />
        <div className="rise-2 mt-[1.9vh] space-y-[1.3vh]">
          {EDUCATION.map((d, i) => (
            <School key={d.school} d={d} i={i} />
          ))}
        </div>
      </div>
      <Classes />
    </section>
  );
}
