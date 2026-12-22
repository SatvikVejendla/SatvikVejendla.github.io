"use client";

import { CONTACT } from "@/lib/data";
import { useApp } from "@/lib/store";
import { ArrowUpRight, Copy, Github, Linkedin, Mail, Phone } from "../icons";
import { RoomHeader } from "./shared";

const ICON = { EMAIL: Mail, PHONE: Phone, LINKEDIN: Linkedin, GITHUB: Github } as const;

export async function copyText(text: string, what: string) {
  try {
    await navigator.clipboard.writeText(text);
    useApp.getState().notify(`${what} copied`);
  } catch {
    useApp.getState().notify(text);
  }
}

export function Contact() {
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
        <RoomHeader n={7} size="text-[clamp(44px,7vw,120px)]" className="flex flex-col items-center">
          Jump
          <br />
          <em className="whitespace-nowrap">off-chip</em>
        </RoomHeader>
        <p className="rise mt-6 max-w-[32rem] text-[15.5px] leading-relaxed text-ink-2 md:text-[16.5px]">
          Four lanes out to the host. Happy to talk GPUs, ML systems, video games, hobbies,
          or what&apos;s next.
        </p>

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
                    {c.value.replace(/^(linkedin\.com\/in\/|github\.com\/)/, "@")}
                  </span>
                </span>
              </a>
            );
          })}
        </div>
      </div>

      <footer className="label absolute inset-x-0 bottom-[5.4rem] hidden justify-center gap-6 md:flex">
        <span>© {new Date().getFullYear()} Satvik Vejendla</span>
        <span className="text-ink-3/70">Designed &amp; built from scratch · three.js · Next.js</span>
      </footer>
    </section>
  );
}
