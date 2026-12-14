"use client";

import { useRef, useState } from "react";
import { ListingIcon } from "./remote-image";

const SIZE = 256;

/** Shrinks any image the browser can read, SVG included, to a small square PNG or WebP. */
async function shrink(file: File): Promise<string> {
  const source = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = source;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = SIZE;
    // Some SVGs have no size of their own.
    const width = image.naturalWidth || SIZE;
    const height = image.naturalHeight || SIZE;
    const scale = SIZE / Math.max(width, height);
    const [w, h] = [width * scale, height * scale];
    canvas.getContext("2d")!.drawImage(image, (SIZE - w) / 2, (SIZE - h) / 2, w, h);
    return canvas.toDataURL("image/webp", 0.9); // browsers without WebP return PNG
  } finally {
    URL.revokeObjectURL(source);
  }
}

/** Shows the site's favicon until the person uploads something else. */
export function LogoField({
  favicon,
  upload,
  onUpload,
  error,
}: {
  favicon: string | null;
  upload: string | null;
  onUpload: (dataUrl: string | null) => void;
  error?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [problem, setProblem] = useState("");
  const shown = upload ?? favicon;
  const message = problem || error;

  async function pick(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // so the same file can be picked again
    if (!file) return;
    setProblem("");
    try {
      onUpload(await shrink(file));
    } catch {
      setProblem("We couldn't read that image. Try a PNG, JPG, WebP or SVG.");
    }
  }

  return (
    <div role="group" aria-labelledby="logo-label">
      <p id="logo-label" className="mb-1.5 font-semibold">
        Logo
      </p>
      <div className="flex items-center gap-4">
        <ListingIcon key={shown} src={shown} name="?" className="size-16" />
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => input.current?.click()} className="btn btn-quiet">
            {shown ? "Change logo" : "Upload logo"}
          </button>
          {upload && favicon && (
            <button type="button" onClick={() => onUpload(null)} className="btn btn-quiet">
              Use my favicon
            </button>
          )}
        </div>
        <input ref={input} type="file" accept="image/*" onChange={pick} aria-label="Logo file" hidden />
      </div>
      <p role={message ? "alert" : undefined} className={`mt-1.5 text-sm ${message ? "text-bad" : "text-muted"}`}>
        {message ||
          (upload ? "Your upload. Square images look best." : "We use your site's favicon unless you upload a logo.")}
      </p>
    </div>
  );
}
