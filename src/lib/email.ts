import "server-only";
import { escapeHtml } from "./html";

export const isEmailConfigured = () => Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

export interface Email {
  to: string;
  subject: string;
  html: string;
  text: string;
  headers?: Record<string, string>;
}

/** Sends up to 100 emails in one Resend call. Either all are accepted or none. */
export async function sendEmails(emails: Email[], idempotencyKey?: string): Promise<void> {
  const response = await fetch("https://api.resend.com/emails/batch", {
    method: "POST",
    headers: {
      authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "content-type": "application/json",
      ...(idempotencyKey && { "idempotency-key": idempotencyKey }),
    },
    body: JSON.stringify(emails.map((email) => ({ from: process.env.EMAIL_FROM, ...email, to: [email.to] }))),
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error(`Resend ${response.status}: ${(await response.text()).slice(0, 300)}`);
}

export const emailButton = (href: string, label: string) =>
  `<a href="${escapeHtml(href)}" style="display:inline-block;background:#1b62f0;color:#ffffff;font-weight:600;text-decoration:none;padding:12px 20px;border-radius:8px">${escapeHtml(label)}</a>`;

export const emailLayout = (body: string) =>
  `<!doctype html><html lang="en"><body style="margin:0;background:#ffffff;color:#15181c;font:16px/1.5 system-ui,-apple-system,'Segoe UI',sans-serif"><div style="max-width:560px;margin:0 auto;padding:32px 20px">${body}</div></body></html>`;
