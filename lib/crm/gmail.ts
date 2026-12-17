// Read-only Gmail access for the admin CRM. Bauti connects his Gmail once from
// /admin/studios (OAuth with the same Google client used for the admin login);
// the refresh token is kept in admin_kv and never leaves the server.

import { kvDelete, kvGet, kvSet } from "./kv";

export const GMAIL_SCOPE = "https://www.googleapis.com/auth/gmail.readonly";
const TOKEN_KEY = "gmail_connection";

type GmailConnection = { refreshToken: string; email: string; connectedAt: string };

export function gmailRedirectUri(origin: string) {
  return `${origin}/api/gmail/callback`;
}

export function gmailAuthUrl(origin: string, state: string) {
  const params = new URLSearchParams({
    client_id: process.env.GMAIL_CLIENT_ID || process.env.GOOGLE_CLIENT_ID || "",
    redirect_uri: gmailRedirectUri(origin),
    response_type: "code",
    scope: GMAIL_SCOPE,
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
