/**
 * Probe 4 — minimal, unambiguous enforcement test.
 *
 * Probes 1-3 disagreed with Cloudinary's documented behaviour (authenticated
 * assets should require a signature). Possible flaw: secure_url may already
 * carry signature params, so a fetch I labelled "unsigned" was in fact signed.
 *
 * Decisive test: fetch an authenticated asset with a GARBAGE signature.
 *   200 -> no enforcement, Cloudinary-side signing cannot protect these files
 *   401 -> enforcement exists, earlier probes were flawed
 */
import 'dotenv/config';
import { v2 as cloudinary } from 'cloudinary';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const FOLDER = 'doclink/_signprobe4';
const PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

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

const withSig = (url, sig) => (url.includes('?') ? `${url}&sig=${sig}` : `${url}?sig=${sig}`);

const main = async () => {
  const created = [];
  try {
    const auth = await cloudinary.uploader.upload(PNG, { folder: FOLDER, type: 'authenticated' });
    created.push({ id: auth.public_id, rt: 'image' });
    console.log(`authenticated asset: ${auth.public_id}`);
    console.log(`secure_url: ${auth.secure_url}\n`);

    const hasSigParam = /[?&]sig=/.test(auth.secure_url) || /[?&]expires=/.test(auth.secure_url);
    console.log(`secure_url already carries signature params: ${hasSigParam}\n`);

    console.log('--- authenticated asset delivery ---');
    await get(auth.secure_url, 'as returned by upload');
    await get(withSig(auth.secure_url, 'deadbeefdeadbeef'), 'garbage sig=deadbeef...');

    // Build a correctly-signed URL ourselves and then corrupt the signature.
    const good = cloudinary.url(auth.public_id, {
      resource_type: 'image',
      type: 'authenticated',
      sign_url: true,
      expires_at: Math.floor(Date.now() / 1000) + 300,
    });
    console.log(`\nself-signed URL: ${good}`);
    await get(good, 'self-signed +5m');

    const tampered = good.replace(/sig=[a-f0-9]+/, 'sig=0000000000000000');
    await get(tampered, 'self-signed, sig corrupted');

    console.log('\n--- control: public asset, garbage sig (must still be 200) ---');
    const pub = await cloudinary.uploader.upload(PNG, { folder: FOLDER });
    created.push({ id: pub.public_id, rt: 'image' });
    await get(pub.secure_url, 'public unsigned');

    console.log('\n--- what the server-side API sees ---');
    try {
      const r = await cloudinary.api.resource(auth.public_id);
      console.log(`  access_mode=${r.access_mode ?? 'ABSENT'} type=${r.type}`);
    } catch (e) {
      console.log(`  resource() failed: ${e.message || e.http_code || 'unknown'}`);
    }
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
  console.error('PROBE ERROR', e.message, e);
  process.exit(1);
});
