"use client";

import { AnimatePresence } from "motion/react";
import Image from "next/image";
import { useState } from "react";
import {
  ACCENT,
  CONTACT,
  courseworkFor,
  type Degree,
  EDUCATION,
  EXPERIENCE,
  FAVORITES,
  IDENTITY,
  PERSONAL_BLURB,
  PROJECTS,
  SKILL_CLUSTERS,
  STATS,
} from "@/lib/data";
import { MEM_COLS, MEM_ROWS } from "@/lib/regions";
import { useApp } from "@/lib/store";
import { goToRegion } from "../useJourney";
import { Bullets, Card, Chip, Scrim, Section, Settle, Tag } from "./layout";
import { ProjectModal } from "./ProjectModal";

/* ================================================================== *
 * 0x00 · HOST — centred title over the die horizon
 * ================================================================== */

function HostSection() {
  return (
    <Section region="host">
      <Scrim from="top" height="72%" />
      <div className="relative flex h-full flex-col items-center justify-center px-4 pb-16 sm:justify-start sm:px-5 sm:pb-0 sm:pt-[15vh]">
        <Settle className="w-full max-w-3xl text-center">
          <div className="hud-label mb-5 text-[0.7rem] text-cyan sm:text-[0.5625rem]">
            ◆ DEVICE 0 · ONLINE
          </div>

          <h1 className="font-display text-[clamp(3.1rem,15vw,5.4rem)] font-bold leading-[0.9] tracking-[-0.035em] text-ink">
            <span className="block">{IDENTITY.first}</span>
            <span
              className="block"
              style={{
                color: "transparent",
                WebkitTextStroke: "1px rgba(232,241,248,0.42)",
              }}
            >
              {IDENTITY.last}
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-xl whitespace-pre-line text-[17.5px] leading-relaxed text-dim sm:text-[18px]">
            {IDENTITY.blurb}
          </p>
          <p className="mt-4 text-[17px] uppercase text-dim sm:text-[18px]">
            <span style={{ color: "#FF9900" }}>SDE @ AWS</span>
            {" · "}
            <span style={{ color: "#E84A27" }}>Masters CS @ UIUC</span>
          </p>
        </Settle>
      </div>

      <div className="absolute inset-x-0 bottom-12 flex flex-col items-center gap-2">
        <span className="hud-label text-[0.62rem] text-faint sm:text-[0.5625rem]">
          SCROLL TO TRAVERSE THE DIE
        </span>
        <span className="anim-drift hud-label text-cyan">▼</span>
      </div>
    </Section>
  );
}

/* ================================================================== *
 * 0x40 · L2 CACHE — education; the resident set along the bottom
 * ================================================================== */

/** A course, drawn as one cache line. */
function CourseChip({ name, grad }: { name: string; grad: boolean }) {
  return (
    <span
      className="border px-1.5 py-[2px] text-[9.5px] text-dim sm:px-2.5 sm:py-1 sm:text-[11px]"
      style={{
        borderColor: grad ? `${ACCENT.purple}44` : "#ffffff14",
        background: grad ? `${ACCENT.purple}0f` : "transparent",
      }}
    >
      {name}
      {grad && (
        <span
          className="ml-1.5 font-mono text-[9px] uppercase leading-none tracking-[0.14em] sm:ml-2 sm:text-[10px] sm:tracking-[0.16em]"
          style={{ color: ACCENT.purple }}
        >
          GRAD
        </span>
      )}
    </span>
  );
}

/**
 * Logos arrive both ways — transparent marks that need something behind them,
 * and full-bleed squares carrying their own colour. White suits both: it backs
 * the transparent ones and is covered outright by the opaque ones.
 */
const LOGO_BACKING = "#ffffff";

/** Share of the slot a mark is fitted to; see `logoScale` in the data. */
const logoBox = (scale?: number) => `${(scale ?? 1) * 100}%`;

/** Reserved square for a school mark; holds its space until one exists. */
function SchoolMark({ entry }: { entry: Degree }) {
  // `object-contain` fits the file's canvas, not the mark inside it, so a
  // tightly cropped logo lands far larger than one exported with margin.
  // This trims the box the mark is fitted to, per school.
  const box = logoBox(entry.logoScale);

  return (
    <div
      className="flex size-12 shrink-0 items-center justify-center overflow-hidden"
      style={{ background: LOGO_BACKING }}
    >
      {entry.logo ? (
        <Image
          src={entry.logo}
          alt=""
          width={48}
          height={48}
          className="max-w-none shrink-0 object-contain p-1"
          style={{ width: box, height: box }}
        />
      ) : (
        <span
          className="font-display text-lg font-semibold"
          style={{ color: `${entry.color}66` }}
        >
          {entry.school.charAt(0)}
        </span>
      )}
    </div>
  );
}

/** Labelled hairline; both degree cards head their coursework with one. */
function CourseRule() {
  return (
    <div className="mb-1.5 mt-2.5 flex items-center gap-2.5 sm:mb-2.5 sm:mt-4 sm:gap-3">
      <span className="hud-label shrink-0 text-faint">
        CACHE LINES — COURSEWORK
      </span>
      <span className="h-px flex-1 bg-white/8" />
    </div>
  );
}

function CacheSection() {
  // The masters is in flight, so it sits up top with the running counters;
  // the completed undergrad record — coursework and all — goes below.
  const [masters, undergrad] = EDUCATION;

  return (
    <Section region="cache">
      <Scrim from="top" height="50%" />
      <Scrim from="bottom" height="56%" />

      <div className="relative flex h-full flex-col justify-between px-4 pb-6 pt-14 sm:px-6 sm:pb-14 sm:pt-[5.4rem] lg:px-10 lg:pt-[7rem]">
        <Settle className="mx-auto w-full max-w-5xl">
          <Tag region="cache" align="center" note="EDUCATION" size="lg" />

          <div className="mt-3 grid gap-2 sm:mt-4 sm:gap-3 md:grid-cols-5">
            <Card accent={ACCENT.cyan} className="p-3 sm:p-4 md:col-span-3">
              <div className="flex items-start gap-2.5 sm:gap-3">
                <SchoolMark entry={masters} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
                    <span
                      className="font-display text-[15px] font-semibold leading-tight sm:text-[18px]"
                      style={{ color: masters.color }}
                    >
                      {masters.school}
                    </span>
                    <span className="shrink-0 font-mono text-[10.5px] uppercase leading-none tracking-[0.14em] text-faint sm:text-[11.5px] sm:tracking-[0.16em]">
                      {masters.span}
                    </span>
                  </div>
                  <div className="mt-1.5 text-[11.5px] text-dim sm:text-[12.5px]">
                    {masters.degree}
                  </div>
                </div>
              </div>

              <CourseRule />
              <div className="flex flex-wrap gap-1 sm:gap-1.5">
                {courseworkFor(masters.short).map((c) => (
                  <CourseChip key={c.name} name={c.name} grad={c.grad} />
                ))}
              </div>
            </Card>

            <Card
              accent={ACCENT.cyan}
              className="grid grid-cols-2 gap-px bg-white/8 md:col-span-2"
            >
              {STATS.map((s) => (
                <div
                  key={s.label}
                  className="bg-void/90 px-2.5 py-2 sm:px-3 sm:py-3"
                >
                  <div className="font-display text-[15px] font-semibold tabular text-ink sm:text-lg">
                    {s.value}
                    <span className="ml-0.5 text-xs text-cyan">{s.unit}</span>
                  </div>
                  {/* Wider cells since the 2x2, so the caption can carry more
                      weight than the 9px hud-label used elsewhere. */}
                  <div className="mt-1 font-mono text-[0.58rem] uppercase leading-none tracking-[0.1em] text-faint sm:mt-1.5 sm:text-[0.7rem] sm:tracking-[0.15em]">
                    {s.label}
                  </div>
                </div>
              ))}
            </Card>
          </div>
        </Settle>

        <Settle className="thin-scroll mx-auto max-h-[52svh] w-full max-w-5xl overflow-y-auto overscroll-contain lg:max-h-none lg:overflow-visible">
          <Card accent={ACCENT.cyan} className="p-3 sm:p-4 lg:p-5">
            <div className="flex items-start gap-2.5 sm:gap-3">
              <SchoolMark entry={undergrad} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                    <span
                      className="font-display text-[15px] font-semibold leading-tight sm:text-[18px]"
                      style={{ color: undergrad.color }}
                    >
                      {undergrad.school}
                    </span>
                    <span className="text-[11.5px] text-dim sm:text-[12.5px]">
                      {undergrad.degree}
                    </span>
                  </div>
                  <span className="shrink-0 font-mono text-[10.5px] uppercase leading-none tracking-[0.14em] text-faint sm:text-[11.5px] sm:tracking-[0.16em]">
                    {undergrad.span}
                  </span>
                </div>

                <div className="mt-2 flex flex-wrap gap-1 sm:mt-3 sm:gap-1.5">
                  {undergrad.honors.map((h) => (
                    <Chip key={h} color={ACCENT.green}>
                      {h}
                    </Chip>
                  ))}
                </div>
              </div>
            </div>

            {/* coursework reads as the cache lines this degree left resident */}
            <CourseRule />
            <div className="flex flex-wrap gap-1 sm:gap-1.5">
              {courseworkFor(undergrad.short).map((c) => (
                <CourseChip key={c.name} name={c.name} grad={c.grad} />
              ))}
            </div>
          </Card>
        </Settle>
      </div>
    </Section>
  );
}

/* ================================================================== *
 * 0x20 · WARP SCHEDULER — card upper-left, issue pipeline along the base
 * ================================================================== */

/**
 * Sideways feather for the bullet backing. The panel is extended well past
 * the list on the inboard side so this ramp runs out over open die rather
 * than behind the text, where it only thinned the backing under the first
 * few characters of every line.
 */
const MASK_X =
  "linear-gradient(to right, transparent 0%, #000 22%, #000 88%, transparent 100%)";

function KernelsSection() {
  const focus = useApp((s) => s.focus);
  const job = EXPERIENCE[focus];
  const color = ACCENT[job.accent];

  return (
    <Section region="kernels">
      <Scrim from="bottom" height="42%" />

      {/* Identity on the left, what you did on the right. Both live in the
          upper band so the lanes stay readable underneath. */}
      <Settle
        className="absolute inset-x-2 bottom-4 max-lg:hud-panel max-lg:max-h-[69svh]
                   max-lg:overflow-y-auto max-lg:overscroll-contain max-lg:p-3.5
                   thin-scroll lg:inset-x-10 lg:bottom-auto lg:top-[5.5rem]
                   lg:grid lg:grid-cols-12 lg:gap-10"
      >
        <div className="lg:col-span-5 xl:col-span-4">
          {/* Reserved for the org mark; holds its space until one exists. */}
          <div
            className="flex size-11 items-center justify-center overflow-hidden sm:size-16"
            style={{ background: LOGO_BACKING }}
          >
            {job.logo ? (
              // No inset: several of these marks are full-bleed squares with
              // their own background baked in, and padding left a rim of the
              // slot showing around them. `logoScale` insets the ones that
              // are cropped tight to their artwork instead.
              <Image
                src={job.logo}
                alt=""
                width={64}
                height={64}
                className="max-w-none shrink-0 object-contain"
                style={{
                  width: logoBox(job.logoScale),
                  height: logoBox(job.logoScale),
                }}
              />
            ) : (
              <span
                className="font-display text-xl font-semibold"
                style={{ color: `${color}66` }}
              >
                {job.org.charAt(0)}
              </span>
            )}
          </div>

          <div
            className="mt-2.5 font-display text-[clamp(1.35rem,5.4vw,2.75rem)] font-semibold leading-[1.05] tracking-tight sm:mt-4"
            style={{ color }}
          >
            {job.org}
          </div>
          <div className="mt-1.5 text-[13.5px] leading-snug text-ink sm:mt-2 sm:text-[16px]">
            {job.role}
          </div>

          <div className="mt-2.5 font-mono text-[11px] uppercase tracking-[0.12em] text-dim sm:mt-4 sm:text-[13px] sm:tracking-[0.14em]">
            {job.start} → {job.end}
          </div>

          {(job.team || job.note) && (
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              {job.team && <Chip color={color}>{job.team}</Chip>}
              {job.note && <Chip>{job.note}</Chip>}
            </div>
          )}
        </div>

        {/* Pushed to the right edge and narrowed — long lines were running
            most of the width and were hard to track back to. */}
        <div
          className="relative max-lg:mt-5 lg:col-start-7 lg:col-span-6 lg:ml-auto
                     lg:max-w-[29rem] xl:col-start-8 xl:col-span-5"
        >
          {/* Local backing: the list runs down over the lit lanes, and a
              full-width scrim tall enough to cover it would wash them out. */}
          <div
            aria-hidden
            className="pointer-events-none absolute -right-7 left-[-9rem] -top-8 bottom-[-5rem] hidden lg:block"
            style={{
              // Held near-solid the whole way down the list, fading only in
              // the gap below it — an earlier falloff left the last bullet
              // sitting on a lit lane at about 40% backing.
              background:
                "linear-gradient(to bottom, rgba(4,6,11,0.92) 0%, rgba(4,6,11,0.9) 85%, transparent 100%)",
              // The vertical falloff left hard vertical edges where the panel
              // met the open die. Masking sideways as well feathers both: a
              // long ramp on the inboard side where the lanes show through,
              // a short one at the screen edge.
              maskImage: MASK_X,
              WebkitMaskImage: MASK_X,
            }}
          />
          <div className="relative">
            <Tag region="kernels" note="EXPERIENCE" size="lg" />
            <div className="mb-2.5 mt-2.5 h-px w-full bg-white/10 sm:mb-4 sm:mt-4" />
            <Bullets items={job.bullets} color={color} size="lg" />
          </div>
        </div>
      </Settle>

      {/* the issue queue: every role, in flight order */}
      <div className="absolute inset-x-0 bottom-12 hidden px-6 lg:block lg:px-10">
        <div className="hud-label mb-3 text-faint">ISSUE QUEUE — 7 WARPS</div>
        <div className="relative flex items-end gap-1.5">
          <div className="absolute inset-x-0 bottom-0 h-px bg-white/10" />
          {EXPERIENCE.map((j, i) => {
            const on = i === focus;
            const c = ACCENT[j.accent];
            return (
              <button
                key={j.id}
                type="button"
                onClick={() => goToRegion("kernels", i)}
                className="pointer-events-auto relative flex-1 cursor-pointer border-b-2 pb-2 pt-3 text-left transition-all duration-500"
                style={{
                  borderColor: on ? c : "#ffffff1a",
                  background: on
                    ? `linear-gradient(to top, ${c}1f, transparent)`
                    : undefined,
                }}
              >
                <div
                  className="hud-label truncate transition-colors duration-500"
                  style={{ color: on ? c : "#4a5b70" }}
                >
                  {j.short}
                </div>
                <div className="hud-label mt-1 truncate text-faint">
                  {j.active ? "PRESENT" : j.start}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </Section>
  );
}

/* ================================================================== *
 * 0x10 · HBM ARRAY — read from overhead; the plates carry their own
 * labels, so the overlay is only a header and a row read-out.
 * ================================================================== */

function MemorySection() {
  const focus = useApp((s) => s.focus);
  const rows = MEM_ROWS;
  const first = focus * MEM_COLS;
  const row = PROJECTS.slice(first, first + MEM_COLS);

  return (
    <Section region="memory">
      <Scrim from="top" height="26%" />

      <div className="absolute inset-x-6 top-[5.5rem] flex items-start justify-between gap-6 lg:inset-x-10">
        <div>
          <Tag region="memory" note="PROJECTS" size="xl" />
        </div>

        <Settle className="hidden text-right sm:block">
          <div className="hud-label text-faint">
            ROW {String(focus + 1).padStart(2, "0")} /{" "}
            {String(rows).padStart(2, "0")}
          </div>
          <div className="mt-2 flex justify-end gap-1">
            {Array.from({ length: rows }).map((_, r) => (
              <span
                key={r}
                className="block transition-all duration-500"
                style={{
                  width: r === focus ? 26 : 12,
                  height: 2,
                  background: r === focus ? ACCENT.purple : "#33465c",
                  boxShadow:
                    r === focus ? `0 0 8px ${ACCENT.purple}` : undefined,
                }}
              />
            ))}
          </div>
          <div className="hud-label mt-3 text-faint">
            {PROJECTS.length} BANKS RESIDENT
          </div>
        </Settle>
      </div>

      {/* Which banks are under the camera right now, and how to open one. */}
      <div className="absolute inset-x-0 bottom-10 flex flex-col items-center gap-2.5 px-6">
        <Settle className="flex flex-wrap justify-center gap-1.5 [@media(max-aspect-ratio:21/20)]:hidden">
          {row.map((proj) => (
            <span
              key={proj.id}
              className="border px-2.5 py-1 text-[10px] tracking-wide"
              style={{
                borderColor: `${ACCENT[proj.accent]}55`,
                background: `${ACCENT[proj.accent]}12`,
                color: ACCENT[proj.accent],
              }}
            >
              {proj.bank}
            </span>
          ))}
        </Settle>
        <span className="hud-label text-faint text-[10px] sm:text-lg">
          CLICK A BANK TO READ IT
        </span>
      </div>
    </Section>
  );
}

/* ================================================================== *
 * 0x30 · SM ARRAY — a 3x2 overlay sitting directly on the cluster grid
 * ================================================================== */

function SMSection() {
  // Hover drives this section, not scroll: the pointer picks a cluster and the
  // camera turns to it. Click and keyboard focus do the same thing, so touch
  // and tab users get there too.
  const focus = useApp((s) => s.smHover);
  const setSmHover = useApp((s) => s.setSmHover);

  return (
    <Section region="sm">
      <div className="absolute left-6 top-[5.5rem] lg:left-10">
        <Tag region="sm" note="SKILLS" size="xl" />
      </div>

      {/* The grid maps one-to-one onto the physical clusters below it. */}
      <div
        className="absolute inset-x-3 bottom-16 top-[7.5rem] mx-auto grid w-auto
                      grid-cols-2 grid-rows-3 gap-2 lg:inset-x-0 lg:bottom-20
                      lg:top-[9rem] lg:w-[min(64rem,92vw)] lg:grid-cols-3
                      lg:grid-rows-2 lg:gap-3"
      >
        {SKILL_CLUSTERS.map((c, i) => {
          const on = i === focus;
          const color = ACCENT[c.accent];
          return (
            <button
              key={c.id}
              type="button"
              onPointerEnter={() => setSmHover(i)}
              onFocus={() => setSmHover(i)}
              onClick={() => setSmHover(i)}
              className="pointer-events-auto relative cursor-pointer overflow-hidden border p-2.5 text-left transition-all duration-150 sm:p-3"
              style={{
                borderColor: on ? `${color}aa` : `${color}33`,
                background: on
                  ? "linear-gradient(150deg, rgba(8,12,20,0.94), rgba(4,6,11,0.9))"
                  : "rgba(4,6,11,0.42)",
                backdropFilter: on ? "blur(14px)" : undefined,
                boxShadow: on ? `0 0 40px -12px ${color}` : undefined,
              }}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span
                  className="font-mono text-[10px] uppercase leading-none tracking-[0.14em] transition-colors duration-150 sm:text-[11.5px] sm:tracking-[0.18em]"
                  style={{ color }}
                >
                  {c.label}
                </span>
                <span className="hidden font-mono text-[9.5px] uppercase leading-none tracking-[0.18em] text-dim sm:inline">
                  {c.sublabel}
                </span>
              </div>

              {/* Swapped outright, no transition: hover feedback has to land
                  on the same frame as the pointer. This used to sit in an
                  AnimatePresence with mode="wait", which serialised the two
                  fades and cost roughly half a second before the skills
                  appeared. */}
              {on ? (
                <div
                  className="mt-2 flex flex-wrap gap-1 sm:mt-3 sm:gap-1.5"
                  style={{ opacity: "var(--settle, 1)" }}
                >
                  {c.skills.map((s) => (
                    <span
                      key={s}
                      className="border border-white/15 bg-white/[0.06] px-1.5 py-[2px] text-[10px] leading-tight text-ink sm:px-2.5 sm:py-1 sm:text-[13px]"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              ) : (
                <div className="mt-2 font-mono text-[9.5px] uppercase leading-none tracking-[0.14em] text-dim sm:mt-2.5 sm:text-[11px] sm:tracking-[0.18em]">
                  {c.skills.length} CORES
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Hover drives this section, so say so — the same note the memory
          array carries about clicking a bank. */}
      <div className="absolute inset-x-0 bottom-6 flex justify-center px-6 lg:bottom-10">
        <span className="hud-label text-faint text-[10px] sm:text-lg">
          HOVER A CLUSTER TO SEE SPECIFIC SKILLS
        </span>
      </div>
    </Section>
  );
}

/* ================================================================== *
 * 0x50 · REGISTER FILE — copy on top, four registers across the base
 * ================================================================== */

function RegistersSection() {
  return (
    <Section region="registers">
      <Scrim from="top" height="52%" />
      <Scrim from="bottom" height="40%" />

      <div className="relative flex h-full flex-col justify-between px-4 pb-8 pt-16 sm:px-6 sm:pb-14 sm:pt-20 lg:px-10">
        <Settle className="mx-auto max-w-3xl text-center">
          {/* The tag carries the section name here, as it does in Education —
              no separate heading above the copy. */}
          <Tag region="registers" align="center" note="OFF-CLOCK" size="xl" />
          <div className="mt-4 flex flex-col gap-3 sm:mt-6 sm:gap-4">
            {PERSONAL_BLURB.map((p, i) => (
              <p
                key={i}
                className="text-[14.5px] leading-relaxed text-dim sm:text-[18px]"
              >
                {p}
              </p>
            ))}
          </div>
        </Settle>

        <Settle className="mx-auto grid w-full max-w-6xl grid-cols-2 gap-2.5 sm:gap-3.5 md:grid-cols-4">
          {FAVORITES.map((f) => {
            const color = ACCENT[f.accent];
            return (
              // Taller boxes with the value sitting at the base, so the extra
              // height reads as deliberate rather than as slack under the text.
              <Card
                key={f.reg}
                accent={color}
                className="flex min-h-[7.5rem] flex-col justify-between p-3.5 sm:min-h-[10rem] sm:p-6"
              >
                <div className="flex items-center justify-between">
                  <span
                    className="font-mono text-[10.5px] uppercase leading-none tracking-[0.14em] tabular sm:text-[12px] sm:tracking-[0.16em]"
                    style={{ color }}
                  >
                    {f.reg}
                  </span>
                  <span
                    className="size-2"
                    style={{
                      background: color,
                      boxShadow: `0 0 10px ${color}`,
                    }}
                  />
                </div>
                <div>
                  <div className="font-mono text-[9.5px] uppercase leading-none tracking-[0.14em] text-dim sm:text-[11px] sm:tracking-[0.16em]">
                    {f.label}
                  </div>
                  <div className="mt-1.5 font-display text-[15px] font-medium leading-snug text-ink sm:mt-2 sm:text-[19px]">
                    {f.value}
                  </div>
                </div>
              </Card>
            );
          })}
        </Settle>
      </div>
    </Section>
  );
}

/* ================================================================== *
 * 0x60 · HOST INTERFACE — centred, wide, the end of the line
 * ================================================================== */

const ICON = {
  width: 18,
  height: 18,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

function CopyIcon() {
  return (
    <svg {...ICON} strokeWidth={1.8} aria-hidden>
      <rect x="9" y="9" width="11" height="11" rx="1.5" />
      <path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg {...ICON} strokeWidth={2.4} aria-hidden>
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

function ExternalIcon() {
  return (
    <svg {...ICON} strokeWidth={1.8} aria-hidden>
      <path d="M15 3h6v6" />
      <path d="M10 14 21 3" />
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    </svg>
  );
}

/**
 * Copy, with a fallback.
 *
 * The async clipboard API is refused outright in some embeddings even over a
 * secure context. Swallowing that silently was survivable when the control
 * said "COPY"; with an icon-only button a dead click is indistinguishable
 * from a broken one, so fall back to the legacy path and report success so
 * the tick only ever appears when something was really copied.
 */
async function writeClipboard(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;top:0;left:0;opacity:0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

function IoSection() {
  const [copied, setCopied] = useState<string | null>(null);

  const copy = async (label: string, value: string) => {
    if (!(await writeClipboard(value))) return;
    setCopied(label);
    setTimeout(() => setCopied((c) => (c === label ? null : c)), 1600);
  };

  return (
    <Section region="io">
      <Scrim from="top" height="78%" />

      <div className="relative flex h-full items-center justify-center px-6">
        <Settle className="w-full max-w-3xl">
          <div className="text-center">
            <Tag region="io" align="center" note="CONTACT" size="xl" />
            <h2 className="mt-3 font-display text-[clamp(2rem,5vw,3.4rem)] font-bold tracking-tight text-ink">
              Jump off-chip
            </h2>
            <p className="mx-auto mt-3 max-w-sm text-[13px] leading-relaxed text-dim">
              Four lanes out to the host. Happy to talk GPUs, ML systems,
              hobbies, or what&apos;s next.
            </p>
          </div>

          <div className="mt-8 flex flex-col gap-px border border-white/10 bg-white/8">
            {CONTACT.map((c) => {
              const color = ACCENT[c.accent];
              const done = copied === c.label;
              // The whole finger is the target — the value is plain text, and
              // the trailing glyph only advertises what the row will do.
              const row =
                "group pointer-events-auto flex w-full cursor-pointer flex-wrap items-center gap-x-4 gap-y-2 bg-void/92 px-4 py-3.5 text-left transition-colors hover:bg-[#131a27]/92";
              const body = (
                <>
                  <span className="hud-label w-14 shrink-0 text-faint">
                    {c.lane}
                  </span>
                  <span className="hud-label w-16 shrink-0" style={{ color }}>
                    {c.label}
                  </span>
                  <span className="min-w-0 flex-1 truncate font-display text-[15px] text-ink sm:text-[17px]">
                    {c.value}
                  </span>
                  <span
                    className="shrink-0 p-1 text-faint transition-colors group-hover:text-ink"
                    style={done ? { color } : undefined}
                  >
                    {c.copyable ? (
                      done ? (
                        <CheckIcon />
                      ) : (
                        <CopyIcon />
                      )
                    ) : (
                      <ExternalIcon />
                    )}
                  </span>
                </>
              );

              return c.copyable ? (
                <button
                  key={c.label}
                  type="button"
                  onClick={() => copy(c.label, c.value)}
                  title={done ? "Copied" : `Copy ${c.value}`}
                  aria-label={done ? `${c.label} copied` : `Copy ${c.label}`}
                  className={row}
                >
                  {body}
                </button>
              ) : (
                <a
                  key={c.label}
                  href={c.href}
                  target="_blank"
                  rel="noreferrer noopener"
                  title={`Open ${c.value}`}
                  aria-label={`Open ${c.label} in a new tab`}
                  className={row}
                >
                  {body}
                </a>
              );
            })}
          </div>
        </Settle>
      </div>
    </Section>
  );
}

/* ================================================================== */

export function Panels() {
  const region = useApp((s) => s.region);

  return (
    <>
      <AnimatePresence mode="wait">
        {region === "host" && <HostSection key="host" />}
        {region === "cache" && <CacheSection key="cache" />}
        {region === "kernels" && <KernelsSection key="kernels" />}
        {region === "memory" && <MemorySection key="memory" />}
        {region === "sm" && <SMSection key="sm" />}
        {region === "registers" && <RegistersSection key="registers" />}
        {region === "io" && <IoSection key="io" />}
      </AnimatePresence>

      <ProjectModal />
    </>
  );
}
