"use client";

import { useEffect, useRef } from "react";
import { screen } from "@/lib/anchors";
import type { Group } from "@/lib/chip";
import { EDUCATION, EXPERIENCE, IDENTITY, PROJECTS, SKILL_CLUSTERS } from "@/lib/data";
import { goToId } from "@/lib/nav";
import { useApp } from "@/lib/store";
import { VIEW_INDEX, VIEWS } from "@/lib/views";
import { ArrowRight } from "../icons";
import { pad, Spec, useNarrow } from "./shared";

type Callout = { g: Group; sub: string; dx: number; dy: number };

const CALLOUTS: Callout[] = [
  { g: "work", sub: `${EXPERIENCE.length} phases · one per role`, dx: 40, dy: -70 },
  { g: "projects", sub: `${PROJECTS.length} chips · one per project`, dx: 40, dy: -80 },
  { g: "skills", sub: `${SKILL_CLUSTERS.length} clusters on the die`, dx: 60, dy: 70 },
  { g: "education", sub: `${EDUCATION.length} boot ROMs`, dx: -40, dy: 80 },
  { g: "life", sub: "4 outputs · off the clock", dx: -30, dy: -90 },
  { g: "contact", sub: "PCIe x16 · say hello", dx: 40, dy: 60 },
];

/** Part-id prefix for each room, so hovering the board lights its callout. */
const PREFIX: Record<Group, string> = {
  work: "vrm",
  projects: "mem",
  skills: "gpc",
  education: "rom",
  life: "port",
  contact: "edge",
};

/** Labels pinned to each room's part of the board, with leader lines. */
function Callouts() {
  const labels = useRef<Record<string, HTMLButtonElement | null>>({});
  const lines = useRef<Record<string, SVGPolylineElement | null>>({});
  const dots = useRef<Record<string, SVGRectElement | null>>({});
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
        const w = l.offsetWidth;
        const left = c.dx < 0;
        const x = left ? Math.max(w + 16, a.x + c.dx) : Math.min(innerWidth - w - 16, a.x + c.dx);
        const y = Math.min(innerHeight - 130, Math.max(96, a.y + c.dy));
        l.style.transform = `translate3d(${x}px, ${y}px, 0) translate(${left ? "-100%" : "0"}, -50%)`;
        // An elbowed leader: up or down from the part, then across.
        ln.setAttribute("points", `${a.x},${a.y} ${a.x},${y} ${x},${y}`);
        d.setAttribute("x", String(a.x - 3));
        d.setAttribute("y", String(a.y - 3));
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
            <g key={c.g} className="transition-opacity duration-300" style={{ opacity: on ? 1 : 0.6 }}>
              <polyline
                ref={(el) => {
                  lines.current[c.g] = el;
                }}
                fill="none"
                stroke={on ? "#ff7a3d" : "rgba(255,255,255,0.4)"}
                strokeWidth={1}
              />
              <rect
                ref={(el) => {
                  dots.current[c.g] = el;
                }}
                width={6}
                height={6}
                fill={on ? "#ff5a1f" : "#fff"}
              />
            </g>
          );
        })}
      </svg>
      {CALLOUTS.map((c) => {
        const on = hover === `group:${c.g}` || !!hover?.startsWith(`${PREFIX[c.g]}-`);
        const v = VIEWS[VIEW_INDEX[c.g]];
        return (
          <button
            key={c.g}
            ref={(el) => {
              labels.current[c.g] = el;
            }}
            onPointerEnter={() => set({ hover: `group:${c.g}` })}
            onPointerLeave={() => set({ hover: null })}
            onClick={() => goToId(c.g)}
            className={`pointer-events-auto absolute top-0 left-0 flex items-stretch text-left transition-colors duration-200 ${on ? "border border-ember/70 bg-[#160b07]/90" : "outline-box"}`}
          >
            <span
              className={`grid w-8 place-items-center border-r font-mono text-[10.5px] ${on ? "border-ember/50 bg-ember text-black" : "border-white/10 text-ink-2"}`}
            >
              {pad(VIEW_INDEX[c.g] + 1)}
            </span>
            <span className="px-3 py-1.5 leading-tight">
              <span className="wide block text-[12px] font-bold tracking-wide text-ink uppercase">{v.label}</span>
              <span className="block font-mono text-[10px] text-ink-3">
                {v.ref} · {c.sub}
              </span>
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

      {!narrow && <Callouts />}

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
          <Spec k="Built" v={`${PROJECTS.length} projects · CUDA, LLMs, robotics, web`} />
        </div>

        <div className="rise-2 pointer-events-auto mt-8 flex flex-wrap items-center gap-2.5 md:mt-10">
          <button onClick={() => goToId("projects")} className="btn btn-hot group">
            See what I&apos;ve built
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          </button>
          <button onClick={() => goToId("contact")} className="btn">
            Get in touch
          </button>
        </div>
      </div>

      <p className="label absolute right-8 bottom-[5.6rem] hidden text-right lg:block">
        Scroll: next part · Click: any part · <span className="text-ink-2">⌘K</span> jump
      </p>
    </section>
  );
}
