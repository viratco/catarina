import "server-only";
import { readFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * The app reaches the database only through the Postgres functions in
 * supabase/migrations/0001_schema.sql, always from the server.
 *
 * - With SUPABASE_URL and SUPABASE_SECRET_KEY set: calls them on Supabase.
 * - Without them, on a developer machine: runs the same SQL in a local
 *   embedded Postgres (PGlite) stored in .local-db/, so the app works before
 *   the Supabase project exists. Never used on Vercel.
 */

export type RpcName =
  | "guest_room"
  | "guest_request"
  | "guest_order"
  | "staff_board"
  | "staff_set_request_status"
  | "staff_set_order_status"
  | "staff_setup"
  | "staff_save_settings"
  | "staff_save_room"
  | "staff_set_wifi_all"
  | "staff_save_menu_item"
  | "staff_delete_menu_item"
  | "staff_set_menu_item_available"
  | "staff_push_save"
  | "staff_push_remove"
  | "staff_push_list"
  | "staff_save_translation";

/** Error codes raised by the SQL functions. Anything else becomes "unknown". */
const KNOWN_CODES = ["not_found", "room_closed", "bad_request", "bad_items", "too_many"] as const;
export type DbErrorCode = (typeof KNOWN_CODES)[number] | "unknown" | "not_configured";

export class DbError extends Error {
  constructor(
    public code: DbErrorCode,
    detail: string,
  ) {
    super(`${code}: ${detail}`);
  }
}

function toDbError(message: string): DbError {
  const code = KNOWN_CODES.find((known) => message === known || message.endsWith(`: ${known}`));
  return new DbError(code ?? "unknown", message);
}

export function databaseMode(): "supabase" | "local" {
  if (process.env.SUPABASE_URL && process.env.SUPABASE_SECRET_KEY) return "supabase";
  if (process.env.VERCEL) {
    throw new DbError("not_configured", "Set SUPABASE_URL and SUPABASE_SECRET_KEY in the Vercel project settings.");
  }
  return "local";
}

let supabase: SupabaseClient | undefined;
function supabaseClient(): SupabaseClient {
  supabase ??= createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return supabase;
}

type LocalDb = {
  query: <T>(sql: string, params?: unknown[]) => Promise<{ rows: T[] }>;
};
const globalForDb = globalThis as unknown as { localDb?: Promise<LocalDb> };

async function openLocalDb(): Promise<LocalDb> {
  const { PGlite } = await import("@electric-sql/pglite");
  const dir = path.join(process.cwd(), ".local-db");
  await mkdir(dir, { recursive: true });
  const db = new PGlite(dir);
  // The Supabase roles the migration grants to.
  await db.exec(`do $$ begin
    if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
    if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
    if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin bypassrls; end if;
  end $$;`);
  // Schema and seed are both safe to re-run, so the local copy always matches the SQL files.
  const root = path.join(process.cwd(), "supabase");
  await db.exec(await readFile(path.join(root, "migrations", "0001_schema.sql"), "utf8"));
  await db.exec(await readFile(path.join(root, "seed.sql"), "utf8"));
  return db as unknown as LocalDb;
}

/** Calls one of the app's Postgres functions with named arguments and returns its jsonb result. */
export async function rpc<T>(fn: RpcName, args: Record<string, unknown> = {}): Promise<T> {
  if (databaseMode() === "supabase") {
    const { data, error } = await supabaseClient().rpc(fn, args);
    if (error) throw toDbError(error.message);
    return data as T;
  }

  globalForDb.localDb ??= openLocalDb();
  const db = await globalForDb.localDb;
  const names = Object.keys(args);
  const sql = `select public.${fn}(${names.map((name, i) => `${name} => $${i + 1}`).join(", ")}) as result`;
  const params = names.map((name) => {
    const value = args[name];
    return value !== null && typeof value === "object" ? JSON.stringify(value) : value;
  });
  try {
    const { rows } = await db.query<{ result: T }>(sql, params);
    return rows[0]?.result as T;
  } catch (error) {
    throw toDbError(error instanceof Error ? error.message : String(error));
  }
}
