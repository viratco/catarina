import "server-only";
import QRCode from "qrcode";

export function roomUrl(baseUrl: string, room: number): string {
  return `${baseUrl.replace(/\/+$/, "")}/room/${room}`;
}

type StyledQrOptions = {
  /** Image placed in the middle of the code (path or data: URI). */
  logoHref?: string;
  /** Colour of the dots and the outer rings of the three corner squares. */
  dark?: string;
  /** Colour of the inner squares of the three corner squares. */
  eye?: string;
};

/**
 * A QR code drawn with soft rounded modules, rounded corner squares and an optional logo in
 * the middle. Uses the highest error correction (H, about 30%), so the logo, which
 * covers well under 10% of the code, never stops it from scanning.
 */
export function styledQrSvg(text: string, options: StyledQrOptions = {}): string {
  const dark = options.dark ?? "#1f3a31";
  const eye = options.eye ?? "#b0502a";
  const { modules } = QRCode.create(text, { errorCorrectionLevel: "H" });
  const n = modules.size;
  const quiet = 2;

  const finders: [number, number][] = [
    [0, 0],
    [0, n - 7],
    [n - 7, 0],
  ];
  const inFinder = (r: number, c: number) => finders.some(([fr, fc]) => r >= fr && r < fr + 7 && c >= fc && c < fc + 7);

  // An odd number of modules keeps the hole centred (QR sizes are always odd). From
  // version 7 (45 modules) up there is an alignment square in the middle, so codes
  // that large get no logo.
  const hole = options.logoHref && n < 45 ? Math.round(n * 0.25) | 1 : 0;
  const start = (n - hole) / 2;
  // Clear one extra module all round so the dots don't touch the logo plate.
  const inHole = (r: number, c: number) => hole > 0 && r >= start - 1 && r <= start + hole && c >= start - 1 && c <= start + hole;

  const dots: string[] = [];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!modules.get(r, c) || inFinder(r, c) || inHole(r, c)) continue;
      // A rounded square 0.9 modules wide. Round dots look nice but scan worse.
      dots.push(`M${c + 0.35} ${r + 0.05}h.3a.3 .3 0 0 1 .3 .3v.3a.3 .3 0 0 1-.3 .3h-.3a.3 .3 0 0 1-.3-.3v-.3a.3 .3 0 0 1 .3-.3z`);
    }
  }

  const eyes = finders
    .map(
      ([r, c]) =>
        `<rect x="${c + 0.5}" y="${r + 0.5}" width="6" height="6" rx="1.9" fill="none" stroke="${dark}" stroke-width="1"/>` +
        `<rect x="${c + 2}" y="${r + 2}" width="3" height="3" rx="0.95" fill="${eye}"/>`,
    )
    .join("");

  const logo = options.logoHref
    ? `<rect x="${start}" y="${start}" width="${hole}" height="${hole}" rx="${hole * 0.24}" fill="#fff"/>` +
      `<image href="${options.logoHref}" x="${start + hole * 0.08}" y="${start + hole * 0.07}" width="${hole * 0.84}" height="${hole * 0.86}" preserveAspectRatio="xMidYMid meet"/>`
    : "";

  const size = n + quiet * 2;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-quiet} ${-quiet} ${size} ${size}" shape-rendering="geometricPrecision" role="img" aria-label="QR code">` +
    `<rect x="${-quiet}" y="${-quiet}" width="${size}" height="${size}" fill="#fff"/>` +
    `<path fill="${dark}" d="${dots.join("")}"/>` +
    eyes +
    logo +
    `</svg>`
  );
}
