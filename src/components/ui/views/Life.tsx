"use client";

import { FAVORITES, PERSONAL_BLURB, STEAM_URL } from "@/lib/data";
import { useApp } from "@/lib/store";
import { ArrowUpRight, Steam } from "../icons";
import { RoomHeader, Sheet, useNarrow, usePin } from "./shared";

const PORT_NAME = ["DP 1.4", "DP 1.4", "DP 1.4", "HDMI 2.1"];

/** Over its port the card is just the title: the port itself is marked with the kind. */
function Card({ i, pinned = false }: { i: number; pinned?: boolean }) {
  const f = FAVORITES[i];
  const fav = useApp((s) => s.fav);
  const set = useApp((s) => s.set);
  const on = fav === i;
  return (
    <article
      onPointerEnter={() => set({ fav: i, hover: `port-${i}` })}
      onPointerLeave={() => set({ hover: null })}
      className={`panel pointer-events-auto flex flex-col justify-between gap-3 p-4 transition-colors duration-200 ${on ? "panel-hot" : ""} ${pinned ? "w-[clamp(200px,19vw,320px)]" : "min-h-[112px]"}`}
    >
      {pinned ? (
        <span className="sr-only">{f.label}</span>
      ) : (
        <div className="flex items-center justify-between gap-3">
          <span className="label !text-[12px]">{f.label}</span>
          <span className={`font-mono text-[11px] ${on ? "text-ember" : "text-ink-3"}`}>
            J{i + 1} · {PORT_NAME[i]}
          </span>
        </div>
      )}
      <p className="wide text-[clamp(18px,1.65vw,28px)] leading-[1.05] font-bold uppercase">{f.value}</p>
    </article>
  );
}

/** A favourite hovering over each display output, wired to it by a lead. */
function Pinned() {
  const refs = usePin<HTMLDivElement>(
    FAVORITES.map((_, i) => `port-${i}`),
    (el, p) => {
      el.style.transform = `translate3d(${p.x}px, ${p.y}px, 0) translate(-50%, calc(-100% - 34px))`;
      el.style.visibility = p.on ? "visible" : "hidden";
    },
  );
  const fav = useApp((s) => s.fav);
  return (
    <>
      {FAVORITES.map((f, i) => (
        <div
          key={f.reg}
          ref={(el) => {
            refs.current[i] = el;
          }}
          className="absolute top-0 left-0 flex flex-col items-center"
        >
          <Card i={i} pinned />
          <span className={`h-[34px] w-px ${fav === i ? "bg-ember" : "bg-white/30"}`} />
        </div>
      ))}
    </>
  );
}

export function Life() {
  const narrow = useNarrow();
  const copy = (
    <div className="space-y-3">
      {PERSONAL_BLURB.map((p, i) => (
        <p key={i} className="text-[16.5px] leading-relaxed text-ink-2 md:text-[clamp(17px,1.35vw,21px)]">
          {p}
        </p>
      ))}
      <a
        href={STEAM_URL}
        target="_blank"
        rel="noreferrer"
        className="btn btn-lg group pointer-events-auto !mt-5"
      >
        <Steam className="size-5" /> Steam profile
        <ArrowUpRight className="size-[18px] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      </a>
    </div>
  );

  if (narrow) {
    return (
      <section className="absolute inset-0">
        <RoomHeader n={6} className="absolute top-20 left-5" size="text-[40px]">
          Off the <em>clock</em>
        </RoomHeader>
        <Sheet>
          {copy}
          <div className="mt-5 grid grid-cols-2 gap-2">
            {FAVORITES.map((f, i) => (
              <Card key={f.reg} i={i} />
            ))}
          </div>
        </Sheet>
      </section>
    );
  }

  return (
    <section className="absolute inset-0">
      <div
        className="absolute inset-0"
        style={{
          background: "linear-gradient(180deg, rgb(6 6 7 / 0.94) 0%, rgb(6 6 7 / 0.84) 30%, transparent 50%)",
        }}
      />
      <div className="absolute top-[11.5vh] right-[5vw] left-[5vw] grid grid-cols-[auto_minmax(0,clamp(34rem,46vw,52rem))] items-start justify-between gap-12">
        <RoomHeader n={6} size="text-[clamp(44px,5.6vw,96px)]">
          Off the
          <br />
          <em>clock</em>
        </RoomHeader>
        <div className="rise">{copy}</div>
      </div>
      <Pinned />
    </section>
  );
}
