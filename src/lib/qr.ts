import "server-only";
import QRCode from "qrcode";

export function roomUrl(baseUrl: string, room: number): string {
  return `${baseUrl.replace(/\/+$/, "")}/room/${room}`;
}

export function qrSvg(text: string): Promise<string> {
  return QRCode.toString(text, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#2a2420", light: "#ffffff" } });
}
