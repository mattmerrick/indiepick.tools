import assert from "node:assert/strict";
import { test } from "node:test";
import { looksAutomated, networkOf } from "./network";
import { clip, guessCategory, guessFromPage } from "./page-text";
import { MAX_LOGO_BYTES, parseLogo } from "./validate";
import { addDays, issueDate, renderWeekly } from "./weekly";

test("guesses a listing from page metadata", () => {
  const html = (title: string) =>
    `<title>${title}</title><meta name="description" content="Notes &amp; lists for teams."><h1>Hi</h1>`;
  for (const title of ["Acme | Notes that sync", "Notes that sync | Acme", "Acme: Notes that sync"]) {
    const guess = guessFromPage(html(title), "https://www.acme.com/");
    assert.equal(guess.name, "Acme", title);
    assert.equal(guess.tagline, "Notes that sync", title);
    assert.equal(guess.description, "Notes & lists for teams.");
  }
  assert.equal(guessFromPage("", "https://www.acme.com/").name, "acme.com");
});

test("guesses a category, or leaves it open", () => {
  assert.equal(guessCategory("An open-source CSS framework for developers"), "Dev Tools");
  assert.equal(guessCategory("Write better emails with AI"), "AI");
  assert.equal(guessCategory("Said the captain, again"), "");
});

test("reads logos by their bytes, not their label", () => {
  const url = (bytes: Buffer, type = "image/png") => `data:${type};base64,${bytes.toString("base64")}`;
  const png = Buffer.concat([Buffer.from("89504e470d0a1a0a", "hex"), Buffer.alloc(8)]);
  assert.equal(parseLogo(url(png, "image/jpeg"))?.type, "image/png");
  assert.equal(parseLogo(url(Buffer.from("<svg onload=alert(1)>"), "image/svg+xml")), null);
  assert.equal(parseLogo(url(Buffer.from("<html>"))), null);
  assert.equal(parseLogo(url(Buffer.concat([png, Buffer.alloc(MAX_LOGO_BYTES)]))), null);
  assert.equal(parseLogo("https://example.com/logo.png"), null);
});

test("clips at a word and never over the limit", () => {
  assert.equal(clip("short", 10), "short");
  assert.equal(clip("one two three", 10), "one two…");
  assert.ok([...clip("x".repeat(300), 120)].length <= 120);
});

test("an issue is dated Monday and covers the week before", () => {
  assert.equal(issueDate(new Date("2026-12-14T00:00:00Z")), "2026-12-14"); // Monday
  assert.equal(issueDate(new Date("2026-12-20T23:59:59Z")), "2026-12-14"); // Sunday
  assert.equal(issueDate(new Date("2027-01-01T12:00:00Z")), "2026-12-28");
  assert.equal(addDays("2027-01-04", -7), "2026-12-28");
});

test("the weekly email escapes listing text and can be unsubscribed from", () => {
  const { html, text } = renderWeekly(
    [{ slug: "a", name: "<img src=x>", tagline: "A & B", upvotes: 1 }],
    "https://eight.tools",
    "https://eight.tools/unsubscribe?token=t",
    "1 Main St",
  );
  assert.ok(!html.includes("<img"));
  for (const body of [html, text]) assert.ok(body.includes("unsubscribe?token=t") && body.includes("1 Main St"));
});

test("an IPv6 connection counts as one network", () => {
  assert.equal(networkOf("2001:db8:1:2:aaaa::1"), networkOf("2001:db8:1:2:bbbb:cccc::9"));
  assert.notEqual(networkOf("2001:db8:1:2::1"), networkOf("2001:db8:1:3::1"));
  assert.equal(networkOf("::ffff:1.2.3.4"), "1.2.3.4");
  assert.equal(networkOf("nonsense"), "unknown");
});

test("spots scripts but not browsers", () => {
  const chrome = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";
  assert.equal(looksAutomated(chrome), false);
  for (const agent of [null, "", "curl/8.0", "python-requests/2", chrome.replace("Chrome", "HeadlessChrome")]) {
    assert.equal(looksAutomated(agent), true);
  }
});
