import { createClient } from "@supabase/supabase-js";

// Client-side only — uses only NEXT_PUBLIC_ vars (safe to ship to the browser)
export const supabaseBrowser = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);
