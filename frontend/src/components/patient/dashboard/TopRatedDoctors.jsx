import { useRef } from 'react';
import { AlertCircle, BadgeCheck, ChevronLeft, ChevronRight, Clock, MapPin, Star } from 'lucide-react';
import OptimizedImage from '../../common/OptimizedImage';
import { getProfileImageUrl } from '../../../utils/imageUrl';
import { WORDS, dayLabel, money } from './DoctorListCard';
import { translateCity } from '../../../utils/doctorL10n';

const EXTRA = {
    en: { book: 'Book', next: 'Next', seeDays: 'See available days', km: 'km away' },
    ur: { book: 'بک کریں', next: 'اگلا وقت', seeDays: 'دستیاب دن دیکھیں', km: 'کلومیٹر دور' },
    sd: { book: 'بڪ ڪريو', next: 'ايندڙ وقت', seeDays: 'موجود ڏينهن ڏسو', km: 'ڪلوميٽر پري' },
};

const initials = (name) =>
    String(name || '')
        .replace(/^(Dr\.?|ڈاکٹر|ڊاڪٽر)\s*/i, '')
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p[0])
        .join('')
        .toUpperCase();

const TopRatedCard = ({ doc, name, specialty, next, slotsLoading, lang, isRTL, onViewProfile, onBook, onBookAt, onUrgentBook }) => {
    const w = { ...(WORDS[lang] || WORDS.en), ...(EXTRA[lang] || EXTRA.en) };
    const id = doc.id || doc._id;
    const stop = (fn) => (e) => { e.stopPropagation(); fn?.(); };
    const meta = [specialty, doc.experience > 0 ? `${doc.experience} ${w.yrs}` : null].filter(Boolean).join(' · ');
    const place = doc.distance != null ? `${Number(doc.distance).toFixed(1)} ${w.km}` : translateCity(doc.city, lang);
    const first = next?.slots?.[0];

    return (
        <div
            role="button"
            tabIndex={0}
            data-testid={`top-doctor-${id}`}
            onClick={() => onViewProfile(doc)}
            onKeyDown={(e) => { if (e.key === 'Enter') onViewProfile(doc); }}
            dir={isRTL ? 'rtl' : 'ltr'}
            className="group snap-start shrink-0 w-[236px] md:w-[264px] flex flex-col rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden hover:shadow-xl hover:-translate-y-0.5 hover:border-[#38b6ff]/40 transition-all duration-300 cursor-pointer text-start"
        >
            {/* Photo */}
            <div className="relative h-[148px] md:h-[164px] bg-gradient-to-br from-sky-100 to-indigo-100 dark:from-slate-800 dark:to-slate-800">
                {doc.profileImage ? (
                    <OptimizedImage
                        src={getProfileImageUrl(doc.profileImage, { width: 528 })}
                        alt={`Dr. ${doc.name}`}
                        width={264}
                        height={164}
                        loading="lazy"
                        className="w-full h-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-500"
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center text-4xl font-black text-[#0369a1]/40 dark:text-sky-300/40">
                        {initials(doc.name)}
                    </div>
                )}
                <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/25 to-transparent pointer-events-none" />
                {Number(doc.rating) > 0 && (
                    <div className="absolute top-2.5 start-2.5 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/95 dark:bg-slate-900/90 shadow-sm text-[12px]" dir="ltr">
                        <Star size={12} className="fill-amber-400 text-amber-400" />
                        <span className="font-extrabold text-slate-900 dark:text-white">{Number(doc.rating).toFixed(1)}</span>
                        {Number(doc.numReviews) > 0 && <span className="text-slate-500">({doc.numReviews})</span>}
                    </div>
                )}
                {doc.emergencyAvailableNow && (
                    <button
                        onClick={stop(onUrgentBook)}
                        title="On emergency duty — book urgently"
                        className="absolute top-2.5 end-2.5 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-red-600 text-white text-[10.5px] font-extrabold shadow-sm hover:bg-red-700"
                    >
                        <AlertCircle size={11} /> {w.urgent}
                    </button>
                )}
            </div>

            {/* Details */}
            <div className="flex-1 flex flex-col p-3.5">
                <div className="flex items-center gap-1 min-w-0">
                    <h4 className="text-[15px] font-extrabold text-slate-900 dark:text-white tracking-tight truncate group-hover:text-[#0369a1] dark:group-hover:text-[#38b6ff]">{name}</h4>
                    <BadgeCheck size={15} className="shrink-0 text-[#38b6ff]" aria-label="Verified" />
                </div>
                {meta && <p className="text-[12.5px] text-slate-500 dark:text-slate-400 truncate">{meta}</p>}
                {place && (
                    <p className="mt-0.5 flex items-center gap-1 text-[12px] text-slate-400 truncate">
                        <MapPin size={12} className="shrink-0" /> <span className="truncate">{place}</span>
                    </p>
                )}

                <div className="mt-2.5 min-h-[30px]">
                    {next === undefined && slotsLoading ? (
                        <div className="h-[30px] w-40 rounded-lg bg-slate-100 dark:bg-slate-800 animate-pulse" aria-hidden="true" />
                    ) : first ? (
                        <button
                            onClick={stop(() => onBookAt(next.date, first.time))}
                            data-testid={`top-slot-${id}`}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-[12px] font-bold hover:bg-emerald-100"
                        >
                            <Clock size={12} />
                            <span>{w.next}: {dayLabel(next.date, w)}, <span dir="ltr">{first.displayTime}</span></span>
                        </button>
                    ) : (
                        <button onClick={stop(onBook)} className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-[12px] font-bold hover:text-[#0369a1]">
                            <Clock size={12} /> {w.seeDays}
                        </button>
                    )}
                </div>

                <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                    <span className="text-[15px] font-extrabold text-slate-900 dark:text-white" dir="ltr">
                        {Number(doc.fees) > 0 ? `${w.rs} ${money(doc.fees)}` : ''}
                    </span>
                    <button
                        onClick={stop(onBook)}
                        data-testid={`top-book-${id}`}
                        className="px-5 py-2 rounded-xl bg-[#0369a1] text-white text-[13px] font-extrabold hover:bg-[#075985] active:scale-95 transition-all"
                    >
                        {w.book}
                    </button>
                </div>
            </div>
        </div>
    );
};

/**
 * "Top-rated doctors": a header and a horizontal row of photo cards with
 * rating, next free time, fee and Book. Arrow buttons scroll on desktop.
 */
const TopRatedDoctors = ({ doctors, title, subtitle, getName, getSpecialty, nextSlots = {}, slotsLoading, lang = 'en', isRTL = false, onViewProfile, onBook, onBookAt, onUrgentBook }) => {
    const row = useRef(null);
    if (!doctors?.length) return null;
    const scroll = (dir) => {
        const el = row.current;
        if (!el) return;
        el.scrollBy({ left: dir * (isRTL ? -1 : 1) * Math.round(el.clientWidth * 0.8), behavior: 'smooth' });
    };
    const arrow = 'hidden md:flex w-9 h-9 items-center justify-center rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-[#38b6ff] hover:text-[#0369a1] transition-colors';

    return (
        <section className="mb-2"data-testid="top-rated-doctors" dir={isRTL ? 'rtl' : 'ltr'}>
            <div className="flex items-end justify-between gap-3 mb-4 px-4 md:px-8">
                <div className="flex items-center gap-3 min-w-0">
                    <div className="shrink-0 w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-500/10 flex items-center justify-center">
                        <Star size={20} className="fill-amber-400 text-amber-400" />
                    </div>
                    <div className="min-w-0">
                        <h3 className="text-xl md:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight">{title}</h3>
                        <p className="text-[13px] text-slate-500 dark:text-slate-400 truncate">{subtitle}</p>
                    </div>
                </div>
                <div className="flex gap-2 shrink-0">
                    <button aria-label="Scroll back" onClick={() => scroll(-1)} className={arrow}>{isRTL ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}</button>
                    <button aria-label="Scroll forward" onClick={() => scroll(1)} className={arrow}>{isRTL ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}</button>
                </div>
            </div>
            <div ref={row} className="flex gap-3 md:gap-4 overflow-x-auto no-scrollbar snap-x snap-mandatory scroll-px-4 md:scroll-px-8 px-4 md:px-8 pb-4">
                {doctors.map((doc) => {
                    const id = doc.id || doc._id;
                    return (
                        <TopRatedCard
                            key={id}
                            doc={doc}
                            name={getName(doc)}
                            specialty={getSpecialty(doc)}
                            next={nextSlots[id]}
                            slotsLoading={slotsLoading}
                            lang={lang}
                            isRTL={isRTL}
                            onViewProfile={onViewProfile}
                            onBook={() => onBook(doc)}
                            onBookAt={(date, time) => onBookAt(doc, date, time)}
                            onUrgentBook={() => onUrgentBook(doc)}
                        />
                    );
                })}
            </div>
        </section>
    );
};

export default TopRatedDoctors;
