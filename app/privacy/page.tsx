import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy Policy — Bautista de la Torre" };

export default function PrivacyPage() {
  return (
    <div className="mono-site w-full flex-1">
    <main className="mx-auto max-w-2xl px-5 py-20 text-sm leading-relaxed normal-case">
      <h1 className="text-2xl font-semibold">Privacy Policy</h1>
      <p className="mt-2 text-white/50">Last updated: December 17, 2026</p>

      <p className="mt-8">
        This website (bautidelatorre.vercel.app) is the portfolio of Bautista de la Torre, industrial designer based in
        Córdoba, Argentina. It includes a private administration area, “Bata Studio CRM”, used only by Bautista to
        manage his own work contacts.
      </p>

      <h2 className="mt-8 text-lg font-semibold">Public website</h2>
      <p className="mt-2">
        The public pages do not require an account. If you send a message through the contact form, your name, email
        and message are delivered to Bautista by email and used only to answer you. Links shared by email may record
        when they are opened, to know if the information was useful.
      </p>

      <h2 className="mt-8 text-lg font-semibold">Google user data (Bata Studio CRM)</h2>
      <p className="mt-2">
        The CRM connects to Bautista’s own Google account, with his consent, and is not offered to other users. It
        requests these permissions:
      </p>
      <ul className="mt-2 list-disc space-y-1 pl-5">
        <li>Gmail read-only: to find the emails exchanged with the studios he contacts and show them in the CRM.</li>
        <li>Gmail send: to send the emails he writes from the CRM.</li>
        <li>Google Calendar events: to create meetings with a Google Meet link and show his upcoming meetings.</li>
      </ul>
      <p className="mt-2">
        Only the minimum data is stored (sender, date, subject and a short excerpt of emails with those studios, and
        meeting details) in a private database. Google user data is not sold, shared with third parties, or used for
        advertising. Short excerpts of replies may be processed by an AI service (Anthropic) only to classify the
        interest of each reply, without being used to train models. The use of information received from Google APIs
        adheres to the{" "}
        <a className="underline" href="https://developers.google.com/terms/api-services-user-data-policy">
          Google API Services User Data Policy
        </a>
        , including the Limited Use requirements.
      </p>

      <h2 className="mt-8 text-lg font-semibold">Revoking access and deleting data</h2>
      <p className="mt-2">
        Access can be revoked at any time from the CRM settings or from{" "}
        <a className="underline" href="https://myaccount.google.com/permissions">
          myaccount.google.com/permissions
        </a>
        . To request deletion of any data about you, write to the contact email below.
      </p>

      <h2 className="mt-8 text-lg font-semibold">Contact</h2>
      <p className="mt-2">
        Bautista de la Torre · Córdoba, Argentina ·{" "}
        <a className="underline" href="mailto:bautidelatorre@gmail.com">
          bautidelatorre@gmail.com
        </a>
      </p>
    </main>
    </div>
  );
}
