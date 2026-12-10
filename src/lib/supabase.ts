import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
const dataMode = (import.meta.env.VITE_DATA_MODE as string | undefined) ?? 'auto';

export const hasSupabaseConfig = Boolean(supabaseUrl && supabaseAnonKey);

export const activeDataMode: 'local' | 'supabase' =
  dataMode === 'local' ? 'local' : dataMode === 'supabase' || hasSupabaseConfig ? 'supabase' : 'local';

let cachedClient: SupabaseClient | null = null;

/**
 * Returns the configured Supabase client when credentials are present, or null in local mode.
 */
export function getSupabaseClient(): SupabaseClient | null {
  if (activeDataMode !== 'supabase' || !supabaseUrl || !supabaseAnonKey) {
    return null;
  }
  if (!cachedClient) {
    cachedClient = createClient(supabaseUrl, supabaseAnonKey);
  }
  return cachedClient;
}
