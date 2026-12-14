import assert from "node:assert/strict";
import { test } from "node:test";
import { BADGE_HTML } from "./config";
import { extractMeta, hasBacklink } from "./html";
import { domainKey, isSameSite, parsePublicUrl, slugify, validateSubmission } from "./validate";

const valid = {
  name: "Acme Notes",
  url: "acmenotes.com",
  tagline: "Plain-text notes",
  description: "A notes app.",
  category: "dev-tools",
  contact_email: "owner@acmenotes.com",
};

test("accepts a minimal submission and fills in defaults", () => {
  const result = validateSubmission(valid);
  assert.ok(result.ok);
  assert.equal(result.value.url, "https://acmenotes.com/");
  assert.equal(result.value.backlink_url, "https://acmenotes.com/");
  assert.equal(result.value.category, "Dev Tools");
  assert.equal(result.value.tier, "free");
});

test("reports every bad field at once", () => {
  const result = validateSubmission({ tagline: "x".repeat(121), category: "Nope", tier: "gold" });
  assert.ok(!result.ok);
  assert.deepEqual(Object.keys(result.fields).sort(), [
    "category",
    "contact_email",
    "description",
    "name",
    "tagline",
    "tier",
    "url",
  ]);
});

test("requires the backlink page to be on the submitted site", () => {
  assert.ok(!validateSubmission({ ...valid, backlink_url: "https://someone-else.com" }).ok);
  assert.ok(validateSubmission({ ...valid, backlink_url: "https://blog.acmenotes.com/about" }).ok);
  assert.equal(isSameSite(new URL("https://notacme.com"), new URL("https://acme.com")), false);
});

test("rejects URLs that aren't public websites", () => {
  for (const bad of [
    "javascript:alert(1)",
    "ftp://example.com",
    "http://localhost",
    "http://127.0.0.1",
    "http://2130706433",
    "http://0x7f.1",
    "http://[::1]/",
    "https://user:pass@example.com",
    "https://example.com:8080",
    "http://metadata.google.internal",
    "",
    42,
  ]) {
    assert.equal(parsePublicUrl(bad), null, String(bad));
  }
});

test("treats www, path and protocol variants as one site", () => {
  const key = (url: string) => domainKey(parsePublicUrl(url)!);
  assert.equal(key("http://www.Acme.com/pricing?a=1"), key("https://acme.com"));
  assert.notEqual(key("https://github.com/a/one"), key("https://github.com/a/two"));
});

test("finds real backlinks only", () => {
  const page = "https://acme.com/";
  assert.ok(hasBacklink(BADGE_HTML, page));
  assert.ok(hasBacklink('<A HREF="//www.indiepick.tools/tool/acme">x</A>', page));
  for (const html of [
    "<p>indiepick.tools</p>",
    "<!-- <a href='https://indiepick.tools'>x</a> -->",
    "<a href='https://indiepick.tools.evil.com'>x</a>",
    "<a href='https://evil.com/?u=https://indiepick.tools'>x</a>",
    "<a href='/indiepick.tools'>x</a>",
    "<link href='https://indiepick.tools'>",
  ]) {
    assert.equal(hasBacklink(html, page), false, html);
  }
});

test("reads the icon and preview image", () => {
  const meta = extractMeta(
    `<link rel="shortcut icon" href="/i.png"><meta property="og:image" content="/og.png?a=1&amp;b=2">`,
    "https://acme.com/app/",
  );
  assert.deepEqual(meta, {
    favicon_url: "https://acme.com/i.png",
    og_image_url: "https://acme.com/og.png?a=1&b=2",
  });
});

test("makes slugs", () => {
  assert.equal(slugify("Café & Co.", "x"), "cafe-co");
  assert.equal(slugify("日本語", "nihongo.jp"), "nihongo-jp");
});
