// Checks the Supabase connection and that setup.sql has been run.  npm run db:check
import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
if (!url || !key) {
  console.error("Set SUPABASE_URL and SUPABASE_SECRET_KEY in .env.local first.");
  process.exit(1);
}
const supabase = createClient(url, key, { auth: { persistSession: false } });
const { data, error } = await supabase.rpc("staff_setup");
if (error) {
  console.error(`Not ready: ${error.message}`);
  if (/function|schema cache|not find/i.test(error.message)) {
    console.error("→ Run supabase/setup.sql in Supabase > SQL Editor, then try again.");
  }
  process.exit(1);
}
console.log(`Connected to ${new URL(url).host}`);
console.log(`Rooms: ${data.rooms.map((room) => room.name).join(", ")}`);
console.log(`Menu items: ${data.menu.length}`);

// The publishable key must not be able to read anything.
if (process.env.SUPABASE_PUBLISHABLE_KEY) {
  const anon = createClient(url, process.env.SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false } });
  const rooms = await anon.from("rooms").select("*");
  const rpc = await anon.rpc("guest_room", { p_room: 1 });
  const locked = (rooms.error || (rooms.data ?? []).length === 0) && rpc.error;
  console.log(locked ? "Publishable key is locked out: OK" : "WARNING: publishable key can read data");
}
