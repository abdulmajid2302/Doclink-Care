import React from 'react';
import { X, User, Phone, Mail, Activity, Calendar, Droplet, ShieldCheck, Clock } from 'lucide-react';

const PatientDetailsModal = ({ isOpen, onClose, patient }) => {
    if (!isOpen || !patient) return null;

    let age = 'N/A';
    if (patient.dateOfBirth) {
        const dob = new Date(patient.dateOfBirth);
        if (!isNaN(dob.getTime())) {
            const diff_ms = Date.now() - dob.getTime();
            const age_dt = new Date(diff_ms);
            age = Math.abs(age_dt.getUTCFullYear() - 1970);
        }
    } else if (patient.age) {
        age = patient.age;
    }

    const initial = patient.name ? patient.name.charAt(0).toUpperCase() : 'P';
    const isMale = patient.gender?.toLowerCase() === 'male';

    return (
        <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-md transition-opacity animate-in fade-in duration-300" onClick={onClose} />

            <div className="bg-white dark:bg-slate-950 w-full max-w-md rounded-[2.5rem] shadow-2xl overflow-hidden relative z-10 animate-in zoom-in-95 duration-500 border border-slate-100 dark:border-slate-800">

                {/* ── Header Profile Area ── */}
                <div className="relative pt-12 pb-8 px-8 flex flex-col items-center bg-gradient-to-br from-[#38b6ff]/20 via-[#38b6ff]/5 to-transparent dark:from-[#38b6ff]/10 dark:via-transparent">
                    {/* Decorative Background Elements */}
                    <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
                        <div className="absolute -top-10 -right-10 w-40 h-40 bg-[#38b6ff]/20 rounded-full blur-3xl" />
                    </div>

                    <button
                        onClick={onClose}
                        className="absolute top-5 right-5 w-8 h-8 rounded-full bg-white dark:bg-slate-800 shadow-sm border border-slate-100 dark:border-slate-700 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 flex items-center justify-center transition-all hover:scale-105 active:scale-95"
                    >
                        <X className="w-4 h-4" />
                    </button>

                    <div className="relative">
                        <div className="w-24 h-24 rounded-[1.5rem] bg-white dark:bg-slate-800 text-[#38b6ff] flex items-center justify-center text-4xl font-black mb-4 shadow-xl shadow-blue-500/10 border-4 border-white dark:border-slate-800 z-10 relative overflow-hidden ring-4 ring-[#38b6ff]/20">
                            {patient.profileImage ? (
                                <img src={patient.profileImage} alt={patient.name} className="w-full h-full object-cover" />
                            ) : (
                                initial
                            )}
                        </div>
                        {/* Active Indicator Badge */}
                        <div className="absolute -bottom-1 -right-1 z-20 w-8 h-8 bg-emerald-500 rounded-full border-4 border-white dark:border-slate-950 flex items-center justify-center">
                            <ShieldCheck className="w-3.5 h-3.5 text-white" />
                        </div>
                    </div>

                    <h2 className="text-2xl font-black text-slate-900 dark:text-white text-center tracking-tight leading-tight">{patient.name || 'Unknown Patient'}</h2>
                    <p className="text-xs font-bold text-[#38b6ff] uppercase tracking-widest mt-1.5 flex items-center gap-1.5 bg-[#38b6ff]/10 px-3 py-1 rounded-full">
                        Registered Patient
                    </p>
                </div>

                {/* ── Details Section ── */}
                <div className="p-7 space-y-7 max-h-[55vh] overflow-y-auto no-scrollbar bg-slate-50/50 dark:bg-slate-900/20">

                    {/* Core Stats Grid */}
                    <div className="grid grid-cols-2 gap-3">
                        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800">
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Gender</span>
                                <div className={`p-1.5 rounded-lg ${isMale ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-500' : 'bg-pink-50 dark:bg-pink-900/20 text-pink-500'}`}>
                                    <User className="w-3.5 h-3.5" />
                                </div>
                            </div>
                            <p className="text-lg font-black text-slate-800 dark:text-white capitalize leading-none">{patient.gender || '—'}</p>
                        </div>

                        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800">
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Age</span>
                                <div className="p-1.5 rounded-lg bg-orange-50 dark:bg-orange-900/20 text-orange-500">
                                    <Calendar className="w-3.5 h-3.5" />
                                </div>
                            </div>
                            <p className="text-lg font-black text-slate-800 dark:text-white leading-none">{age} <span className="text-[10px] text-slate-400">YRS</span></p>
                        </div>

                        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800">
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Blood Type</span>
                                <div className="p-1.5 rounded-lg bg-red-50 dark:bg-red-900/20 text-red-500">
                                    <Droplet className="w-3.5 h-3.5" />
                                </div>
                            </div>
                            <p className="text-lg font-black text-slate-800 dark:text-white leading-none">{patient.bloodGroup || '—'}</p>
                        </div>

                        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 relative overflow-hidden group">
                            <div className="absolute inset-0 bg-emerald-500/5 group-hover:bg-emerald-500/10 transition-colors" />
                            <div className="flex items-center justify-between mb-2 relative z-10">
                                <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Status</span>
                                <div className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 text-emerald-500">
                                    <Activity className="w-3.5 h-3.5" />
                                </div>
                            </div>
                            <p className="text-sm font-black text-emerald-600 dark:text-emerald-400 leading-tight relative z-10">Clear For Session</p>
                        </div>
                    </div>

                    {/* Contact Info List */}
                    <div className="bg-white dark:bg-slate-900 rounded-[1.5rem] p-2 shadow-sm border border-slate-100 dark:border-slate-800">
                        <div className="flex items-center gap-4 p-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                            <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 shrink-0">
                                <Phone className="w-4 h-4" />
                            </div>
                            <div>
                                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Mobile Number</p>
                                <p className="text-sm font-black text-slate-800 dark:text-white">{patient.phone || 'Not provided'}</p>
                            </div>
                        </div>

                        <div className="h-px w-full bg-slate-100 dark:bg-slate-800/50 my-1" />

                        <div className="flex items-center gap-4 p-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors hidden sm:flex border-transparent">
                            <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 shrink-0">
                                <Mail className="w-4 h-4" />
                            </div>
                            <div className="overflow-hidden">
                                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Email Address</p>
                                <p className="text-sm font-black text-slate-800 dark:text-white truncate">{patient.email || 'Not provided'}</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* ── Footer ── */}
                <div className="p-6 bg-white dark:bg-slate-950 border-t border-slate-100 dark:border-slate-800">
                    <button
                        onClick={onClose}
                        className="w-full py-4 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all"
                    >
                        Close Profile
                    </button>
                </div>
            </div>
        </div>
    );
};

export default PatientDetailsModal;
