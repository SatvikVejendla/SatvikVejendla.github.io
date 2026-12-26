"use client";

import { useState } from "react";
import { CONTACT, type ContactLink } from "@/lib/data";
import { useApp } from "@/lib/store";
import { ArrowUpRight, Copy, Github, Linkedin, Mail, Phone } from "../icons";
import { RoomHeader, useNarrow, usePin } from "./shared";

const ICON = { EMAIL: Mail, PHONE: Phone, LINKEDIN: Linkedin, GITHUB: Github } as const;

export async function copyText(text: string, what: string) {
  try {
    await navigator.clipboard.writeText(text);
    useApp.getState().notify(`${what} copied`);
  } catch {
    useApp.getState().notify(text);
  }
}

/** What you can do with each one. */
const OPEN: Record<string, string> = { EMAIL: "Write an email", PHONE: "Call me", LINKEDIN: "Open profile", GITHUB: "See my code" };
const COPY: Record<string, string> = { EMAIL: "Copy address", PHONE: "Copy number", LINKEDIN: "Copy link", GITHUB: "Copy link" };
const nice = (label: string) => ({ LINKEDIN: "LinkedIn", GITHUB: "GitHub" })[label] ?? label[0] + label.slice(1).toLowerCase();
const handle = (v: string) => v.replace(/^(linkedin\.com\/in\/|github\.com\/)/, "@");

const link = (c: ContactLink) => (c.href.startsWith("http") ? { href: c.href, target: "_blank", rel: "noreferrer" } : { href: c.href });
const copy = (c: ContactLink) => copyText(c.value, c.copyable ? nice(c.label) : `${nice(c.label)} link`);

/** The card's padding, icon and gap: the wire drops from under the icon, and its branches end under the words. */
const COLS = "[--pad:clamp(12px,1.2vw,20px)] [--icon:clamp(20px,1.8vw,28px)] [--gap:clamp(10px,1vw,16px)]";

/**
 * One card per lane of the edge connector, above its gold fingers. The picked
 * one drops a wire that branches into what you can do with it.
 */
function Lanes() {
  const [lane, setLane] = useState(0);
  const cards = usePin<HTMLDivElement>(
    CONTACT.map((_, i) => `lane-${i}`),
    (el, p) => {
      el.style.transform = `matrix(1, ${p.rise}, 0, 1, ${p.x}, ${p.y}) translate(-50%, -100%)`;
      el.style.visibility = p.on ? "visible" : "hidden";
    },
  );
  return (
    <>
      {CONTACT.map((c, i) => {
        const on = lane === i;
        const Icon = ICON[c.label as keyof typeof ICON];
        const pick = {
          onPointerEnter: () => setLane(i),
          onFocus: () => setLane(i),
        };
        return (
          <div
            key={c.label}
            ref={(el) => {
              cards.current[i] = el;
            }}
            className={`absolute top-0 left-0 w-[min(21.3vw,34.5vh)] origin-top-left ${COLS}`}
          >
            <a
              {...link(c)}
              {...pick}
              className={`pointer-events-auto flex items-center gap-(--gap) border px-(--pad) py-[clamp(10px,2vh,20px)] transition-colors duration-200 ${on ? "border-ember bg-ember text-[#0a0605]" : "border-white/20 bg-[#09090a]/90 text-ink"}`}
            >
              <Icon className={`size-(--icon) shrink-0 ${on ? "" : "text-ink-2"}`} />
              <span className="min-w-0">
                <span className={`block text-[clamp(13px,1.05vw,16px)] leading-tight ${on ? "text-black/70" : "text-ink-2"}`}>{nice(c.label)}</span>
                <span className="mt-0.5 block truncate text-[clamp(15px,min(1.42vw,2.35vh),24px)] leading-tight font-semibold">{handle(c.value)}</span>
              </span>
            </a>
            <div className="relative h-[12vh] pt-[0.7vh] text-[clamp(16px,min(1.55vw,2.5vh),26px)] leading-[1.75] whitespace-nowrap">
              {/* Down as far as the last option: a line and a half. */}
              <span
                className={`absolute top-0 left-[calc(var(--pad)+var(--icon)/2)] h-[calc(0.7vh+2.625em)] w-px origin-top bg-ember ${on ? "scale-y-100 transition-transform duration-200 ease-out" : "scale-y-0"}`}
              />
              {[0, 1].map((k) => {
                const cls = `group relative ml-[calc(var(--pad)+var(--icon)/2)] flex items-center ${on ? "pointer-events-auto visible translate-x-0 opacity-100 transition-all duration-300 ease-out" : "invisible -translate-x-2 opacity-0"}`;
                const style = on ? { transitionDelay: `${60 + k * 55}ms` } : undefined;
                const Mark = k ? Copy : ArrowUpRight;
                const body = (
                  <>
                    <span className="mr-2 h-px w-[calc(var(--icon)/2+var(--gap)-0.5rem)] bg-ember" />
                    <Mark className="mr-2.5 size-[0.95em] text-ember-2" />
                    {/* The shadow keeps the board's own print from running through the words. The hover line is drawn
                        apart from the text: a real underline casts that shadow too, even while transparent. */}
                    <span className="relative font-medium text-ink after:absolute after:inset-x-0 after:bottom-[0.18em] after:h-0.5 after:bg-ember after:opacity-0 after:transition-opacity [text-shadow:0_0_3px_#0b0807,0_0_8px_#0b0807,0_0_14px_#0b0807,0_0_20px_#0b0807] group-hover:after:opacity-100">
                      {k ? COPY[c.label] : OPEN[c.label]}
                    </span>
                  </>
                );
                return k ? (
                  <button key={k} onClick={() => copy(c)} className={cls} style={style}>
                    {body}
                  </button>
                ) : (
                  <a key={k} {...link(c)} className={cls} style={style}>
                    {body}
                  </a>
                );
              })}
            </div>
          </div>
        );
      })}
    </>
  );
}

/** Phone: one row per lane. The row opens it, the button at its end copies it. */
function Rows() {
  return (
    <ul className="rise-2 pointer-events-auto mt-5 w-full space-y-1.5">
      {CONTACT.map((c, i) => {
        const Icon = ICON[c.label as keyof typeof ICON];
        const hot = i === 0;
        return (
          <li key={c.label} className={`flex border ${hot ? "border-ember bg-ember text-[#0a0605]" : "border-white/15 bg-[#09090a]/90 text-ink"}`}>
            <a {...link(c)} className="flex min-w-0 flex-1 items-center gap-4 py-2.5 pl-4 text-left">
              <Icon className={`size-5 shrink-0 ${hot ? "" : "text-ink-2"}`} />
              <span className="min-w-0">
                <span className={`block text-[12.5px] leading-tight ${hot ? "text-black/70" : "text-ink-2"}`}>{nice(c.label)}</span>
                <span className="mt-0.5 block truncate text-[16px] leading-tight font-semibold">{handle(c.value)}</span>
              </span>
            </a>
            <button
              onClick={() => copy(c)}
              aria-label={COPY[c.label]}
              className={`grid w-14 shrink-0 place-items-center border-l ${hot ? "border-black/20" : "border-white/10 text-ink-2"}`}
            >
              <Copy className="size-[18px]" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function Contact() {
  const narrow = useNarrow();

  return (
    <section className="absolute inset-0">
      <div
        className="absolute inset-0"
        style={{
          background: "linear-gradient(180deg, rgb(6 6 7 / 0.95) 0%, rgb(6 6 7 / 0.8) 42%, transparent 66%)",
        }}
      />
      <div className="absolute inset-x-5 top-[4.6rem] flex flex-col items-center text-center md:top-[13vh]">
        <RoomHeader n={7} size="text-[11.5vw] md:text-[clamp(44px,min(7vw,12vh),120px)]" className="flex flex-col items-center">
          Jump
          <br />
          <em className="whitespace-nowrap">off-chip</em>
        </RoomHeader>
        {/* The shortest phones only have room for the links. */}
        <p className="rise mt-4 max-w-[30em] max-md:[@media(max-height:600px)]:hidden text-[15.5px] leading-normal text-ink-2 md:mt-[2.2vh] md:text-[clamp(18px,min(1.6vw,2.6vh),34px)]">
          Four lanes out to the host. Happy to talk GPUs, ML systems, video games, hobbies,
          or what&apos;s next.
        </p>

        {narrow && <Rows />}
      </div>
      {!narrow && <Lanes />}

      <footer className="label absolute inset-x-0 bottom-[5.4rem] hidden justify-center md:flex max-md:[@media(min-height:680px)]:flex">
        <span>© {new Date().getFullYear()} Satvik Vejendla</span>
      </footer>
    </section>
  );
}
