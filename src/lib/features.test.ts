import assert from "node:assert/strict";
import { test } from "node:test";
import { clip, describePage, guessFromPage } from "./page-text";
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

test("page text leaves out scripts", () => {
  const text = describePage("<body><script>var secret=1</script><p>Hello</p></body>");
  assert.ok(text.includes("Hello") && !text.includes("secret"));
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
    "https://indiepick.tools",
    "https://indiepick.tools/unsubscribe?token=t",
    "1 Main St",
  );
  assert.ok(!html.includes("<img"));
  for (const body of [html, text]) assert.ok(body.includes("unsubscribe?token=t") && body.includes("1 Main St"));
});
