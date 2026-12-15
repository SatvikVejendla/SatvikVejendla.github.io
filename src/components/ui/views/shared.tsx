"use client";

import Image from "next/image";
import { useEffect, useState, type ReactNode } from "react";

export function useNarrow() {
  const [n, setN] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const f = () => setN(mq.matches);
    f();
    mq.addEventListener("change", f);
    return () => mq.removeEventListener("change", f);
  }, []);
  return n;
}

export function RoomHeader({
  n,
  kicker,
  children,
  className = "",
}: {
  n: number;
  kicker: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <div className="label rise flex items-center gap-3">
        <span className="text-ember">{String(n).padStart(2, "0")}</span>
        <span className="h-px w-8 bg-white/15" />
        <span>{kicker}</span>
      </div>
      <h2 className="display rise-2 mt-4 text-[clamp(44px,5.6vw,92px)]">{children}</h2>
    </div>
  );
}

/** On a phone, room content lives in a sheet under the 3D; on desktop it's free. */
export function Sheet({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div
      data-scroll
      className={`scroll-thin pointer-events-auto absolute inset-x-0 bottom-0 top-[44%] overflow-y-auto overscroll-contain rounded-t-[28px] border-t border-white/10 bg-[#0b0b0d]/80 px-5 pt-6 pb-28 backdrop-blur-2xl md:hidden ${className}`}
    >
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
  const t =
    tone === "ember"
      ? "border-ember/40 bg-ember/10 text-ember-2"
      : tone === "quiet"
        ? "border-white/[0.06] text-ink-3"
        : "border-white/10 bg-white/[0.03] text-ink-2";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] leading-none whitespace-nowrap ${t} ${className}`}
    >
      {children}
    </span>
  );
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
      className={`grid shrink-0 place-items-center overflow-hidden rounded-[22%] bg-white ${className}`}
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

/** Tracks the pointer for the .spot hairline. */
export function spot(e: React.PointerEvent<HTMLElement>) {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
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
