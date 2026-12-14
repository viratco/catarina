// Makes one printable QR code per room, pointing to <base URL>/room/<n>.
//
//   npm run qr -- https://your-live-address.vercel.app
//   npm run qr -- https://your-live-address.vercel.app --rooms 1,2,3,4,5
//
// Without a URL it uses NEXT_PUBLIC_APP_URL, then http://localhost:3000.
// Output in qr/: room-<n>.png (print size), room-<n>.svg, and print.html (all rooms on A4).

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import QRCode from "qrcode";

const args = process.argv.slice(2);
const roomsFlag = args.indexOf("--rooms");
const rooms = roomsFlag >= 0 ? args[roomsFlag + 1].split(",").map((value) => Number(value.trim())) : [1, 2, 3, 4, 5];
const base = (args.find((arg, i) => !arg.startsWith("--") && i !== roomsFlag + 1) ?? process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/+$/, "");

if (!/^https?:\/\//.test(base)) {
  console.error(`Not a web address: ${base}`);
  process.exit(1);
}
if (rooms.some((room) => !Number.isInteger(room) || room < 1)) {
  console.error("--rooms takes room numbers, e.g. --rooms 1,2,3,4,5");
  process.exit(1);
}

const out = path.join(process.cwd(), "qr");
await mkdir(out, { recursive: true });
const options = { margin: 1, errorCorrectionLevel: "M", color: { dark: "#2a2420", light: "#ffffff" } };

const cards = [];
for (const room of rooms) {
  const url = `${base}/room/${room}`;
  await QRCode.toFile(path.join(out, `room-${room}.png`), url, { ...options, width: 1200 });
  const svg = await QRCode.toString(url, { ...options, type: "svg" });
  await writeFile(path.join(out, `room-${room}.svg`), svg);
  cards.push(`<div class="card">
  <p class="brand">Catarina by Sandane Homes</p>
  <p class="room">Room ${room}</p>
  ${svg}
  <p class="cta">Scan for Wi-Fi, room service &amp; breakfast</p>
  <p class="url">${url.replace(/^https?:\/\//, "")}</p>
</div>`);
  console.log(`room ${room} → ${url}`);
}

await writeFile(
  path.join(out, "print.html"),
  `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Catarina room QR codes</title>
<style>
  @page { size: A4; margin: 12mm; }
  body { font-family: Georgia, serif; color: #2a2420; margin: 0; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10mm; }
  .card { border: 1px dashed #999; border-radius: 6mm; padding: 8mm 6mm; text-align: center; page-break-inside: avoid; }
  .card svg { width: 62mm; height: 62mm; }
  .brand { font: 600 9pt -apple-system, Arial, sans-serif; letter-spacing: .14em; text-transform: uppercase; color: #7a6f66; margin: 0; }
  .room { font-size: 22pt; margin: 2mm 0; }
  .cta { font: 600 11pt -apple-system, Arial, sans-serif; margin: 2mm 0 0; }
  .url { font: 8pt -apple-system, Arial, sans-serif; color: #7a6f66; margin: 1mm 0 0; }
</style></head>
<body><div class="grid">
${cards.join("\n")}
</div></body></html>
`,
);
console.log(`\nWrote ${rooms.length} codes to qr/ (open qr/print.html to print).`);
if (/localhost|127\.0\.0\.1/.test(base)) {
  console.log("Note: these point to a local address. Re-run with the live URL before printing.");
}
