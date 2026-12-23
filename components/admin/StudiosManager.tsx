"use client";

import { Fragment, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { BRAND_CATEGORIES, brandDraft } from "@/lib/studios/potential-brands";
import type { StudioRow } from "@/lib/db/schema";
import { NICHES, addNicheLink, guessStudioNiche, nicheUrl } from "@/lib/niches";
import { TEMPLATE_LABELS, replyTemplate, type TemplateId } from "@/lib/studios/replies";
import type { Rates } from "@/lib/crm/rates";
import type { LinkClickRow } from "@/lib/db/schema";
import { QuoteCalculator } from "@/components/admin/crm/QuoteCalculator";
import { fmtDateTime } from "@/lib/crm/time";
import {
  createStudio,
  deleteStudio,
  seedStudios,
  sendStudioEmail,
  setStudioInterest,
  setStudioStatus,
  updateStudio,
  type StudioInput,
} from "@/lib/actions/studios";
import { InterestBadge } from "@/components/admin/crm/ui";
import {
  INTEREST_LABELS,
  STATUS_LABELS,
  SERVICE_LABELS,
  buildMessage,
  contactUrl,
  gmailComposeHref,
  isEmail,
  parseServices,
  type StudioStatus,
} from "@/lib/studios/templates";

const STATUSES = Object.keys(STATUS_LABELS) as StudioStatus[];

function gmailQuery(contact: string) {
  const c = contact.trim().toLowerCase().replace(/^formulario en\s+/, "");
  if (!c) return null;
  if (isEmail(c)) return c;
  try {
    return new URL(c.startsWith("http") ? c : `https://${c}`).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

const EMPTY: StudioInput = {
  name: "",
  location: "",
  language: "en",
  priority: 2,
  services: "",
  whatTheyDo: "",
  offerNote: "",
  contact: "",
  status: "pending",
  notes: "",
};

const STATUS_STYLES: Record<StudioStatus, string> = {
  pending: "bg-black/5 text-foreground",
  sent: "bg-blue-50 text-blue-700",
  replied: "bg-green-50 text-green-700",
  client: "bg-emerald-600 text-white",
  no_reply: "bg-amber-50 text-amber-700",
  rejected: "bg-red-50 text-red-700",
  discarded: "bg-black/5 text-muted line-through",
};

const field = "mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm";

export function StudiosManager({
  studios,
  openId,
  sendMode = "none",
  rates,
  clicks = [],
  replySubjects = {},
  mode = "studios",
}: {
  mode?: "studios" | "brands";
  studios: StudioRow[];
  openId?: number;
  sendMode?: "none" | "reconnect" | "ready";
  rates: Rates;
  clicks?: LinkClickRow[];
  replySubjects?: Record<number, string>;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  // Default view: only studios still to contact, so a studio that already got
  // a mail disappears from here and can't be written to twice by mistake.
  const [filter, setFilter] = useState<"all" | StudioStatus>(() => {
    const opened = studios.find((s) => s.id === openId);
    if (mode === "brands") return "all";
    return opened ? (opened.status as StudioStatus) : "pending";
  });
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  function act(fn: () => Promise<{ error?: string }>, after?: () => void) {
    setError(null);
    startTransition(async () => {
      const result = await fn();
      if (result.error) setError(result.error);
      else after?.();
      router.refresh();
    });
  }

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: studios.length };
    for (const s of studios) {
      const key = s.status === "pending" && s.lastContactAt ? "sent" : s.status;
      c[key] = (c[key] ?? 0) + 1;
    }
    return c;
  }, [studios]);

  const visible =
    filter === "all"
      ? studios
      : filter === "pending"
        ? studios.filter((s) => s.status === "pending" && !s.lastContactAt)
        : studios.filter((s) => s.status === filter);

  return (
    <div className="mt-6">
      {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}
      {notice && <p className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</p>}

      <div className="flex flex-wrap items-center gap-2 text-sm">
        {(["all", ...STATUSES] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setFilter(s)}
            className={`rounded-full border px-3 py-1 transition ${
              filter === s ? "border-foreground bg-foreground text-background" : "border-border"
            }`}
          >
            {s === "all" ? "Todos" : STATUS_LABELS[s]} ({counts[s] ?? 0})
          </button>
        ))}
        <div className={`ml-auto gap-2 ${mode === "brands" ? "hidden" : "flex"}`}>
          <button
            type="button"
            disabled={isPending}
            onClick={() => act(seedStudios)}
            className="rounded-full border border-border px-4 py-1.5 transition hover:bg-black/5 disabled:opacity-50"
          >
            Cargar lista inicial
          </button>
          <button
            type="button"
            onClick={() => setAdding((v) => !v)}
            className="rounded-full bg-foreground px-4 py-1.5 font-medium text-background transition hover:opacity-85"
          >
            {adding ? "Cancelar" : "Agregar estudio"}
          </button>
        </div>
      </div>

      {adding && (
        <div className="mt-4 rounded-xl border border-border p-4">
          <StudioForm
            initial={EMPTY}
            submitLabel="Guardar estudio"
            disabled={isPending}
            onSubmit={(values) => act(() => createStudio(values), () => setAdding(false))}
          />
        </div>
      )}

      {mode === "brands" && (
        <p className="mt-4 rounded-xl bg-black/[0.03] p-3 text-sm text-muted">
          Marcas de producto de EE.UU. y Europa, agrupadas por rubro. Los seguidores están sin confirmar: abrí
          su Instagram antes de escribirles. El primer mensaje de cada una es el borrador del documento{" "}
          <a href="https://claude.ai/artifact/8ZQnUQ8VoSzMqSKLePne63" target="_blank" rel="noreferrer" className="underline">
            Mensajes para las 10 marcas
          </a>
          ; si lo editaste ahí, copiá la versión nueva.
        </p>
      )}

      {studios.length === 0 && mode === "studios" && (
        <p className="mt-8 text-sm text-muted">
          Todavía no hay estudios. Tocá “Cargar lista inicial” para cargar los 16 estudios de la
          investigación, o agregá uno a mano.
        </p>
      )}

      <div className="mt-6 space-y-3">
        {(mode === "brands" ? sortByCategory(visible) : visible).map((studio, i, list) => (
          <Fragment key={`${studio.id}-${new Date(studio.updatedAt).getTime()}`}>
          {mode === "brands" && studio.category !== list[i - 1]?.category && (
            <h3 className="pt-4 text-sm font-semibold first:pt-0">
              {studio.category || "Sin rubro"}{" "}
              <span className="font-normal text-muted">
                ({list.filter((s) => s.category === studio.category).length})
              </span>
            </h3>
          )}
          <StudioCard
            studio={studio}
            startOpen={studio.id === openId}
            sendMode={sendMode}
            rates={rates}
            clicks={clicks.filter((c) => c.studioId === studio.id)}
            replySubject={replySubjects[studio.id]}
            onSend={(subject, body, done, allowRepeat, reply) => {
              setError(null);
              setNotice(null);
              startTransition(async () => {
                let result = await sendStudioEmail(studio.id, subject, body, allowRepeat, reply);
                if (
                  result.error?.startsWith("Ya le mandaste") &&
                  confirm(`${result.error}\n\n¿Seguro que querés mandarle otro?`)
                ) {
                  result = await sendStudioEmail(studio.id, subject, body, true);
                }
                if (result.error && !result.error.startsWith("Ya le mandaste")) setError(result.error);
                else if (!result.error) {
                  done();
                  setNotice(
                    reply
                      ? `Respuesta enviada a ${studio.name} ✓`
                      : `Mail enviado a ${studio.name} ✓. Pasó a "Mail enviado" y ya no aparece en "Por contactar".`
                  );
                }
                router.refresh();
              });
            }}
            disabled={isPending}
            onInterest={(interest) => act(() => setStudioInterest(studio.id, interest))}
            onStatus={(status) => act(() => setStudioStatus(studio.id, status))}
            onSave={(values, done) => act(() => updateStudio(studio.id, values), done)}
            onDelete={() => {
              if (confirm(`¿Borrar "${studio.name}"?`)) act(() => deleteStudio(studio.id));
            }}
          />
          </Fragment>
        ))}
      </div>
    </div>
  );
}

// Clientes potenciales: brands grouped by category, in the research order.
function sortByCategory(list: StudioRow[]) {
  const rank = (c: string) => {
    const i = (BRAND_CATEGORIES as readonly string[]).indexOf(c);
    return i === -1 ? 99 : i;
  };
  return [...list].sort((a, b) => rank(a.category) - rank(b.category));
}

function StudioCard({
  studio,
  startOpen,
  sendMode,
  rates,
  clicks,
  replySubject,
  onSend,
  disabled,
  onInterest,
  onStatus,
  onSave,
  onDelete,
}: {
  studio: StudioRow;
  startOpen: boolean;
  sendMode: "none" | "reconnect" | "ready";
  rates: Rates;
  clicks: LinkClickRow[];
  replySubject?: string;
  onSend: (subject: string, body: string, done: () => void, allowRepeat: boolean, reply: boolean) => void;
  disabled: boolean;
  onInterest: (interest: string) => void;
  onStatus: (status: string) => void;
  onSave: (values: StudioInput, done: () => void) => void;
  onDelete: () => void;
}) {
  const [open, setOpen] = useState<"message" | "edit" | null>(startOpen ? "message" : null);
  const generated = useMemo(() => brandDraft(studio.name) ?? buildMessage(studio), [studio]);
  const contacted = studio.status !== "pending" || !!studio.lastContactAt;
  const replied = !!replySubject || ["replied", "client"].includes(studio.status);
  const suggested: TemplateId = !contacted
    ? "first"
    : !replied
      ? "followup"
      : studio.interest === "meeting"
        ? "meeting"
        : studio.interest === "none"
          ? "rejected"
          : studio.interest === "high"
            ? "price"
            : "thinking";
  const [template, setTemplate] = useState<TemplateId>(suggested);
  const reSubject = `Re: ${(replySubject || generated.subject).replace(/^re:\s*/i, "")}`;
  const [subject, setSubject] = useState(suggested === "first" ? generated.subject : reSubject);
  const [body, setBody] = useState(
    suggested === "first" ? generated.body : replyTemplate(suggested, studio, rates)
  );
  const [quoting, setQuoting] = useState(false);
  const realClicks = [...clicks].sort((a, b) => new Date(b.clickedAt).getTime() - new Date(a.clickedAt).getTime());

  function pickTemplate(id: TemplateId) {
    setTemplate(id);
    if (id === "first") {
      setSubject(generated.subject);
      setBody(generated.body);
    } else {
      setSubject(reSubject);
      setBody(replyTemplate(id, studio, rates));
    }
  }
  const [copied, setCopied] = useState(false);
  const [sentOk, setSentOk] = useState(false);
  const guessedNiche = useMemo(
    () => guessStudioNiche(`${studio.name} ${studio.whatTheyDo} ${studio.offerNote} ${studio.notes}`),
    [studio]
  );
  const [niche, setNiche] = useState(guessedNiche ?? NICHES[0]!.slug);
  const nicheLinked = body.includes(nicheUrl(niche));

  const status = (STATUSES.includes(studio.status as StudioStatus)
    ? studio.status
    : "pending") as StudioStatus;
  const email = isEmail(studio.contact) ? studio.contact.trim() : null;
  const url = contactUrl(studio.contact);

  async function copy() {
    await navigator.clipboard.writeText(`${subject}\n\n${body}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div
      id={`studio-${studio.id}`}
      className={`scroll-mt-6 rounded-xl border p-4 ${startOpen ? "border-foreground" : "border-border"}`}
    >
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1 basis-full sm:basis-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-semibold">{studio.name}</h2>
            <span className="rounded-full bg-black/5 px-2 py-0.5 text-xs">
              Prioridad {studio.priority}
            </span>
            <span className="rounded-full bg-black/5 px-2 py-0.5 text-xs uppercase">
              {studio.language === "es" ? "Español" : "English"}
            </span>
            <span className={`rounded-full px-2 py-0.5 text-xs ${STATUS_STYLES[status]}`}>
              {STATUS_LABELS[status]}
            </span>
            <InterestBadge interest={studio.interest} />
            {studio.instagram && (
              <a
                href={studio.instagram}
                target="_blank"
                rel="noreferrer"
                className="rounded-full bg-pink-50 px-2 py-0.5 text-xs text-pink-700 hover:underline"
              >
                Instagram ↗
              </a>
            )}
            {realClicks.length > 0 && (
              <span
                className="rounded-full bg-sky-50 px-2 py-0.5 text-xs text-sky-700"
                title={realClicks.map((c) => `${fmtDateTime(c.clickedAt)} · ${c.url}`).join("\n")}
              >
                Abrió tus links {realClicks.length === 1 ? "1 vez" : `${realClicks.length} veces`} · último{" "}
                {fmtDateTime(realClicks[0]!.clickedAt)}
              </span>
            )}
          </div>
          {studio.interestSummary && (
            <p className="mt-2 rounded-lg bg-black/[0.03] p-2 text-sm">
              <span className="font-medium">Última respuesta: </span>
              {studio.interestSummary}{" "}
              {studio.interest === "meeting" && (
                <a
                  href={`/admin/studios?tab=calendario&new=${studio.id}`}
                  className="ml-1 rounded-full bg-violet-600 px-2.5 py-0.5 text-xs font-medium text-white"
                >
                  Agendar reunión
                </a>
              )}
            </p>
          )}
          <p className="mt-0.5 text-sm text-muted">{studio.location}</p>
          {studio.whatTheyDo && <p className="mt-2 text-sm">{studio.whatTheyDo}</p>}
          <p className="mt-2 text-sm">
            <span className="font-medium">Ofrecerle: </span>
            {parseServices(studio.services)
              .map((c) => `${c}. ${SERVICE_LABELS[c]}`)
              .join(" · ") || "—"}
            {studio.offerNote && <span className="text-muted"> ({studio.offerNote})</span>}
          </p>
          <p className="mt-1 text-sm">
            <span className="font-medium">Contacto: </span>
            {email ? (
              <span>{email}</span>
            ) : url ? (
              <a href={url} target="_blank" rel="noreferrer" className="underline">
                {studio.contact}
              </a>
            ) : (
              <span className="text-muted">{studio.contact || "—"}</span>
            )}
            {gmailQuery(studio.contact) && (
              <a
                href={`https://mail.google.com/mail/u/0/#search/${encodeURIComponent(gmailQuery(studio.contact)!)}`}
                target="_blank"
                rel="noreferrer"
                className="ml-2 text-xs underline"
              >
                ver en Gmail
              </a>
            )}
            {studio.lastContactAt && (
              <span className="text-muted">
                {" "}
                · último contacto {new Date(studio.lastContactAt).toLocaleDateString("es-AR")}
              </span>
            )}
          </p>
          {studio.notes && <p className="mt-1 text-sm text-muted">Notas: {studio.notes}</p>}
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 text-sm sm:w-auto sm:flex-col sm:items-end">
          <select
            value={status}
            disabled={disabled}
            onChange={(e) => onStatus(e.target.value)}
            className="rounded-lg border border-border px-2 py-1"
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
          <select
            value={studio.interest}
            disabled={disabled}
            onChange={(e) => onInterest(e.target.value)}
            className="rounded-lg border border-border px-2 py-1"
            title="Interés que mostraron"
          >
            <option value="">Interés: sin dato</option>
            {Object.entries(INTEREST_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setOpen(open === "message" ? null : "message")}
              className="rounded-full bg-foreground px-3 py-1 text-background transition hover:opacity-85"
            >
              Mensaje
            </button>
            <button
              type="button"
              onClick={() => setOpen(open === "edit" ? null : "edit")}
              className="rounded-full border border-border px-3 py-1 transition hover:bg-black/5"
            >
              Editar
            </button>
          </div>
        </div>
      </div>

      {open === "message" && (
        <div className="mt-4 space-y-2 border-t border-border pt-4 text-sm">
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(TEMPLATE_LABELS) as TemplateId[]).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => pickTemplate(id)}
                className={`rounded-full border px-3 py-1 text-xs transition ${
                  template === id ? "border-foreground bg-foreground text-background" : "border-border hover:bg-black/5"
                }`}
              >
                {TEMPLATE_LABELS[id]}
                {id === suggested && id !== template ? " ★" : ""}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setQuoting((v) => !v)}
              className="ml-auto rounded-full border border-border px-3 py-1 text-xs hover:bg-black/5"
            >
              {quoting ? "Cerrar cotizador" : "Cotizar"}
            </button>
          </div>
          {template !== "first" && (
            <p className="text-xs text-muted">
              Se envía como respuesta en la misma conversación de Gmail. Completá lo que esté entre [corchetes].
            </p>
          )}
          {quoting && (
            <QuoteCalculator
              rates={rates}
              language={studio.language}
              onInsert={(text) => {
                const lines = body.split("\n");
                const sign = lines.findIndex((l) => /^(saludos|best regards)/i.test(l.trim()));
                if (sign === -1) setBody(`${body}\n\n${text}`);
                else setBody([...lines.slice(0, sign), text, "", ...lines.slice(sign)].join("\n"));
                setQuoting(false);
              }}
            />
          )}
          <label className="block font-medium">Asunto</label>
          <input value={subject} onChange={(e) => setSubject(e.target.value)} className={field} />
          <div className="flex flex-wrap items-center gap-2 rounded-lg bg-violet-50 p-2.5 text-violet-900">
            <span>
              {guessedNiche ? "Rubro detectado:" : "No detecté el rubro, elegilo:"}
            </span>
            <select
              value={niche}
              onChange={(e) => setNiche(e.target.value)}
              className="rounded-md border border-violet-200 bg-white px-2 py-1"
            >
              {NICHES.map((n) => (
                <option key={n.slug} value={n.slug}>
                  {n.labelEs}
                </option>
              ))}
            </select>
            {nicheLinked ? (
              <span className="text-xs">Link del nicho incluido ✓</span>
            ) : (
              <button
                type="button"
                onClick={() => setBody(addNicheLink(body, niche, studio.language))}
                className="rounded-full bg-violet-600 px-3 py-1 text-xs font-medium text-white hover:opacity-85"
              >
                Sugerencia: agregar el link a sus ejemplos
              </button>
            )}
            <a href={nicheUrl(niche)} target="_blank" rel="noreferrer" className="text-xs underline">
              ver nicho
            </a>
          </div>
          <label className="block pt-2 font-medium">Mensaje</label>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={16}
            className={`${field} font-mono text-xs leading-relaxed`}
          />
          <p className="text-xs text-muted">
            Podés retocarlo antes de enviarlo. Recordá adjuntar el PDF de portfolio a los de
            mobiliario.
          </p>
          {sentOk && (
            <p className="rounded-lg bg-emerald-50 p-2 text-emerald-700">Mail enviado desde tu Gmail ✓</p>
          )}
          {email && sendMode === "reconnect" && (
            <p className="text-xs text-muted">
              Para enviar desde acá, reconectá Gmail en{" "}
              <a href="/admin/studios?tab=ajustes" className="underline">
                Ajustes
              </a>{" "}
              (hace falta el permiso de envío).
            </p>
          )}
          <div className="flex flex-wrap gap-2 pt-1">
            {email && sendMode === "ready" && (
              <button
                type="button"
                disabled={disabled}
                onClick={() => {
                  const reply = template !== "first";
                  const already = !reply && contacted;
                  if (
                    !confirm(
                      already
                        ? `Ojo: este estudio figura como "${STATUS_LABELS[status]}" y ya fue contactado. ¿Mandarle otro mail a ${email}?`
                        : `¿Enviar ${reply ? "esta respuesta" : "este mail"} a ${email}?`
                    )
                  )
                    return;
                  onSend(subject, body, () => setSentOk(true), already, reply);
                }}
                className="rounded-full bg-emerald-600 px-4 py-1.5 font-medium text-white transition hover:opacity-90 disabled:opacity-50"
              >
                {disabled ? "Enviando…" : "Enviar desde la app"}
              </button>
            )}
            {email && (
              <a
                href={gmailComposeHref(email, subject, body)}
                target="_blank"
                rel="noreferrer"
                className={
                  sendMode === "ready"
                    ? "rounded-full border border-border px-4 py-1.5 transition hover:bg-black/5"
                    : "rounded-full bg-foreground px-4 py-1.5 font-medium text-background transition hover:opacity-85"
                }
              >
                Abrir en Gmail
              </a>
            )}
            {!email && url && (
              <a
                href={url}
                target="_blank"
                rel="noreferrer"
                className="rounded-full bg-foreground px-4 py-1.5 font-medium text-background transition hover:opacity-85"
              >
                Abrir formulario / web
              </a>
            )}
            <button
              type="button"
              onClick={copy}
              className="rounded-full border border-border px-4 py-1.5 transition hover:bg-black/5"
            >
              {copied ? "Copiado ✓" : "Copiar mensaje"}
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onStatus("sent")}
              className="rounded-full border border-border px-4 py-1.5 transition hover:bg-black/5 disabled:opacity-50"
            >
              Marcar como enviado
            </button>
            <button
              type="button"
              onClick={() => {
                setSubject(generated.subject);
                setBody(generated.body);
              }}
              className="px-2 py-1.5 text-muted hover:text-foreground"
            >
              Restaurar texto
            </button>
          </div>
        </div>
      )}

      {open === "edit" && (
        <div className="mt-4 border-t border-border pt-4">
          <StudioForm
            initial={{
              name: studio.name,
              location: studio.location,
              language: studio.language,
              priority: studio.priority,
              services: studio.services,
              whatTheyDo: studio.whatTheyDo,
              offerNote: studio.offerNote,
              contact: studio.contact,
              status: studio.status,
              notes: studio.notes,
            }}
            submitLabel="Guardar cambios"
            disabled={disabled}
            onSubmit={(values) => onSave(values, () => setOpen(null))}
            onDelete={onDelete}
          />
        </div>
      )}
    </div>
  );
}

function StudioForm({
  initial,
  submitLabel,
  disabled,
  onSubmit,
  onDelete,
}: {
  initial: StudioInput;
  submitLabel: string;
  disabled: boolean;
  onSubmit: (values: StudioInput) => void;
  onDelete?: () => void;
}) {
  const [v, setV] = useState(initial);
  const set = <K extends keyof StudioInput>(k: K, value: StudioInput[K]) =>
    setV((prev) => ({ ...prev, [k]: value }));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(v);
      }}
      className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2"
    >
      <div>
        <label className="block font-medium">Estudio</label>
        <input required value={v.name} onChange={(e) => set("name", e.target.value)} className={field} />
      </div>
      <div>
        <label className="block font-medium">Dónde</label>
        <input value={v.location} onChange={(e) => set("location", e.target.value)} className={field} />
      </div>
      <div>
        <label className="block font-medium">Idioma del mensaje</label>
        <select value={v.language} onChange={(e) => set("language", e.target.value)} className={field}>
          <option value="en">Inglés</option>
          <option value="es">Español</option>
        </select>
      </div>
      <div>
        <label className="block font-medium">Prioridad</label>
        <select
          value={v.priority}
          onChange={(e) => set("priority", Number(e.target.value))}
          className={field}
        >
          <option value={1}>1 (más parecido a Dani)</option>
          <option value={2}>2</option>
          <option value={3}>3</option>
        </select>
      </div>
      <div className="sm:col-span-2">
        <label className="block font-medium">Qué hacen</label>
        <textarea
          value={v.whatTheyDo}
          onChange={(e) => set("whatTheyDo", e.target.value)}
          rows={2}
          className={field}
        />
      </div>
      <div>
        <label className="block font-medium">Servicios a ofrecer (A, B, C, D)</label>
        <input
          value={v.services}
          onChange={(e) => set("services", e.target.value)}
          placeholder="A + B"
          className={field}
        />
        <p className="mt-1 text-xs text-muted">
          A: renders para presentar · B: modelado y catálogo · C: capacidad extra · D: diseño
        </p>
      </div>
      <div>
        <label className="block font-medium">Contacto (mail o web/formulario)</label>
        <input value={v.contact} onChange={(e) => set("contact", e.target.value)} className={field} />
      </div>
      <div className="sm:col-span-2">
        <label className="block font-medium">Nota sobre qué ofrecerle</label>
        <input value={v.offerNote} onChange={(e) => set("offerNote", e.target.value)} className={field} />
      </div>
      <div className="sm:col-span-2">
        <label className="block font-medium">Notas</label>
        <textarea value={v.notes} onChange={(e) => set("notes", e.target.value)} rows={2} className={field} />
      </div>
      <div className="flex items-center gap-2 sm:col-span-2">
        <button
          type="submit"
          disabled={disabled}
          className="rounded-full bg-foreground px-5 py-2 font-medium text-background transition hover:opacity-85 disabled:opacity-50"
        >
          {submitLabel}
        </button>
        {onDelete && (
          <button type="button" onClick={onDelete} className="ml-auto text-red-600 hover:underline">
            Borrar estudio
          </button>
        )}
      </div>
    </form>
  );
}
