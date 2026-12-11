// Gives React Native a synchronous, SQLite-backed `localStorage` (web already has one).
import 'expo-sqlite/localStorage/install';

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { createLocalStore, createSupabaseStore, type WoodworksStore } from '@woodworks/data';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** Null in demo mode: no Supabase project configured, data stays on the phone. */
export const supabase: SupabaseClient | null =
  url && key
    ? createClient(url, key, {
        auth: { storage: localStorage, persistSession: true, detectSessionInUrl: false },
      })
    : null;

export const store: WoodworksStore = supabase
  ? createSupabaseStore(supabase)
  : createLocalStore(localStorage);
