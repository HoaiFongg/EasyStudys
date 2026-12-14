/// <reference types="vite/client" />
import { createClient, SupabaseClient } from '@supabase/supabase-js';

const DEFAULT_PUBLIC_SUPABASE_URL = 'https://thuzgncxptilhgwktltk.supabase.co';
const DEFAULT_PUBLIC_PUBLISHABLE_KEY = 'sb_publishable_Ff_IC79itiSs5Fi9iSVPAA_SWrgeH1-';

const supabaseUrl =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_URL) ||
  DEFAULT_PUBLIC_SUPABASE_URL;
const supabasePublishableKey =
  (typeof import.meta !== 'undefined' &&
    (import.meta.env?.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env?.VITE_SUPABASE_ANON_KEY)) ||
  DEFAULT_PUBLIC_PUBLISHABLE_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey);

if (import.meta.hot) {
  import.meta.hot.invalidate();
}

let client: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null;
  if (!client) {
    client = createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: 'easystudys_auth_session',
      },
    });
  }
  return client;
}
