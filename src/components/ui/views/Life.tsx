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
                  key={x.value}
                  className={`flex-1 pt-2.5 ${split ? "" : "flex flex-wrap items-baseline gap-x-2 gap-y-1"} ${pinned || k === 0 ? `mt-3 ${SHORT_FACT} border-t border-white/15` : ""}`}
                >
                  <dd className="wide text-[clamp(16px,1.5vw,25px)] leading-none font-bold text-ember-2">{x.value}</dd>
                  {x.label && (
                    <dt
                      className={`leading-snug text-ink-2 ${pinned ? "text-[13.5px]" : "text-[12.5px]"} ${split ? "mt-1.5" : "min-w-0"}`}
                    >
                      {x.label}
                    </dt>
                  )}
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

/** The mouth of a DisplayPort: a rectangle with one corner cut. */
const PORT_SHAPE = "polygon(0 0, 100% 0, 100% 100%, 16px 100%, 0 calc(100% - 16px))";

/** The Steam profile as one more port on the card, lit. */
function SteamLink() {
  return (
    <a
      href={STEAM.url}
      target="_blank"
      rel="noreferrer"
      aria-label={`${STEAM.name} on Steam`}
      className="group pointer-events-auto !mt-5 block w-fit transition-[filter] duration-300 [filter:drop-shadow(0_0_5px_rgb(255_90_31/0.28))] hover:[filter:drop-shadow(0_0_10px_rgb(255_90_31/0.55))]"
    >
      {/* A clip can't carry a border, so the outline is the same shape a size up. */}
      <span className="block bg-ember-2 p-[2px]" style={{ clipPath: PORT_SHAPE }}>
        <span
          className="flex h-[clamp(42px,5.6vh,52px)] items-center gap-3 bg-[#170a06] pr-5 pl-6 transition-colors duration-300 group-hover:bg-[#4a1c0c]"
          style={{ clipPath: PORT_SHAPE }}
        >
          <Steam className="size-6 shrink-0 text-ember-2 transition-colors duration-300 group-hover:text-white" />
          <span className="wide text-[17px] font-bold text-white">{STEAM.name}</span>
          <ArrowUpRight className="size-5 shrink-0 text-ember-2 transition-[transform,color] duration-200 group-hover:translate-x-1 group-hover:-translate-y-1 group-hover:text-white" />
        </span>
      </span>
    </a>
  );
}

/**
 * The runners-up, on a cable out of the lit port: it drops from the mouth and
 * breaks out into second to fifth place.
 */
function Runners({ i, on }: { i: number; on: boolean }) {
  return (
    <ol
      aria-hidden={!on}
      className="pointer-events-none absolute top-[calc(100%+var(--lead)+5.4vh)] left-1/2 pt-[clamp(10px,8vh-45px,30px)] whitespace-nowrap"
    >
      <span
        className={`absolute top-0 bottom-[0.7em] left-0 w-px origin-top bg-ember ${
          on ? "scale-y-100 transition-transform duration-300 ease-out" : "scale-y-0"
        }`}
      />
      {FAVORITES[i].runners.map((name, k) => (
        <li
          key={name}
          style={on ? { transitionDelay: `${90 + k * 55}ms` } : undefined}
          className={`flex items-center text-[clamp(15px,min(1.28vw,2.05vh),21px)] leading-[1.4] ${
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
      // Lies in the plane of its port, so the two read as one piece however the camera drifts.
      el.style.transform = `matrix(1, ${p.rise}, ${p.lean}, 1, ${p.x}, ${p.y}) translate(-50%, calc(-100% - var(--lead)))`;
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
          className="absolute top-0 left-0 flex origin-top-left flex-col items-center [--lead:clamp(14px,10vh-56px,34px)]"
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
        <p key={i} className="text-[16.5px] leading-relaxed text-ink-2 md:text-[clamp(16.5px,min(1.35vw,2.35vh),21px)]">
          {p}
        </p>
      ))}
      <SteamLink />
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
