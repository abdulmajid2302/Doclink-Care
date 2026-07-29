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
    const where = process.env.NODE_ENV === 'production'
      ? 'Render → Environment → OPENAI_API_KEY'
      : 'backend/.env';
    console.error(`[env] ERROR: OPENAI_API_KEY is an old sk-svcacct key (revoked by OpenAI). Replace it in ${where} with a sk-proj-... key, then redeploy/restart.`);
  }
}

export { envPath };
