import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { SITE_URL } from "@/lib/config";
import { db, isDbConfigured } from "@/lib/db";
import { emailLayout, isEmailConfigured, sendEmails } from "@/lib/email";
import { addDays, issueDate, renderWeekly, type WeeklyTool } from "@/lib/weekly";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const TOP = 10;
const BATCH = 100; // Resend's maximum per call

interface Subscriber {
  id: string;
  email: string;
  unsubscribe_token: string;
}

const sha256 = (value: string) => createHash("sha256").update(value).digest();

/** Resend's free plan allows 100 emails a day. The default leaves room for sign-in links. */
function dailyLimit() {
  const limit = Number(process.env.NEWSLETTER_DAILY_LIMIT);
  return Number.isInteger(limit) && limit > 0 ? limit : 80;
}

/**
 * Vercel Cron calls this every day. Each subscriber gets one issue per week:
 * sending starts on Monday and carries on daily if the list is over the limit.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const given = request.headers.get("authorization") ?? "";
  if (!secret || !timingSafeEqual(sha256(given), sha256(`Bearer ${secret}`))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const address = process.env.POSTAL_ADDRESS;
  if (!isDbConfigured() || !isEmailConfigured() || !address) {
    return NextResponse.json({ error: "Set RESEND_API_KEY, EMAIL_FROM and POSTAL_ADDRESS." }, { status: 503 });
  }

  const issue = issueDate(new Date());
  const { data, error } = await db()
    .from("submissions")
    .select("slug, name, tagline, upvotes")
    .eq("status", "approved")
    .gte("launch_date", addDays(issue, -7))
    .lt("launch_date", issue)
    .order("upvotes", { ascending: false })
    .order("id")
    .limit(TOP);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const tools = data as WeeklyTool[];
  if (!tools.length) return NextResponse.json({ issue, sent: 0, note: "Nothing launched that week." });

  let sent = 0;
  try {
    while (sent < dailyLimit()) {
      const subscribers = await nextSubscribers(issue, Math.min(BATCH, dailyLimit() - sent));
      if (!subscribers.length) break;
      const ids = subscribers.map((s) => s.id);
      await sendEmails(
        subscribers.map((s) => {
          const query = `token=${s.unsubscribe_token}`;
          const { subject, html, text } = renderWeekly(tools, SITE_URL, `${SITE_URL}/unsubscribe?${query}`, address);
          return {
            to: s.email,
            subject,
            text,
            html: emailLayout(html),
            headers: {
              "List-Unsubscribe": `<${SITE_URL}/api/unsubscribe?${query}>`,
              "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
            },
          };
        }),
        // If we crash before marking them below, Resend drops the repeat.
        `weekly-${issue}-${sha256(ids.join()).toString("hex").slice(0, 32)}`,
      );
      const { error: markError } = await db().from("profiles").update({ last_weekly: issue }).in("id", ids);
      if (markError) throw new Error(markError.message);
      sent += subscribers.length;
    }
  } catch (cause) {
    // Usually the email quota. Tomorrow's run continues with whoever is left.
    console.error("Weekly email stopped early", cause);
    return NextResponse.json({ issue, sent, error: "Stopped early; see the logs." }, { status: 500 });
  }
  return NextResponse.json({ issue, sent });
}

async function nextSubscribers(issue: string, limit: number): Promise<Subscriber[]> {
  const { data, error } = await db()
    .from("profiles")
    .select("id, email, unsubscribe_token")
    .eq("weekly_email", true)
    .lt("last_weekly", issue)
    .order("id")
    .limit(limit);
  if (error) throw new Error(error.message);
  return data as Subscriber[];
}
