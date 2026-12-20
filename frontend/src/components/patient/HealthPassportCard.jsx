import { Check } from 'lucide-react';

/**
 * HealthPassportCard — the high-classic official health document.
 *
 * Used in two places so the patient sees the same document everywhere:
 *  - inside the sign-in questionnaire, where answers stamp in live as they
 *    are given,
 *  - on the My Health passport page, where the saved record is shown.
 *
 * Styled like a real government data page: deep-ink header with gold foil
 * rules, cream guilloche-paper body, dotted-leader rows, a perforated
 * VERIFIED seal and a machine-readable zone that flips DRAFT -> VALID.
 * Everything is passed in as plain display strings so each caller can use
 * its own language.
 */

// Classic guilloche wave pattern printed on the paper (official-document
// security background) — inline SVG so there is nothing to load.
const GUILLOCHE =
    "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='40'%3E%3Cpath d='M0 20 Q20 2 40 20 T80 20' fill='none' stroke='%23b8945f' stroke-opacity='0.13' stroke-width='1'/%3E%3Cpath d='M0 32 Q20 14 40 32 T80 32' fill='none' stroke='%23b8945f' stroke-opacity='0.09' stroke-width='1'/%3E%3Cpath d='M0 8 Q20 -10 40 8 T80 8' fill='none' stroke='%23b8945f' stroke-opacity='0.09' stroke-width='1'/%3E%3C/svg%3E\")";

const MICROPRINT = 'DOCLINK · HEALTH PASSPORT · DOCLINK · HEALTH PASSPORT · DOCLINK · HEALTH PASSPORT · DOCLINK';

const padMRZ = (s) => (s + '<'.repeat(60)).slice(0, 44);

export default function HealthPassportCard({ name, patientId, rows = [], sealed = false, className = '' }) {
    const id = String(patientId || 'DOCLINK').toUpperCase().replace(/[^A-Z0-9]/g, '');
    const passportNo = `DL-${id.slice(-6)}`;
    const issued = new Date()
        .toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
        .toUpperCase();
    const ymd = new Date().toISOString().slice(0, 10).replace(/-/g, '');

    // Two machine-readable lines, exactly like a real passport data page.
    const mrz1 = padMRZ('P<PAKDOCLINK<<HEALTH<PASSPORT<');
    const mrz2 = padMRZ(`<<${id}<${ymd}<${sealed ? 'VALID' : 'DRAFT'}`);

    return (
        <div
            data-testid="health-passport-card"
            className={`relative w-full max-w-sm bg-[#fbf8f1] dark:bg-[#0c1512] rounded-2xl border border-[#b8945f]/70 shadow-[0_18px_50px_-14px_rgba(13,42,30,0.5)] overflow-hidden ${className}`}
        >
            {/* Inner classic frame — the double rule of an official page */}
            <div className="pointer-events-none absolute inset-[5px] rounded-lg border border-[#b8945f]/35 z-20" />

            {/* Document header — deep ink with gold foil */}
            <div className="relative bg-gradient-to-br from-[#0f3527] to-[#08201a] px-5 py-3.5 flex items-center justify-between">
                <span className="font-serif text-[11px] font-black uppercase tracking-[0.28em] text-[#e6cd9a] flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full border border-[#b8945f]/80 flex items-center justify-center">
                        <Check className="w-3 h-3" strokeWidth={4} />
                    </span>
                    Health Passport
                </span>
                <span className="font-serif text-[9px] font-black uppercase tracking-[0.24em] text-[#b8945f]">
                    DocLink
                </span>
            </div>
            {/* Foil double rule */}
            <div className="h-[3px] bg-[#b8945f]" />
            <div className="h-px bg-[#b8945f]/45" />

            {/* Paper body */}
            <div className="p-5 relative" style={{ backgroundImage: GUILLOCHE }}>
                {/* Photo, holder and document numbers */}
                <div className="flex items-start gap-3.5 mb-4">
                    <div className="w-16 h-[4.6rem] rounded-sm bg-white p-1 ring-1 ring-[#b8945f]/70 shadow-sm shrink-0">
                        <div className="w-full h-full bg-gradient-to-br from-slate-200 to-slate-300 dark:from-slate-700 dark:to-slate-800 flex items-center justify-center font-serif font-black text-xl text-slate-600 dark:text-slate-300">
                            {(name || '?').trim().charAt(0).toUpperCase()}
                        </div>
                    </div>
                    <div className="min-w-0 flex-1 pt-0.5">
                        <p className="text-[8px] font-black uppercase tracking-[0.3em] text-[#a08b62] dark:text-[#9b9177]">
                            Holder
                        </p>
                        <p className="font-serif text-[15px] font-black text-[#1e2f26] dark:text-[#eee7d8] truncate leading-snug">
                            {name || '—'}
                        </p>
                        <p className="text-[9px] font-black uppercase tracking-[0.12em] text-[#8b7d63] dark:text-[#9b9177] mt-1">
                            No. <span className="text-[#8a6d3b] dark:text-[#d8b980]">{passportNo}</span>
                            <span className="mx-1.5 text-[#b8945f]/60">·</span>
                            Issued <span className="dark:text-[#cfc7b4]">{issued}</span>
                        </p>
                        <p className="text-[8px] font-black uppercase tracking-[0.2em] text-[#a08b62] dark:text-[#8d8469] mt-1.5">
                            Type P · PAK · Health Record
                        </p>
                    </div>
                </div>

                {/* Answers — dotted leaders, stamping in one by one */}
                <div className="border-t border-[#b8945f]/45 pt-1">
                    {rows.map((row) => (
                        <div key={row.label} className="flex items-baseline gap-2 py-[7px] border-b border-dotted border-[#b8945f]/35 last:border-b-0">
                            <span className="font-serif text-[9px] font-black uppercase tracking-[0.16em] text-[#8b7d63] dark:text-[#9b9177] shrink-0">
                                {row.label}
                            </span>
                            <span className="flex-1" />
                            {row.value ? (
                                <span
                                    key={String(row.value)}
                                    className="text-[13px] font-black text-[#22302a] dark:text-[#f0ead9] text-right animate-[dl-stamp-in_0.45s_ease-out]"
                                >
                                    {row.value}
                                </span>
                            ) : (
                                <span className="text-[13px] font-black text-[#b8945f]/45">—</span>
                            )}
                        </div>
                    ))}
                </div>

                {/* Perforated VERIFIED seal — only once the record is complete */}
                {sealed && (
                    <div className="absolute right-4 bottom-14 w-[88px] h-[88px] -rotate-[14deg] animate-[dl-seal-pop_0.5s_ease-out] pointer-events-none">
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

            {/* Machine-readable zone on security paper */}
            <div className="bg-[#f4efe2] dark:bg-[#101a15] border-t-[3px] border-[#b8945f]/70 px-4 pt-1.5 pb-2.5 overflow-hidden">
                <p className="text-[5.5px] font-black uppercase tracking-[0.38em] text-[#b8945f]/75 truncate select-none">
                    {MICROPRINT}
                </p>
                <p className="font-mono text-[8px] sm:text-[9px] leading-[1.75] tracking-[0.13em] text-[#3c4a41] dark:text-[#b9c3bb] whitespace-nowrap select-all">
                    {mrz1}
                    <br />
                    {mrz2}
                </p>
            </div>

            {/* Keyframes for the stamping effect */}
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
            `}</style>
        </div>
    );
}
