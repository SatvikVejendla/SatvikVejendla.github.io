"use client";

import { useEffect } from "react";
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

/** What each lane carries off the board, besides the address itself. */
const OPEN: Record<string, string> = { EMAIL: "Write an email", PHONE: "Call me", LINKEDIN: "Open profile", GITHUB: "See my code" };
const COPY: Record<string, string> = { EMAIL: "Copy address", PHONE: "Copy number", LINKEDIN: "Copy link", GITHUB: "Copy link" };
const nice = (label: string) => ({ LINKEDIN: "LinkedIn", GITHUB: "GitHub" })[label] ?? label[0] + label.slice(1).toLowerCase();
const handle = (v: string) => v.replace(/^(linkedin\.com\/in\/|github\.com\/)/, "@");

/**
 * One card per lane of the edge connector, wired into its gold fingers. The
 * picked lane lights up and carries on off the board, to what you can do there.
 */
function Lanes() {
  const lane = useApp((s) => s.lane);
  const set = useApp((s) => s.set);
  const cards = usePin<HTMLDivElement>(
    CONTACT.map((_, i) => `edge-${i}`),
    (el, p) => {
      el.style.transform = `matrix(1, ${p.rise}, 0, 1, ${p.x}, ${p.y}) translate(-50%, -100%)`;
      el.style.visibility = p.on ? "visible" : "hidden";
    },
  );
  const cables = usePin<HTMLDivElement>(
    CONTACT.map((_, i) => `edge-${i}-out`),
    (el, p) => {
      el.style.transform = `matrix(1, ${p.rise}, 0, 1, ${p.x}, ${p.y})`;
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
          onPointerEnter: () => set({ lane: i, hover: `edge-${i}` }),
          onPointerLeave: () => set({ hover: null }),
          onFocus: () => set({ lane: i }),
        };
        return (
          <div key={c.label}>
            <div
              ref={(el) => {
                cards.current[i] = el;
              }}
              className="absolute top-0 left-0 flex origin-top-left flex-col items-center"
            >
              <a
                {...link(c)}
                {...pick}
                className={`pointer-events-auto flex w-[min(20.5vw,33vh)] items-center gap-[clamp(10px,1vw,16px)] border px-[clamp(12px,1.2vw,20px)] py-[clamp(9px,1.6vh,15px)] transition-colors duration-200 ${on ? "border-ember bg-ember text-[#0a0605]" : "border-white/20 bg-[#09090a]/90 text-ink"}`}
              >
                <Icon className={`size-[clamp(18px,1.6vw,24px)] shrink-0 ${on ? "" : "text-ink-2"}`} />
                <span className="min-w-0">
                  <span className={`block text-[clamp(12px,0.95vw,14px)] leading-tight ${on ? "text-black/70" : "text-ink-2"}`}>{nice(c.label)}</span>
                  <span className="mt-0.5 block truncate text-[clamp(14.5px,min(1.28vw,2.1vh),21px)] leading-tight font-semibold">{handle(c.value)}</span>
                </span>
              </a>
              <span className={`h-[clamp(18px,4.4vh,44px)] w-px transition-colors duration-200 ${on ? "bg-ember" : "bg-white/30"}`} />
            </div>
            <div
              ref={(el) => {
                cables.current[i] = el;
              }}
              className="absolute top-0 left-0 origin-top-left pt-[clamp(8px,2vh,20px)] text-[clamp(15px,min(1.28vw,2.05vh),21px)] leading-[1.6] whitespace-nowrap"
            >
              <span
                className={`absolute top-0 bottom-[0.8em] left-0 w-px origin-top bg-ember ${on ? "scale-y-100 transition-transform duration-300 ease-out" : "scale-y-0"}`}
              />
              {[0, 1].map((k) => {
                const cls = `group flex items-center ${on ? "pointer-events-auto visible translate-x-0 opacity-100 transition-all duration-300 ease-out" : "invisible -translate-x-2 opacity-0"}`;
                const style = on ? { transitionDelay: `${90 + k * 55}ms` } : undefined;
                const Mark = k ? Copy : ArrowUpRight;
                const body = (
                  <>
                    <span className="h-px w-4 bg-ember" />
                    <Mark className="mr-2.5 ml-2 size-[0.95em] text-ember-2" />
                    <span className="font-medium text-ink underline decoration-transparent decoration-2 underline-offset-4 transition-colors [text-shadow:0_1px_10px_#000] group-hover:decoration-ember">
                      {k ? COPY[c.label] : OPEN[c.label]}
                    </span>
                  </>
                );
                return k ? (
                  <button key={k} onClick={() => copyText(c.value, c.copyable ? nice(c.label) : `${nice(c.label)} link`)} className={cls} style={style}>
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

export function Contact() {
  const narrow = useNarrow();
  // On a phone the links are a plain list, so the whole connector lights up.
  useEffect(() => {
    useApp.getState().set({ lane: narrow ? null : 0 });
  }, [narrow]);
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

      <footer className="label absolute inset-x-0 bottom-[5.4rem] hidden justify-center gap-6 md:flex [@media(max-height:780px)]:hidden">
        <span>© {new Date().getFullYear()} Satvik Vejendla</span>
        <span className="text-ink-3/70">Designed &amp; built from scratch · three.js · Next.js</span>
      </footer>
    </section>
  );
}
