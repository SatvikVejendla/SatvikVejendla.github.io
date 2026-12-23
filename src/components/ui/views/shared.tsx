"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { screen, type Pin } from "@/lib/anchors";
import { VIEWS } from "@/lib/views";

/** Phones and upright tablets: the camera takes its phone shot on both (see CameraRig), with the subject up top. */
export const UPRIGHT = "(max-width: 767px), (max-aspect-ratio: 9/10)";

export function useNarrow(query = "(max-width: 767px)") {
  const [n, setN] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const f = () => setN(mq.matches);
    f();
    mq.addEventListener("change", f);
    return () => mq.removeEventListener("change", f);
  }, [query]);
  return n;
}

export const pad = (n: number, w = 2) => String(n).padStart(w, "0");

/**
 * A room's title block: number, the part of the board it lives on, and a
 * two-tone headline (the dim tone is the <em>).
 */
export function RoomHeader({
  n,
  children,
  className = "",
  size = "text-[clamp(40px,4.6vw,76px)]",
  bare = false,
}: {
  n: number;
  children: ReactNode;
  className?: string;
  size?: string;
  /** Leaves off the part numbers. */
  bare?: boolean;
}) {
  const v = VIEWS[n - 1];
  return (
    <div className={className}>
      <div className="label rise flex items-center gap-3">
        <span className="text-ember">{pad(n)}</span>
        <span className="h-px w-6 bg-white/20" />
        <span className="text-ink-2">{v.part}</span>
        {!bare && <span className="text-ink-3">· {v.ref}</span>}
      </div>
      <h2 className={`display rise-2 mt-4 ${size}`}>{children}</h2>
    </div>
  );
}

/** On a phone, room content lives in a sheet under the 3D; on desktop it's free. */
export function Sheet({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div
      data-scroll
      className={`scroll-thin pointer-events-auto absolute inset-x-0 bottom-0 top-[46%] overflow-y-auto overscroll-contain border-t border-white/15 bg-[#08080a]/90 px-5 pt-5 pb-28 backdrop-blur-md md:hidden ${className}`}
    >
      <div className="absolute top-0 left-5 h-px w-10 bg-ember" />
      {children}
    </div>
  );
}

export function Chip({
  children,
  tone = "default",
  className = "",
}: {
  children: ReactNode;
  tone?: "default" | "ember" | "quiet";
  className?: string;
}) {
  const t = tone === "ember" ? "tag-hot" : tone === "quiet" ? "tag-quiet" : "";
  return <span className={`tag ${t} ${className}`}>{children}</span>;
}

export function Logo({
  src,
  alt,
  size = 40,
  scale = 1,
  className = "",
}: {
  src?: string;
  alt: string;
  size?: number;
  scale?: number;
  className?: string;
}) {
  return (
    <span
      className={`grid shrink-0 place-items-center overflow-hidden rounded-[3px] bg-white ${className}`}
      style={{ width: size, height: size }}
    >
      {src ? (
        <Image
          src={src}
          alt={alt}
          width={size * 2}
          height={size * 2}
          className="object-contain"
          style={{ width: size * scale, height: size * scale }}
        />
      ) : (
        <span className="font-mono text-[11px] text-black">{alt.slice(0, 2)}</span>
      )}
    </span>
  );
}

/** A key/value line in a spec table, with a dotted leader between. */
export function Spec({ k, v, className = "" }: { k: string; v: ReactNode; className?: string }) {
  return (
    <div className={`flex items-baseline gap-3 ${className}`}>
      <span className="label shrink-0">{k}</span>
      <span className="min-w-4 flex-1 translate-y-[-3px] border-b border-dotted border-white/15" />
      <span className="text-right text-[13.5px] text-ink">{v}</span>
    </div>
  );
}

/**
 * Keeps an element pinned to a world anchor (see chip.ts). Writes transform
 * and visibility straight to the DOM every frame.
 */
export function usePin<T extends HTMLElement>(
  ids: string[],
  place: (el: T, p: Pin, i: number) => void,
) {
  const refs = useRef<(T | null)[]>([]);
  const placeRef = useRef(place);
  useEffect(() => {
    placeRef.current = place;
  });
  const key = ids.join("|");
  useEffect(() => {
    const list = key.split("|");
    let raf = 0;
    const loop = () => {
      list.forEach((id, i) => {
        const el = refs.current[i];
        const p = screen[id];
        if (el && p) placeRef.current(el, p, i);
      });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [key]);
  return refs;
}

/** "Aug 2026" → fractional year. "Present" → now. */
export function when(s: string) {
  if (/present/i.test(s)) {
    const d = new Date();
    return d.getFullYear() + d.getMonth() / 12;
  }
  const [m, y] = s.split(" ");
  const months = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  const mi = months.indexOf(m.slice(0, 3).toLowerCase());
  return Number(y) + (mi < 0 ? 0 : mi) / 12;
}

/** "Jun 2025 – Aug 2025". */
export const span = (start: string, end: string) => `${start} – ${/present/i.test(end) ? "Now" : end}`;
