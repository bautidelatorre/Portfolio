"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { disconnectGmailAction, saveGoals } from "@/lib/actions/studios";
import type { CrmGoals } from "@/lib/crm/kv";
import type { Rates } from "@/lib/crm/rates";
import { RatesEditor } from "./RatesEditor";

const field = "mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm";

export function Settings({
  gmail,
  goals,
  rates,
  hasAi,
  notice,
  callbackUrl,
}: {
  gmail: { email: string; connectedAt: string; canSend: boolean; canMeet: boolean } | null;
  goals: CrmGoals;
  rates: Rates;
  hasAi: boolean;
  notice: string | null;
  callbackUrl: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [g, setG] = useState(goals);
  const [saved, setSaved] = useState<string | null>(null);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <section className="rounded-2xl border border-border bg-white p-5 text-sm">
        <h3 className="text-base font-semibold">Conexión con Gmail</h3>
        {notice === "ok" && <p className="mt-2 rounded-lg bg-emerald-50 p-3 text-emerald-700">Gmail conectado ✓</p>}
        {notice?.startsWith("error:") && (
          <p className="mt-2 rounded-lg bg-red-50 p-3 text-red-600">No se pudo conectar: {notice.slice(6)}</p>
        )}
        {gmail ? (
          <>
            <p className="mt-2">
              Conectado como <strong>{gmail.email}</strong>. El panel lee los mails que mandás y recibís de cada
              estudio y se actualiza solo cada minuto mientras está abierto.
              {gmail.canSend
                ? " También podés enviar los mails desde la ficha de cada estudio."
                : ""}
            </p>
            {gmail.canSend && !gmail.canMeet && (
              <div className="mt-3 rounded-lg bg-yellow-50 p-3 text-yellow-900">
                Para crear links de Google Meet automáticos en las reuniones falta el permiso de Calendar. Antes, en
                Google Cloud (proyecto “Bata Studio CRM”): activá la{" "}
                <a className="underline" href="https://console.cloud.google.com/apis/library/calendar-json.googleapis.com" target="_blank" rel="noreferrer">
                  Google Calendar API
                </a>{" "}
                y agregá el permiso <code>calendar.events</code> en la pantalla de consentimiento. Después:{" "}
                <a href="/api/gmail/connect" className="font-medium underline">
                  Reconectar Gmail
                </a>
              </div>
            )}
            {!gmail.canSend && (
              <div className="mt-3 rounded-lg bg-yellow-50 p-3 text-yellow-900">
                Para enviar mails desde la app falta el permiso de envío.{" "}
                <a href="/api/gmail/connect" className="font-medium underline">
                  Reconectar Gmail
                </a>
              </div>
            )}
            <button
              type="button"
              disabled={isPending}
              onClick={() =>
                startTransition(async () => {
                  if (!confirm("¿Desconectar Gmail?")) return;
                  await disconnectGmailAction();
                  router.refresh();
                })
              }
              className="mt-3 rounded-full border border-border px-4 py-1.5 hover:bg-black/5"
            >
              Desconectar
            </button>
          </>
        ) : (
          <>
            <p className="mt-2">
              Conectá tu Gmail para que el CRM detecte solo los mails que mandás, las respuestas de los estudios y el
              interés que muestran, y enviar los mails desde la ficha de cada estudio. No puede borrar nada.
            </p>
            <a
              href="/api/gmail/connect"
              className="mt-3 inline-block rounded-full bg-foreground px-4 py-2 font-medium text-background hover:opacity-85"
            >
              Conectar Gmail
            </a>
            <details className="mt-4 text-muted">
              <summary className="cursor-pointer">Si Google muestra un error (pasos de una sola vez)</summary>
              <ol className="mt-2 list-decimal space-y-1 pl-5">
                <li>
                  En Google Cloud Console, en el mismo proyecto del login del admin, activá la{" "}
                  <a className="underline" href="https://console.cloud.google.com/apis/library/gmail.googleapis.com" target="_blank" rel="noreferrer">
                    Gmail API
                  </a>
                  .
                </li>
                <li>
                  En APIs y servicios → Credenciales → tu cliente OAuth, agregá este URI de redireccionamiento:{" "}
                  <code className="break-all rounded bg-black/5 px-1">{callbackUrl}</code>
                </li>
                <li>
                  En la pantalla de consentimiento OAuth, agregá los permisos <code>gmail.readonly</code> y{" "}
                  <code>gmail.send</code> y <code>calendar.events</code> (y activá también la Google Calendar API). Si la app
                  está en modo “Prueba”, pasala a “En producción” (si no, Google corta la conexión cada 7 días).
                  Al conectar te va a avisar que la app no está verificada: tocá “Avanzado” y seguí.
                </li>
              </ol>
            </details>
          </>
        )}
        <p className="mt-4 text-xs text-muted">
          Clasificación automática del interés de cada respuesta:{" "}
          {hasAi ? "activada ✓" : "desactivada (falta ANTHROPIC_API_KEY en Vercel). Podés marcarlo a mano."}
        </p>
      </section>

      <section className="rounded-2xl border border-border bg-white p-5 text-sm">
        <h3 className="text-base font-semibold">Metas (para las misiones y el score)</h3>
        <form
          className="mt-3 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            startTransition(async () => {
              const r = await saveGoals(g);
              setSaved(r.error ? `Error: ${r.error}` : "Guardado ✓");
              router.refresh();
            });
          }}
        >
          <label className="block">
            Mails nuevos para mandar por día
            <input type="number" min={0} value={g.dailyNewEmails} onChange={(e) => setG({ ...g, dailyNewEmails: Number(e.target.value) })} className={field} />
          </label>
          <label className="block">
            Responder a los estudios en menos de (horas)
            <input type="number" min={1} value={g.replyWithinHours} onChange={(e) => setG({ ...g, replyWithinHours: Number(e.target.value) })} className={field} />
          </label>
          <label className="block">
            Hacer seguimiento si no responden en (días)
            <input type="number" min={1} value={g.followUpAfterDays} onChange={(e) => setG({ ...g, followUpAfterDays: Number(e.target.value) })} className={field} />
          </label>
          <button type="submit" disabled={isPending} className="rounded-full bg-foreground px-4 py-2 font-medium text-background hover:opacity-85 disabled:opacity-50">
            Guardar metas
          </button>
          {saved && <span className="ml-3 text-muted">{saved}</span>}
        </form>
      </section>
      <RatesEditor rates={rates} />
    </div>
  );
}
