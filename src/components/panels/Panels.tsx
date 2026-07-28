"use client";

import { AnimatePresence } from "motion/react";
import { useState } from "react";
import {
  ACCENT,
  CONTACT,
  courseworkFor,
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
      <div className="relative flex h-full flex-col items-center px-5 pt-[15vh]">
        <Settle className="w-full max-w-3xl text-center">
          <div className="hud-label mb-5 text-cyan">◆ DEVICE 0 · ONLINE</div>

          <h1 className="font-display text-[clamp(2.2rem,7vw,5.4rem)] font-bold leading-[0.9] tracking-[-0.035em] text-ink">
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

          <p className="mx-auto max-w-xl mt-6 whitespace-pre-line text-[16px] leading-relaxed text-dim sm:text-[18px]">
            {IDENTITY.blurb}
          </p>
          <p className="mt-4 text-dim sm:text-[18px] uppercase">
            <span style={{ color: "#FF9900" }}>SDE @ AWS</span>
            {" · "}
            <span style={{ color: "#E84A27" }}>Masters CS @ UIUC</span>
          </p>
        </Settle>
      </div>

      <div className="absolute inset-x-0 bottom-12 flex flex-col items-center gap-2">
        <span className="hud-label text-faint">SCROLL TO TRAVERSE THE DIE</span>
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
      className="border px-2.5 py-1 text-[11px] text-dim"
      style={{
        borderColor: grad ? `${ACCENT.purple}44` : "#ffffff14",
        background: grad ? `${ACCENT.purple}0f` : "transparent",
      }}
    >
      {name}
      {grad && (
        <span
          className="ml-2 font-mono text-[10px] uppercase leading-none tracking-[0.16em]"
          style={{ color: ACCENT.purple }}
        >
          GRAD
        </span>
      )}
    </span>
  );
}

/** Labelled hairline; both degree cards head their coursework with one. */
function CourseRule() {
  return (
    <div className="mb-2.5 mt-4 flex items-center gap-3">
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

      <div className="relative flex h-full flex-col justify-between px-6 pb-14 pt-[5.4rem] lg:px-10 lg:pt-[7rem]">
        <Settle className="mx-auto w-full max-w-5xl">
          <Tag region="cache" align="center" note="RESIDENT SET" size="lg" />

          <div className="mt-4 grid gap-3 md:grid-cols-5">
            <Card accent={ACCENT.cyan} className="p-4 md:col-span-3">
              <div className="flex items-baseline justify-between gap-3">
                <span
                  className="font-display text-[18px] font-semibold leading-tight"
                  style={{ color: masters.color }}
                >
                  {masters.school}
                </span>
                <span className="shrink-0 font-mono text-[11.5px] uppercase leading-none tracking-[0.16em] text-faint">
                  {masters.span}
                </span>
              </div>
              <div className="mt-1.5 text-[12.5px] text-dim">
                {masters.degree}
              </div>

              <CourseRule />
              <div className="flex flex-wrap gap-1.5">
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
                <div key={s.label} className="bg-void/90 px-3 py-3">
                  <div className="font-display text-lg font-semibold tabular text-ink">
                    {s.value}
                    <span className="ml-0.5 text-xs text-cyan">{s.unit}</span>
                  </div>
                  {/* Wider cells since the 2x2, so the caption can carry more
                      weight than the 9px hud-label used elsewhere. */}
                  <div className="mt-1.5 font-mono text-[0.7rem] uppercase leading-none tracking-[0.15em] text-faint">
                    {s.label}
                  </div>
                </div>
              ))}
            </Card>
          </div>
        </Settle>

        <Settle className="thin-scroll mx-auto max-h-[46svh] w-full max-w-5xl overflow-y-auto overscroll-contain lg:max-h-none lg:overflow-visible">
          <Card accent={ACCENT.cyan} className="p-4 lg:p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1.5">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span
                  className="font-display text-[18px] font-semibold leading-tight"
                  style={{ color: undergrad.color }}
                >
                  {undergrad.school}
                </span>
                <span className="text-[12.5px] text-dim">
                  {undergrad.degree}
                </span>
              </div>
              <span className="shrink-0 font-mono text-[11.5px] uppercase leading-none tracking-[0.16em] text-faint">
                {undergrad.span}
              </span>
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {undergrad.honors.map((h) => (
                <Chip key={h} color={ACCENT.green}>
                  {h}
                </Chip>
              ))}
            </div>

            {/* coursework reads as the cache lines this degree left resident */}
            <CourseRule />
            <div className="flex flex-wrap gap-1.5">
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

function KernelsSection() {
  const focus = useApp((s) => s.focus);
  const job = EXPERIENCE[focus];
  const color = ACCENT[job.accent];

  return (
    <Section region="kernels">
      <Scrim from="bottom" height="42%" />

      <Settle
        className="absolute inset-x-3 bottom-6 max-lg:hud-panel max-lg:max-h-[52svh]
                   max-lg:overflow-y-auto max-lg:overscroll-contain max-lg:p-4
                   thin-scroll lg:inset-x-auto lg:bottom-auto lg:left-10
                   lg:top-[5.5rem] lg:w-[min(28rem,42vw)]"
      >
        <Tag region="kernels" />
        <div
          className="mt-3 font-display text-[clamp(1.5rem,2.6vw,2.25rem)] font-semibold leading-tight tracking-tight"
          style={{ color }}
        >
          {job.org}
        </div>
        <div className="mt-1.5 text-[13.5px] text-ink">{job.role}</div>

        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <Chip color={color}>
            {job.start} → {job.end}
          </Chip>
          {job.team && <Chip>{job.team}</Chip>}
        </div>
        {job.note && (
          <div className="mt-2 text-[11.5px] text-faint">{job.note}</div>
        )}

        <div className="mt-5 h-px w-full bg-white/10" />
        <Bullets items={job.bullets} color={color} className="mt-4" />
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
                  {j.active ? "RUNNING" : j.end}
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
          <Tag region="memory" />
          <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-ink lg:text-3xl">
            Projects
          </h2>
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
                  boxShadow: r === focus ? `0 0 8px ${ACCENT.purple}` : undefined,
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
        <Settle className="flex flex-wrap justify-center gap-1.5">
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
        <span className="hud-label text-faint">
          CLICK A BANK TO READ IT · SCROLL FOR THE NEXT ROW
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
        <Tag region="sm" />
        <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-ink">
          SM Array
        </h2>
      </div>

      {/* The grid maps one-to-one onto the physical clusters below it. */}
      <div className="absolute inset-x-3 bottom-6 top-[7.5rem] mx-auto grid w-auto
                      grid-cols-2 grid-rows-3 gap-2 lg:inset-x-0 lg:bottom-12
                      lg:top-[9rem] lg:w-[min(64rem,92vw)] lg:grid-cols-3
                      lg:grid-rows-2 lg:gap-3">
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
              className="pointer-events-auto relative cursor-pointer border p-3 text-left transition-all duration-150"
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
                  className="font-mono text-[11.5px] uppercase leading-none tracking-[0.18em] transition-colors duration-150"
                  style={{ color }}
                >
                  {c.label}
                </span>
                <span className="font-mono text-[9.5px] uppercase leading-none tracking-[0.18em] text-dim">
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
                  className="mt-3 flex flex-wrap gap-1.5"
                  style={{ opacity: "var(--settle, 1)" }}
                >
                  {c.skills.map((s) => (
                    <span
                      key={s}
                      className="border border-white/15 bg-white/[0.06] px-2.5 py-1 text-[13px] text-ink"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              ) : (
                <div className="mt-2.5 font-mono text-[11px] uppercase leading-none tracking-[0.18em] text-dim">
                  {c.skills.length} CORES
                </div>
              )}
            </button>
          );
        })}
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

      <div className="relative flex h-full flex-col justify-between px-6 pb-14 pt-20 lg:px-10">
        <Settle className="mx-auto max-w-2xl text-center">
          <Tag region="registers" align="center" />
          <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink lg:text-4xl">
            Off-clock
          </h2>
          <div className="mt-4 flex flex-col gap-3">
            {PERSONAL_BLURB.map((p, i) => (
              <p key={i} className="text-[13px] leading-relaxed text-dim">
                {p}
              </p>
            ))}
          </div>
        </Settle>

        <Settle className="mx-auto grid w-full max-w-5xl grid-cols-2 gap-2 sm:gap-3 md:grid-cols-4">
          {FAVORITES.map((f) => {
            const color = ACCENT[f.accent];
            return (
              <Card key={f.reg} accent={color} className="p-4">
                <div className="flex items-center justify-between">
                  <span className="hud-label tabular" style={{ color }}>
                    {f.reg}
                  </span>
                  <span
                    className="size-1.5"
                    style={{ background: color, boxShadow: `0 0 8px ${color}` }}
                  />
                </div>
                <div className="hud-label mt-3 text-faint">{f.label}</div>
                <div className="mt-1.5 font-display text-[15px] font-medium leading-snug text-ink">
                  {f.value}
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

function IoSection() {
  const [copied, setCopied] = useState<string | null>(null);

  const copy = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(label);
      setTimeout(() => setCopied((c) => (c === label ? null : c)), 1600);
    } catch {
      /* clipboard unavailable — the link still works */
    }
  };

  return (
    <Section region="io">
      <Scrim from="top" height="78%" />

      <div className="relative flex h-full items-center justify-center px-6">
        <Settle className="w-full max-w-3xl">
          <div className="text-center">
            <Tag region="io" align="center" />
            <h2 className="mt-3 font-display text-[clamp(2rem,5vw,3.4rem)] font-bold tracking-tight text-ink">
              Open a link
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-[13px] leading-relaxed text-dim">
              Four lanes out to the host. Open to GPU/ML systems work, research
              collaborations, and anything that needs kernels made faster.
            </p>
          </div>

          <div className="mt-8 flex flex-col gap-px border border-white/10 bg-white/8">
            {CONTACT.map((c) => {
              const color = ACCENT[c.accent];
              return (
                <div
                  key={c.label}
                  className="flex flex-wrap items-center gap-x-4 gap-y-2 bg-void/92 px-4 py-3.5"
                >
                  <span
                    className="hud-label w-16 shrink-0"
                    style={{ color }}
                  >
                    {c.label}
                  </span>
                  <a
                    href={c.href}
                    target={c.href.startsWith("http") ? "_blank" : undefined}
                    rel="noreferrer noopener"
                    className="pointer-events-auto min-w-0 flex-1 truncate font-display text-[15px] text-ink underline-offset-4 transition-colors hover:underline sm:text-[17px]"
                    style={{ textDecorationColor: color }}
                  >
                    {c.value}
                  </a>
                  <span className="hud-label hidden shrink-0 text-faint sm:inline">
                    {c.lane}
                  </span>
                  {c.copyable && (
                    <button
                      type="button"
                      onClick={() => copy(c.label, c.value)}
                      className="pointer-events-auto shrink-0 cursor-pointer border border-white/12 px-2.5 py-1 transition-colors hover:bg-white/[0.06]"
                    >
                      <span className="hud-label text-faint">
                        {copied === c.label ? "COPIED" : "COPY"}
                      </span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-6 text-center text-[11px] leading-relaxed text-faint">
            {IDENTITY.name} · {IDENTITY.headline}
            <br />
            Built with Next.js, React Three Fiber and Tailwind CSS.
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
