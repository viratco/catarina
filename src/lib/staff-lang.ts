import "server-only";
import { cookies } from "next/headers";
import { LANG_COOKIE, asLang, type Lang } from "./staff-i18n";

/** This phone's staff language (हिंदी / English switch), English by default. */
export async function staffLang(): Promise<Lang> {
  return asLang((await cookies()).get(LANG_COOKIE)?.value);
}
