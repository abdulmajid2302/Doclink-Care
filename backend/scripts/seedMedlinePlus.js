// Loads the MedlinePlus topic library (data/ai/mplus_topics_combined.json)
// into the MedicalDisease collection with embeddings, so every AI answer can
// be grounded in real medical reference text (used by utils/medicalRag.js).
//
// Run:  node scripts/seedMedlinePlus.js
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import OpenAI from 'openai';
import MedicalDisease from '../Models/MedicalDisease.js';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.join(__dirname, '..', 'data', 'ai', 'mplus_topics_combined.json');
const BATCH = 50;

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const STOP = new Set(('a an the and or of to in for on with is are was were be been do does did what which who whom how when where why ' +
    'can could should would will shall may might must i you he she it we they me him her us them my your his its our their this that these those ' +
    'at as by from about into over after before between out up down no not if then than so very just also there here any some all more most other ' +
    'have has had having get got make made say said tell told go going went come came take taken use used using').split(' '));

const SPECIALISTS = [
    [/cardiolog/i, 'Cardiologist'], [/dermatolog/i, 'Dermatologist'], [/pediatric|child|baby|infant/i, 'Pediatrician'],
    [/gynecolog|obstetric|pregnan/i, 'Gynecologist'], [/orthoped|bone|joint|fracture/i, 'Orthopedic'],
    [/neurolog|seizure|epilep|migraine/i, 'Neurologist'], [/psychiatr|mental health|depression|anxiety/i, 'Psychiatrist'],
    [/ent|ear, nose|hearing|sinus/i, 'ENT Specialist'], [/ophthalm|eye vision|cataract/i, 'Eye Specialist'],
    [/dent|tooth|teeth|gum/i, 'Dentist'], [/urolog|kidney|bladder|prostate/i, 'Urologist'],
    [/gastro|stomach|liver|digest/i, 'Gastroenterologist'], [/pulmon|lung|asthma|respiratory/i, 'Pulmonologist'],
    [/endocrin|diabet|thyroid/i, 'Endocrinologist'], [/oncolog|cancer|tumor/i, 'Oncologist'],
];

const keywords = (text) => {
    const words = String(text || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/);
    const seen = new Set();
    const out = [];
    for (const w of words) {
        if (w.length < 4 || STOP.has(w) || seen.has(w)) continue;
        seen.add(w);
        out.push(w);
        if (out.length >= 8) break;
    }
    return out.length ? out : ['health'];
};

const severityOf = (answer) => {
    if (/\b(emergency|call 911|call 1122|go to the hospital|hospital immediately|life-threatening|severe bleeding|cannot breathe)\b/i.test(answer)) return 'high';
    if (/\b(see (a |your )?doctor|see a health|contact (a |your )?doctor|should be evaluated|needs medical)\b/i.test(answer)) return 'medium';
    return 'low';
};

const doctorOf = (text) => {
    for (const [re, doc] of SPECIALISTS) if (re.test(text)) return doc;
    return 'General Physician';
};

async function seed() {
    if (!process.env.OPENAI_API_KEY) {
        console.error('OPENAI_API_KEY missing — cannot build embeddings.');
        process.exit(1);
    }
    const raw = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    console.log(`Read ${raw.length} MedlinePlus topics.`);

    // One document per unique topic (disease = the question, answer = description).
    const byKey = new Map();
    let dup = 0;
    for (const row of raw) {
        const q = String(row?.instruction || '').trim();
        const a = String(row?.output || '').trim();
        if (!q || !a) continue;
        if (byKey.has(q)) { dup += 1; continue; }
        byKey.set(q, { q, a });
    }
    const topics = [...byKey.values()];
    console.log(`Unique topics: ${topics.length} (skipped ${dup} duplicates).`);

    await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
    console.log('Connected to MongoDB.');

    const docs = topics.map(({ q, a }) => ({
        disease: q,
        symptoms: keywords(`${q} ${a.slice(0, 400)}`),
        severity: severityOf(a),
        description: `${q} ${a}`.slice(0, 2500),
        recommended_doctor: doctorOf(`${q} ${a}`),
    }));

    let done = 0;
    let failed = 0;
    for (let i = 0; i < docs.length; i += BATCH) {
        const batch = docs.slice(i, i + BATCH);
        const inputs = batch.map((d) => `${d.disease} ${d.symptoms.join(', ')}. ${d.description.slice(0, 600)}`);
        let embeddings;
        for (let attempt = 1; attempt <= 3; attempt++) {
            try {
                const res = await openai.embeddings.create({ model: 'text-embedding-3-small', input: inputs });
                embeddings = res.data.map((x) => x.embedding);
                break;
            } catch (err) {
                if (attempt === 3) throw err;
                await new Promise((r) => setTimeout(r, attempt * 1500));
            }
        }
        const ops = batch.map((d, j) => ({
            updateOne: { filter: { disease: d.disease }, update: { $set: { ...d, embedding: embeddings[j] } }, upsert: true },
        }));
        try {
            const out = await MedicalDisease.bulkWrite(ops, { ordered: false });
            done += (out.upsertedCount || 0) + (out.modifiedCount || 0);
        } catch (err) {
            // Bulk can partially fail on duplicate keys — count what we can.
            failed += 1;
            console.error(`Batch error: ${err.message}`);
        }
        process.stdout.write(`\rEmbedded ${Math.min(i + BATCH, docs.length)}/${docs.length}...`);
    }
    const total = await MedicalDisease.countDocuments();
    console.log(`\nDone. Upserted/updated ~${done}, batch errors ${failed}. MedicalDisease now holds ${total} topics.`);
    await mongoose.disconnect();
    process.exit(0);
}

seed().catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
});
