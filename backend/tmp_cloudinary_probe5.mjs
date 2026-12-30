/**
 * Probe 5 — final: are Cloudinary path signatures validated at all?
 *
 * Probes 1-4 were inconclusive because signatures live in the URL PATH
 * (s--...--), not in a sig= query param, so corrupting a query param proved
 * nothing. This corrupts the path signature directly.
 *
 *   corrupted -> 401 : signatures ARE enforced; then an expired URL
 *                      returning 200 would mean expires_at is not honoured,
 *                      and no expiring link can be issued.
 *   corrupted -> 200 : nothing is validated; Cloudinary cannot protect
 *                      these files in any way.
 *
 * Either way the conclusion for finding 1b is the same, but the wording of
 * what we tell the user (and what downloadLicense currently claims) differs.
 */
import 'dotenv/config';
import { v2 as cloudinary } from 'cloudinary';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const FOLDER = 'doclink/_signprobe5';
const PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const now = () => Math.floor(Date.now() / 1000);

const get = async (url, label) => {
  try {
    const res = await fetch(url, { redirect: 'manual' });
    console.log(`  ${String(res.status).padEnd(4)} ${label}`);
    return res.status;
  } catch (e) {
    console.log(`  ERR  ${label} (${e.message})`);
    return 0;
  }
};

/** Corrupt the s--...-- path signature component. */
const corruptPathSig = (url) =>
  url.replace(/s--[A-Za-z0-9_-]+--/, 's--AAAAAAAAAAAAAAAAAAAA--');

const main = async () => {
  const created = [];
  try {
    const auth = await cloudinary.uploader.upload(PNG, { folder: FOLDER, type: 'authenticated' });
    created.push({ id: auth.public_id, rt: 'image' });
    console.log(`authenticated asset: ${auth.public_id}`);
    console.log(`secure_url: ${auth.secure_url}\n`);

    console.log('--- path-signature validation ---');
    await get(auth.secure_url, 'original (valid path sig)');
    await get(corruptPathSig(auth.secure_url), 'path sig corrupted      ');

    const signed = cloudinary.url(auth.public_id, {
      resource_type: 'image',
      type: 'authenticated',
      sign_url: true,
      expires_at: now() + 300,
    });
    console.log(`\nself-signed: ${signed}`);
    await get(signed, 'self-signed +5m         ');
    await get(corruptPathSig(signed), 'self-signed, sig corrupt');

    const expired = cloudinary.url(auth.public_id, {
      resource_type: 'image',
      type: 'authenticated',
      sign_url: true,
      expires_at: now() - 600,
    });
    console.log(`\nexpired:    ${expired}`);
    await get(expired, 'self-signed EXPIRED     ');

    console.log('\n--- same questions on a PUBLIC asset (what records/chat actually use) ---');
    const pub = await cloudinary.uploader.upload(PNG, { folder: FOLDER });
    created.push({ id: pub.public_id, rt: 'image' });
    const pubSigned = cloudinary.url(pub.public_id, {
      resource_type: 'image',
      sign_url: true,
      expires_at: now() + 300,
    });
    await get(pub.secure_url, 'public unsigned          ');
    await get(pubSigned, 'public signed +5m        ');
    await get(corruptPathSig(pubSigned), 'public signed, corrupt   ');

    console.log('\n=== INTERPRETATION ===');
    console.log('corrupted-signature status above tells us whether enforcement exists.');
  } finally {
    for (const c of created) {
      try {
        await cloudinary.uploader.destroy(c.id, { resource_type: c.rt, invalidate: true });
      } catch (e) {
        console.log(`cleanup failed ${c.id}: ${e.message}`);
      }
    }
    console.log(`cleaned up ${created.length} probe asset(s)`);
  }
};

main().catch((e) => {
  console.error('PROBE ERROR', e.message);
  process.exit(1);
});
