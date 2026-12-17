"use client";

import { useActionState, useState } from "react";
import { sendBrief, type BriefResult } from "@/lib/actions/contact";
import { FULL_NAME, MAIL_TO, SOCIAL_LINKS } from "./constants";

const SERVICES = ["Product design", "CGI / Rendering", "Furniture", "Something else"];

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-white/50">{label}</p>
      <div className="mt-1">{children}</div>
    </div>
  );
}

export function BriefPanel() {
  const [state, action, pending] = useActionState<BriefResult | null, FormData>(sendBrief, null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const ready = name.trim() !== "" && /\S+@\S+\.\S+/.test(email) && message.trim() !== "";
  const sent = state?.ok === true;

  const rowClass = "grid grid-cols-[2.5rem_1fr] gap-y-3 border-b border-white/12 py-5 sm:grid-cols-[2.5rem_10rem_1fr]";
  const inputClass =
    "col-span-2 w-full bg-transparent text-white uppercase outline-none placeholder:text-white/35 sm:col-span-1";

  return (
    <section id="contact" className="brief-bg relative min-h-[100dvh] px-4 pt-28 sm:pt-44 pb-24 sm:px-5 lg:pt-[150px]">
      <div className="flex flex-col gap-10 lg:flex-row lg:gap-[25px]">
        <aside className="flex flex-col gap-6 lg:w-[340px] lg:shrink-0">
          <Info label="Direct">
            <a href={`mailto:${MAIL_TO}`} className="transition hover:opacity-60">
              {MAIL_TO}
            </a>
          </Info>
          <Info label="Social">
            <div className="flex gap-4">
              {SOCIAL_LINKS.map((l) => (
                <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" className="transition hover:opacity-60">
                  {l.label}
                </a>
              ))}
            </div>
          </Info>
          <Info label="Response">Within 48 hours, Monday to Friday</Info>
          <Info label="Status">
            <span className="inline-flex items-center gap-2">
              <span className="inline-block h-[6px] w-[6px] rounded-[1px] bg-white" aria-hidden="true" />
              Open for new projects
            </span>
          </Info>
        </aside>

        <form action={action} className="flex w-full max-w-[820px] flex-col rounded-[2px] bg-[#0b0b0b] p-6">
          <div className="mb-8 flex items-start justify-between">
            <div>
              <p>New brief</p>
              <p className="text-white/50">To {FULL_NAME}</p>
            </div>
            <p className="text-white/50">No. 001</p>
          </div>

          {sent ? (
            <div className="flex min-h-[420px] flex-col justify-center gap-3">
              <p className="text-[22px] tracking-[-0.03em]">Brief received.</p>
              <p className="text-white/50">Thanks, {name || "friend"}. I&apos;ll get back to you soon.</p>
            </div>
          ) : (
            <>
              {/* honeypot */}
              <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />

              <label className={rowClass}>
                <span className="text-white/50">01</span>
                <span>Name</span>
                <input name="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" required maxLength={120} className={inputClass} />
              </label>

              <label className={rowClass}>
                <span className="text-white/50">02</span>
                <span>Email</span>
                <input name="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@studio.com" required maxLength={200} className={inputClass} />
              </label>

              <div role="group" aria-labelledby="brief-services" className={rowClass}>
                <span className="text-white/50">03</span>
                <span id="brief-services">Services</span>
                <div className="col-span-2 flex flex-wrap gap-x-6 gap-y-3 sm:col-span-1">
                  {SERVICES.map((s) => (
                    <label key={s} className="flex cursor-pointer items-center gap-2">
                      <input type="checkbox" name="services" value={s} className="peer sr-only" />
                      <span className="flex h-[11px] w-[11px] items-center justify-center rounded-[2px] border border-white/70 peer-checked:bg-white peer-focus-visible:outline peer-focus-visible:outline-1 peer-focus-visible:outline-white" aria-hidden="true" />
                      {s}
                    </label>
                  ))}
                </div>
              </div>

              <label className={`${rowClass} flex-1 border-b-0`}>
                <span className="text-white/50">04</span>
                <span>Message</span>
                <textarea
                  name="message"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell me about the project, the timeline and anything else that helps"
                  required
                  maxLength={5000}
                  rows={10}
                  className={`${inputClass} resize-none`}
                />
              </label>

              <div className="mt-4 border-t border-white/12 pt-6">
                <button
                  type="submit"
                  disabled={!ready || pending}
                  className="flex w-full items-center justify-between rounded-[2px] bg-[#1c1c1c] px-3 py-3 text-left transition enabled:hover:bg-[#efefef] enabled:hover:text-[#111] disabled:cursor-not-allowed"
                >
                  <span className={ready ? "" : "text-white/70"}>{pending ? "Sending…" : "Send message"}</span>
                  <span className="flex items-center gap-2 text-white/40">
                    {state?.ok === false ? state.error : ready ? "Ready" : "Fill in 01, 02 and 04"}
                    <span className="inline-block h-[6px] w-[6px] rounded-[1px] bg-current" aria-hidden="true" />
                  </span>
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </section>
  );
}
