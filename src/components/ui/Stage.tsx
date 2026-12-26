"use client";

import { useEffect, useRef } from "react";
import { nav, presence } from "@/lib/nav";
import { useApp } from "@/lib/store";
import { Contact } from "./views/Contact";
import { Education } from "./views/Education";
import { Hero } from "./views/Hero";
import { Life } from "./views/Life";
import { Projects } from "./views/Projects";
import { Skills } from "./views/Skills";
import { Work } from "./views/Work";

const ROOMS = [Hero, Work, Projects, Skills, Education, Life, Contact];

/**
 * Mounts the room being left and the room arriving, and cross-fades them from
 * the navigation state every frame. Each room exposes its presence as `--p`,
 * which its children use for staggered, depth-layered entrances.
 */
export function Stage() {
  const from = useApp((s) => s.from);
  const to = useApp((s) => s.to);
  const view = useApp((s) => s.view);
  const mounted = from === to ? [from] : [from, to];
  const refs = useRef<Record<number, HTMLDivElement | null>>({});

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const dir = Math.sign(nav.to - nav.from) || 1;
      for (const key in refs.current) {
        const el = refs.current[key];
        if (!el) continue;
        const i = Number(key);
        const p = presence(i);
        const leaving = i === nav.from && nav.from !== nav.to;
        const shift = (1 - p) * 34 * (leaving ? -dir : dir);
        el.style.setProperty("--p", p.toFixed(3));
        el.style.opacity = String(p);
        el.style.transform = p >= 1 ? "" : `translate3d(0, ${shift}px, 0)`;
        el.style.filter = p >= 0.999 ? "" : `blur(${((1 - p) * 10).toFixed(1)}px)`;
        el.style.visibility = p <= 0.001 ? "hidden" : "visible";
        el.dataset.active = p > 0.6 ? "1" : "0";
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-20">
      {/* Phones: room titles sit over the render, so darken its top edge. */}
      <div
        className={`absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-bg via-bg/70 to-transparent transition-opacity duration-700 md:hidden ${view === 0 ? "opacity-0" : ""}`}
      />
      {mounted.map((i) => {
        const Room = ROOMS[i];
        return (
          <div
            key={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            className="room absolute inset-0"
            style={{ opacity: 0 }}
          >
            <Room />
          </div>
        );
      })}
    </div>
  );
}
