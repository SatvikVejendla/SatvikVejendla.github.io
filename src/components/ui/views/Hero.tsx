"use client";

import { useEffect, useRef } from "react";
import { screen } from "@/lib/anchors";
import { EDUCATION, EXPERIENCE, IDENTITY, PROJECTS, SKILL_CLUSTERS } from "@/lib/data";
import { goToId } from "@/lib/nav";
import { useApp } from "@/lib/store";
import { VIEW_INDEX, type ViewId } from "@/lib/views";
import { ArrowRight } from "./../icons";
import { useNarrow } from "./shared";

type Callout = {
  g: Exclude<ViewId, "index">;
  title: string;
  sub: string;
  /** Where the label sits relative to its anchor, in px. */
  dx: number;
  dy: number;
};

const CALLOUTS: Callout[] = [
  { g: "work", title: "Work", sub: `Warp scheduler · ${EXPERIENCE.length} roles`, dx: -110, dy: -150 },
  { g: "skills", title: "Skills", sub: `GPC array · ${SKILL_CLUSTERS.length} clusters`, dx: 40, dy: -190 },
  { g: "contact", title: "Contact", sub: "Host interface · PCIe", dx: 60, dy: -150 },
  { g: "projects", title: "Projects", sub: `HBM3e · ${PROJECTS.length} banks`, dx: 30, dy: 120 },
  { g: "education", title: "Education", sub: `L2 cache · ${EDUCATION.length} slices`, dx: -150, dy: 120 },
  { g: "life", title: "Life", sub: "Register file · off-clock", dx: -60, dy: 150 },
];

/** Block-id prefix for each room, so hovering the die lights its callout. */
const PREFIX: Record<Callout["g"], string> = {
  work: "sched",
  projects: "hbm",
  skills: "gpc",
  education: "l2",
  life: "reg",
  contact: "io",
};

/** Labels pinned to the die, product-diagram style, with leader lines. */
function Callouts() {
  const labels = useRef<Record<string, HTMLButtonElement | null>>({});
  const lines = useRef<Record<string, SVGLineElement | null>>({});
  const dots = useRef<Record<string, SVGCircleElement | null>>({});
  const hover = useApp((s) => s.hover);

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      for (const c of CALLOUTS) {
        const a = screen[`g-${c.g}`];
        const l = labels.current[c.g];
        const ln = lines.current[c.g];
        const d = dots.current[c.g];
        if (!a || !l || !ln || !d) continue;
        // Keep every label on screen, whatever the viewport does to the die.
        const w = l.offsetWidth;
        const left = c.dx < 0;
        const x = left
          ? Math.max(w + 16, a.x + c.dx)
          : Math.min(innerWidth - w - 16, a.x + c.dx);
        const y = Math.min(innerHeight - 120, Math.max(90, a.y + c.dy));
        l.style.transform = `translate3d(${x}px, ${y}px, 0) translate(${left ? "-100%" : "0"}, -50%)`;
        ln.setAttribute("x1", String(a.x));
        ln.setAttribute("y1", String(a.y));
        ln.setAttribute("x2", String(x));
        ln.setAttribute("y2", String(y));
        d.setAttribute("cx", String(a.x));
        d.setAttribute("cy", String(a.y));
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const set = useApp.getState().set;

  return (
    <div className="absolute inset-0 hidden md:block">
      <svg className="absolute inset-0 size-full overflow-visible">
        {CALLOUTS.map((c) => {
          const on = hover === `group:${c.g}` || !!hover?.startsWith(`${PREFIX[c.g]}-`);
          return (
            <g key={c.g} className="transition-opacity duration-300" style={{ opacity: on ? 1 : 0.55 }}>
              <line
                ref={(el) => {
                  lines.current[c.g] = el;
                }}
                stroke={on ? "#ff7a3d" : "rgba(255,255,255,0.35)"}
                strokeWidth={1}
                strokeDasharray={on ? "0" : "2 3"}
              />
              <circle
                ref={(el) => {
                  dots.current[c.g] = el;
                }}
                r={on ? 4 : 2.5}
                fill={on ? "#ff5a1f" : "#fff"}
              />
            </g>
          );
        })}
      </svg>
      {CALLOUTS.map((c) => {
        const on = hover === `group:${c.g}`;
        return (
          <button
            key={c.g}
            ref={(el) => {
              labels.current[c.g] = el;
            }}
            onPointerEnter={() => set({ hover: `group:${c.g}` })}
            onPointerLeave={() => set({ hover: null })}
            onClick={() => goToId(c.g)}
            className={`pointer-events-auto absolute top-0 left-0 flex items-center gap-3 rounded-full py-1.5 pr-4 pl-1.5 text-left transition-[background,border-color] duration-300 ${on ? "border border-ember/50 bg-[#1a0f0a]/80" : "glass-soft"}`}
          >
            <span
              className={`grid size-7 place-items-center rounded-full font-mono text-[10px] ${on ? "bg-ember text-black" : "bg-white/[0.06] text-ink-2"}`}
            >
              {String(VIEW_INDEX[c.g] + 1).padStart(2, "0")}
            </span>
            <span className="leading-tight">
              <span className="block text-[13px] font-medium text-ink">{c.title}</span>
              <span className="block font-mono text-[10px] tracking-wide text-ink-3">{c.sub}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function Hero() {
  const narrow = useNarrow();
  const now = EXPERIENCE.find((j) => j.active);
  const school = EDUCATION[0];
  const facts = [
    { k: "Now", v: now ? `SDE, ${now.short}` : "", s: now?.note ?? "" },
    { k: "Studying", v: `M.S. CS, ${school.short}`, s: `B.S. Rutgers · ${EDUCATION[1].honors[0]}` },
    { k: "Built", v: `${PROJECTS.length} projects`, s: "CUDA · LLMs · robotics · web" },
  ];

  return (
    <section className="absolute inset-0">
      {/* Legibility scrim behind the type; the die sits to the right. */}
      <div
        className="absolute inset-0"
        style={{
          background: narrow
            ? "linear-gradient(0deg, rgb(5 5 6 / 0.96) 30%, rgb(5 5 6 / 0.4) 58%, transparent 75%)"
            : "linear-gradient(90deg, rgb(5 5 6 / 0.88) 0%, rgb(5 5 6 / 0.5) 32%, transparent 52%)",
        }}
      />

      {!narrow && <Callouts />}

      <div className="absolute inset-x-5 bottom-28 md:inset-x-auto md:bottom-auto md:left-[6vw] md:top-1/2 md:max-w-[44vw] md:-translate-y-[46%]">
        <div className="label rise flex items-center gap-2.5 !text-ink-2">
          <span className="live-dot" />
          {IDENTITY.roles.join("  ·  ")}
        </div>

        <h1 className="display rise-2 mt-5 text-[clamp(68px,10.4vw,176px)] md:mt-7">
          Satvik
          <br />
          <em>Vejendla</em>
        </h1>

        <p className="rise mt-6 max-w-[30rem] text-[16px] leading-relaxed text-ink-2 md:mt-8 md:text-[18px]">
          {IDENTITY.blurb}{" "}
          <span className="text-ink">I write CUDA, train models, and build the systems around them.</span>
        </p>

        <dl className="rise mt-8 hidden max-w-[40rem] grid-cols-3 gap-6 border-t border-white/10 pt-6 md:grid">
          {facts.map((f) => (
            <div key={f.k}>
              <dt className="label">{f.k}</dt>
              <dd className="mt-2 text-[15px] font-medium text-ink">{f.v}</dd>
              <dd className="mt-1 text-[12.5px] leading-snug text-ink-3">{f.s}</dd>
            </div>
          ))}
        </dl>

        <div className="rise-2 pointer-events-auto mt-8 flex flex-wrap items-center gap-3 md:mt-10">
          <button
            onClick={() => goToId("projects")}
            className="group flex h-11 items-center gap-2 rounded-full bg-ember pr-4 pl-5 text-[14px] font-medium text-black shadow-[0_10px_40px_-10px_rgb(255_90_31/0.8)] transition-transform hover:-translate-y-0.5"
          >
            See what I&apos;ve built
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          </button>
          <button
            onClick={() => goToId("contact")}
            className="glass-soft h-11 rounded-full px-5 text-[14px] text-ink transition-colors hover:bg-white/10"
          >
            Get in touch
          </button>
        </div>
      </div>

      <p className="label absolute right-8 bottom-[5.5rem] hidden text-right lg:block">
        Scroll to fly · click any block · <span className="text-ink-2">⌘K</span> to jump
      </p>
    </section>
  );
}
