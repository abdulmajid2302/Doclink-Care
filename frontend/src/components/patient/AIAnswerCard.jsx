import { useState } from 'react';
import { AlertTriangle, CheckCircle2, ChevronDown, ClipboardCopy, Share2, Stethoscope, Volume2, VolumeX } from 'lucide-react';
import { translateText } from '../../i18n/useT';

// How soon to see a doctor → colour strip at the top of the answer.
const URGENCY = {
    home: { label: 'Home care is fine for now', bar: 'bg-emerald-600', soft: 'bg-emerald-50 dark:bg-emerald-950/30' },
    days: { label: 'See a doctor in 2–3 days', bar: 'bg-amber-500', soft: 'bg-amber-50 dark:bg-amber-950/30' },
    today: { label: 'See a doctor today', bar: 'bg-orange-500', soft: 'bg-orange-50 dark:bg-orange-950/30' },
    now: { label: 'Go to hospital now — call 1122', bar: 'bg-red-600', soft: 'bg-red-50 dark:bg-red-950/30' },
};
const LIKELIHOOD = { most_likely: 'Most likely', possible: 'Possible', less_likely: 'Less likely' };

/** A tap-to-open section (closed by default to keep the answer short). */
const Section = ({ title, children, testId }) => (
    <details data-testid={testId} className="group rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/60 open:bg-white dark:open:bg-slate-900">
        <summary className="flex items-center justify-between gap-3 px-4 py-3.5 cursor-pointer list-none select-none">
            <span className="text-sm font-black text-slate-800 dark:text-slate-100">{title}</span>
            <ChevronDown className="w-4 h-4 text-slate-400 transition-transform group-open:rotate-180" />
        </summary>
        <div className="px-4 pb-4">{children}</div>
    </details>
);

/**
 * The AI's answer, in the order a patient needs it: how urgent, what it
 * probably is, what to do now, when to worry, which doctor. Details (possible
 * causes, note for the doctor) open on tap.
 */
const AIAnswerCard = ({ analysis, lang, t, speaking, onSpeak, DoctorCard, onBookDoctor, isRTL }) => {
    const tt = (text, values) => translateText(lang, text, values);
    const [copied, setCopied] = useState(false);
    const urgency = URGENCY[analysis.urgency] || null;
    const cause = (analysis.possibleCause || '').trim();
    const body = (analysis.explanation || analysis.message || '').trim();
    const steps = Array.isArray(analysis.reliefSteps) ? analysis.reliefSteps : [];
    const warnings = Array.isArray(analysis.warningSigns) ? analysis.warningSigns : [];
    const causes = Array.isArray(analysis.differentials) ? analysis.differentials : [];
    const summary = (analysis.doctorSummary || '').trim();
    const doctors = analysis.recommendedDoctors || [];
    const doctorType = (analysis.doctorType || '').trim();

    const copy = async () => {
        try { await navigator.clipboard.writeText(summary); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* ignore */ }
    };
    const share = async () => {
        try { await navigator.share({ title: 'DocLink', text: summary }); } catch { /* cancelled */ }
    };

    return (
        <div data-testid="ai-answer" className="w-full rounded-3xl overflow-hidden bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xl shadow-slate-200/50 dark:shadow-none text-left">
            {/* Urgency strip */}
            <div className={`flex items-center gap-2.5 px-5 py-3 text-white ${urgency ? urgency.bar : 'bg-[#0369a1]'}`} data-testid="ai-urgency">
                {analysis.urgency === 'now' ? <AlertTriangle className="w-4 h-4 shrink-0" /> : <CheckCircle2 className="w-4 h-4 shrink-0" />}
                <span className="flex-1 text-sm font-black">{urgency ? tt(urgency.label) : (t?.assistantAdvisor || tt('AI Health Assistant'))}</span>
                <button
                    type="button"
                    onClick={onSpeak}
                    title={speaking ? 'Stop' : 'Listen'}
                    className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/20 hover:bg-white/30 text-[11px] font-black"
                >
                    {speaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                    {tt(speaking ? 'Stop' : 'Listen')}
                </button>
            </div>

            <div className="p-5 sm:p-6 space-y-5">
                {/* What it probably is */}
                <div>
                    {cause && (
                        <h3 data-testid="ai-possible-cause" className="text-2xl font-black text-slate-900 dark:text-white tracking-tight leading-tight" dir="auto">{cause}</h3>
                    )}
                    {body && <p className="mt-2 text-[15px] leading-relaxed text-slate-600 dark:text-slate-300" dir="auto">{body}</p>}
                </div>

                {/* What to do now */}
                {steps.length > 0 ? (
                    <div data-testid="ai-relief-steps">
                        <h4 className="text-sm font-black text-emerald-700 dark:text-emerald-400 mb-3">{t?.doNow || tt('What you can do now')}</h4>
                        <ol className="space-y-2.5">
                            {steps.map((step, i) => (
                                <li key={i} className="flex items-start gap-3">
                                    <span className="shrink-0 w-6 h-6 rounded-full bg-emerald-600 text-white text-xs font-black flex items-center justify-center">{i + 1}</span>
                                    <span className="text-[15px] leading-relaxed text-slate-800 dark:text-slate-100" dir="auto">{step}</span>
                                </li>
                            ))}
                        </ol>
                    </div>
                ) : analysis.recommendedAction ? (
                    <p className="text-[15px] leading-relaxed text-emerald-800 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/30 rounded-2xl p-4" dir="auto">{analysis.recommendedAction}</p>
                ) : null}

                {/* When to worry */}
                {warnings.length > 0 && (
                    <div data-testid="ai-warning-signs" className="rounded-2xl bg-red-50 dark:bg-red-950/30 p-4">
                        <h4 className="flex items-center gap-1.5 text-sm font-black text-red-700 dark:text-red-400 mb-2">
                            <AlertTriangle className="w-4 h-4" /> {t?.warnTitle || tt('Go to a doctor quickly if')}
                        </h4>
                        <ul className="space-y-1.5">
                            {warnings.map((w, i) => (
                                <li key={i} className="flex items-start gap-2.5 text-sm leading-relaxed text-red-900 dark:text-red-100">
                                    <span className="shrink-0 mt-2 w-1.5 h-1.5 rounded-full bg-red-500" />
                                    <span dir="auto">{w}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                {/* Which doctor */}
                {(doctors.length > 0 || doctorType) && (
                    <div>
                        <h4 className="flex items-center gap-2 text-sm font-black text-slate-900 dark:text-white mb-3">
                            <Stethoscope className="w-4 h-4 text-[#0369a1]" />
                            {doctorType ? tt('Recommended: {type}', { type: tt(doctorType) }) : (t?.recommendedDoctors || tt('Recommended doctors'))}
                        </h4>
                        {doctors.length > 0 ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {doctors.map((doc, i) => (
                                    <DoctorCard key={doc.id || doc._id || i} doctor={doc} reason={doc.reason} t={t} isRTL={isRTL} onBookDoctor={onBookDoctor} />
                                ))}
                            </div>
                        ) : (
                            <p className="text-sm text-slate-500 bg-slate-50 dark:bg-slate-800 rounded-2xl p-4">
                                {tt('Try searching Whole Pakistan or use the Doctors tab to find a {type}.', { type: tt(doctorType) })}
                            </p>
                        )}
                    </div>
                )}

                {/* Details on tap */}
                {(causes.length > 1 || summary) && (
                    <div className="space-y-2.5">
                        {causes.length > 1 && (
                            <Section title={tt('Why we think this')} testId="ai-differentials">
                                <ul className="space-y-3">
                                    {causes.map((c, i) => (
                                        <li key={i} className="flex items-start gap-3">
                                            <span className={`shrink-0 mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-black ${c.likelihood === 'most_likely' ? 'bg-[#0369a1] text-white' : c.likelihood === 'possible' ? 'bg-sky-100 text-[#0369a1] dark:bg-sky-500/15 dark:text-sky-300' : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'}`}>
                                                {tt(LIKELIHOOD[c.likelihood] || 'Possible')}
                                            </span>
                                            <span className="min-w-0">
                                                <span className="block text-sm font-black text-slate-900 dark:text-white" dir="auto">{c.name}</span>
                                                {c.why && <span className="block text-sm text-slate-500 dark:text-slate-400 leading-relaxed" dir="auto">{c.why}</span>}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            </Section>
                        )}
                        {summary && (
                            <Section title={tt('Summary for your doctor')} testId="ai-doctor-summary">
                                <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200 whitespace-pre-wrap" dir="ltr">{summary}</p>
                                <div className="mt-3 flex flex-wrap items-center gap-2">
                                    <button type="button" onClick={copy} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0369a1] text-white text-xs font-black hover:bg-[#075985]">
                                        <ClipboardCopy className="w-3.5 h-3.5" /> {tt(copied ? 'Copied' : 'Copy')}
                                    </button>
                                    {typeof navigator !== 'undefined' && navigator.share && (
                                        <button type="button" onClick={share} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-black text-slate-700 dark:text-slate-200">
                                            <Share2 className="w-3.5 h-3.5" /> {tt('Share')}
                                        </button>
                                    )}
                                    <span className="text-xs text-slate-400">{tt('Show this to your doctor or paste it when booking.')}</span>
                                </div>
                            </Section>
                        )}
                    </div>
                )}

                {analysis.disclaimer && (
                    <p className="text-[11px] text-slate-400 leading-relaxed" dir="auto">{analysis.disclaimer}</p>
                )}
            </div>
        </div>
    );
};

export default AIAnswerCard;
