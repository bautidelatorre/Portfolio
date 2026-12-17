// Read-only Gmail access for the admin CRM. Bauti connects his Gmail once from
// /admin/studios (OAuth with the same Google client used for the admin login);
// the refresh token is kept in admin_kv and never leaves the server.

import { kvDelete, kvGet, kvSet } from "./kv";

export const GMAIL_READ_SCOPE = "https://www.googleapis.com/auth/gmail.readonly";
export const GMAIL_SEND_SCOPE = "https://www.googleapis.com/auth/gmail.send";
export const CALENDAR_SCOPE = "https://www.googleapis.com/auth/calendar.events";
const TOKEN_KEY = "gmail_connection";

type GmailConnection = { refreshToken: string; email: string; connectedAt: string; scope?: string };

export function canSend(connection: { scope?: string } | null) {
  return !!connection?.scope?.includes(GMAIL_SEND_SCOPE);
}

export function canMeet(connection: { scope?: string } | null) {
  return !!connection?.scope?.includes(CALENDAR_SCOPE);
}

export function gmailRedirectUri(origin: string) {
  return `${origin}/api/gmail/callback`;
}

export function gmailAuthUrl(origin: string, state: string) {
  const params = new URLSearchParams({
    client_id: process.env.GMAIL_CLIENT_ID || process.env.GOOGLE_CLIENT_ID || "",
    redirect_uri: gmailRedirectUri(origin),
    response_type: "code",
    scope: `${GMAIL_READ_SCOPE} ${GMAIL_SEND_SCOPE} ${CALENDAR_SCOPE}`,
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
    state,
  });
  if (process.env.ADMIN_EMAIL) params.set("login_hint", process.env.ADMIN_EMAIL);
  return `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
}

async function tokenRequest(body: Record<string, string>) {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.GMAIL_CLIENT_ID || process.env.GOOGLE_CLIENT_ID || "",
      client_secret: process.env.GMAIL_CLIENT_SECRET || process.env.GOOGLE_CLIENT_SECRET || "",
      ...body,
    }),
  });
  const data = (await res.json()) as {
    access_token?: string;
    refresh_token?: string;
    scope?: string;
    error?: string;
    error_description?: string;
  };
  if (!res.ok || !data.access_token) {
    if (data.error === "invalid_grant") {
      throw new Error("La conexión con Gmail venció (pasa cada 7 días en modo Prueba). Reconectala en Ajustes.");
    }
    throw new Error(data.error_description || data.error || "Google token error");
  }
  return data;
}

export async function connectGmail(code: string, origin: string) {
  const tokens = await tokenRequest({
    code,
    grant_type: "authorization_code",
    redirect_uri: gmailRedirectUri(origin),
  });
  if (!tokens.refresh_token) {
    throw new Error("Google no devolvió permiso permanente. Probá desconectar y conectar de nuevo.");
  }
  const profile = await gmailGet<{ emailAddress: string }>(tokens.access_token!, "profile");
  const connection: GmailConnection = {
    refreshToken: tokens.refresh_token,
    email: profile.emailAddress.toLowerCase(),
    connectedAt: new Date().toISOString(),
    scope: tokens.scope,
  };
  await kvSet(TOKEN_KEY, connection);
  return connection;
}

export async function getGmailConnection() {
  return kvGet<GmailConnection>(TOKEN_KEY);
}

export async function disconnectGmail() {
  await kvDelete(TOKEN_KEY);
}

export async function gmailAccessToken(connection: GmailConnection) {
  const tokens = await tokenRequest({
    refresh_token: connection.refreshToken,
    grant_type: "refresh_token",
  });
  return tokens.access_token!;
}

export async function gmailGet<T>(accessToken: string, path: string, params?: URLSearchParams) {
  const url = `https://gmail.googleapis.com/gmail/v1/users/me/${path}${params ? `?${params}` : ""}`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Gmail ${res.status}: ${text.slice(0, 300)}`);
  }
  return (await res.json()) as T;
}

export type GmailHeader = { name: string; value: string };
export type GmailPart = {
  mimeType?: string;
  body?: { data?: string };
  parts?: GmailPart[];
  headers?: GmailHeader[];
};
export type GmailMessage = {
  id: string;
  threadId: string;
  snippet?: string;
  internalDate?: string;
  payload?: GmailPart;
};

export function header(msg: GmailMessage, name: string) {
  return msg.payload?.headers?.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value ?? "";
}

export function plainText(part: GmailPart | undefined): string {
  if (!part) return "";
  if (part.mimeType === "text/plain" && part.body?.data) {
    return Buffer.from(part.body.data, "base64url").toString("utf8");
  }
  for (const p of part.parts ?? []) {
    const t = plainText(p);
    if (t) return t;
  }
  if (part.mimeType === "text/html" && part.body?.data) {
    return Buffer.from(part.body.data, "base64url")
      .toString("utf8")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ");
  }
  return "";
}

// Removes quoted earlier messages so only the new reply is analysed.
export function stripQuoted(text: string) {
  const lines = text.split(/\r?\n/);
  const out: string[] = [];
  for (const line of lines) {
    if (/^\s*>/.test(line)) continue;
    if (/^(On|El) .+(wrote|escribió):\s*$/i.test(line.trim())) break;
    if (/^-{2,}\s*Original Message/i.test(line)) break;
    out.push(line);
  }
  return out.join("\n").trim();
}

export function addresses(value: string) {
  return (value.match(/[^\s<>,;"']+@[^\s<>,;"']+/g) ?? []).map((a) => a.toLowerCase());
}

function encodeHeader(value: string) {
  return /^[\x20-\x7e]*$/.test(value)
    ? value
    : `=?UTF-8?B?${Buffer.from(value, "utf8").toString("base64")}?=`;
}

// Sends a plain-text email from the connected Gmail account.
export async function gmailSend(
  connection: GmailConnection,
  to: string,
  subject: string,
  body: string,
  threadId?: string
) {
  if (!canSend(connection)) {
    throw new Error("Falta el permiso de envío: reconectá Gmail en Ajustes.");
  }
  const token = await gmailAccessToken(connection);
  const raw = [
    `From: ${connection.email}`,
    `To: ${to}`,
    `Subject: ${encodeHeader(subject)}`,
    "MIME-Version: 1.0",
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    "",
    Buffer.from(body, "utf8").toString("base64").replace(/(.{76})/g, "$1\r\n"),
  ].join("\r\n");
  const res = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ raw: Buffer.from(raw, "utf8").toString("base64url"), ...(threadId ? { threadId } : {}) }),
  });
  if (!res.ok) {
    const text = await res.text();
    if (res.status === 403) throw new Error("Gmail no dio permiso de envío: reconectá Gmail en Ajustes.");
    throw new Error(`Gmail ${res.status}: ${text.slice(0, 200)}`);
  }
  return (await res.json()) as { id: string; threadId: string };
}
