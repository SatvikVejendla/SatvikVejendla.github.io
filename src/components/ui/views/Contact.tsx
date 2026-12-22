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

const ROW = "pointer-events-auto flex w-full items-center gap-[clamp(10px,1vw,16px)] px-[clamp(12px,1.2vw,20px)] text-left";
const MARK = "size-[clamp(20px,1.8vw,28px)] shrink-0";
const OPTION = "py-[clamp(8px,1.75vh,20px)] leading-tight font-medium whitespace-nowrap text-ink transition-colors hover:bg-ember/25 focus-visible:bg-ember/25";

/**
 * One card per lane of the edge connector, wired into its gold fingers. The
 * picked one opens downward, into what you can do with it.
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
  const link = (c: ContactLink) => (c.href.startsWith("http") ? { href: c.href, target: "_blank", rel: "noreferrer" } : { href: c.href });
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
            className="absolute top-0 left-0 flex origin-top-left flex-col items-center"
          >
            <div className="relative w-[min(21.3vw,34.5vh)]">
              <a
                {...link(c)}
                {...pick}
                className={`${ROW} border py-[clamp(10px,2vh,20px)] transition-colors duration-200 ${on ? "border-ember bg-ember text-[#0a0605]" : "border-white/20 bg-[#09090a]/90 text-ink"}`}
              >
                <Icon className={`${MARK} ${on ? "" : "text-ink-2"}`} />
                <span className="min-w-0">
                  <span className={`block text-[clamp(13px,1.05vw,16px)] leading-tight ${on ? "text-black/70" : "text-ink-2"}`}>{nice(c.label)}</span>
                  <span className="mt-0.5 block truncate text-[clamp(15px,min(1.42vw,2.35vh),24px)] leading-tight font-semibold">{handle(c.value)}</span>
                </span>
              </a>
              {/* Flush with the card, and its icons and words in the card's own columns. */}
              <div
                className={`absolute inset-x-0 top-full z-10 origin-top border border-t-0 border-ember bg-[#0b0a0a] text-[clamp(15px,min(1.42vw,2.35vh),24px)] ${on ? "visible scale-y-100 opacity-100 transition-[transform,opacity] duration-200 ease-out" : "invisible scale-y-75 opacity-0"}`}
              >
                <a {...link(c)} className={`${ROW} ${OPTION}`}>
                  <ArrowUpRight className={`${MARK} text-ember-2`} />
                  {OPEN[c.label]}
                </a>
                <button
                  onClick={() => copyText(c.value, c.copyable ? nice(c.label) : `${nice(c.label)} link`)}
                  className={`${ROW} ${OPTION} border-t border-white/10`}
                >
                  <Copy className={`${MARK} text-ember-2`} />
                  {COPY[c.label]}
                </button>
              </div>
            </div>
            <span className={`h-[clamp(18px,4.4vh,44px)] w-px transition-colors duration-200 ${on ? "bg-ember" : "bg-white/30"}`} />
          </div>
        );
      })}
    </>
  );
}

export function Contact() {
  const narrow = useNarrow();
  const email = CONTACT.find((c) => c.label === "EMAIL")!;
  const rest = CONTACT.filter((c) => c.label !== "EMAIL");

  return (
    <section className="absolute inset-0">
      <div
        className="absolute inset-0"
        style={{
          background: "linear-gradient(180deg, rgb(6 6 7 / 0.95) 0%, rgb(6 6 7 / 0.8) 42%, transparent 66%)",
        }}
      />
      <div className="absolute inset-x-5 top-[14vh] flex flex-col items-center text-center md:top-[13vh]">
        <RoomHeader n={7} size="text-[clamp(44px,7vw,120px)] md:text-[clamp(44px,min(7vw,12vh),120px)]" className="flex flex-col items-center">
          Jump
          <br />
          <em className="whitespace-nowrap">off-chip</em>
        </RoomHeader>
        <p className="rise mt-6 max-w-[32rem] md:mt-[2.2vh] text-[15.5px] leading-relaxed text-ink-2 md:text-[16.5px]">
          Four lanes out to the host. Happy to talk GPUs, ML systems, video games, hobbies,
          or what&apos;s next.
        </p>

        {narrow && (
          <>
            <div className="rise pointer-events-auto mt-8 flex flex-col items-center gap-2 sm:flex-row">
              <a href={email.href} className="btn btn-lg btn-hot group !text-[16px] !tracking-[0.02em] !normal-case">
                <Mail className="size-5" />
                {email.value}
                <ArrowUpRight className="size-5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>
              <button onClick={() => copyText(email.value, "Email")} className="btn btn-lg">
                <Copy className="size-[18px]" /> Copy
              </button>
            </div>

            <div className="rise-2 pointer-events-auto mt-3 grid w-full max-w-[760px] grid-cols-1 gap-px border border-white/10 bg-white/10 sm:grid-cols-3">
              {rest.map((c) => {
                const Icon = ICON[c.label as keyof typeof ICON];
                const ext = c.href.startsWith("http");
                return (
                  <a
                    key={c.label}
                    href={c.href}
                    target={ext ? "_blank" : undefined}
                    rel={ext ? "noreferrer" : undefined}
                    onClick={(e) => {
                      if (c.copyable && !/Mobi/i.test(navigator.userAgent)) {
                        e.preventDefault();
                        copyText(c.value, c.label[0] + c.label.slice(1).toLowerCase());
                      }
                    }}
                    className="group flex items-center gap-4 bg-[#09090a]/90 px-5 py-4 text-left transition-colors hover:bg-[#141416]"
                  >
                    <Icon className="size-5 shrink-0 text-ink-3 transition-colors group-hover:text-ember-2" />
                    <span className="min-w-0">
                      <span className="label block !text-[10.5px]">{c.label}</span>
                      <span className="mt-0.5 block truncate text-[15.5px] text-ink">
                        {handle(c.value)}
                      </span>
                    </span>
                  </a>
                );
              })}
            </div>
          </>
        )}
      </div>
      {!narrow && <Lanes />}

      <footer className="label absolute inset-x-0 bottom-[5.4rem] hidden justify-center gap-6 md:flex">
        <span>© {new Date().getFullYear()} Satvik Vejendla</span>
        <span className="text-ink-3/70">Designed &amp; built from scratch · three.js · Next.js</span>
      </footer>
    </section>
  );
}
