"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect } from "react";
import { ACCENT, PROJECTS, type ProjectStatus } from "@/lib/data";
import { useApp } from "@/lib/store";
import { Bullets, Chip, EASE } from "./layout";

const STATUS_COLOR: Record<ProjectStatus, string> = {
  DEPLOYED: ACCENT.green,
  IN_PROGRESS: ACCENT.yellow,
  RESEARCH: ACCENT.purple,
  COMPLETE: ACCENT.cyan,
};

/**
 * The full record for one memory bank, opened by clicking its plate.
 *
 * While it is open the page must not scroll — the camera is driven by scroll,
 * and moving it out from under an open record would be disorienting. Wheel and
 * touch are swallowed unless the pointer is over the record's own scroll area.
 */
export function ProjectModal() {
  const openProject = useApp((s) => s.openProject);
  const close = useApp((s) => s.closeProject);
  const open = openProject !== null;

  useEffect(() => {
    if (!open) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    const block = (e: Event) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("[data-modal-scroll]")) return;
      e.preventDefault();
    };

    window.addEventListener("keydown", onKey);
    window.addEventListener("wheel", block, { passive: false });
    window.addEventListener("touchmove", block, { passive: false });
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("wheel", block);
      window.removeEventListener("touchmove", block);
    };
  }, [open, close]);

  const p = openProject === null ? null : PROJECTS[openProject];

  return (
    <AnimatePresence>
      {p && (
        <motion.div
          key="project-modal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.28, ease: EASE }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8"
        >
          <button
            type="button"
            aria-label="Close project"
            onClick={close}
            className="absolute inset-0 cursor-default bg-void/82 backdrop-blur-sm"
          />

          <motion.article
            initial={{ opacity: 0, y: 22, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.98 }}
            transition={{ duration: 0.42, ease: EASE }}
            className="hud-panel scanlines relative flex max-h-[86svh] w-full max-w-3xl flex-col"
            style={{ "--accent": ACCENT[p.accent] } as React.CSSProperties}
          >
            <header className="flex shrink-0 items-start justify-between gap-4 border-b border-white/10 px-5 py-4 sm:px-7 sm:py-5">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                  <span
                    className="hud-label tabular"
                    style={{ color: ACCENT[p.accent] }}
                  >
                    {p.bank}
                  </span>
                  <span className="hud-label text-faint">{p.category}</span>
                  <span
                    className="hud-label border px-2 py-0.5"
                    style={{
                      color: STATUS_COLOR[p.status],
                      borderColor: `${STATUS_COLOR[p.status]}44`,
                      background: `${STATUS_COLOR[p.status]}12`,
                    }}
                  >
                    {p.status.replace("_", " ")}
                  </span>
                </div>

                <h2
                  className="mt-3 font-display text-[clamp(1.6rem,3.6vw,2.6rem)] font-semibold leading-tight tracking-tight"
                  style={{ color: ACCENT[p.accent] }}
                >
                  {p.name}
                </h2>
                <p className="mt-2 text-[13.5px] leading-relaxed text-dim">
                  {p.tagline}
                </p>
              </div>

              <button
                type="button"
                onClick={close}
                aria-label="Close"
                className="shrink-0 cursor-pointer p-1 text-faint transition-colors hover:text-ink"
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.8}
                  strokeLinecap="round"
                  aria-hidden
                >
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </header>

            <div
              data-modal-scroll
              className="thin-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-7"
            >
              <div className="hud-label mb-3 text-faint">
                ALLOCATIONS · {p.date}
              </div>
              <Bullets items={p.bullets} color={ACCENT[p.accent]} />

              <div className="hud-label mb-3 mt-6 text-faint">STACK</div>
              <div className="flex flex-wrap gap-1.5">
                {p.tech.map((t) => (
                  <Chip key={t}>{t}</Chip>
                ))}
              </div>
            </div>

            {(p.links.live || (p.links.github && p.links.github !== "#")) && (
              <footer className="flex shrink-0 flex-wrap gap-2 border-t border-white/10 px-5 py-4 sm:px-7">
                {p.links.live && (
                  <a
                    href={p.links.live}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="border px-4 py-2 transition-colors hover:bg-white/[0.06]"
                    style={{ borderColor: `${ACCENT[p.accent]}66` }}
                  >
                    <span
                      className="hud-label"
                      style={{ color: ACCENT[p.accent] }}
                    >
                      ↗ LIVE SITE
                    </span>
                  </a>
                )}
                {p.links.github && p.links.github !== "#" && (
                  <a
                    href={p.links.github}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="border border-white/15 px-4 py-2 transition-colors hover:bg-white/[0.06]"
                  >
                    <span className="hud-label text-dim">↗ SOURCE</span>
                  </a>
                )}
              </footer>
            )}
          </motion.article>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
