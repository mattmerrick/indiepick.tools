"use client";

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

interface Turnstile {
  render(element: HTMLElement, options: Record<string, unknown>): string;
  remove(id: string): void;
}

let loading: Promise<Turnstile> | undefined;

function load(): Promise<Turnstile> {
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT;
    script.onload = () => resolve((window as unknown as { turnstile: Turnstile }).turnstile);
    script.onerror = () => {
      loading = undefined; // let the next vote try again
      reject(new Error("Turnstile didn't load."));
    };
    document.head.append(script);
  });
  return loading;
}

/** Returns a one-time proof that a person is voting. Only shows something if Cloudflare is unsure. */
export async function humanToken(): Promise<string | undefined> {
  if (!SITE_KEY) return undefined;
  const turnstile = await load();
  const box = document.createElement("div");
  box.style.cssText = "position:fixed;right:16px;bottom:16px;z-index:50";
  document.body.append(box);
  let id = "";
  try {
    return await new Promise<string>((resolve, reject) => {
      id = turnstile.render(box, {
        sitekey: SITE_KEY,
        appearance: "interaction-only",
        callback: resolve,
        "error-callback": () => reject(new Error("Turnstile failed.")),
        "timeout-callback": () => reject(new Error("Turnstile timed out.")),
      });
    });
  } finally {
    if (id) turnstile.remove(id);
    box.remove();
  }
}
