import { createClient } from '@supabase/supabase-js';
import { env } from './env.js';

const missing = [];
if (!env.supabaseUrl || env.supabaseUrl.includes('YOUR-PROJECT-REF')) missing.push('SUPABASE_URL');
if (!env.supabaseServiceKey || env.supabaseServiceKey.startsWith('your-')) missing.push('SUPABASE_SERVICE_ROLE_KEY');
if (missing.length) {
  throw new Error(`Missing or placeholder values in the root .env file: ${missing.join(', ')}`);
}

// Server-only client. The service-role key bypasses RLS, so it must never reach the browser.
export const supabaseAdmin = createClient(env.supabaseUrl, env.supabaseServiceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});
