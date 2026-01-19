
import React from 'react';
import {
    X, Star, MapPin, Award, Clock,
    Shield, CheckCircle, Globe, Phone,
    Mail, Briefcase, Activity, Landmark
} from 'lucide-react';

const DoctorPublicProfile = ({ isOpen, onClose, doctor }) => {
    if (!isOpen || !doctor) return null;

    return (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xl z-[9999] flex items-center justify-center p-4 animate-in fade-in duration-500">
            <div className="bg-slate-50 rounded-[2.5rem] shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden animate-in fade-in zoom-in slide-in-from-bottom-12 duration-700 border border-white/40 flex flex-col">

                {/* Visual Header */}
                <div className="relative h-48 flex-shrink-0">
                    <div className="absolute inset-0 bg-gradient-to-br from-indigo-600 via-blue-600 to-violet-700"></div>

                    {/* Abstract Shapes */}
                    <div className="absolute top-[-50%] right-[-10%] w-80 h-80 bg-white/10 rounded-full blur-3xl"></div>
                    <div className="absolute bottom-[-20%] left-[-10%] w-64 h-64 bg-blue-400/20 rounded-full blur-2xl"></div>

                    <button
                        onClick={onClose}
                        className="absolute top-6 right-6 text-white/70 hover:text-white hover:bg-white/20 rounded-full p-2.5 transition-all duration-300 active:scale-90 z-10"
                    >
                        <X className="w-5 h-5" />
                    </button>

                    <div className="absolute -bottom-12 left-8 flex items-end gap-6">
                        <div className="h-32 w-32 rounded-3xl bg-white p-1.5 shadow-2xl">
                            <div className="w-full h-full bg-slate-100 rounded-[1.4rem] overflow-hidden flex items-center justify-center">
                                {doctor.profilePic ? (
                                    <img src={doctor.profilePic} alt={doctor.name} className="w-full h-full object-cover" />
                                ) : (
                                    <span className="text-3xl font-black text-indigo-600">
                                        {doctor.name.split(' ').map(n => n[0]).join('')}
                                    </span>
                                )}
                            </div>
                        </div>
                        <div className="mb-4">
                            <div className="flex items-center gap-2 mb-2">
                                <span className="px-3 py-1 bg-white/20 backdrop-blur-md text-white text-[10px] font-black uppercase tracking-widest rounded-lg border border-white/10">Verified Specialist</span>
                                <div className="flex items-center gap-1.5 text-yellow-400 bg-white/10 backdrop-blur-md px-2 py-1 rounded-lg border border-white/10">
                                    <Star className="w-3.5 h-3.5 fill-current" />
                                    <span className="text-[10px] font-black">{doctor.rating || '4.9'}</span>
                                </div>
                            </div>
                            <h2 className="text-3xl font-black text-white tracking-tight">{doctor.name}</h2>
                        </div>
                    </div>
                </div>

                {/* Content Area */}
                <div className="flex-1 overflow-y-auto mt-16 px-8 pb-8 space-y-8">
                    {/* Basic Info & Stats */}
                    <div className="grid grid-cols-3 gap-4">
                        <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm text-center">
                            <Award className="w-5 h-5 text-indigo-500 mx-auto mb-2" />
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Experience</p>
                            <p className="text-sm font-black text-slate-800">{doctor.experience}</p>
                        </div>
                        <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm text-center">
                            <Landmark className="w-5 h-5 text-emerald-500 mx-auto mb-2" />
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Specialty</p>
                            <p className="text-sm font-black text-slate-800 truncate px-2">{doctor.specialty || doctor.specialization}</p>
                        </div>
                        <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm text-center">
                            <Activity className="w-5 h-5 text-rose-500 mx-auto mb-2" />
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Success Rate</p>
                            <p className="text-sm font-black text-slate-800">98%</p>
                        </div>
                    </div>

                    {/* Biography */}
                    <div className="space-y-3">
                        <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest flex items-center gap-2">
                            <Briefcase className="w-4 h-4 text-indigo-600" /> Professional Bio
                        </h3>
                        <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm">
                            <p className="text-slate-600 leading-relaxed font-medium">
                                {doctor.bio || `${doctor.name} is a highly dedicated medical professional with extensive experience in ${doctor.specialty || 'healthcare'}. Committed to providing exceptional patient care with a focus on modern treatment methods.`}
                            </p>
                        </div>
                    </div>

                    {/* Clinic Details */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-3">
                            <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest flex items-center gap-2">
                                <Landmark className="w-4 h-4 text-emerald-600" /> Practice Location
                            </h3>
                            <div className="bg-emerald-50/50 p-6 rounded-[2rem] border border-emerald-100/50">
                                <h4 className="font-black text-emerald-900 mb-1">{doctor.clinicName || 'City Medical Hospital'}</h4>
                                <p className="text-emerald-700/70 text-sm font-medium leading-snug">
                                    {doctor.address || doctor.location || 'Downtown Sector, Plot 45, North Hills'}
                                </p>
                                <div className="mt-4 flex items-center gap-2 text-emerald-600 text-xs font-bold">
                                    <MapPin className="w-3.5 h-3.5" /> View on Map
                                </div>
                            </div>
                        </div>

                        <div className="space-y-3">
                            <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest flex items-center gap-2">
                                <Shield className="w-4 h-4 text-blue-600" /> Credentials
                            </h3>
                            <div className="bg-blue-50/50 p-6 rounded-[2rem] border border-blue-100/50">
                                <div className="space-y-3">
                                    <div className="flex items-center gap-3">
                                        <div className="w-2 h-2 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.5)]"></div>
                                        <p className="text-xs font-bold text-blue-900">PMDC Registered Specialist</p>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <div className="w-2 h-2 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.5)]"></div>
                                        <p className="text-xs font-bold text-blue-900">Fellow of Medical Council</p>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <div className="w-2 h-2 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.5)]"></div>
                                        <p className="text-xs font-bold text-blue-900">10+ Years Advanced Practice</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Timeline/Experience (Decorative) */}
                    <div className="space-y-3">
                        <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest flex items-center gap-2">
                            <Clock className="w-4 h-4 text-violet-600" /> Experience Timeline
                        </h3>
                        <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm relative overflow-hidden">
                            <div className="absolute left-10 top-8 bottom-8 w-0.5 bg-slate-100"></div>

                            <div className="space-y-6 relative">
                                <div className="flex gap-6">
                                    <div className="w-8 h-8 rounded-full bg-violet-100 border-4 border-white shadow-sm shrink-0 flex items-center justify-center z-10">
                                        <div className="w-2 h-2 rounded-full bg-violet-600"></div>
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">2018 - Present</p>
                                        <p className="text-sm font-bold text-slate-800">Senior Consultant</p>
                                        <p className="text-xs text-slate-500 font-medium">DocLink Premier Hospital</p>
                                    </div>
                                </div>
                                <div className="flex gap-6">
                                    <div className="w-8 h-8 rounded-full bg-indigo-100 border-4 border-white shadow-sm shrink-0 flex items-center justify-center z-10">
                                        <div className="w-2 h-2 rounded-full bg-indigo-600"></div>
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">2012 - 2018</p>
                                        <p className="text-sm font-bold text-slate-800">Specialist Resident</p>
                                        <p className="text-xs text-slate-500 font-medium">City General Medical Research</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Footer Action */}
                <div className="p-6 bg-white border-t border-slate-100 flex items-center justify-between gap-6">
                    <div className="flex items-baseline gap-1.5 pl-2">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mr-1">Fee:</span>
                        <span className="text-2xl font-black text-slate-900">{doctor.fees || 'PKR 1500'}</span>
                        <span className="text-[10px] text-slate-400 font-medium">/visit</span>
                    </div>
                    <button
                        onClick={onClose}
                        className="flex-1 py-4 bg-slate-900 text-white rounded-[1.5rem] font-black text-xs uppercase tracking-[0.2em] shadow-xl hover:bg-slate-800 active:scale-95 transition-all"
                    >
                        Schedule Appointment
                    </button>
                </div>
            </div>
        </div>
    );
};

export default DoctorPublicProfile;
