import { Check } from 'lucide-react';

/**
 * HealthPassportCard — the realistic health-passport document.
 *
 * Used in two places so the patient sees the same document everywhere:
 *  - inside the sign-in questionnaire, where answers stamp in live as they
 *    are given,
 *  - on the passport page, where the saved record is shown complete.
 *
 * Everything is passed in as plain display strings so each caller can use
 * its own language. When `sealed` is true the card shows a VERIFIED seal
 * and the machine-readable zone flips to VALID — the reward for finishing.
 */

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
            className={`w-full max-w-sm bg-white dark:bg-slate-950 rounded-[1.8rem] border-2 border-slate-100 dark:border-slate-800 shadow-xl overflow-hidden ${className}`}
        >
            {/* Document header */}
            <div className="bg-gradient-to-r from-[#7ed957] to-[#38b6ff] px-5 py-3.5 flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-[#123008] flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5" strokeWidth={4} />
                    Health Passport
                </span>
                <span className="text-[9px] font-black uppercase tracking-widest text-[#123008]/70">DocLink</span>
            </div>

            <div className="p-5 relative">
                {/* Photo, holder and document numbers */}
                <div className="flex items-center gap-3.5 mb-4">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#38b6ff] to-[#0b6ea8] flex items-center justify-center text-white font-black text-xl ring-4 ring-[#7ed957]/30 shrink-0">
                        {(name || '?').trim().charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                        <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">Holder</p>
                        <p className="text-sm font-black text-slate-800 dark:text-white truncate">{name || '—'}</p>
                        <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 mt-1">
                            No. <span className="text-[#0b6ea8] dark:text-[#38b6ff]">{passportNo}</span>
                            <span className="mx-1.5 text-slate-300">·</span>
                            Issued <span className="text-slate-600 dark:text-slate-300">{issued}</span>
                        </p>
                    </div>
                </div>

                {/* Answers — stamp in one by one as they are given */}
                <div>
                    {rows.map((row) => (
                        <div
                            key={row.label}
                            className="flex items-center justify-between gap-3 py-2 border-b border-dashed border-slate-200 dark:border-slate-700 last:border-b-0"
                        >
                            <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 shrink-0">
                                {row.label}
                            </span>
                            {row.value ? (
                                <span
                                    key={String(row.value)}
                                    className="text-sm font-black text-slate-800 dark:text-white text-right animate-[dl-stamp-in_0.45s_ease-out]"
                                >
                                    {row.value}
                                </span>
                            ) : (
                                <span className="text-sm font-black text-slate-300 dark:text-slate-600">—</span>
                            )}
                        </div>
                    ))}
                </div>

                {/* VERIFIED seal — only once the record is complete */}
                {sealed && (
                    <div className="absolute right-4 bottom-16 w-[86px] h-[86px] rounded-full border-[3px] border-[#7ed957] bg-white/85 dark:bg-slate-950/85 -rotate-[14deg] flex flex-col items-center justify-center text-[#3aa93f] dark:text-[#7ed957] animate-[dl-seal-pop_0.5s_ease-out] pointer-events-none">
                        <span className="text-[7px] font-black uppercase tracking-[0.2em]">DocLink</span>
                        <span className="text-[11px] font-black uppercase tracking-widest leading-tight">Verified</span>
                        <Check className="w-4 h-4" strokeWidth={4} />
                        <span className="text-[6px] font-black uppercase tracking-widest mt-0.5">{ymd}</span>
                    </div>
                )}
            </div>

            {/* Machine-readable zone */}
            <div className="bg-slate-100 dark:bg-slate-900 border-t-2 border-dashed border-slate-300 dark:border-slate-700 px-4 py-2.5 overflow-hidden">
                <p className="font-mono text-[8px] sm:text-[9px] leading-[1.7] tracking-[0.14em] text-slate-500 dark:text-slate-400 whitespace-nowrap select-all">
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
