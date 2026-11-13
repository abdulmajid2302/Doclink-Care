import React from 'react';
import { X, Calendar, Clock, User, AlertCircle, ArrowRight } from 'lucide-react';
import { useT } from '../../i18n/useT';

const ConflictWarningModal = ({ isOpen, onClose, doctorName, preferredTime, preferredDate }) => {
    const { t } = useT();
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-white/5 backdrop-blur-md z-[10001] flex items-center justify-center p-4 animate-in fade-in duration-300">
            <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] shadow-2xl w-full max-w-md overflow-hidden border border-red-100 dark:border-red-900/30 animate-in zoom-in-95 duration-400">

                {/* Header with Icon */}
                <div className="bg-gradient-to-br from-red-500 to-red-600 p-8 flex flex-col items-center text-center">
                    <div className="w-20 h-20 bg-white/20 rounded-3xl flex items-center justify-center mb-4 border-2 border-white/30 shadow-xl">
                        <AlertCircle className="w-10 h-10 text-white" />
                    </div>
                    <h2 className="text-2xl font-black text-white leading-tight">{t('Schedule Conflict!')}</h2>
                    <p className="text-red-100 text-[11px] font-bold uppercase tracking-[0.2em] mt-2">{t('Appointment already fixed')}</p>
                </div>

                {/* Content */}
                <div className="p-8 space-y-6">
                    <div className="bg-slate-50 dark:bg-slate-800/50 p-6 rounded-3xl border border-slate-100 dark:border-slate-800 space-y-4">
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-bold leading-relaxed text-center">
                            {t('You already have an appointment scheduled for this time. Please pick a different slot or doctor.')}
                        </p>

                        <div className="space-y-3 pt-2">
                            <div className="flex items-center gap-4 p-3.5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm">
                                <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center shrink-0">
                                    <User className="w-5 h-5 text-[#38b6ff]" />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{t('Fixed With')}</p>
                                    <p className="text-sm font-black text-slate-900 dark:text-white truncate">{doctorName || 'Another Doctor'}</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="flex items-center gap-3 p-3.5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm">
                                    <Calendar className="w-4 h-4 text-emerald-500" />
                                    <div className="min-w-0">
                                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">{t('Date')}</p>
                                        <p className="text-[11px] font-black text-slate-900 dark:text-white truncate">
                                            {preferredDate ? new Date(preferredDate).toLocaleDateString() : 'Selected Day'}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3 p-3.5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm">
                                    <Clock className="w-4 h-4 text-emerald-500" />
                                    <div className="min-w-0">
                                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">{t('Time')}</p>
                                        <p className="text-[11px] font-black text-slate-900 dark:text-white truncate">{preferredTime || '--:--'}</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <button
                        onClick={onClose}
                        className="w-full flex items-center justify-center gap-2 py-4.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-2xl font-black uppercase tracking-widest text-[11px] hover:brightness-110 active:scale-[0.98] transition-all shadow-xl"
                    >
                        {t('I Understand')}
                        <ArrowRight className="w-4 h-4" />
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ConflictWarningModal;
