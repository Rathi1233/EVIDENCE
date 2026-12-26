import { createBrowserClient } from "@supabase/ssr";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error("Missing Supabase environment variables");
}

/**
 * Browser client that persists the Supabase session in cookies as well as
 * the browser client session, allowing protected Route Handlers to verify
 * the same signed-in user with the server-side Supabase client.
 */
export const supabase = createBrowserClient(
  supabaseUrl,
  supabaseAnonKey
);
