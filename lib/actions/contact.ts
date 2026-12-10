"use server";

import { z } from "zod";

const CONTACT_TO = "bautidelatorre@gmail.com";

const Brief = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.email().max(200),
  services: z.array(z.string().max(40)).max(10),
  message: z.string().trim().min(1).max(5000),
  website: z.string().max(0), // honeypot: real people leave it empty
});

export type BriefResult = { ok: true } | { ok: false; error: string };

export async function sendBrief(_prev: BriefResult | null, formData: FormData): Promise<BriefResult> {
  const parsed = Brief.safeParse({
    name: formData.get("name") ?? "",
    email: formData.get("email") ?? "",
    services: formData.getAll("services").map(String),
    message: formData.get("message") ?? "",
    website: formData.get("website") ?? "",
  });
  if (!parsed.success) {
    return { ok: false, error: "Check your name, email and message." };
  }
  const { name, email, services, message } = parsed.data;

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error("sendBrief: RESEND_API_KEY is not set");
    return { ok: false, error: "The form isn't connected yet. Please email me directly." };
  }

  const text = [
    `Name: ${name}`,
    `Email: ${email}`,
    `Services: ${services.length > 0 ? services.join(", ") : "—"}`,
    "",
    message,
  ].join("\n");

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: process.env.CONTACT_FROM ?? "Portfolio <onboarding@resend.dev>",
      to: [process.env.CONTACT_TO ?? CONTACT_TO],
      reply_to: email,
      subject: `New brief from ${name}`,
      text,
    }),
  });

  if (!res.ok) {
    console.error("sendBrief: Resend error", res.status, await res.text().catch(() => ""));
    return { ok: false, error: "Something went wrong sending your message. Please try again." };
  }
  return { ok: true };
}
