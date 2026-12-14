import { BACKLINK_HOST, SITE_NAME } from "./config";
import { escapeHtml } from "./html";

export interface WeeklyTool {
  slug: string;
  name: string;
  tagline: string;
  upvotes: number;
}

/** Monday of the week containing the given time, as a UTC date. An issue covers the seven days before it. */
export function issueDate(now: Date): string {
  const day = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  day.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7));
  return day.toISOString().slice(0, 10);
}

export function addDays(date: string, days: number): string {
  const day = new Date(`${date}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() + days);
  return day.toISOString().slice(0, 10);
}

export function renderWeekly(tools: WeeklyTool[], siteUrl: string, unsubscribeUrl: string, postalAddress: string) {
  const count = tools.length === 1 ? "1 tool" : `${tools.length} tools`;
  const subject = `${tools[0].name} and the best new indie tools this week`;
  const votes = (n: number) => `${n} ${n === 1 ? "upvote" : "upvotes"}`;
  const footer = `You're getting this because you signed up at ${BACKLINK_HOST}.`;

  const rows = tools
    .map(
      (tool, i) =>
        `<tr><td style="padding:14px 12px 14px 0;vertical-align:top;font-weight:700;width:24px">${i + 1}</td><td style="padding:14px 0;border-bottom:1px solid #dfe2e6"><a href="${siteUrl}/tool/${tool.slug}" style="color:#15181c;font-weight:700;font-size:18px">${escapeHtml(tool.name)}</a><br>${escapeHtml(tool.tagline)}<br><span style="color:#5a626c;font-size:14px">${votes(tool.upvotes)}</span></td></tr>`,
    )
    .join("");

  return {
    subject,
    html: `<h1 style="font-size:26px;line-height:1.2;margin:0 0 8px">Best of ${SITE_NAME} this week</h1><p style="margin:0 0 16px;color:#5a626c">The ${count} you upvoted most.</p><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse">${rows}</table><p style="margin:24px 0"><a href="${siteUrl}" style="display:inline-block;background:#1b62f0;color:#ffffff;font-weight:600;text-decoration:none;padding:12px 20px;border-radius:8px">Vote in today's battle</a></p><p style="color:#5a626c;font-size:13px">${footer} <a href="${escapeHtml(unsubscribeUrl)}" style="color:#5a626c">Unsubscribe</a><br>${escapeHtml(postalAddress)}</p>`,
    text: `Best of ${SITE_NAME} this week\n\n${tools
      .map((tool, i) => `${i + 1}. ${tool.name}: ${tool.tagline}\n${siteUrl}/tool/${tool.slug}`)
      .join("\n\n")}\n\n${footer}\nUnsubscribe: ${unsubscribeUrl}\n${postalAddress}`,
  };
}
