import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

try {
  const here = path.dirname(fileURLToPath(import.meta.url));
  // Local development: load the single .env at the project root. Hosting platforms use real env vars.
  dotenv.config({ path: path.resolve(here, '../../../.env') });
} catch {
  /* no .env file available: use the platform's environment variables */
}

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  supabaseUrl: process.env.SUPABASE_URL,
  supabaseAnonKey: process.env.SUPABASE_ANON_KEY,
  supabaseServiceKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
  passportBucket: process.env.SUPABASE_PASSPORT_BUCKET || 'passports',
};
