// Draws the app icons (a gold "C" ring on forest green) into public/. Run: node scripts/make-icons.mjs
import sharp from "sharp";

const FOREST = "#1f3a31";
const GOLD = "#c9a45c";

// An open ring that reads as a "C", drawn as a path so no font is needed.
function ring(size, { bg, fg, scale }) {
  const c = size / 2;
  const r = size * 0.24 * scale;
  const w = size * 0.085 * scale;
  const a0 = (40 * Math.PI) / 180; // gap on the right
  const a1 = (320 * Math.PI) / 180;
  const p = (a) => `${c + r * Math.cos(a)} ${c - r * Math.sin(a)}`;
  const arc = `M ${p(a0)} A ${r} ${r} 0 1 0 ${p(a1)}`;
  const back = bg ? `<rect width="${size}" height="${size}" fill="${bg}"/>` : "";
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">${back}` +
      `<path d="${arc}" fill="none" stroke="${fg}" stroke-width="${w}" stroke-linecap="round"/>` +
      `<circle cx="${c + r * 0.02}" cy="${c}" r="${w * 0.55}" fill="${fg}"/></svg>`,
  );
}

const out = [
  ["icon-192.png", 192, { bg: FOREST, fg: GOLD, scale: 1 }],
  ["icon-512.png", 512, { bg: FOREST, fg: GOLD, scale: 1 }],
  ["icon-maskable-512.png", 512, { bg: FOREST, fg: GOLD, scale: 0.8 }],
  ["apple-touch-icon.png", 180, { bg: FOREST, fg: GOLD, scale: 1 }],
  // Android shows the badge as a white silhouette in the status bar.
  ["badge-96.png", 96, { bg: null, fg: "#ffffff", scale: 1.5 }],
];
for (const [name, size, opts] of out) {
  await sharp(ring(size, opts)).png().toFile(`public/${name}`);
  console.log("wrote public/" + name);
}
