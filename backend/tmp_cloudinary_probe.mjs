/**
 * Probe: is Cloudinary URL signing actually ENFORCED for DocLink's assets?
 *
 * Existing uploads use uploadFactory's default (type:'upload' = public).
 * downloadLicense signs with type:'authenticated', which 404s on those.
 * The open question is whether sign_url + expires_at is honoured on a
 * public asset — if an expired signature still returns 200, signing
 * protects nothing and the whole 1b design changes.
 *
 * Uploads one tiny image + one tiny PDF, tries each URL form, prints the
 * verdict, then destroys every probe asset.
 */
import 'dotenv/config';
import { v2 as cloudinary } from 'cloudinary';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const FOLDER = 'doclink/_signprobe';
const now = () => Math.floor(Date.now() / 1000);

const PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const PDF_B64 = Buffer.from(
  '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n' +
    '2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n' +
    '3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\n' +
    'trailer<</Root 1 0 R>>\n%%EOF',
  'utf8'
).toString('base64');
const PDF_URI = `data:application/pdf;base64,${PDF_B64}`;

/** Fetch a URL and report status plus a short body preview on failure. */
const status = async (url, label) => {
  try {
    const res = await fetch(url, { method: 'GET' });
    let preview = '';
    if (!res.ok) {
      const text = await res.text();
      preview = ` | ${text.slice(0, 90).replace(/\s+/g, ' ')}`;
    }
    console.log(`  ${res.ok ? 'WORKS' : 'FAIL '}  ${label}  (HTTP ${res.status})${preview}`);
    return res.ok;
  } catch (err) {
    console.log(`  FAIL   ${label}  (${err.message})`);
    return false;
  }
};

const main = async () => {
  const created = [];
  const r = {};

  try {
    console.log('--- IMAGE (resource_type: image) ---');
    const pub = await cloudinary.uploader.upload(PNG, { folder: FOLDER });
    created.push({ id: pub.public_id, rt: 'image' });
    console.log(`public asset: ${pub.public_id}`);

    r.pubUnsigned = await status(pub.secure_url, 'public asset, unsigned URL');
    r.pubSignedValid = await status(
      cloudinary.url(pub.public_id, {
        resource_type: 'image',
        sign_url: true,
        expires_at: now() + 300,
      }),
      'public asset, sign_url + expires_at(+5m)'
    );

    console.log('--- CONTROL: expired signature must be refused ---');
    r.pubSignedExpired = await status(
      cloudinary.url(pub.public_id, {
        resource_type: 'image',
        sign_url: true,
        expires_at: now() - 600,
      }),
      'public asset, signature expired 10m ago (MUST FAIL)'
    );
    r.pubSignedTampered = await status(
      cloudinary.url(pub.public_id, {
        resource_type: 'image',
        sign_url: true,
        expires_at: now() + 300,
      }).replace('/upload/', '/upload/w_999/'),
      'signature tampered after signing (MUST FAIL)'
    );

    console.log('--- AUTHENTICATED ASSET (what downloadLicense uploads) ---');
    const auth = await cloudinary.uploader.upload(PNG, {
      folder: FOLDER,
      type: 'authenticated',
    });
    created.push({ id: auth.public_id, rt: 'image' });
    console.log(`authenticated asset: ${auth.public_id}`);
    r.authUnsigned = await status(auth.secure_url, 'authenticated asset, unsigned URL');
    r.authSigned = await status(
      cloudinary.url(auth.public_id, {
        resource_type: 'image',
        type: 'authenticated',
        sign_url: true,
        expires_at: now() + 300,
      }),
      'authenticated asset, sign_url + type:authenticated'
    );

    console.log('--- PDF (resource_type: raw, as recordUpload stores it) ---');
    const raw = await cloudinary.uploader.upload(PDF_URI, {
      folder: FOLDER,
      resource_type: 'raw',
      format: 'pdf',
    });
    created.push({ id: raw.public_id, rt: 'raw' });
    console.log(`public raw asset: ${raw.public_id}`);
    r.rawUnsigned = await status(raw.secure_url, 'public raw, unsigned URL');
    r.rawSignedValid = await status(
      cloudinary.url(raw.public_id, {
        resource_type: 'raw',
        sign_url: true,
        expires_at: now() + 300,
      }),
      'public raw, sign_url + expires_at(+5m)'
    );
    r.rawSignedExpired = await status(
      cloudinary.url(raw.public_id, {
        resource_type: 'raw',
        sign_url: true,
        expires_at: now() - 600,
      }),
      'public raw, signature expired (MUST FAIL)'
    );

    console.log('\n=== SUMMARY ===');
    for (const [k, v] of Object.entries(r)) {
      console.log(`  ${k.padEnd(22)} ${v}`);
    }

    const enforced =
      r.pubSignedValid === true &&
      r.pubSignedExpired === false &&
      r.pubSignedTampered === false &&
      r.rawSignedValid === true &&
      r.rawSignedExpired === false;
    console.log(
      enforced
        ? '\nVERDICT: signing IS enforced on public assets -> read-time signing is viable'
        : '\nVERDICT: signing is NOT reliably enforced -> design must change'
    );
  } finally {
    for (const c of created) {
      try {
        await cloudinary.uploader.destroy(c.id, { resource_type: c.rt, invalidate: true });
      } catch (err) {
        console.log(`cleanup failed for ${c.id}: ${err.message}`);
      }
    }
    console.log(`cleaned up ${created.length} probe asset(s)`);
  }
};

main().catch((err) => {
  console.error('PROBE ERROR', err.message);
  process.exit(1);
});
