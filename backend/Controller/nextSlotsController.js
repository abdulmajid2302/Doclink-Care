import mongoose from 'mongoose';
import { generateDoctorSlots } from '../utils/slotEngine.js';

/**
 * GET /api/doctor/next-slots?ids=a,b,c  (public)
 *
 * For each doctor, the first day in the next week that still has free fixed
 * slots, and up to three of those times — so doctor cards can show "Next
 * available today: 4:00 PM · 4:20 PM · 5:00 PM" without one request per card.
 * Only times are returned (no patient data). Cached for 60 seconds.
 */
const cache = new Map(); // doctorId -> { at, value }
const TTL_MS = 60 * 1000;
const MAX_IDS = 30;

const nextFor = async (doctorId) => {
  const hit = cache.get(doctorId);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.value;
  let value = null;
  const days = await generateDoctorSlots(doctorId, 7);
  for (const day of days || []) {
    const seen = new Set();
    // One chip per time, even when two clinics share it.
    const free = (day.slots || []).filter((s) => !s.isBooked && !seen.has(s.displayTime) && seen.add(s.displayTime));
    if (free.length > 0) {
      value = {
        date: day.date,
        day: day.day,
        slots: free.slice(0, 3).map((s) => ({
          time: s.time,
          displayTime: s.displayTime,
          clinicId: s.clinicId || null,
          clinicName: s.clinicName || '',
          city: s.city || '',
        })),
        moreCount: Math.max(0, free.length - 3),
      };
      break;
    }
  }
  cache.set(doctorId, { at: Date.now(), value });
  if (cache.size > 2000) cache.delete(cache.keys().next().value);
  return value;
};

export const getNextSlots = async (req, res) => {
  try {
    const ids = String(req.query.ids || '')
      .split(',')
      .map((s) => s.trim())
      .filter((s) => mongoose.Types.ObjectId.isValid(s));
    const unique = [...new Set(ids)].slice(0, MAX_IDS);
    if (unique.length === 0) return res.json({ success: true, data: {} });

    const results = await Promise.all(unique.map(async (id) => [id, await nextFor(id).catch(() => null)]));
    return res.json({ success: true, data: Object.fromEntries(results) });
  } catch (error) {
    console.error('[next-slots] error:', error.message);
    return res.status(500).json({ success: false, message: 'Could not load available times.' });
  }
};
