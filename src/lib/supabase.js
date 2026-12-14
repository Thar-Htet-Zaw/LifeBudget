// Supabase connection. The two values come from environment variables
// (see .env.example). If they are missing, or VITE_LOCAL_MODE=true,
// the app runs in local mode: no accounts, everything stays in the browser.
import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY
const localMode = import.meta.env.VITE_LOCAL_MODE === 'true'

export const supabase = !localMode && url && key ? createClient(url, key) : null
export const cloudEnabled = supabase !== null
