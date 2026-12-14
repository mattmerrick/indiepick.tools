// Draws the social images. Run: node brand/make.mjs
// Needs Chrome or Edge, and a connection for the fonts.
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const C = { blue: "#1b62f0", deep: "#134bc0", navy: "#0a2458", sky: "#a9c8ff", white: "#fff", coral: "#ff7d66", sun: "#ffd257", mint: "#58d6a9", wood: "#f3b987", steel: "#dbe6fb" };

// --- Characters. Each is drawn in a 200 x 260 box and stands at y = 250. ---

const line = `stroke="${C.navy}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"`;
const limb = (d) => `<path d="${d}" fill="none" ${line}/>`;
const legs = (y, spread = 18) => limb(`M${100 - spread} ${y}V246h-13 M${100 + spread} ${y}V246h13`);

/** Faces look toward the middle of the fight. mood: grin, wow, smirk, joy */
function face(x, y, look = 0, mood = "grin") {
  const eye = (cx) =>
    mood === "joy"
      ? `<path d="M${cx - 9} ${y + 3}q9 -14 18 0" fill="none" ${line}/>`
      : `<circle cx="${cx}" cy="${y}" r="12" fill="#fff" ${line}/><circle cx="${cx + look * 4}" cy="${y + 1}" r="5.500" fill="${C.navy}"/>`;
  const mouth = {
    grin: `<path d="M${x - 11} ${y + 22}q11 12 22 0" fill="none" ${line}/>`,
    smirk: `<path d="M${x - 9} ${y + 25}q12 4 19 -5" fill="none" ${line}/>`,
    wow: `<ellipse cx="${x}" cy="${y + 27}" rx="7" ry="8" fill="${C.navy}"/>`,
    joy: `<path d="M${x - 14} ${y + 17}h28q-2 20 -14 20t-14 -20Z" fill="${C.navy}" ${line}/>`,
  }[mood];
  return eye(x - 16) + eye(x + 16) + mouth;
}

const cast = {
  hammer: (l, m) =>
    legs(205, 12) + limb("M82 160L48 182 M118 160L152 138") +
    `<rect x="80" y="90" width="40" height="125" rx="14" fill="${C.wood}" ${line}/>
     <path d="M44 34H146q22 0 24 30q-2 34 -24 34H44q-14 0 -14 -14V48q0 -14 14 -14Z" fill="${C.steel}" ${line}/>` + face(98, 60, l, m),
  screwdriver: (l, m) =>
    legs(214, 13) + limb("M64 110L34 88 M136 110L164 134") +
    `<path d="M91 140h18v58l8 20H83l8-20Z" fill="${C.steel}" ${line}/>
     <path d="M82 20h36q24 0 24 26v76q0 26 -26 26H84q-26 0 -26 -26V46q0 -26 24 -26Z" fill="${C.coral}" ${line}/>
     <path d="M84 34v12 M100 34v12 M116 34v12" fill="none" ${line}/>` + face(100, 80, l, m),
  wrench: (l, m) =>
    legs(212, 11) + limb("M80 160L46 146 M120 160L154 178") +
    `<path d="M78 24a56 56 0 1 0 44 0v34q0 8 -8 8H86q-8 0 -8 -8Z" fill="${C.steel}" ${line} transform="translate(0 2)"/>
     <path d="M79 128v72q0 20 21 20t21 -20v-72" fill="${C.steel}" ${line}/>` + face(100, 90, l, m),
  pencil: (l, m) =>
    legs(220) + limb("M64 140L36 162 M136 140L166 118") +
    `<path d="M64 86L100 18L136 86Z" fill="#ffeccd" ${line}/><path d="M88 41L100 18L112 41Z" fill="${C.navy}" ${line}/>
     <path d="M64 86h72v112H64Z" fill="${C.sun}" ${line}/><path d="M64 198h72v12q0 14 -14 14H78q-14 0 -14 -14Z" fill="${C.coral}" ${line}/>` + face(100, 122, l, m),
  brush: (l, m) =>
    legs(220) + limb("M66 162L36 140 M134 162L164 184") +
    `<path d="M66 84q-8 -30 10 -46q14 -12 20 -26q10 16 26 24q22 14 12 48Z" fill="${C.mint}" ${line}/>
     <path d="M62 84h76v28H62Z" fill="${C.steel}" ${line}/>
     <path d="M66 112h68v84q0 28 -34 28t-34 -28Z" fill="${C.wood}" ${line}/>` + face(100, 144, l, m),
  magnifier: (l, m) =>
    legs(216, 11) + limb("M80 178L48 196 M120 178L152 158") +
    `<rect x="80" y="136" width="40" height="84" rx="16" fill="${C.coral}" ${line}/>
     <circle cx="100" cy="82" r="60" fill="${C.white}" ${line}/><circle cx="100" cy="82" r="44" fill="${C.sky}" ${line}/>` + face(100, 76, l, m),
  tape: (l, m) =>
    legs(220, 26) + limb("M36 160L14 138") +
    `<path d="M150 190h44v22h-44Z" fill="${C.white}" ${line}/><path d="M166 190v10 M180 190v10" fill="none" ${line}/>
     <path d="M66 84h44q52 0 52 54v84H50q-16 0 -16 -16V118q0 -34 32 -34Z" fill="${C.sun}" ${line}/>
     <circle cx="97" cy="152" r="46" fill="${C.white}" ${line}/>` + face(97, 144, l, m),
  bucket: (l, m) =>
    legs(218, 24) + limb("M42 158L18 178 M158 158L184 138") +
    `<path d="M42 104q4 -66 58 -66t58 66" fill="none" ${line}/>
     <path d="M36 104h128l-14 106q-2 14 -16 14H66q-14 0 -16 -14Z" fill="${C.white}" ${line}/>
     <path d="M32 92h136v22h-14v20q0 10 -10 10t-10 -10v-20h-60v34q0 10 -10 10t-10 -10v-34H32Z" fill="${C.coral}" ${line}/>` + face(106, 164, l, m),
};

const put = (name, x, y, scale, { look = 0, mood = "grin", tilt = 0, crown = false } = {}) =>
  `<g transform="translate(${x} ${y}) rotate(${tilt}) scale(${scale}) translate(-100 -250)">${cast[name](look, mood)}${crown === false ? "" : crownAt(100, crown)}</g>`;
const crownAt = (x, y) =>
  `<path transform="translate(${x} ${y})" d="M-34 0L-40 -38L-18 -20L0 -46L18 -20L40 -38L34 0Z" fill="${C.sun}" ${line}/>`;

/** The logo's 8: two rings. */
const eight = (x, y, s, color) =>
  `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${color}" stroke-width="2.600"><circle cx="12" cy="8.200" r="3.100"/><circle cx="12" cy="15.300" r="4"/></g>`;
const lockup = (x, y, h) =>
  `<rect x="${x}" y="${y}" width="${h}" height="${h}" rx="${h / 4}" fill="#fff"/>${eight(x, y, h / 24, C.blue)}
   <text x="${x + h * 1.28}" y="${y + h * 0.7}" font-size="${h * 0.62}" font-weight="700" fill="#fff">eight.tools</text>`;

/** Confetti fans out from the winner. A fixed sequence, so the picture is the same every time. */
function confetti(cx, cy, rx, ry, count) {
  let seed = 8;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: count }, (_, i) => {
    const angle = Math.PI * (1.04 + 0.92 * random());
    const r = 0.45 + 0.55 * random();
    const color = [C.sun, C.coral, C.mint, C.white, C.sky][i % 5];
    return `<rect x="-5" y="-10" width="11" height="21" rx="3" fill="${color}" transform="translate(${cx + Math.cos(angle) * rx * r} ${cy + Math.sin(angle) * ry * r}) rotate(${random() * 180})"/>`;
  }).join("");
}

// --- Pictures ---

function openGraph() {
  const ground = 560;
  const row = ["wrench", "brush", "tape", "hammer", "screwdriver", "bucket", "magnifier"];
  return {
    file: "src/app/opengraph-image.png", width: 1200, height: 630,
    body: `${lockup(64, 48, 56)}
      <g font-weight="800" font-size="124" fill="#fff" letter-spacing="-4">
        <text x="60" y="242">8 tools. 24 hours.</text><text x="60" y="362">1 winner.</text></g>
      <rect y="${ground}" width="1200" height="70" fill="${C.deep}"/>
      ${confetti(985, 400, 190, 150, 26)}
      ${row.map((name, i) => put(name, 92 + i * 117, ground + 22, 0.6, { look: 1, mood: ["grin", "smirk", "wow", "grin", "smirk", "wow", "grin"][i] })).join("")}
      <rect x="880" y="${ground - 50}" width="210" height="72" rx="12" fill="#fff" ${line}/>
      <text x="985" y="${ground + 4}" text-anchor="middle" font-size="46" font-weight="800" fill="${C.navy}">1</text>
      ${put("pencil", 985, ground - 52, 0.86, { mood: "joy", crown: 22 })}`,
  };
}

function launch() {
  const ground = 770;
  const left = ["hammer", "brush", "magnifier", "tape"];
  const right = ["wrench", "bucket", "screwdriver"];
  return {
    file: "brand/launch.png", width: 1600, height: 900,
    body: `${lockup(80, 64, 72)}
      <text x="1520" y="114" text-anchor="end" font-size="38" font-weight="600" fill="#fff">Vote free, no login</text>
      <g font-weight="800" font-size="128" fill="#fff" letter-spacing="-4">
        <text x="76" y="290">Every day, 8 tools enter.</text><text x="76" y="424">One wins.</text></g>
      <rect y="${ground}" width="1600" height="130" fill="${C.deep}"/>
      ${confetti(985, 620, 330, 260, 44)}
      ${left.map((name, i) => put(name, 130 + i * 185, ground + 34, 0.98, { look: 1, mood: ["smirk", "grin", "wow", "smirk"][i] })).join("")}
      ${right.map((name, i) => put(name, 1200 + i * 150, ground + 34, 0.92, { look: -1, mood: ["wow", "grin", "smirk"][i] })).join("")}
      <rect x="850" y="${ground - 64}" width="270" height="98" rx="16" fill="#fff" ${line}/>
      <text x="985" y="${ground + 10}" text-anchor="middle" font-size="68" font-weight="800" fill="${C.navy}">1</text>
      ${put("pencil", 985, ground - 67, 1.15, { mood: "joy", crown: 22 })}`,
  };
}

const browser = [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
].find(existsSync);
if (!browser) throw new Error("Chrome or Edge not found.");

const temp = mkdtempSync(path.join(tmpdir(), "eight-"));
// The line-up on the homepage, standing on the header's lower edge.
const names = ["hammer", "brush", "magnifier", "wrench", "tape", "screwdriver", "bucket", "pencil"];
const moods = ["smirk", "grin", "wow", "grin", "smirk", "grin", "wow", "smirk"];
writeFileSync(
  path.join(root, "public/lineup.svg"),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 190">${names
    .map((name, i) => put(name, 78 + i * 149, 187, 0.72, { look: i < 4 ? 1 : -1, mood: moods[i] }))
    .join("")}</svg>\n`,
);

for (const { file, width, height, body } of [openGraph(), launch()]) {
  const page = path.join(temp, "page.html");
  writeFileSync(page, `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;700;800&display=block">
    <style>body{margin:0}svg{display:block}</style><svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" font-family="Bricolage Grotesque"><rect width="100%" height="100%" fill="${C.blue}"/>${body}</svg>`);
  execFileSync(browser, ["--headless=new", "--disable-gpu", "--hide-scrollbars", `--user-data-dir=${path.join(temp, "profile")}`, `--window-size=${width},${height}`, "--virtual-time-budget=8000", `--screenshot=${path.join(root, file)}`, pathToFileURL(page).href], { stdio: "ignore" });
  console.log(file);
}
rmSync(temp, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
