import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { logger } from "./logger";

const DEFAULT_FROM = "BXSelect <info@bxselect.com>";

// Consumer mailbox domains can never be used as a Resend sender (you can only
// send from a domain you've verified). The Replit connector setup wizard often
// captures the operator's personal address here, which would make every send
// fail with a 403, so we ignore such values and fall back to DEFAULT_FROM.
const FREE_EMAIL_DOMAINS = new Set([
  "gmail.com",
  "googlemail.com",
  "yahoo.com",
  "ymail.com",
  "outlook.com",
  "hotmail.com",
  "live.com",
  "msn.com",
  "icloud.com",
  "me.com",
  "mac.com",
  "aol.com",
  "proton.me",
  "protonmail.com",
  "gmx.com",
  "mail.com",
]);

// Basic sender-address validation. Accepts either a bare `local@domain` or a
// `Display Name <local@domain>` form, returning the lowercased domain only when
// the address is well-formed. Returns null for anything malformed.
function extractEmailDomain(value: string): string | null {
  const angle = value.match(/<([^>]+)>/);
  const addr = (angle ? angle[1] : value).trim();
  const match = addr.match(/^[^\s@]+@([^\s@]+\.[^\s@]+)$/);
  return match ? match[1].toLowerCase() : null;
}

function resolveFrom(configured: string | undefined): string {
  if (!configured) return DEFAULT_FROM;
  const domain = extractEmailDomain(configured);
  if (!domain || FREE_EMAIL_DOMAINS.has(domain)) {
    logger.warn(
      { configured },
      "Ignoring invalid or unverifiable Resend from_email — using default verified sender",
    );
    return DEFAULT_FROM;
  }
  return configured;
}

type ResendCreds = { apiKey: string; from: string };

async function getResendCreds(): Promise<ResendCreds | null> {
  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const xReplitToken = process.env.REPL_IDENTITY
    ? "repl " + process.env.REPL_IDENTITY
    : process.env.WEB_REPL_RENEWAL
      ? "depl " + process.env.WEB_REPL_RENEWAL
      : null;

  if (!hostname || !xReplitToken) return null;

  const res = await fetch(
    `https://${hostname}/api/v2/connection?include_secrets=true&connector_names=resend`,
    { headers: { Accept: "application/json", X_REPLIT_TOKEN: xReplitToken } },
  );
  if (!res.ok) return null;

  const data = (await res.json()) as {
    items?: Array<{ settings?: Record<string, unknown> }>;
  };
  const settings = data.items?.[0]?.settings ?? {};
  const apiKey =
    (settings["api_key"] as string | undefined) ??
    (settings["apiKey"] as string | undefined);
  if (!apiKey) return null;

  const from = resolveFrom(
    (settings["from_email"] as string | undefined) ??
      (settings["fromEmail"] as string | undefined),
  );

  return { apiKey, from };
}

function renderHtml(url: string, code: string): string {
  const spacedCode = code.split("").join("&nbsp;&nbsp;");
  return `
  <div style="background:#0a0a0b;padding:40px 0;font-family:Helvetica,Arial,sans-serif;color:#e7e7ea;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr><td align="center">
        <table role="presentation" width="480" cellpadding="0" cellspacing="0" style="background:#141416;border:1px solid #26262b;border-radius:16px;overflow:hidden;">
          <tr><td style="height:4px;background:linear-gradient(90deg,#ff5a1f55,#ff5a1f,#ff5a1f55);"></td></tr>
          <tr><td style="padding:40px;">
            <h1 style="margin:0 0 8px;font-size:24px;letter-spacing:-0.02em;text-transform:uppercase;color:#ffffff;">BXSelect</h1>
            <p style="margin:0 0 8px;font-size:15px;line-height:1.6;color:#a1a1aa;">Enter this code in the sign-in screen to finish logging in:</p>
            <div style="margin:0 0 8px;padding:18px 0;background:#0a0a0b;border:1px solid #26262b;border-radius:12px;text-align:center;font-size:32px;font-weight:700;letter-spacing:0.12em;color:#ff5a1f;font-family:'Courier New',monospace;">${spacedCode}</div>
            <p style="margin:0 0 28px;font-size:12px;line-height:1.6;color:#71717a;">This code expires in 15 minutes and can only be used once.</p>
            <p style="margin:0 0 14px;font-size:13px;line-height:1.6;color:#a1a1aa;">Or tap to sign in on this device:</p>
            <a href="${url}" style="display:inline-block;background:#ff5a1f;color:#0a0a0b;text-decoration:none;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;font-size:14px;padding:14px 28px;border-radius:10px;">Sign in to BXSelect</a>
            <p style="margin:28px 0 0;font-size:12px;line-height:1.6;color:#71717a;word-break:break-all;">Link not working? Paste it into your browser:<br/>${url}</p>
          </td></tr>
        </table>
        <p style="margin:24px 0 0;font-size:11px;color:#52525b;">If you didn't request this, you can safely ignore this email.</p>
      </td></tr>
    </table>
  </div>`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderInviteHtml(url: string, code: string, alias: string): string {
  const spacedCode = code.split("").join("&nbsp;&nbsp;");
  const safeAlias = escapeHtml(alias);
  return `
  <div style="background:#0a0a0b;padding:40px 0;font-family:Helvetica,Arial,sans-serif;color:#e7e7ea;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr><td align="center">
        <table role="presentation" width="480" cellpadding="0" cellspacing="0" style="background:#141416;border:1px solid #26262b;border-radius:16px;overflow:hidden;">
          <tr><td style="height:4px;background:linear-gradient(90deg,#ff5a1f55,#ff5a1f,#ff5a1f55);"></td></tr>
          <tr><td style="padding:40px;">
            <h1 style="margin:0 0 8px;font-size:24px;letter-spacing:-0.02em;text-transform:uppercase;color:#ffffff;">BXSelect</h1>
            <p style="margin:0 0 8px;font-size:15px;line-height:1.6;color:#a1a1aa;">You've been invited to manage <strong style="color:#ffffff;">${safeAlias}</strong>'s profile on BXSelect. Enter this code on the sign-in screen to get started:</p>
            <div style="margin:0 0 8px;padding:18px 0;background:#0a0a0b;border:1px solid #26262b;border-radius:12px;text-align:center;font-size:32px;font-weight:700;letter-spacing:0.12em;color:#ff5a1f;font-family:'Courier New',monospace;">${spacedCode}</div>
            <p style="margin:0 0 28px;font-size:12px;line-height:1.6;color:#71717a;">This code expires in 15 minutes and can only be used once.</p>
            <p style="margin:0 0 14px;font-size:13px;line-height:1.6;color:#a1a1aa;">Or tap to sign in on this device:</p>
            <a href="${url}" style="display:inline-block;background:#ff5a1f;color:#0a0a0b;text-decoration:none;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;font-size:14px;padding:14px 28px;border-radius:10px;">Sign in to BXSelect</a>
            <p style="margin:28px 0 0;font-size:12px;line-height:1.6;color:#71717a;word-break:break-all;">Link not working? Paste it into your browser:<br/>${url}</p>
          </td></tr>
        </table>
        <p style="margin:24px 0 0;font-size:11px;color:#52525b;">If you weren't expecting this invitation, you can safely ignore this email.</p>
      </td></tr>
    </table>
  </div>`;
}

export async function sendPlayerInvite(
  to: string,
  url: string,
  code: string,
  alias: string,
): Promise<void> {
  const creds = await getResendCreds();

  if (!creds) {
    if (process.env.NODE_ENV !== "production") {
      const dir = path.resolve(process.cwd(), ".local/outbox");
      await mkdir(dir, { recursive: true });
      const file = path.join(dir, `player-invite-${Date.now()}.html`);
      await writeFile(
        file,
        `<!-- ${url} -->\n<!-- code: ${code} -->\n${renderInviteHtml(url, code, alias)}`,
        "utf8",
      );
      logger.warn(
        { to, file },
        "Email provider not configured — wrote player invite to dev outbox (development only)",
      );
      return;
    }
    throw new Error("Email provider (Resend) is not configured.");
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${creds.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: creds.from,
      to: [to],
      subject: `You're invited to manage ${alias} on BXSelect`,
      html: renderInviteHtml(url, code, alias),
      text: `You've been invited to manage ${alias}'s profile on BXSelect.\n\nYour login code is: ${code}\n\nEnter it on the sign-in screen to get started, or sign in on this device: ${url}\n\nThis code expires in 15 minutes and can only be used once. If you weren't expecting this invitation, you can safely ignore this email.`,
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Resend send failed: ${res.status} ${body}`);
  }
}

export async function sendMagicLink(
  to: string,
  url: string,
  code: string,
): Promise<void> {
  const creds = await getResendCreds();

  if (!creds) {
    if (process.env.NODE_ENV !== "production") {
      // Dev-only mailbox: write the email to a local file instead of sending.
      // The raw token must never touch server logs, so we log only the file
      // path (not the URL) and keep the link in the file for manual testing.
      const dir = path.resolve(process.cwd(), ".local/outbox");
      await mkdir(dir, { recursive: true });
      const file = path.join(dir, `magic-link-${Date.now()}.html`);
      await writeFile(
        file,
        `<!-- ${url} -->\n<!-- code: ${code} -->\n${renderHtml(url, code)}`,
        "utf8",
      );
      logger.warn(
        { to, file },
        "Email provider not configured — wrote magic link to dev outbox (development only)",
      );
      return;
    }
    throw new Error("Email provider (Resend) is not configured.");
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${creds.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: creds.from,
      to: [to],
      subject: "Your BXSelect login code",
      html: renderHtml(url, code),
      text: `Your BXSelect login code is: ${code}\n\nEnter it on the sign-in screen to finish logging in. Or sign in on this device: ${url}\n\nThis code expires in 15 minutes and can only be used once. If you didn't request this, ignore this email.`,
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Resend send failed: ${res.status} ${body}`);
  }
}
