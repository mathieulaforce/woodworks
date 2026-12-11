import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { createLocalStore, createSupabaseStore, type WoodworksStore } from '@woodworks/data'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

/**
 * The Supabase client, or null when no project is configured. Without one the
 * app runs in demo mode and keeps all data in this browser.
 */
export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null

export const store: WoodworksStore = supabase
  ? createSupabaseStore(supabase)
  : createLocalStore(window.localStorage)
