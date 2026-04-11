import React, { useState, useEffect } from 'react';
import {
    X, Star, MapPin, Award, Clock,
    Shield, CheckCircle, Globe, Phone,
    Mail, Briefcase, Activity, Landmark, MessageSquare,
    Calendar, GraduationCap, Stethoscope, Navigation, Users, AlertCircle, FileText
} from 'lucide-react';
import api from '../../utils/api';
import DoctorAvatar from '../doctor/DoctorAvatar';
import { useTheme } from '../../contexts/ThemeContext';

const DoctorPublicProfile = ({ isOpen, onClose, doctor: initialDoctor, onBook }) => {
    const { isDark } = useTheme();
    const [reviews, setReviews] = useState([]);
    const [activeTab, setActiveTab] = useState('overview'); // overview, location, reviews
    const [doctorData, setDoctorData] = useState(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (isOpen && initialDoctor) {
            const docId = (typeof initialDoctor === 'object') ? (initialDoctor._id || initialDoctor.id) : initialDoctor;
            const fetchAllData = async () => {
                setLoading(true);
                // Set initial data if available
                setDoctorData(initialDoctor);

                try {
                    const [docRes, reviewsRes] = await Promise.all([
                        api(`/api/doctor/${docId}`),
                        api(`/api/patient/doctors/${docId}/reviews`)
                    ]);

                    if (docRes.success) {
                        setDoctorData(docRes.data);
                    }
                    if (reviewsRes.success) {
                        setReviews(reviewsRes.data);
                    }
                } catch (e) {
                    console.error("Failed to fetch doctor data", e);
                } finally {
                    setLoading(false);
                }
            };
            fetchAllData();
        } else {
            setDoctorData(null);
            setReviews([]);
        }
    }, [isOpen, initialDoctor]);

    if (!isOpen || !initialDoctor) return null;

    // Use fetched data if available, fallback to initial prop
    const doctor = doctorData || initialDoctor;

    // Calculate rating based on real-time locally fetched reviews if available, or fallback to doctor.rating
    const calculatedRating = reviews.length > 0
        ? (reviews.reduce((acc, curr) => acc + (curr.rating || 0), 0) / reviews.length)
        : (doctor.rating || 0);
    const displayRating = calculatedRating > 0 ? calculatedRating.toFixed(1) : '0';

    return (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[9999] flex items-center justify-center p-3 md:p-6 animate-in fade-in duration-300">
            <div className="bg-white dark:bg-slate-950 rounded-3xl md:rounded-[2.5rem] shadow-2xl w-full max-w-4xl max-h-[92vh] overflow-hidden flex flex-col animate-in zoom-in-95 duration-300 border border-slate-200/50 dark:border-slate-800 relative">

                {/* Sleek Medical Banner */}
                <div className="relative h-20 md:h-36 bg-gradient-to-r from-blue-50 via-sky-50 to-emerald-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 flex-shrink-0 border-b border-slate-100 dark:border-slate-800">
                    <button
                        onClick={onClose}
                        className="absolute top-4 right-4 bg-white/50 hover:bg-white text-slate-600 rounded-full p-2.5 transition-all z-10 backdrop-blur-md shadow-sm border border-slate-200/50 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700"
                    >
                        <X className="w-5 h-5" />
                    </button>
                    {/* Delicate background pattern */}
                    <div className="absolute inset-0 opacity-[0.03] dark:opacity-10 bg-[linear-gradient(45deg,#38b6ff_1px,transparent_1px)] [background-size:20px_20px]" />
                </div>

                {/* Profile Identity Section */}
                <div className="px-4 md:px-10 flex-shrink-0 relative">
                    <div className="flex flex-col md:flex-row items-center md:items-end mb-3 md:mb-6 gap-3 md:gap-6 relative z-10 w-full">

                        {/* Avatar */}
                        <div className="relative rounded-2xl md:rounded-3xl p-1 md:p-1.5 bg-white dark:bg-slate-900 shadow-xl shrink-0 -mt-10 md:-mt-16 mx-auto md:mx-0 border border-slate-100 dark:border-slate-800">
                            <DoctorAvatar
                                doctor={doctor}
                                size="xl"
                                className="w-20 h-20 md:w-32 md:h-32 rounded-xl md:rounded-2xl object-cover"
                            />
                            <div className="absolute -bottom-1 -right-1 md:-bottom-2 md:-right-2 bg-emerald-500 text-white p-1 md:p-1.5 rounded-xl border-4 border-white dark:border-slate-900 shadow-md" title="Verified Public Profile">
                                <Shield className="w-3 h-3 md:w-4 h-4" />
                            </div>
                        </div>

                        {/* Professional Info */}
                        <div className="flex-1 w-full text-center md:text-left pt-1 md:pt-2 md:pb-2">
                            <h2 className="text-xl md:text-3xl font-black text-slate-800 dark:text-white tracking-tight mb-0.5 md:mb-1">{doctor.name}</h2>
                            <p className="text-[#38b6ff] font-bold text-xs md:text-sm flex items-center justify-center md:justify-start gap-1.5 mb-2 md:mb-3">
                                <Stethoscope className="w-3.5 h-3.5 md:w-4 md:h-4" />
                                {doctor.specialty || doctor.specialization}
                            </p>

                            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 md:gap-4 text-[10px] md:text-xs font-semibold text-slate-500 dark:text-slate-400">
                                <span className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800/50 px-2.5 py-1.5 rounded-lg border border-slate-100 dark:border-slate-800">
                                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                                    {doctor.location || doctor.city}
                                </span>
                                <span className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800/50 px-2.5 py-1.5 rounded-lg border border-slate-100 dark:border-slate-800">
                                    <Star className="w-3.5 h-3.5 text-amber-400" />
                                    <span className="text-amber-600 dark:text-amber-400">{displayRating}</span>
                                    <span>({reviews.length} reviews)</span>
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Premium Tabs */}
                    <div className="flex justify-start gap-8 border-b border-slate-100 dark:border-slate-800 overflow-x-auto no-scrollbar pt-2">
                        {[
                            { id: 'overview', label: 'Overview' },
                            { id: 'location', label: 'Clinical Info' },
                            { id: 'reviews', label: 'Patient Reviews' }
                        ].map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`pb-3 text-xs md:text-sm font-bold transition-all relative whitespace-nowrap ${activeTab === tab.id
                                    ? 'text-[#38b6ff]'
                                    : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
                                    }`}
                            >
                                {tab.label}
                                {activeTab === tab.id && (
                                    <div className="absolute bottom-0 left-0 w-full h-[3px] bg-[#38b6ff] rounded-t-full" />
                                )}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Main Content Area - Scrollable */}
                <div className="flex-1 overflow-y-auto px-4 py-6 md:px-8 md:py-8 bg-slate-50/50 dark:bg-slate-900/50 no-scrollbar">

                    {activeTab === 'overview' && (
                        <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 md:gap-10">

                                {/* Side Stats - Left Column */}
                                <div className="lg:col-span-1 space-y-4 md:space-y-6">
                                    {/* Vertical Stats List */}
                                    <div className="flex flex-col gap-3">
                                        {/* Experience Card */}
                                        <div className="flex items-center gap-4 p-4 bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 rounded-2xl shadow-sm">
                                            <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-900/20 text-[#38b6ff] flex items-center justify-center shrink-0">
                                                <Briefcase className="w-5 h-5" />
                                            </div>
                                            <div>
                                                <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest leading-none mb-1">Experience</p>
                                                <p className="text-lg font-black text-slate-800 dark:text-white leading-none">
                                                    {doctor.experience ? `${doctor.experience} Years` : "N/A"}
                                                </p>
                                            </div>
                                        </div>

                                        {/* Patients Card */}
                                        <div className="flex items-center gap-4 p-4 bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 rounded-2xl shadow-sm">
                                            <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 text-emerald-500 flex items-center justify-center shrink-0">
                                                <Users className="w-5 h-5" />
                                            </div>
                                            <div>
                                                <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest leading-none mb-1">Patients</p>
                                                <p className="text-lg font-black text-slate-800 dark:text-white leading-none">
                                                    {doctor.totalPatients || doctor.completedAppointments || doctor.patientsCount || 0}
                                                </p>
                                            </div>
                                        </div>

                                        {/* Rating Card */}
                                        <div className="flex items-center gap-4 p-4 bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 rounded-2xl shadow-sm">
                                            <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-900/20 text-amber-500 flex items-center justify-center shrink-0">
                                                <Award className="w-5 h-5" />
                                            </div>
                                            <div>
                                                <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest leading-none mb-1">Rating</p>
                                                <p className="text-lg font-black text-slate-800 dark:text-white leading-none flex items-end gap-1">
                                                    {displayRating}
                                                    <span className="text-xs font-bold text-slate-400 mb-0.5">/ 5.0</span>
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Availability Status */}
                                    <div className="bg-sky-50/50 dark:bg-blue-900/10 p-5 md:p-6 rounded-2xl md:rounded-3xl border border-sky-100 dark:border-[#38b6ff]/10">
                                        <div className="flex items-center gap-2 mb-2.5">
                                            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                                            <span className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">Currently Accepting</span>
                                        </div>
                                        <p className="text-xs font-bold text-slate-600 dark:text-slate-400 leading-relaxed">Dr. {doctor.name.split(' ').pop()} is available for new clinical consultations.</p>
                                    </div>

                                    {/* Emergency Service Indicator */}
                                    {doctor.emergencyService && (
                                        <div className="bg-red-50/50 dark:bg-red-950/20 p-5 md:p-6 rounded-2xl md:rounded-3xl border border-red-100 dark:border-red-900/10 shadow-sm">
                                            <div className="flex items-center gap-2.5 mb-2.5">
                                                <div className="w-7 h-7 rounded-lg bg-red-100 dark:bg-red-900/30 flex items-center justify-center text-red-600">
                                                    <AlertCircle className="w-3.5 h-3.5" />
                                                </div>
                                                <span className="text-[10px] font-black text-red-600 dark:text-red-400 uppercase tracking-widest">Emergency Service</span>
                                            </div>
                                            <p className="text-xs font-bold text-slate-600 dark:text-slate-400 leading-relaxed">This doctor provides emergency services for critical cases in their specialization.</p>
                                        </div>
                                    )}
                                </div>

                                {/* Main Info - Right Column */}
                                <div className="lg:col-span-2 space-y-8 md:space-y-10">
                                    <div className="space-y-4">
                                        <h3 className="text-lg md:text-xl font-black text-slate-800 dark:text-slate-100 flex items-center gap-2.5">
                                            <FileText className="w-5 h-5 text-[#38b6ff]" />
                                            Professional Narrative
                                        </h3>
                                        <p className="text-sm md:text-base text-slate-600 dark:text-slate-400 leading-relaxed font-medium bg-white dark:bg-slate-900 p-5 md:p-6 rounded-2xl border border-slate-200/60 dark:border-slate-800 break-words break-all">
                                            {doctor.bio || `${doctor.name} is a board-certified ${doctor.specialty} with over ${doctor.experience} of experience. Dr. ${doctor.name.split(' ').pop()} is dedicated to providing comprehensive, patient-centered care and specializes in treating a wide range of conditions with the latest medical advancements.`}
                                        </p>
                                    </div>

                                    <div className="space-y-5">
                                        <h3 className="text-lg md:text-xl font-black text-slate-800 dark:text-slate-100 flex items-center gap-2.5">
                                            <GraduationCap className="w-6 h-6 text-[#38b6ff]" />
                                            Academic Credentials
                                        </h3>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            {[
                                                { icon: <CheckCircle className="w-4 h-4" />, text: doctor.university ? `Medical Degree from ${doctor.university}` : "Recognized Medical Degree", color: "text-blue-500" },
                                                { icon: <CheckCircle className="w-4 h-4" />, text: `Specialized Practice in ${doctor.specialty}`, color: "text-blue-500" },
                                                { icon: <Shield className="w-4 h-4" />, text: "Verified PMC Medical Registration", color: "text-emerald-500" },
                                                { icon: <Award className="w-4 h-4" />, text: "Certified Premium Health Provider", color: "text-amber-500" }
                                            ].map((item, idx) => (
                                                <div key={idx} className="flex items-center gap-3 p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/60 dark:border-slate-800 group hover:border-[#38b6ff]/40 transition-all shadow-sm shadow-slate-200/10 dark:shadow-none">
                                                    <div className={`${item.color} group-hover:scale-110 transition-transform`}>{item.icon}</div>
                                                    <span className="text-xs md:text-sm font-semibold text-slate-600 dark:text-slate-300">{item.text}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'location' && (
                        <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                                {/* Clinic Details */}
                                <div className="space-y-6">
                                    <div className="bg-white dark:bg-slate-800 p-5 md:p-8 rounded-[2rem] md:rounded-[2.5rem] border border-slate-100 dark:border-slate-800 shadow-sm h-full">
                                        <h3 className="text-xl font-black text-slate-900 dark:text-slate-100 mb-8 flex items-center gap-4 uppercase italic">
                                            <Landmark className="w-7 h-7 text-emerald-500" />
                                            Primary Clinic
                                        </h3>
                                        <div className="space-y-8">
                                            <div className="flex items-start gap-4 md:gap-6">
                                                <div className="p-3 md:p-4 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-500 rounded-2xl shadow-inner">
                                                    <MapPin className="w-6 h-6 md:w-8 md:h-8" />
                                                </div>
                                                <div>
                                                    <h4 className="font-black text-slate-900 dark:text-slate-100 text-lg md:text-xl tracking-tight mb-2 underline decoration-emerald-500/30 decoration-4 underline-offset-4">{doctor.clinicName || 'City Medical Center'}</h4>
                                                    <p className="text-slate-600 dark:text-slate-400 font-bold text-sm md:text-base mb-1">{doctor.address || doctor.location}</p>
                                                    <p className="text-slate-400 font-bold uppercase tracking-widest text-[9px] md:text-[10px]">{doctor.city}</p>
                                                </div>
                                            </div>

                                            <button
                                                onClick={() => {
                                                    const lat = doctor.coordinates?.coordinates?.[1] || doctor.coordinates?.[1];
                                                    const lng = doctor.coordinates?.coordinates?.[0] || doctor.coordinates?.[0];
                                                    if (lat && lng && lat !== 0 && lng !== 0) {
                                                        window.open(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`, '_blank');
                                                    } else {
                                                        const query = encodeURIComponent(`${doctor.clinicName}, ${doctor.address}, ${doctor.city}`);
                                                        window.open(`https://www.google.com/maps/search/?api=1&query=${query}`, '_blank');
                                                    }
                                                }}
                                                className="w-full py-5 bg-emerald-500 text-white rounded-2xl font-black uppercase tracking-[0.2em] text-[10px] shadow-xl shadow-emerald-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-4 group"
                                            >
                                                <Navigation className="w-5 h-5 group-hover:rotate-45 transition-transform" />
                                                Access GPS Navigation
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                {/* Timings */}
                                <div className="space-y-6">
                                    <div className="bg-white dark:bg-slate-800 p-5 md:p-8 rounded-[2rem] md:rounded-[2.5rem] border border-slate-100 dark:border-slate-800 shadow-sm h-full">
                                        <h3 className="text-xl font-black text-slate-900 dark:text-slate-100 mb-8 flex items-center gap-4 uppercase italic">
                                            <Clock className="w-7 h-7 text-[#38b6ff]" />
                                            Clinical Hours
                                        </h3>
                                        <div className="space-y-3">
                                            {(function () {
                                                const rawTimings = doctor?.timings || {};
                                                let timings = (rawTimings && typeof rawTimings === 'object' && !Array.isArray(rawTimings)) ? rawTimings : {};

                                                return ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map(day => {
                                                    const timing = timings[day] || timings[day.charAt(0).toUpperCase() + day.slice(1)];
                                                    const isOpen = timing && (timing.isAvailable === true || timing.isAvailable === 'true');

                                                    const formatTime = (time) => {
                                                        if (!time || typeof time !== 'string') return '';
                                                        const [h, m] = time.split(':');
                                                        const hour = parseInt(h);
                                                        const ampm = hour >= 12 ? 'PM' : 'AM';
                                                        const hour12 = hour % 12 || 12;
                                                        return `${hour12}:${m} ${ampm}`;
                                                    };

                                                    return (
                                                        <div key={day} className={`flex justify-between items-center px-4 md:px-6 py-3 md:py-4 rounded-xl border-2 transition-all ${isOpen ? 'bg-slate-50 dark:bg-slate-900/50 border-slate-100 dark:border-slate-800' : 'bg-red-50/50 dark:bg-red-950/10 border-red-50 dark:border-red-900/20 opacity-60'}`}>
                                                            <span className={`font-black uppercase tracking-widest text-[9px] md:text-[10px] ${isOpen ? 'text-slate-900 dark:text-slate-100' : 'text-red-500'}`}>{day}</span>
                                                            <span className={`text-xs font-black italic ${isOpen ? 'text-blue-600 dark:text-blue-400' : 'text-red-400'}`}>
                                                                {isOpen ? `${formatTime(timing.start)} - ${formatTime(timing.end)}` : 'Closed'}
                                                            </span>
                                                        </div>
                                                    );
                                                });
                                            })()}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'reviews' && (
                        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white dark:bg-slate-800 p-5 md:p-8 rounded-[2rem] border border-slate-100 dark:border-slate-800 shadow-sm">
                                <div>
                                    <h3 className="text-xl font-black text-slate-900 dark:text-slate-100 uppercase tracking-wider italic mb-1">Patient Consensus</h3>
                                    <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">Based on clinical experience</p>
                                </div>
                                <div className="flex items-center gap-4 bg-yellow-50 dark:bg-yellow-900/20 text-yellow-700 dark:text-yellow-500 px-6 py-3 rounded-2xl border border-yellow-100 dark:border-yellow-900/30">
                                    <Star className="w-6 h-6 fill-current" />
                                    <div className="leading-none">
                                        <span className="text-2xl font-black">{displayRating}</span>
                                        <span className="text-xs font-black opacity-60 ml-1">/ 5.0</span>
                                    </div>
                                </div>
                            </div>

                            {reviews.length > 0 ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {reviews.map((review) => (
                                        <div key={review._id} className="bg-white dark:bg-slate-800 p-5 md:p-8 rounded-[1.5rem] md:rounded-[2rem] border border-slate-100 dark:border-slate-800 shadow-sm hover:border-[#38b6ff]/30 transition-all flex flex-col">
                                            <div className="flex justify-between items-start mb-6">
                                                <div className="flex items-center gap-4">
                                                    <div className="w-12 h-12 bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-700 dark:to-slate-600 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-200 font-black text-xl shadow-inner">
                                                        {review.patientId?.name?.charAt(0) || 'P'}
                                                    </div>
                                                    <div>
                                                        <p className="font-black text-slate-900 dark:text-slate-100 tracking-tight">{review.patientId?.name || 'Anonymous Patient'}</p>
                                                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{new Date(review.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}</p>
                                                    </div>
                                                </div>
                                                <div className="flex gap-1 text-yellow-400">
                                                    {[...Array(5)].map((_, i) => (
                                                        <Star
                                                            key={i}
                                                            className={`w-3 h-3 ${i < review.rating ? 'fill-current' : 'text-slate-200 dark:text-slate-700'}`}
                                                        />
                                                    ))}
                                                </div>
                                            </div>
                                            <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed font-medium italic">
                                                "{review.comment}"
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-20 bg-white dark:bg-slate-800 rounded-[3rem] border-2 border-dashed border-slate-200 dark:border-slate-800">
                                    <MessageSquare className="w-16 h-16 text-slate-200 dark:text-slate-700 mx-auto mb-6" />
                                    <p className="text-slate-500 dark:text-slate-400 font-black uppercase tracking-widest mb-2">No Consensus Yet</p>
                                    <p className="text-xs text-slate-400 dark:text-slate-500 font-bold">Clinical feedback will appear here after verification.</p>
                                </div>
                            )}
                        </div>
                    )}

                </div>

                {/* Professional Footer action */}
                <div className="px-4 md:px-6 py-3 md:py-5 border-t border-slate-100 dark:border-slate-800 bg-white/50 dark:bg-slate-950/50 backdrop-blur-xl flex flex-row items-center justify-between gap-3 md:gap-4 z-20">
                    <div className="text-left shrink-0 min-w-min">
                        <p className="text-[9px] md:text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider mb-0 md:mb-0.5 whitespace-nowrap">Consult Fee</p>
                        <div className="flex items-baseline gap-1 md:gap-1.5 justify-start">
                            <span className="text-lg md:text-2xl font-black text-slate-800 dark:text-white">
                                {String(doctor.fees || doctor.consultationFee || 0).replace(/\D/g, '')}
                            </span>
                            <span className="text-[10px] md:text-xs font-bold text-slate-400">PKR</span>
                        </div>
                    </div>

                    <button
                        onClick={() => {
                            if (onBook) onBook();
                            else onClose();
                        }}
                        className="flex-1 sm:flex-none sm:w-auto px-4 md:px-10 py-3 md:py-3.5 bg-[#38b6ff] hover:bg-blue-500 text-white rounded-xl font-bold text-xs md:text-sm shadow-lg shadow-blue-500/30 transition-all flex items-center justify-center gap-2 max-w-[220px] sm:max-w-none whitespace-nowrap"
                    >
                        Book An Appointment
                    </button>
                </div>
            </div>
        </div >
    );
};

export default DoctorPublicProfile;
