"use client";

import { CONTACT } from "@/lib/data";
import { useApp } from "@/lib/store";
import { ArrowUpRight, Copy, Github, Linkedin, Mail, Phone } from "../icons";
import { spot } from "./shared";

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
          background:
            "radial-gradient(70% 60% at 50% 38%, rgb(5 5 6 / 0.82), rgb(5 5 6 / 0.35) 70%, transparent)",
        }}
      />
      <div className="absolute inset-x-5 top-[18vh] flex flex-col items-center text-center md:top-[16vh]">
        <div className="label rise flex items-center gap-3">
          <span className="text-ember">07</span>
          <span className="h-px w-8 bg-white/15" />
          <span>Contact · off-chip</span>
        </div>
        <h2 className="display rise-2 mt-6 text-[clamp(56px,9vw,156px)]">
          Let&apos;s build
          <br />
          something <em>fast.</em>
        </h2>
        <p className="rise mt-6 max-w-[32rem] text-[15.5px] leading-relaxed text-ink-2 md:text-[17px]">
          Happy to talk GPUs, ML systems, robotics, or whatever you&apos;re building. The quickest way
          in is email.
        </p>

        <div className="rise pointer-events-auto mt-9 flex flex-col items-center gap-3 sm:flex-row">
          <a
            href={email.href}
            className="group flex h-13 items-center gap-3 rounded-full bg-ember pr-5 pl-6 text-[15px] font-medium text-black shadow-[0_14px_50px_-12px_rgb(255_90_31/0.9)] transition-transform hover:-translate-y-0.5"
          >
            <Mail className="size-4" />
            {email.value}
            <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </a>
          <button
            onClick={() => copyText(email.value, "Email")}
            className="glass-soft flex h-13 items-center gap-2 rounded-full px-5 text-[14px] text-ink-2 transition-colors hover:text-ink"
          >
            <Copy className="size-4" /> Copy
          </button>
        </div>

        <div className="rise-2 pointer-events-auto mt-4 grid w-full max-w-[680px] grid-cols-1 gap-2.5 sm:grid-cols-3">
          {rest.map((c) => {
            const Icon = ICON[c.label as keyof typeof ICON];
            const ext = c.href.startsWith("http");
            return (
              <a
                key={c.label}
                href={c.href}
                target={ext ? "_blank" : undefined}
                rel={ext ? "noreferrer" : undefined}
                onPointerMove={spot}
                onClick={(e) => {
                  if (c.copyable && !/Mobi/i.test(navigator.userAgent)) {
                    e.preventDefault();
                    copyText(c.value, c.label[0] + c.label.slice(1).toLowerCase());
                  }
                }}
                className="spot glass group relative flex items-center gap-3 rounded-2xl px-4 py-3.5 text-left transition-transform hover:-translate-y-0.5"
              >
                <span className="grid size-9 place-items-center rounded-xl bg-white/[0.05] text-ink-2 group-hover:text-ember-2">
                  <Icon className="size-4" />
                </span>
                <span className="min-w-0">
                  <span className="label block !text-[9.5px]">{c.label}</span>
                  <span className="block truncate text-[13px] text-ink">
                    {c.value.replace(/^(linkedin\.com\/in\/|github\.com\/)/, "@")}
                  </span>
                </span>
              </a>
            );
          })}
        </div>
      </div>

      <footer className="label absolute inset-x-0 bottom-[5.2rem] hidden justify-center gap-6 md:flex">
        <span>© {new Date().getFullYear()} Satvik Vejendla</span>
        <span className="text-ink-3/70">Designed &amp; built from scratch · three.js · Next.js</span>
      </footer>
    </section>
  );
}
