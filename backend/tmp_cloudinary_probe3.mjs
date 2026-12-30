/**
 * Probe 3 — what access mode do uploads actually land in?
 *
 * Probes 1-2 showed unsigned and expired-URL delivery all returning 200,
 * and api.update(access_mode) reporting n/a. Either access modes are not
 * enforced on this account, or type:'authenticated' is silently creating
 * public assets. Reading the stored resource settles it, because it decides
 * whether finding 1b can be solved inside Cloudinary or only by proxying
 * every file through the backend.
 */
import 'dotenv/config';
import { v2 as cloudinary } from 'cloudinary';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const FOLDER = 'doclink/_signprobe3';
const PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

const show = (label, res) => {
  console.log(
    `  ${label}: access_mode=${res.access_mode ?? 'n/a'} type=${res.type ?? 'n/a'} ` +
      `format=${res.format ?? 'n/a'}`
  );
};

const main = async () => {
  const created = [];
  try {
    const pub = await cloudinary.uploader.upload(PNG, { folder: FOLDER });
    created.push({ id: pub.public_id, rt: 'image' });
    show('upload default      ', await cloudinary.api.resource(pub.public_id));

    const auth = await cloudinary.uploader.upload(PNG, { folder: FOLDER, type: 'authenticated' });
    created.push({ id: auth.public_id, rt: 'image' });
    show("upload type:'auth'  ", await cloudinary.api.resource(auth.public_id));

    const restr = await cloudinary.uploader.upload(PNG, { folder: FOLDER, access_mode: 'authenticated' });
    created.push({ id: restr.public_id, rt: 'image' });
    show('access_mode param   ', await cloudinary.api.resource(restr.public_id));

    console.log('\n--- account-wide: do ANY authenticated assets exist? ---');
    try {
      const list = await cloudinary.api.resources({
        type: 'authenticated',
        max_results: 3,
      });
      console.log(`  authenticated assets found: ${list.resources?.length ?? 0}`);
    } catch (err) {
      console.log(`  query failed: ${err.message}`);
    }

    console.log('\n--- can we flip one explicitly? ---');
    try {
      const upd = await cloudinary.api.update(auth.public_id, {
        access_mode: 'restricted',
      });
      console.log(`  update restricted -> ${JSON.stringify(upd.access_mode ?? upd)}`);
      show('after update        ', await cloudinary.api.resource(auth.public_id));
    } catch (err) {
      console.log(`  update failed: ${err.message}`);
    }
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
