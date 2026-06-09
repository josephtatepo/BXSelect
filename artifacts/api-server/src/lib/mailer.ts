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

export async function sendScoutAccessRequestNotification(opts: {
  adminEmail: string;
  ownerEmail: string | undefined;
  playerAlias: string;
  requesterEmail: string;
  role: string;
  message: string | null;
}): Promise<void> {
  const { adminEmail, ownerEmail, playerAlias, requesterEmail, role, message } = opts;
  const safeAlias = escapeHtml(playerAlias);
  const safeEmail = escapeHtml(requesterEmail);
  const safeRole = escapeHtml(role);
  const safeMsg = message ? escapeHtml(message) : null;

  const subjectLine = `New scout access request for ${playerAlias}`;
  const htmlBody = (recipient: string) => `
  <div style="background:#0a0a0b;padding:40px 0;font-family:Helvetica,Arial,sans-serif;color:#e7e7ea;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr><td align="center">
        <table role="presentation" width="480" cellpadding="0" cellspacing="0" style="background:#141416;border:1px solid #26262b;border-radius:16px;overflow:hidden;">
          <tr><td style="height:4px;background:linear-gradient(90deg,#ff5a1f55,#ff5a1f,#ff5a1f55);"></td></tr>
          <tr><td style="padding:40px;">
            <h1 style="margin:0 0 8px;font-size:24px;letter-spacing:-0.02em;text-transform:uppercase;color:#ffffff;">BXSelect</h1>
            <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#a1a1aa;">${escapeHtml(recipient)} — a new scout access request has been submitted.</p>
            <table style="width:100%;border:1px solid #26262b;border-radius:10px;overflow:hidden;margin:0 0 20px;">
              <tr><td style="padding:12px 16px;background:#1a1a1d;font-size:12px;text-transform:uppercase;letter-spacing:0.08em;color:#71717a;">Prospect</td><td style="padding:12px 16px;font-size:14px;color:#ffffff;font-weight:600;">${safeAlias}</td></tr>
              <tr><td style="padding:12px 16px;background:#1a1a1d;font-size:12px;text-transform:uppercase;letter-spacing:0.08em;color:#71717a;">Requester</td><td style="padding:12px 16px;font-size:14px;color:#ffffff;">${safeEmail}</td></tr>
              <tr><td style="padding:12px 16px;background:#1a1a1d;font-size:12px;text-transform:uppercase;letter-spacing:0.08em;color:#71717a;">Role</td><td style="padding:12px 16px;font-size:14px;color:#ff5a1f;font-weight:600;text-transform:capitalize;">${safeRole}</td></tr>
              ${safeMsg ? `<tr><td style="padding:12px 16px;background:#1a1a1d;font-size:12px;text-transform:uppercase;letter-spacing:0.08em;color:#71717a;">Message</td><td style="padding:12px 16px;font-size:14px;color:#a1a1aa;">${safeMsg}</td></tr>` : ""}
            </table>
            <p style="margin:0;font-size:12px;color:#71717a;">Log in to the admin panel to review and approve or deny this request.</p>
          </td></tr>
        </table>
      </td></tr>
    </table>
  </div>`;

  const textBody = (recipient: string) =>
    `${recipient} — New scout access request on BXSelect.\n\nProspect: ${playerAlias}\nRequester: ${requesterEmail}\nRole: ${role}${message ? `\nMessage: ${message}` : ""}\n\nLog in to the admin panel to review this request.`;

  const creds = await getResendCreds();

  const targets = [
    { to: adminEmail, label: "Admin" },
    ...(ownerEmail && ownerEmail !== adminEmail ? [{ to: ownerEmail, label: "Parent/Guardian" }] : []),
  ];

  if (!creds) {
    if (process.env.NODE_ENV !== "production") {
      const dir = path.resolve(process.cwd(), ".local/outbox");
      await mkdir(dir, { recursive: true });
      for (const t of targets) {
        const file = path.join(dir, `scout-access-request-${t.to}-${Date.now()}.html`);
        await writeFile(file, htmlBody(t.label), "utf8");
        logger.warn({ to: t.to, file }, "scout access request notification — dev outbox");
      }
      return;
    }
    throw new Error("Email provider (Resend) is not configured.");
  }

  await Promise.allSettled(
    targets.map((t) =>
      fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${creds.apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: creds.from,
          to: [t.to],
          subject: subjectLine,
          html: htmlBody(t.label),
          text: textBody(t.label),
        }),
      }),
    ),
  );
}

export async function sendScoutAccessDecision(
  to: string,
  playerAlias: string,
  approved: boolean,
): Promise<void> {
  const safeAlias = escapeHtml(playerAlias);
  const subject = approved
    ? `Scout access approved — ${playerAlias}`
    : `Scout access request update — ${playerAlias}`;
  const statusColor = approved ? "#22c55e" : "#ef4444";
  const statusLabel = approved ? "APPROVED" : "NOT APPROVED";
  const body = approved
    ? `Your scout access request for <strong style="color:#ffffff;">${safeAlias}</strong> has been approved. You can now view the full skill matrix and film room on BXSelect.`
    : `Your scout access request for <strong style="color:#ffffff;">${safeAlias}</strong> was not approved at this time. Contact the admin if you have questions.`;
  const html = `
  <div style="background:#0a0a0b;padding:40px 0;font-family:Helvetica,Arial,sans-serif;color:#e7e7ea;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr><td align="center">
        <table role="presentation" width="480" cellpadding="0" cellspacing="0" style="background:#141416;border:1px solid #26262b;border-radius:16px;overflow:hidden;">
          <tr><td style="height:4px;background:linear-gradient(90deg,#ff5a1f55,#ff5a1f,#ff5a1f55);"></td></tr>
          <tr><td style="padding:40px;">
            <h1 style="margin:0 0 8px;font-size:24px;letter-spacing:-0.02em;text-transform:uppercase;color:#ffffff;">BXSelect</h1>
            <div style="margin:0 0 20px;display:inline-block;padding:6px 16px;border-radius:999px;background:${statusColor}20;border:1px solid ${statusColor}40;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.1em;color:${statusColor};">${statusLabel}</div>
            <p style="margin:0 0 12px;font-size:15px;line-height:1.6;color:#a1a1aa;">${body}</p>
            <p style="margin:0;font-size:12px;color:#71717a;">Sign in at BXSelect to access your account.</p>
          </td></tr>
        </table>
      </td></tr>
    </table>
  </div>`;

  const creds = await getResendCreds();

  if (!creds) {
    if (process.env.NODE_ENV !== "production") {
      const dir = path.resolve(process.cwd(), ".local/outbox");
      await mkdir(dir, { recursive: true });
      const file = path.join(dir, `scout-access-decision-${Date.now()}.html`);
      await writeFile(file, html, "utf8");
      logger.warn({ to, file }, "scout access decision — dev outbox");
      return;
    }
    throw new Error("Email provider (Resend) is not configured.");
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${creds.apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: creds.from,
      to: [to],
      subject,
      html,
      text: approved
        ? `Your scout access request for ${playerAlias} has been approved. You can now view the full skill matrix and film room on BXSelect.`
        : `Your scout access request for ${playerAlias} was not approved at this time.`,
    }),
  });

  if (!res.ok) {
    const b = await res.text().catch(() => "");
    throw new Error(`Resend send failed: ${res.status} ${b}`);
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
