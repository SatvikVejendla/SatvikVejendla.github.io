"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CONTACT, EXPERIENCE, PROJECTS, SKILL_CLUSTERS } from "@/lib/data";
import { goTo, goToId } from "@/lib/nav";
import { useApp } from "@/lib/store";
import { VIEWS } from "@/lib/views";
import { ArrowRight, ArrowUpRight, Copy, Search } from "./icons";
import { copyText } from "./views/Contact";

type Item = {
  id: string;
  group: string;
  title: string;
  sub: string;
  keys: string;
  icon?: ReactNode;
  run: () => void;
};

function items(): Item[] {
  const set = useApp.getState().set;
  const out: Item[] = [];

  VIEWS.forEach((v, i) =>
    out.push({
      id: `v-${v.id}`,
      group: "Go to",
      title: v.label,
      sub: v.part,
      keys: `${i + 1}`,
      run: () => goTo(i),
    }),
  );
  PROJECTS.forEach((p, i) =>
    out.push({
      id: `p-${p.id}`,
      group: "Projects",
      title: p.name,
      sub: p.tagline,
      keys: [p.category, ...p.tech].join(" "),
      run: () => {
        set({ project: i, filter: "ALL" });
        goToId("projects");
      },
    }),
  );
  EXPERIENCE.forEach((j, i) =>
    out.push({
      id: `j-${j.id}`,
      group: "Experience",
      title: j.org,
      sub: `${j.role} · ${j.start} – ${j.end}`,
      keys: [j.team, j.note, ...j.bullets].join(" "),
      run: () => {
        set({ job: i });
        goToId("work");
      },
    }),
  );
  SKILL_CLUSTERS.forEach((c, i) =>
    out.push({
      id: `s-${c.id}`,
      group: "Skills",
      title: c.label[0] + c.label.slice(1).toLowerCase(),
      sub: c.skills.slice(0, 6).join(", ") + (c.skills.length > 6 ? "…" : ""),
      keys: c.skills.join(" "),
      run: () => {
        set({ skill: i });
        goToId("skills");
      },
    }),
  );
  const email = CONTACT.find((c) => c.label === "EMAIL")!;
  out.push({
    id: "a-copy",
    group: "Actions",
    title: "Copy email address",
    sub: email.value,
    keys: "mail contact",
    icon: <Copy className="size-3.5" />,
    run: () => copyText(email.value, "Email"),
  });
  CONTACT.filter((c) => c.href.startsWith("http")).forEach((c) =>
    out.push({
      id: `a-${c.label}`,
      group: "Actions",
      title: `Open ${c.label[0] + c.label.slice(1).toLowerCase()}`,
      sub: c.value,
      keys: "social profile",
      icon: <ArrowUpRight className="size-3.5" />,
      run: () => window.open(c.href, "_blank", "noopener"),
    }),
  );
  return out;
}

export function Palette() {
  const open = useApp((s) => s.palette);
  const set = useApp((s) => s.set);
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-4 pt-[14vh] max-md:pt-5 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onPointerDown={(e) => {
            if (e.target === e.currentTarget) set({ palette: false });
          }}
        >
          <Dialog />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Mounted only while open, so its query and selection start fresh each time. */
function Dialog() {
  const set = useApp((s) => s.set);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const all = useMemo(() => items(), []);
  const list = useRef<HTMLDivElement>(null);

  const results = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return all.filter((i) => i.group !== "Experience" && i.group !== "Skills").slice(0, 14);
    const words = t.split(/\s+/);
    return all
      .map((i) => {
        const hay = `${i.title} ${i.sub} ${i.keys} ${i.group}`.toLowerCase();
        if (!words.every((w) => hay.includes(w))) return null;
        const title = i.title.toLowerCase();
        const score = title.startsWith(t) ? 0 : title.includes(t) ? 1 : 2;
        return { i, score };
      })
      .filter((x): x is { i: Item; score: number } => !!x)
      .sort((a, b) => a.score - b.score)
      .map((x) => x.i)
      .slice(0, 20);
  }, [q, all]);

  useEffect(() => {
    list.current?.querySelector(`[data-sel="1"]`)?.scrollIntoView({ block: "nearest" });
  }, [sel]);

  const run = (i: Item) => {
    set({ palette: false });
    i.run();
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") set({ palette: false });
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSel((s) => Math.min(results.length - 1, s + 1));
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      setSel((s) => Math.max(0, s - 1));
    }
    if (e.key === "Enter" && results[sel]) run(results[sel]);
  };

  return (
    <motion.div
      role="dialog"
      aria-label="Jump to anything"
      className="panel w-full max-w-[600px] overflow-hidden !bg-[#0b0b0c]/95"
      initial={{ opacity: 0, y: -10, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -6, scale: 0.98 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="flex items-center gap-3 border-b border-white/[0.07] px-5">
        <Search className="size-4 text-ink-3" />
        <input
          autoFocus
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setSel(0);
          }}
          onKeyDown={onKey}
          placeholder="Search projects, roles, skills, CUDA…"
          className="h-14 min-w-0 flex-1 bg-transparent text-[15px] max-md:text-[16px] text-ink outline-none placeholder:text-ink-3 focus-visible:!outline-none"
        />
        <kbd className="border border-line px-1.5 py-0.5 font-mono text-[10px] text-ink-3 max-md:hidden">
          esc
        </kbd>
        <button onClick={() => set({ palette: false })} className="label -mr-5 h-14 px-5 !text-ink-2 md:hidden">
          Close
        </button>
      </div>
      <div ref={list} className="scroll-thin max-h-[52vh] overflow-y-auto overscroll-contain p-2 max-md:max-h-[42vh]" data-scroll>
        {results.length === 0 && (
          <p className="px-4 py-10 text-center text-[14px] text-ink-3">Nothing matches “{q}”.</p>
        )}
        {results.map((it, k) => {
          const head = it.group !== results[k - 1]?.group;
          const on = k === sel;
          return (
            <div key={it.id}>
              {head && <div className="label px-3 pt-3 pb-1.5">{it.group}</div>}
              <button
                data-sel={on ? "1" : "0"}
                onPointerMove={() => setSel(k)}
                onClick={() => run(it)}
                className={`flex w-full items-center gap-3 border-l-2 px-3 py-2.5 text-left ${on ? "border-ember bg-white/[0.06]" : "border-transparent"}`}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] text-ink">{it.title}</span>
                  <span className="block truncate text-[12px] text-ink-3">{it.sub}</span>
                </span>
                <span className={`shrink-0 ${on ? "text-ember-2" : "text-ink-3"}`}>
                  {it.icon ?? <ArrowRight className="size-3.5" />}
                </span>
              </button>
            </div>
          );
        })}
      </div>
      <div className="label flex gap-5 border-t max-md:hidden border-white/[0.07] px-5 py-3 !text-[9.5px]">
        <span>↑↓ select</span>
        <span>↵ open</span>
        <span className="ml-auto">1–7 jump · scroll for the next part</span>
      </div>
    </motion.div>
  );
}
