import { useEffect, useRef, useState } from 'react';
import { AlertCircle, BadgeCheck, CalendarX, Star, User } from 'lucide-react';
import api from '../../../utils/api';
import OptimizedImage from '../../common/OptimizedImage';
import { getProfileImageUrl } from '../../../utils/imageUrl';
import { translateCity } from '../../../utils/doctorL10n';

export const WORDS = {
    en: { next: 'Next available', today: 'Today', tomorrow: 'Tomorrow', more: 'More', none: 'No free times this week', seeDays: 'See days', urgent: 'Urgent', yrs: 'yrs', rs: 'Rs', reviews: 'reviews' },
    ur: { next: 'اگلا دستیاب وقت', today: 'آج', tomorrow: 'کل', more: 'مزید', none: 'اس ہفتے کوئی وقت خالی نہیں', seeDays: 'دن دیکھیں', urgent: 'فوری', yrs: 'سال', rs: 'روپے', reviews: 'جائزے' },
    sd: { next: 'ايندڙ موجود وقت', today: 'اڄ', tomorrow: 'سڀاڻي', more: 'وڌيڪ', none: 'هن هفتي ڪو وقت خالي ناهي', seeDays: 'ڏينهن ڏسو', urgent: 'فوري', yrs: 'سال', rs: 'رپيا', reviews: 'جائزا' },
};

export const money = (n) => Number(n || 0).toLocaleString('en-US');

/** "Today", "Tomorrow" or "Sat 15 Nov" for a YYYY-MM-DD date. */
export const dayLabel = (date, w) => {
    const [y, m, d] = String(date || '').split('-').map(Number);
    if (!y || !m || !d) return '';
    const day = new Date(y, m - 1, d);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diff = Math.round((day - today) / 86400000);
    if (diff === 0) return w.today;
    if (diff === 1) return w.tomorrow;
    return day.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
};

/**
 * Loads each doctor's next free times in one request (max 30 ids).
 * Returns { slots: { [doctorId]: {date, slots, moreCount} | null }, loading }.
 */
export const useNextSlots = (doctors) => {
    const [slots, setSlots] = useState({});
    const [loading, setLoading] = useState(false);
    const asked = useRef(new Set());
    const key = doctors.map((d) => d.id || d._id).filter(Boolean).slice(0, 60).join(',');

    useEffect(() => {
        const ids = key.split(',').filter((id) => id && !asked.current.has(id)).slice(0, 30);
        if (ids.length === 0) return undefined;
        ids.forEach((id) => asked.current.add(id));
        // Results are merged even if the effect re-ran (StrictMode runs it
        // twice in dev); merging the same data again is harmless.
        setLoading(true);
        api(`/api/doctor/next-slots?ids=${ids.join(',')}`, { skipAuth: true })
            .then((res) => setSlots((prev) => ({ ...prev, ...(res?.data || {}) })))
            // Cards fall back to "See days"; booking still works.
            .catch(() => setSlots((prev) => ({ ...prev, ...Object.fromEntries(ids.map((id) => [id, null])) })))
            .finally(() => setLoading(false));
        return undefined;
    }, [key]);

    return { slots, loading };
};

/**
 * Compact doctor card: photo, name, specialty, rating and fee, plus the
 * doctor's next free times. A time chip books that exact time; the card
 * opens the profile.
 */
const DoctorListCard = ({ doc, name, specialty, next, slotsLoading, lang = 'en', isRTL = false, onViewProfile, onBook, onBookAt, onUrgentBook }) => {
    const w = WORDS[lang] || WORDS.en;
    const id = doc.id || doc._id;
    const city = translateCity(doc.city, lang);
    const meta = [specialty, doc.experience > 0 ? `${doc.experience} ${w.yrs}` : null, city].filter(Boolean).join(' · ');
    const stop = (fn) => (e) => { e.stopPropagation(); fn?.(); };
    const known = next !== undefined;

    const chip = 'px-1 py-2 rounded-xl text-[12px] font-extrabold whitespace-nowrap text-center transition-colors active:scale-95';

    return (
        <div
            role="button"
            tabIndex={0}
            data-testid={`doctor-card-${id}`}
            onClick={() => onViewProfile(doc)}
            onKeyDown={(e) => { if (e.key === 'Enter') onViewProfile(doc); }}
            dir={isRTL ? 'rtl' : 'ltr'}
            className="group rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 hover:shadow-lg hover:border-[#38b6ff]/40 transition-all cursor-pointer text-start"
        >
            <div className="flex items-start gap-3">
                <div className="shrink-0 w-[60px] h-[60px] rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800">
                    {doc.profileImage ? (
                        <OptimizedImage
                            src={getProfileImageUrl(doc.profileImage, { width: 120 })}
                            alt={`Dr. ${doc.name}`}
                            width={60}
                            height={60}
                            loading="lazy"
                            className="w-full h-full object-cover"
                        />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-300"><User size={26} /></div>
                    )}
                </div>
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1 min-w-0">
                        <h3 className="text-[15px] font-extrabold text-slate-900 dark:text-white tracking-tight truncate group-hover:text-[#0369a1] dark:group-hover:text-[#38b6ff]">{name}</h3>
                        <BadgeCheck size={15} className="shrink-0 text-[#38b6ff]" aria-label="Verified" />
                    </div>
                    {meta && <p className="text-[12px] text-slate-500 dark:text-slate-400 truncate">{meta}</p>}
                    <div className="mt-1 flex items-center gap-1 text-[12.5px]" dir="ltr">
                        {Number(doc.numReviews) > 0 && (
                            <>
                                <Star size={13} className="fill-amber-400 text-amber-400" />
                                <span className="font-extrabold text-slate-900 dark:text-white">{Number(doc.rating || 0).toFixed(1)}</span>
                                <button onClick={stop(() => onViewProfile(doc, 'reviews'))} className="text-slate-500 hover:text-[#0369a1] hover:underline px-1.5 py-1.5 -my-1.5 inline-block">({doc.numReviews})</button>
                                <span className="text-slate-300 mx-1">·</span>
                            </>
                        )}
                        {Number(doc.fees) > 0 && <span className="font-extrabold text-slate-900 dark:text-white">{w.rs} {money(doc.fees)}</span>}
                    </div>
                </div>
                {doc.emergencyAvailableNow && (
                    <button
                        onClick={stop(onUrgentBook)}
                        title="On emergency duty — book urgently"
                        className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400 text-[10.5px] font-extrabold hover:bg-red-500 hover:text-white transition-colors"
                    >
                        <AlertCircle size={12} /> {w.urgent}
                    </button>
                )}
            </div>

            <div className="mt-3">
                {!known && slotsLoading ? (
                    <div className="flex gap-2" aria-hidden="true">
                        {[0, 1, 2].map((i) => <div key={i} className="w-[72px] h-[34px] rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />)}
                    </div>
                ) : !next ? (
                    <div className="flex items-center gap-2">
                        <CalendarX size={14} className="text-slate-400 shrink-0" />
                        <span className="flex-1 text-[12.5px] text-slate-500">{w.none}</span>
                        <button onClick={stop(onBook)} className={`${chip} border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-[#38b6ff]`}>{w.seeDays}</button>
                    </div>
                ) : (
                    <>
                        <p className="text-[11.5px] font-bold text-slate-500 dark:text-slate-400 mb-1.5">{w.next} · {dayLabel(next.date, w)}</p>
                        <div className="grid grid-cols-4 gap-1.5" dir="ltr">
                            {next.slots.map((s) => (
                                <button
                                    key={s.time}
                                    data-testid={`slot-${id}-${s.time}`}
                                    onClick={stop(() => onBookAt(next.date, s.time))}
                                    title={s.clinicName || undefined}
                                    className={`${chip} bg-sky-50 dark:bg-sky-500/15 text-[#0369a1] dark:text-sky-300 hover:bg-[#38b6ff] hover:text-white`}
                                >
                                    {s.displayTime}
                                </button>
                            ))}
                            <button onClick={stop(onBook)} className={`${chip} border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-[#38b6ff]`}>
                                {w.more}
                            </button>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

export default DoctorListCard;
