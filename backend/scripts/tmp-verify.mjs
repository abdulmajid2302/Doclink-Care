/* Temporary debug: compare secrets as loaded by loadEnv vs dotenv, and mint+verify. */
import 'file:///G:/DocLink/backend/loadEnv.js';
import crypto from 'crypto';
import jwt from 'file:///G:/DocLink/backend/node_modules/jsonwebtoken/index.js';
import fs from 'fs';

const hash = (v) => (v ? crypto.createHash('sha256').update(String(v)).digest('hex').slice(0, 16) : 'none');

// 1. secret after loadEnv
console.log('loadEnv secret  :', hash(process.env.JWT_SECRET), 'len', (process.env.JWT_SECRET || '').length);

// 2. raw parse of .env line (classic dotenv rules: strip quotes, no expand)
const raw = fs.readFileSync('G:/DocLink/backend/.env', 'utf8');
const m = raw.match(/^JWT_SECRET\s*=\s*(.*)$/m);
const classic = m ? m[1].trim().replace(/^["']|["']$/g, '') : null;
console.log('raw .env secret :', hash(classic), 'len', (classic || '').length);

// 3. mint in this process with loadEnv's secret, then verify
const token = jwt.sign({ userId: '6b217d670a0dcba617060681', role: 'patient', jti: 'debug' }, process.env.JWT_SECRET, { expiresIn: '24h' });
try {
    jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    console.log('self sign+verify: OK');
} catch (e) {
    console.log('self sign+verify: FAIL', e.message);
}
console.log('TOKEN=' + token);
