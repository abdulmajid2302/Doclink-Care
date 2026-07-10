import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.join(__dirname, '.env');

// Must run before any other app imports use process.env
const result = dotenv.config({ path: envPath, override: true });

if (result.error) {
  console.warn('[env] Could not load .env:', result.error.message);
} else {
  const key = (process.env.OPENAI_API_KEY || '').trim();
  const prefix = key.slice(0, 8) || '(missing)';
  const suffix = key.slice(-4) || '';
  console.log(`[env] Loaded ${envPath}`);
  console.log(`[env] OPENAI_API_KEY prefix=${prefix}...${suffix} len=${key.length}`);
  if (key.startsWith('sk-svcac')) {
    console.warn('[env] WARNING: OPENAI_API_KEY looks like an old service-account key (sk-svcacct). Replace it with a sk-proj- key in backend/.env, save the file, then restart.');
  }
}

export { envPath };
