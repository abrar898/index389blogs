/**
 * Generates pixel-art 16:9 covers for the 12 retired-machine write-ups.
 * Pure SVG (rects only) rasterised to webp with sharp — no external fonts,
 * so output is deterministic and matches the blog's night-city palette.
 *
 *   node scripts/generate-writeup-covers.js
 *
 * Writes public/covers/<slug>.webp. Re-run anytime; it overwrites in place.
 */
const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

const W = 1376;
const H = 768;

// Night-city / game level-select palette (globals.css)
const C = {
  ground: "#14122b",
  panel: "#1e1b3e",
  card: "#282452",
  line: "#38336a",
  amber: "#ffb627",
  amberHi: "#ffd074",
  aqua: "#4fd8d2",
  mint: "#6fe3a1",
  peach: "#ff9f6b",
  coral: "#ff5f7e",
  text: "#f6f4ff",
  muted: "#8b86b8",
};

const DIFF_COLOR = { EASY: C.mint, MEDIUM: C.peach, HARD: C.coral };

// 5x7 uppercase pixel font. Each glyph = 7 rows of 5 cells ("#" on, " " off).
const FONT = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01110"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "10010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10101", "10011", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
};

function rect(x, y, w, h, fill, extra = "") {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${extra ? " " + extra : ""}/>`;
}

// Render text as pixel blocks. Returns {svg, width} so caller can position it.
function pixelText(text, px, color, originX, originY, gap = 1) {
  let out = "";
  let cx = originX;
  for (const ch of text.toUpperCase()) {
    const g = FONT[ch] || FONT[" "];
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 5; c++) {
        if (g[r][c] === "1") {
          out += rect(cx + c * px, originY + r * px, px, px, color);
        }
      }
    }
    cx += (5 + gap) * px;
  }
  return { svg: out, width: cx - originX - gap * px };
}

function textWidth(text, px, gap = 1) {
  return text.length * (5 + gap) * px - gap * px;
}

// Simple deterministic PRNG so each machine gets a stable but distinct scene.
function seed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    return ((h >>> 0) % 1000) / 1000;
  };
}

function cover(m) {
  const accent = DIFF_COLOR[m.difficulty];
  const rnd = seed(m.name);
  let bg = "";

  // Base
  bg += rect(0, 0, W, H, C.ground);

  // Faint pixel grid
  const cell = 32;
  for (let x = 0; x <= W; x += cell) bg += rect(x, 0, 1, H, C.line, 'opacity="0.25"');
  for (let y = 0; y <= H; y += cell) bg += rect(0, y, W, 1, C.line, 'opacity="0.25"');

  // Skyline silhouette along the bottom (pixel buildings)
  const base = H - 150;
  let bx = -20;
  while (bx < W + 40) {
    const bw = 40 + Math.floor(rnd() * 5) * 16;
    const bh = 90 + Math.floor(rnd() * 14) * 16;
    bg += rect(bx, base - bh + 150, bw, bh, C.panel);
    // lit windows
    for (let wy = base - bh + 150 + 16; wy < H - 16; wy += 32) {
      for (let wx = bx + 12; wx < bx + bw - 12; wx += 28) {
        if (rnd() > 0.72) bg += rect(wx, wy, 10, 12, rnd() > 0.5 ? C.amber : C.aqua, 'opacity="0.8"');
      }
    }
    bx += bw + 8;
  }

  // Glowing motif: a stack of terminal "blocks" climbing like a level route,
  // kept in the lower-right so it never collides with the left-aligned title.
  const steps = 4;
  for (let i = 0; i < steps; i++) {
    const sx = 870 + i * 130;
    const sy = base - 20 - i * 60;
    const col = i === steps - 1 ? accent : C.card;
    bg += rect(sx, sy, 110, 64, col, `rx="6" opacity="${0.6 + i * 0.1}"`);
    bg += rect(sx, sy, 110, 8, C.line, 'rx="4"');
    // prompt glyph
    bg += rect(sx + 14, sy + 28, 9, 9, C.mint);
    bg += rect(sx + 23, sy + 28, 9, 9, C.mint);
    bg += rect(sx + 40, sy + 40, 42, 7, C.muted);
  }

  // Top-left OS + difficulty tags
  const tagY = 70;
  const osW = textWidth(m.os, 6) + 40;
  bg += rect(70, tagY, osW, 46, C.card, 'rx="6"');
  bg += pixelText(m.os, 6, C.aqua, 90, tagY + 10).svg;
  const dW = textWidth(m.difficulty, 6) + 56;
  bg += rect(70 + osW + 16, tagY, dW, 46, C.card, 'rx="6"');
  bg += rect(70 + osW + 16 + 10, tagY + 12, 8, 22, accent, 'rx="3"');
  bg += pixelText(m.difficulty, 6, accent, 70 + osW + 16 + 34, tagY + 10).svg;

  // Platform eyebrow
  bg += pixelText("HACK THE BOX", 5, C.muted, 72, 150).svg;

  // Machine name — big, centred-left, wraps if too wide
  const namePx = m.name.length > 8 ? 14 : 20;
  const nameW = textWidth(m.name, namePx);
  const nx = 72;
  const ny = Math.floor(H * 0.46);
  // shadow + glow
  bg += pixelText(m.name, namePx, C.ground, nx + 6, ny + 6).svg;
  bg += pixelText(m.name, namePx, C.text, nx, ny).svg;
  // accent underline bar
  bg += rect(nx, ny + 7 * namePx + 22, Math.min(nameW, W - 140), 10, accent, 'rx="4"');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${bg}</svg>`;
}

const MACHINES = [
  { slug: "hackthebox-reactor", name: "REACTOR", os: "LINUX", difficulty: "EASY" },
  { slug: "hackthebox-devhub", name: "DEVHUB", os: "LINUX", difficulty: "MEDIUM" },
  { slug: "hackthebox-orion", name: "ORION", os: "LINUX", difficulty: "EASY" },
  { slug: "hackthebox-checkpoint", name: "CHECKPOINT", os: "WINDOWS", difficulty: "MEDIUM" },
  { slug: "hackthebox-nimbus", name: "NIMBUS", os: "LINUX", difficulty: "HARD" },
  { slug: "hackthebox-silentium", name: "SILENTIUM", os: "LINUX", difficulty: "EASY" },
  { slug: "hackthebox-smarthire", name: "SMARTHIRE", os: "LINUX", difficulty: "MEDIUM" },
  { slug: "hackthebox-abducted", name: "ABDUCTED", os: "LINUX", difficulty: "MEDIUM" },
  { slug: "hackthebox-principal", name: "PRINCIPAL", os: "LINUX", difficulty: "MEDIUM" },
  { slug: "hackthebox-support", name: "SUPPORT", os: "WINDOWS", difficulty: "EASY" },
  { slug: "hackthebox-cap", name: "CAP", os: "LINUX", difficulty: "EASY" },
  { slug: "hackthebox-twomillion", name: "TWO MILLION", os: "LINUX", difficulty: "EASY" },
];

(async () => {
  const outDir = path.join(__dirname, "..", "public", "covers");
  fs.mkdirSync(outDir, { recursive: true });
  for (const m of MACHINES) {
    const svg = cover(m);
    const out = path.join(outDir, `${m.slug}.webp`);
    await sharp(Buffer.from(svg)).webp({ quality: 90 }).toFile(out);
    console.log("wrote", out);
  }
  console.log(`Done: ${MACHINES.length} covers.`);
})();
