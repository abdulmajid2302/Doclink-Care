import React from 'react';
import { X, User, Phone, Mail, Activity, Calendar, Droplet, UserCheck } from 'lucide-react';

const PatientDetailsModal = ({ isOpen, onClose, patient }) => {
    if (!isOpen || !patient) return null;

    // Calculate age if dateOfBirth is present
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

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity" onClick={onClose} />

            <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-[2rem] shadow-2xl overflow-hidden relative z-10 animate-in zoom-in-95 duration-300">

                {/* Header Profile Area */}
                <div className="relative pt-10 pb-6 px-8 flex flex-col items-center bg-gradient-to-b from-blue-50 to-white dark:from-slate-800 dark:to-slate-900 border-b border-slate-100 dark:border-slate-800">
                    <button
                        onClick={onClose}
                        className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>

                    <div className="w-20 h-20 rounded-2xl bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-[#38b6ff] flex items-center justify-center text-3xl font-black mb-4 shadow-sm border-4 border-white dark:border-slate-800">
                        {patient.profileImage ? (
                            <img src={patient.profileImage} alt={patient.name} className="w-full h-full object-cover rounded-xl" />
                        ) : (
                            initial
                        )}
                    </div>

                    <h2 className="text-xl font-bold text-slate-900 dark:text-white text-center">{patient.name || 'Unknown Patient'}</h2>
                    <p className="text-sm font-medium text-slate-500 mt-1 flex items-center gap-1.5">
                        <UserCheck className="w-3.5 h-3.5" /> Patient Profile
                    </p>
                </div>

                {/* Details Section */}
                <div className="p-8 space-y-6 max-h-[60vh] overflow-y-auto no-scrollbar">

                    <div className="grid grid-cols-2 gap-4">
                        <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-100 dark:border-slate-800">
                            <div className="flex items-center gap-2 mb-1">
                                <User className="w-4 h-4 text-slate-400" />
                                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Gender</span>
                            </div>
                            <p className="text-sm font-bold text-slate-900 dark:text-white capitalize">{patient.gender || 'Not specified'}</p>
                        </div>

                        <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-100 dark:border-slate-800">
                            <div className="flex items-center gap-2 mb-1">
                                <Calendar className="w-4 h-4 text-slate-400" />
                                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Age</span>
                            </div>
                            <p className="text-sm font-bold text-slate-900 dark:text-white">{age} <span className="text-xs font-normal text-slate-500">Years</span></p>
                        </div>

                        <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-100 dark:border-slate-800">
                            <div className="flex items-center gap-2 mb-1">
                                <Droplet className="w-4 h-4 text-red-400" />
                                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Blood Group</span>
                            </div>
                            <p className="text-sm font-bold text-slate-900 dark:text-white">{patient.bloodGroup || 'N/A'}</p>
                        </div>

                        <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-100 dark:border-slate-800">
                            <div className="flex items-center gap-2 mb-1">
                                <Activity className="w-4 h-4 text-emerald-400" />
                                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Status</span>
                            </div>
                            <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400">Active Patient</p>
                        </div>
                    </div>

                    <div className="space-y-4 pt-2">
                        <div className="flex items-center gap-3 p-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                            <div className="w-10 h-10 rounded-full bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center text-blue-500 shrink-0">
                                <Phone className="w-4 h-4" />
                            </div>
                            <div>
                                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Phone Number</p>
                                <p className="text-sm font-bold text-slate-900 dark:text-white">{patient.phone || 'No phone provided'}</p>
                            </div>
                        </div>

                        <div className="flex items-center gap-3 p-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                            <div className="w-10 h-10 rounded-full bg-indigo-50 dark:bg-indigo-900/20 flex items-center justify-center text-indigo-500 shrink-0">
                                <Mail className="w-4 h-4" />
                            </div>
                            <div className="overflow-hidden">
                                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Email Address</p>
                                <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{patient.email || 'No email provided'}</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="p-6 border-t border-slate-100 dark:border-slate-800/50">
                    <button
                        onClick={onClose}
                        className="w-full py-3.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-xl font-bold hover:bg-slate-800 dark:hover:bg-gray-100 transition-colors"
                    >
                        Close Profile
                    </button>
                </div>
            </div>
        </div>
    );
};

export default PatientDetailsModal;
