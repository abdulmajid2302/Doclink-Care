import { useId } from 'react';
import { Check } from 'lucide-react';

/**
 * HealthPassportCard — the high-classic official health document.
 *
 * Used in two places so the patient sees the same document everywhere:
 *  - inside the sign-in questionnaire, where answers stamp in live as they
 *    are given,
 *  - on the My Health passport page, where the saved record is shown.
 *
 * Styled like a real government data page: deep ink header carrying the
 * DocLink foil seal, gold foil rules over a green/blue security thread,
 * cream guilloche paper with a printed grain and a faint watermark,
 * dotted-leader rows, a perforated VERIFIED seal and a machine-readable
 * zone that flips DRAFT -> VALID.
 *
 * Pass `wide` to lay the document out like a full passport data page —
 * holder block on the left, answers in two columns on the right — which is
 * how it is shown as the hero of the Health Passport page.
 *
 * Everything is passed in as plain display strings so each caller can use
 * its own language.
 */

// Classic guilloche wave pattern printed on the paper (official-document
// security background) — inline SVG so there is nothing to load.
const GUILLOCHE =
    "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='40'%3E%3Cpath d='M0 20 Q20 2 40 20 T80 20' fill='none' stroke='%23b8945f' stroke-opacity='0.13' stroke-width='1'/%3E%3Cpath d='M0 32 Q20 14 40 32 T80 32' fill='none' stroke='%23b8945f' stroke-opacity='0.09' stroke-width='1'/%3E%3Cpath d='M0 8 Q20 -10 40 8 T80 8' fill='none' stroke='%2338b6ff' stroke-opacity='0.07' stroke-width='1'/%3E%3C/svg%3E\")";

// Printed paper grain — fractal noise desaturated to grey, multiplied into
// the cream so the stock reads as fibre rather than flat colour.
const NOISE =
    "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='0.55'/%3E%3C/svg%3E\")";

// Blue at the crown of the sheet, green at its foot — DocLink's own colours
// bled into the security paper.
const TINT =
    'radial-gradient(120% 80% at 50% 0%, rgba(56,182,255,0.075), rgba(56,182,255,0) 62%), radial-gradient(100% 70% at 100% 100%, rgba(126,217,87,0.09), rgba(126,217,87,0) 62%)';

const MICROPRINT = 'DOCLINK · HEALTH PASSPORT · DOCLINK · HEALTH PASSPORT · DOCLINK · HEALTH PASSPORT · DOCLINK';

const padMRZ = (s) => (s + '<'.repeat(60)).slice(0, 44);

/** Scalloped starburst outline of an official foil seal. */
const scallop = (cx, cy, rOut, rIn, teeth) => {
    let d = '';
    for (let i = 0; i < teeth * 2; i++) {
        const a = (i / (teeth * 2)) * Math.PI * 2 - Math.PI / 2;
        const r = i % 2 === 0 ? rOut : rIn;
        d += `${i === 0 ? 'M' : 'L'}${(cx + Math.cos(a) * r).toFixed(2)} ${(cy + Math.sin(a) * r).toFixed(2)} `;
    }
    return `${d}Z`;
};

/**
 * The DocLink foil seal: a scalloped gold stamp with a brushed metallic
 * gradient, curved DocLink lettering and a slow shine sweeping across it.
 * Drawn entirely in code so there is no image to ship.
 */
function FoilSeal({ size = 46 }) {
    const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
    const edge = scallop(60, 60, 57, 51, 26);

    return (
        <svg
            viewBox="0 0 120 120"
            width={size}
            height={size}
            className="shrink-0 drop-shadow-[0_2px_4px_rgba(0,0,0,0.35)]"
            aria-hidden="true"
        >
            <defs>
                <linearGradient id={`foil${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#fdf3d8" />
                    <stop offset="16%" stopColor="#c9a15a" />
                    <stop offset="33%" stopColor="#f7e6bb" />
                    <stop offset="50%" stopColor="#a37c3b" />
                    <stop offset="67%" stopColor="#f0d9a5" />
                    <stop offset="84%" stopColor="#b18b4c" />
                    <stop offset="100%" stopColor="#86642f" />
                </linearGradient>
                <linearGradient id={`shine${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
                    <stop offset="50%" stopColor="#ffffff" stopOpacity="0.9" />
                    <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                </linearGradient>
                <clipPath id={`clip${uid}`}>
                    <path d={edge} />
                </clipPath>
                <path id={`top${uid}`} d="M 26 60 A 34 34 0 0 1 94 60" fill="none" />
                <path id={`bot${uid}`} d="M 28 60 A 32 32 0 0 0 92 60" fill="none" />
            </defs>

            <path d={edge} fill={`url(#foil${uid})`} />
            <circle cx="60" cy="60" r="48" fill="none" stroke="#6f5227" strokeWidth="1" strokeOpacity="0.6" />
            <circle cx="60" cy="60" r="45.5" fill="#fffaf0" fillOpacity="0.45" stroke="#8a6730" strokeWidth="0.7" strokeOpacity="0.75" />

            <text fontSize="10.5" fontWeight="900" letterSpacing="2.4" fill="#7a5a28" textAnchor="middle">
                <textPath href={`#top${uid}`} startOffset="50%">DOCLINK</textPath>
            </text>
            <text fontSize="8" fontWeight="900" letterSpacing="2" fill="#7a5a28" textAnchor="middle">
                <textPath href={`#bot${uid}`} startOffset="50%">OFFICIAL</textPath>
            </text>

            {/* DocLink's green cross, struck through the middle */}
            <path
                d="M55.5 45 h9 v10.5 h10.5 v9 h-10.5 v10.5 h-9 v-10.5 h-10.5 v-9 h10.5 z"
                fill="#5fbf3a"
                stroke="#2f7d21"
                strokeWidth="0.9"
                strokeLinejoin="round"
            />

            {/* The shine that sweeps across the foil every few seconds */}
            <g clipPath={`url(#clip${uid})`}>
                <rect className="dl-foil-shine" x="-46" y="-20" width="30" height="160" fill={`url(#shine${uid})`} />
            </g>
        </svg>
    );
}

/** The DocLink mark, watermarked faintly into the centre of the paper. */
function Watermark() {
    return (
        <svg
            viewBox="0 0 120 120"
            className="pointer-events-none absolute left-1/2 top-1/2 w-44 h-44 -translate-x-1/2 -translate-y-1/2 opacity-[0.05]"
            aria-hidden="true"
        >
            <circle cx="60" cy="60" r="54" fill="none" stroke="#0f3527" strokeWidth="3" />
            <circle cx="60" cy="60" r="46" fill="none" stroke="#0f3527" strokeWidth="1.5" />
            <path
                d="M55.5 39.5 h9 v16 h16 v9 h-16 v16 h-9 v-16 h-16 v-9 h16 z"
                fill="#0f3527"
            />
        </svg>
    );
}

export default function HealthPassportCard({ name, patientId, rows = [], sealed = false, wide = false, className = '' }) {
    const id = String(patientId || 'DOCLINK').toUpperCase().replace(/[^A-Z0-9]/g, '');
    const passportNo = `DL-${id.slice(-6)}`;
    const issued = new Date()
        .toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
        .toUpperCase();
    const ymd = new Date().toISOString().slice(0, 10).replace(/-/g, '');

    // Two machine-readable lines, exactly like a real passport data page.
    const mrz1 = padMRZ('P<PAKDOCLINK<<HEALTH<PASSPORT<');
    const mrz2 = padMRZ(`<<${id}<${ymd}<${sealed ? 'VALID' : 'DRAFT'}`);

    const photo = (
        <div className="w-16 h-[4.6rem] rounded-sm bg-[#fbf8f1] dark:bg-[#0c1512] p-1 ring-1 ring-[#b8945f]/70 shadow-sm shrink-0">
            <div className="w-full h-full bg-gradient-to-br from-[#0f3527] via-[#0b2f3d] to-[#0a2c3d] flex items-center justify-center font-serif font-black text-2xl text-[#e6cd9a] leading-none">
                {(name || '?').trim().charAt(0).toUpperCase()}
            </div>
        </div>
    );

    const holder = (
        <div className="min-w-0 flex-1 pt-0.5">
            <p className="text-[8px] font-black uppercase tracking-[0.3em] text-[#1a8fd4] dark:text-[#38b6ff]">
                Holder
            </p>
            <p className="font-serif text-[17px] sm:text-[19px] font-black tracking-[-0.01em] text-[#16281f] dark:text-[#eee7d8] truncate leading-tight">
                {name || '—'}
            </p>
            <p className="text-[9px] font-black uppercase tracking-[0.12em] text-[#8b7d63] dark:text-[#9b9177] mt-1.5">
                No. <span className="text-[#1a8fd4] dark:text-[#38b6ff]">{passportNo}</span>
            </p>
            <p className="text-[9px] font-black uppercase tracking-[0.12em] text-[#8b7d63] dark:text-[#9b9177] mt-1">
                Issued <span className="dark:text-[#cfc7b4]">{issued}</span>
            </p>
            <p className="text-[8px] font-black uppercase tracking-[0.14em] text-[#4e9e2f] dark:text-[#7ed957] mt-1.5">
                Type P · PAK · Health Record
            </p>
        </div>
    );

    const rowsBlock = (
        <div className={`border-t border-[#b8945f]/45 pt-1 ${wide ? 'grid sm:grid-cols-2 gap-x-10' : ''}`}>
            {rows.map((row) => (
                <div key={row.label} className="flex items-baseline gap-2 py-[7px] border-b border-dotted border-[#b8945f]/35 last:border-b-0">
                    <span className="font-serif text-[9px] font-black uppercase tracking-[0.16em] text-[#7a6b50] dark:text-[#9b9177] shrink-0">
                        {row.label}
                    </span>
                    <span className="flex-1" />
                    {row.value ? (
                        <span
                            key={String(row.value)}
                            className="text-[13.5px] font-black tabular-nums text-[#1b2b23] dark:text-[#f0ead9] text-right animate-[dl-stamp-in_0.45s_ease-out]"
                        >
                            {row.value}
                        </span>
                    ) : (
                        <span className="text-[13.5px] font-black text-[#b8945f]/45">—</span>
                    )}
                </div>
            ))}
        </div>
    );

    return (
        <div
            data-testid="health-passport-card"
            className={`relative w-full ${wide ? 'max-w-none' : 'max-w-sm'} bg-[#fbf8f1] dark:bg-[#0c1512] rounded-2xl border border-[#b8945f]/70 shadow-[0_18px_50px_-14px_rgba(13,42,30,0.5)] overflow-hidden ${className}`}
        >
            {/* Inner classic frame — the double rule of an official page */}
            <div className="pointer-events-none absolute inset-[5px] rounded-lg border border-[#b8945f]/35 z-30" />

            {/* Document header — green ink bleeding into deep blue, foil seal */}
            <div className="relative bg-gradient-to-br from-[#0f3527] via-[#0b2f3d] to-[#0a2c3d] px-5 py-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                    <FoilSeal size={wide ? 52 : 46} />
                    <span className="font-serif text-[11px] sm:text-[12px] font-black uppercase tracking-[0.28em] text-[#e6cd9a] truncate">
                        Health Passport
                    </span>
                </div>
                <div className="shrink-0 text-right">
                    <span className="font-serif text-[9px] font-black uppercase tracking-[0.24em] text-[#b8945f]">
                        DocLink
                    </span>
                    <span className="block mt-1 h-[3px] w-16 rounded-full bg-gradient-to-r from-[#7ed957] to-[#38b6ff]" />
                </div>
            </div>

            {/* Foil rules, then the green/blue security thread they sit on */}
            <div className="h-[3px] bg-[#b8945f]" />
            <div className="h-[2px] bg-gradient-to-r from-transparent via-[#38b6ff] to-transparent" />
            <div className="h-px bg-[#b8945f]/45" />

            {/* Paper body */}
            <div className="p-5 relative" style={{ backgroundImage: GUILLOCHE }}>
                <div className="pointer-events-none absolute inset-0" style={{ backgroundImage: TINT }} />
                <div
                    className="pointer-events-none absolute inset-0 opacity-[0.07] mix-blend-multiply"
                    style={{ backgroundImage: NOISE, backgroundSize: '160px 160px' }}
                />
                <Watermark />

                <div className="relative z-10">
                    {wide ? (
                        <div className="flex flex-col lg:flex-row gap-6 lg:gap-8">
                            <div className="lg:w-[18.5rem] shrink-0">
                                <div className="flex items-start gap-3.5">
                                    {photo}
                                    {holder}
                                </div>
                            </div>
                            <div className="flex-1 lg:border-l lg:border-[#b8945f]/40 lg:pl-8">
                                {rowsBlock}
                            </div>
                        </div>
                    ) : (
                        <>
                            <div className="flex items-start gap-3.5 mb-4">
                                {photo}
                                {holder}
                            </div>
                            {rowsBlock}
                        </>
                    )}

                    {/* Keep room so the seal never covers the last answers —
                        the spare height also carries the holder's signature,
                        like the data page of a real passport. */}
                    {sealed && (
                        <div className="relative h-24">
                            {wide && (
                                <div className="absolute left-0 right-24 bottom-1">
                                    <p className="font-serif italic text-[17px] leading-none text-[#1b2b23] dark:text-[#f0ead9] truncate max-w-[14rem]">
                                        {name || '—'}
                                    </p>
                                    <div className="mt-2 h-px w-44 max-w-full bg-[#b8945f]/70" />
                                    <p className="text-[7px] font-black uppercase tracking-[0.22em] text-[#8b7d63] dark:text-[#9b9177] mt-1.5">
                                        Signature of holder
                                    </p>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Perforated VERIFIED seal — only once the record is complete */}
                    {sealed && (
                        <div className="absolute right-2 bottom-0 w-[88px] h-[88px] -rotate-[14deg] animate-[dl-seal-pop_0.5s_ease-out] pointer-events-none">
                            <svg viewBox="0 0 100 100" className="w-full h-full">
                                <circle cx="50" cy="50" r="46" fill="none" stroke="#b8945f" strokeWidth="2.5" strokeDasharray="5 3.5" />
                                <circle cx="50" cy="50" r="39" fill="none" stroke="#b8945f" strokeWidth="1.5" strokeOpacity="0.8" />
                                <circle cx="50" cy="50" r="34" fill="none" stroke="#b8945f" strokeWidth="3" strokeOpacity="0.3" />
                            </svg>
                            <div className="absolute inset-0 flex flex-col items-center justify-center text-[#9a7b45] dark:text-[#d8b980]">
                                <Check className="w-4 h-4" strokeWidth={4} />
                                <span className="font-serif text-[10px] font-black uppercase tracking-[0.16em] leading-tight">
                                    Verified
                                </span>
                                <span className="text-[6px] font-black tracking-[0.18em] mt-px">{ymd}</span>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Machine-readable zone on security paper */}
            <div className="h-[3px] bg-gradient-to-r from-[#7ed957] via-[#b8945f] to-[#38b6ff]" />
            <div className="bg-[#f4efe2] dark:bg-[#101a15] px-4 pt-1.5 pb-2.5 overflow-hidden">
                <p className="text-[5.5px] font-black uppercase tracking-[0.38em] text-[#3f7f6b] dark:text-[#5fbf9a] truncate select-none">
                    {MICROPRINT}
                </p>
                <p className="font-mono text-[8px] sm:text-[9px] leading-[1.75] tracking-[0.13em] text-[#3c4a41] dark:text-[#b9c3bb] whitespace-nowrap select-all">
                    {mrz1}
                    <br />
                    {mrz2}
                </p>
            </div>

            {/* Keyframes for the stamping effect and the foil shine */}
            <style>{`
                @keyframes dl-stamp-in {
                    0% { transform: scale(1.45) rotate(-7deg); opacity: 0; }
                    60% { transform: scale(0.97) rotate(1deg); opacity: 1; }
                    100% { transform: scale(1) rotate(0deg); opacity: 1; }
                }
                @keyframes dl-seal-pop {
                    0% { transform: scale(0) rotate(-14deg); }
                    70% { transform: scale(1.15) rotate(-14deg); }
                    100% { transform: scale(1) rotate(-14deg); }
                }
                @keyframes dl-foil-shine {
                    0%, 8% { transform: translateX(0); }
                    46%, 100% { transform: translateX(196px); }
                }
                .dl-foil-shine {
                    animation: dl-foil-shine 5s ease-in-out infinite;
                }
            `}</style>
        </div>
    );
}
