import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

/**
 * Staff sign in with a shared PIN (STAFF_PIN). The session is a signed,
 * httpOnly cookie. Changing STAFF_PIN or SESSION_SECRET signs everyone out.
 */

const COOKIE = "catarina_staff";
const DAYS = 30;

function secrets(): { pin: string; secret: string } {
  const pin = process.env.STAFF_PIN ?? "";
  const secret = process.env.SESSION_SECRET ?? "";
  if (pin.length < 4 || secret.length < 32) {
    throw new Error("Set STAFF_PIN (4+ characters) and SESSION_SECRET (32+ characters) in the environment.");
  }
  return { pin, secret };
}

function sign(expires: number): string {
  const { pin, secret } = secrets();
  const pinHash = createHash("sha256").update(pin).digest("hex");
  return createHmac("sha256", secret).update(`staff:${expires}:${pinHash}`).digest("base64url");
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export function pinMatches(candidate: string): boolean {
  const { pin } = secrets();
  const hash = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(hash(candidate), hash(pin));
}

export async function startStaffSession(): Promise<void> {
  const expires = Date.now() + DAYS * 24 * 3600 * 1000;
  const store = await cookies();
  store.set(COOKIE, `${expires}.${sign(expires)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: DAYS * 24 * 3600,
  });
}

export async function endStaffSession(): Promise<void> {
  (await cookies()).delete(COOKIE);
}

export async function isStaff(): Promise<boolean> {
  const value = (await cookies()).get(COOKIE)?.value;
  if (!value) return false;
  const [expiresText, signature] = value.split(".");
  const expires = Number(expiresText);
  if (!Number.isFinite(expires) || expires < Date.now() || !signature) return false;
  return safeEqual(signature, sign(expires));
}

/** For staff pages and actions. Sends anyone without a valid session to the PIN screen. */
export async function requireStaff(): Promise<void> {
  if (!(await isStaff())) redirect("/staff/login");
}
