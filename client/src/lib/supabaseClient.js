import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Only the public anon key lives here. The service-role key must never be in client code.
export const supabase = url && anonKey ? createClient(url, anonKey) : null;
