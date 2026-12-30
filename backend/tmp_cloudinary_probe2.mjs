/**
 * Probe 2 — is delivery actually ENFORCED, and can existing assets be migrated?
 *
 * Probe 1 showed expired signatures still return 200 on public assets, and
 * an unsigned authenticated asset also returned 200. Both would make
 * read-time signing worthless, so before designing anything we establish:
 *
 *   1. Does type:'authenticated' require a signature at all?
 *   2. Is expires_at honoured on authenticated assets?
 *   3. Can an existing public asset be flipped to authenticated?
 *
 * Uses redirect:'manual' so a 302 is not mistaken for a 200.
 */
import 'dotenv/config';
import { v2 as cloudinary } from 'cloudinary';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const FOLDER = 'doclink/_signprobe2';
const now = () => Math.floor(Date.now() / 1000);
const PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

/** status-only fetch that does not follow redirects, plus a body hint. */
const probe = async (url, label) => {
  try {
    const res = await fetch(url, { redirect: 'manual' });
    let hint = '';
    if (res.status >= 300 && res.status < 400) {
      hint = ` -> ${res.headers.get('location') || '(no location)'}`;
    } else if (res.status >= 400) {
      const t = await res.text();
      hint = ` | ${t.slice(0, 70).replace(/\s+/g, ' ')}`;
    } else {
      hint = ` | ${res.headers.get('content-type') || ''}`;
    }
    console.log(`  ${String(res.status).padEnd(4)} ${label}${hint}`);
    return res.status;
  } catch (err) {
    console.log(`  ERR  ${label} (${err.message})`);
    return 0;
  }
};

const main = async () => {
  const created = [];
  try {
    console.log('=== A. PUBLIC asset (uploadFactory default) ===');
    const pub = await cloudinary.uploader.upload(PNG, { folder: FOLDER });
    created.push({ id: pub.public_id, rt: 'image' });
    console.log(`  ${pub.public_id}`);

    await probe(pub.secure_url, 'unsigned');
    await probe(
      cloudinary.url(pub.public_id, { resource_type: 'image', sign_url: true, expires_at: now() + 300 }),
      'signed +5m      '
    );
    await probe(
      cloudinary.url(pub.public_id, { resource_type: 'image', sign_url: true, expires_at: now() - 600 }),
      'signed EXPIRED  '
    );

    console.log('\n=== B. AUTHENTICATED asset (downloadLicense pattern) ===');
    const auth = await cloudinary.uploader.upload(PNG, { folder: FOLDER, type: 'authenticated' });
    created.push({ id: auth.public_id, rt: 'image' });
    console.log(`  ${auth.public_id}`);

    await probe(auth.secure_url, 'unsigned');
    await probe(
      cloudinary.url(auth.public_id, {
        resource_type: 'image',
        type: 'authenticated',
        sign_url: true,
        expires_at: now() + 300,
      }),
      'signed +5m      '
    );
    await probe(
      cloudinary.url(auth.public_id, {
        resource_type: 'image',
        type: 'authenticated',
        sign_url: true,
        expires_at: now() - 600,
      }),
      'signed EXPIRED  '
    );

    console.log('\n=== C. Migrate an existing PUBLIC asset to authenticated? ===');
    const mig = await cloudinary.uploader.upload(PNG, { folder: FOLDER });
    created.push({ id: mig.public_id, rt: 'image' });
    console.log(`  ${mig.public_id}`);
    await probe(mig.secure_url, 'before: unsigned (expect 200 = still public)');

    let migrated = false;
    try {
      const upd = await cloudinary.api.update(mig.public_id, { access_mode: 'authenticated' });
      migrated = upd?.access_mode === 'authenticated';
      console.log(`  api.update(access_mode) -> access_mode=${upd?.access_mode || 'n/a'}`);
    } catch (err) {
      console.log(`  api.update(access_mode) FAILED: ${err.message}`);
    }

    if (migrated) {
      await probe(mig.secure_url, 'after:  unsigned (expect 401)');
      await probe(
        cloudinary.url(mig.public_id, {
          resource_type: 'image',
          type: 'authenticated',
          sign_url: true,
          expires_at: now() + 300,
        }),
        'after:  signed +5m (expect 200)'
      );
      await probe(
        cloudinary.url(mig.public_id, {
          resource_type: 'image',
          type: 'authenticated',
          sign_url: true,
          expires_at: now() - 600,
        }),
        'after:  signed EXPIRED (expect 401)'
      );
    }

    console.log('\n=== VERDICT ===');
    console.log(
      migrated
        ? 'Migration works -> assets can be moved to authenticated, where signature+expiry governs delivery.'
        : 'Migration unavailable -> read-time signing cannot protect existing public assets.'
    );
  } finally {
    for (const c of created) {
      try {
        await cloudinary.uploader.destroy(c.id, { resource_type: c.rt, invalidate: true });
      } catch (err) {
        console.log(`cleanup failed ${c.id}: ${err.message}`);
      }
    }
    console.log(`cleaned up ${created.length} probe asset(s)`);
  }
};

main().catch((e) => {
  console.error('PROBE ERROR', e.message);
  process.exit(1);
});
