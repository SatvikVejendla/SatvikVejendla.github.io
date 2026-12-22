"use client";

import { FAVORITES, PERSONAL_BLURB, STEAM } from "@/lib/data";
import { useApp } from "@/lib/store";
import { ArrowUpRight, Steam } from "../icons";
import { RoomHeader, Sheet, useNarrow, usePin } from "./shared";

/** Short windows leave little room between the heading and the board. */
const SHORT_CARD = "[@media(max-height:800px)]:px-4 [@media(max-height:800px)]:py-3";
const SHORT_FACT = "[@media(max-height:800px)]:mt-2";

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
      className={`panel pointer-events-auto flex flex-col justify-between gap-3 p-4 transition-colors duration-200 ${on ? "panel-hot" : ""} ${pinned ? `w-[clamp(200px,min(19vw,34vh),320px)] ${SHORT_CARD}` : "min-h-[112px]"}`}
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
      <div>
        <p className="wide text-[clamp(18px,min(1.65vw,2.9vh),28px)] leading-[1.05] font-bold uppercase">{f.value}</p>
        {/* Opens upward over its port, since the card stands on its lead. Phones can't point, so there it stays open. */}
        <div
          className={`grid ease-out ${
            on || !pinned
              ? "grid-rows-[1fr] opacity-100 transition-all duration-300"
              : "grid-rows-[0fr] opacity-0 transition-all duration-150"
          }`}
        >
          <dl className="flex min-h-0 gap-x-5 overflow-hidden max-md:flex-col">
            {f.facts.map((x, k) => {
              const split = pinned && f.facts.length > 1;
              return (
                <div
                  key={x.label}
                  className={`flex-1 pt-2.5 ${split ? "" : "flex flex-wrap items-baseline gap-x-2 gap-y-1"} ${pinned || k === 0 ? `mt-3 ${SHORT_FACT} border-t border-white/15` : ""}`}
                >
                  <dd className="wide text-[clamp(16px,1.5vw,25px)] leading-none font-bold text-ember-2">{x.value}</dd>
                  <dt
                    className={`leading-snug text-ink-2 ${pinned ? "text-[13.5px]" : "text-[12.5px]"} ${split ? "mt-1.5" : "min-w-0"}`}
                  >
                    {x.label}
                  </dt>
                </div>
              );
            })}
          </dl>
        </div>
        {!pinned && (
          <ol className="mt-3 space-y-1.5 border-t border-white/15 pt-2.5">
            {f.runners.map((name, k) => (
              <li key={name} className="flex items-baseline gap-2 text-[13.5px] leading-tight text-ink">
                <span className="font-mono text-[11px] text-ember-2">{k + 2}</span>
                {name}
              </li>
            ))}
          </ol>
        )}
      </div>
    </article>
  );
}

/** The Steam profile as one more line of the datasheet, like the specs on the index. */
function SteamRow() {
  return (
    <a
      href={STEAM.url}
      target="_blank"
      rel="noreferrer"
      className="group pointer-events-auto !mt-3 flex items-center gap-3 py-2 text-ink-2 transition-colors duration-200 hover:text-ink"
    >
      <Steam className="size-[22px] shrink-0 transition-colors duration-200 group-hover:text-ember-2" />
      <span className="text-[clamp(16px,1.2vw,19px)]">Steam</span>
      <span className="relative h-px flex-1 border-t border-dotted border-white/25">
        <span className="absolute inset-x-0 -top-px h-px origin-left scale-x-0 bg-ember transition-transform duration-500 ease-out group-hover:scale-x-100" />
      </span>
      <span className="text-[clamp(16px,1.2vw,19px)] font-medium text-ink">{STEAM.name}</span>
      <ArrowUpRight className="size-5 shrink-0 transition-[transform,color] duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ember-2" />
    </a>
  );
}

/**
 * The runners-up, on a cable out of the lit port: it drops from the mouth and
 * breaks out into second, third and fourth place.
 */
function Runners({ i, on }: { i: number; on: boolean }) {
  return (
    <ol
      aria-hidden={!on}
      className="pointer-events-none absolute top-[calc(100%+var(--lead)+5.4vh)] left-1/2 pt-[clamp(10px,8vh-45px,30px)] whitespace-nowrap"
    >
      <span
        className={`absolute top-0 bottom-[0.72em] left-0 w-px origin-top bg-ember ${
          on ? "scale-y-100 transition-transform duration-300 ease-out" : "scale-y-0"
        }`}
      />
      {FAVORITES[i].runners.map((name, k) => (
        <li
          key={name}
          style={on ? { transitionDelay: `${90 + k * 55}ms` } : undefined}
          className={`flex items-center text-[clamp(15px,min(1.28vw,2.05vh),21px)] leading-[1.45] ${
            on ? "translate-x-0 opacity-100 transition-all duration-300 ease-out" : "-translate-x-2 opacity-0"
          }`}
        >
          <span className="h-px w-4 bg-ember" />
          <span className="mr-2.5 ml-2 font-mono text-[0.8em] text-ember-2">{k + 2}</span>
          <span className="font-medium text-ink [text-shadow:0_1px_10px_#000]">{name}</span>
        </li>
      ))}
    </ol>
  );
}

/** A favourite hovering over each display output, wired to it by a lead. */
function Pinned() {
  const refs = usePin<HTMLDivElement>(
    FAVORITES.map((_, i) => `port-${i}`),
    (el, p) => {
      el.style.transform = `translate3d(${p.x}px, ${p.y}px, 0) translate(-50%, calc(-100% - var(--lead)))`;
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
          className="absolute top-0 left-0 flex flex-col items-center [--lead:clamp(14px,10vh-56px,34px)]"
        >
          <Card i={i} pinned />
          <span className={`h-[var(--lead)] w-px ${fav === i ? "bg-ember" : "bg-white/30"}`} />
          <Runners i={i} on={fav === i} />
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
      <SteamRow />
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
          <div className="mt-4 grid grid-cols-2 gap-2">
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
          background: "linear-gradient(180deg, rgb(6 6 7 / 0.94) 0%, rgb(6 6 7 / 0.84) 35%, transparent 54%)",
        }}
      />
      <div className="absolute top-[11.5vh] right-[5vw] left-[5vw] grid grid-cols-[auto_minmax(0,clamp(34rem,46vw,52rem))] items-start justify-between gap-12">
        <RoomHeader n={6} size="text-[clamp(44px,min(5.6vw,9.8vh),96px)]">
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
