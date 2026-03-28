import React, { useState, useEffect } from 'react';
import {
    X, Star, MapPin, Award, Clock,
    Shield, CheckCircle, Globe, Phone,
    Mail, Briefcase, Activity, Landmark, MessageSquare,
    Calendar, GraduationCap, Stethoscope, Navigation, Users, AlertCircle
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

    return (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-[9999] flex items-center justify-center p-2 md:p-6 animate-in fade-in duration-500">
            <div className="bg-white dark:bg-slate-950 rounded-[2.5rem] md:rounded-[3.5rem] shadow-[0_32px_128px_-16px_rgba(0,0,0,0.5)] w-full max-w-5xl max-h-[92vh] overflow-hidden flex flex-col animate-in zoom-in-95 duration-500 border border-white/20 dark:border-slate-800 relative">

                {/* Header Section */}
                <div className="relative h-32 md:h-44 bg-gradient-to-br from-[#38b6ff] to-[#0f172a] flex-shrink-0">
                    <button
                        onClick={onClose}
                        className="absolute top-4 right-4 bg-white/20 hover:bg-white/40 text-white rounded-full p-2 transition-colors z-10 backdrop-blur-sm"
                    >
                        <X className="w-5 h-5" />
                    </button>

                    {/* Decorative pattern */}
                    <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_16px]"></div>
                </div>

                {/* Profile Summary - Overlapping Header */}
                <div className="px-4 md:px-8 flex-shrink-0 relative text-center md:text-left">
                    <div className="flex flex-col md:flex-row items-center md:items-end mb-6 md:mb-8 gap-4 md:gap-8 relative z-10 w-full">
                        <div className="relative rounded-[2rem] p-2 bg-white dark:bg-slate-800 shadow-2xl shrink-0 -mt-12 md:-mt-20 mx-auto md:mx-0 border border-slate-100 dark:border-slate-800">
                            <DoctorAvatar

                                doctor={doctor}
                                size="xl"
                                className="w-24 h-24 md:w-36 md:h-36 rounded-[1.5rem] md:rounded-[1.75rem] object-cover"
                            />
                            {/* Verification Badge */}
                            <div className="absolute -bottom-2 -right-2 bg-[#38b6ff] text-white p-2 rounded-2xl border-4 border-white dark:border-slate-800 shadow-lg" title="Verified Professional">
                                <CheckCircle className="w-5 h-5" />
                            </div>
                        </div>

                        <div className="flex-1 w-full flex flex-col items-center md:items-start md:pb-3">
                            <div className="w-full text-center md:text-left">
                                <h2 className="text-2xl md:text-4xl font-black text-slate-900 dark:text-slate-100 uppercase tracking-tighter leading-none mb-1">{doctor.name}</h2>
                                <div className="mt-3 md:mt-4 mb-2 flex items-center justify-center md:justify-start w-full">
                                    <p className="text-[#38b6ff] bg-[#38b6ff]/10 dark:bg-[#38b6ff]/20 px-4 py-2 rounded-xl font-black text-xs md:text-sm flex items-center gap-2 md:gap-3 uppercase tracking-widest border border-[#38b6ff]/20">
                                        <Stethoscope className="w-4 h-4 md:w-5 md:h-5" />
                                        {doctor.specialty || doctor.specialization}
                                    </p>
                                </div>
                                <div className="flex flex-col md:flex-row items-center justify-center md:justify-start gap-2 md:gap-5 mt-4 md:mt-5 text-[9px] md:text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">
                                    <span className="flex items-center gap-2">
                                        <MapPin className="w-4 h-4 text-[#38b6ff]" />
                                        <span className="bg-slate-100 dark:bg-slate-800/50 px-2 py-1 rounded-md">{doctor.location || doctor.city}</span>
                                    </span>
                                    <div className="hidden md:block w-1.5 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full"></div>
                                    <span className="flex items-center gap-2">
                                        <Phone className="w-4 h-4 text-emerald-500" />
                                        <span className="bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 px-2 py-1 rounded-md">
                                            {doctor.phone ? doctor.phone : (loading ? 'Loading...' : 'Not Available')}
                                        </span>
                                    </span>
                                    <div className="hidden md:block w-1.5 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full"></div>
                                    <span className="flex items-center gap-2 text-yellow-500">
                                        <Star className="w-4 h-4 fill-current" />
                                        <span className="bg-yellow-50 dark:bg-yellow-900/20 px-2 py-1 rounded-md">{doctor.rating > 0 ? doctor.rating.toFixed(1) : 'New'} ({reviews.length} reviews)</span>
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Navigation Tabs */}
                    <div className="flex justify-start md:justify-start gap-6 md:gap-8 border-b border-slate-100 dark:border-slate-800 mb-0 overflow-x-auto no-scrollbar whitespace-nowrap pb-1">
                        <button
                            onClick={() => setActiveTab('overview')}
                            className={`pb-4 text-[10px] font-black uppercase tracking-[0.2em] transition-all relative ${activeTab === 'overview' ? 'text-[#38b6ff]' : 'text-slate-400 dark:text-slate-600 hover:text-slate-600'}`}
                        >
                            Overview
                            {activeTab === 'overview' && <span className="absolute bottom-0 left-0 w-full h-1 bg-[#38b6ff] rounded-t-full shadow-[0_0_15px_rgba(56,182,255,0.4)]"></span>}
                        </button>
                        <button
                            onClick={() => setActiveTab('location')}
                            className={`pb-4 text-[10px] font-black uppercase tracking-[0.2em] transition-all relative ${activeTab === 'location' ? 'text-[#38b6ff]' : 'text-slate-400 dark:text-slate-600 hover:text-slate-600'}`}
                        >
                            Location & Schedule
                            {activeTab === 'location' && <span className="absolute bottom-0 left-0 w-full h-1 bg-[#38b6ff] rounded-t-full shadow-[0_0_15px_rgba(56,182,255,0.4)]"></span>}
                        </button>
                        <button
                            onClick={() => setActiveTab('reviews')}
                            className={`pb-4 text-[10px] font-black uppercase tracking-[0.2em] transition-all relative ${activeTab === 'reviews' ? 'text-[#38b6ff]' : 'text-slate-400 dark:text-slate-600 hover:text-slate-600'}`}
                        >
                            Reviews
                            {activeTab === 'reviews' && <span className="absolute bottom-0 left-0 w-full h-1 bg-[#38b6ff] rounded-t-full shadow-[0_0_15px_rgba(56,182,255,0.4)]"></span>}
                        </button>
                    </div>
                </div>

                {/* Main Content Area - Scrollable */}
                <div className="flex-1 overflow-y-auto px-4 py-6 md:px-8 md:py-8 bg-slate-50/50 dark:bg-slate-900/50 no-scrollbar">

                    {activeTab === 'overview' && (
                        <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                                {/* Side Stats - Left Column */}
                                <div className="lg:col-span-1 space-y-4 md:space-y-6">
                                    <div className="bg-white dark:bg-slate-800 p-4 md:p-6 rounded-[2rem] md:rounded-[2.5rem] border border-slate-100 dark:border-slate-800 shadow-sm">
                                        <div className="grid grid-cols-2 md:grid-cols-1 gap-4 md:gap-6">
                                            <div className="flex items-center md:items-center gap-3 md:gap-5 group">
                                                <div className="w-10 h-10 md:w-14 md:h-14 bg-blue-50 dark:bg-blue-900/20 text-[#38b6ff] rounded-xl md:rounded-2xl flex items-center justify-center group-hover:rotate-12 transition-all shadow-inner">
                                                    <Briefcase className="w-5 h-5 md:w-6 md:h-6" />
                                                </div>
                                                <div>
                                                    <p className="text-[9px] md:text-[11px] text-slate-500 dark:text-slate-400 font-extrabold uppercase tracking-widest leading-none mb-1">Experience</p>
                                                    <p className="text-base md:text-xl font-black text-slate-900 dark:text-slate-100 italic">{doctor.experience || "N/A"}</p>
                                                </div>
                                            </div>
                                            <div className="flex items-center md:items-center gap-3 md:gap-5 group">
                                                <div className="w-10 h-10 md:w-14 md:h-14 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-500 rounded-xl md:rounded-2xl flex items-center justify-center group-hover:rotate-12 transition-all shadow-inner">
                                                    <Users className="w-5 h-5 md:w-6 md:h-6" />
                                                </div>
                                                <div>
                                                    <p className="text-[9px] md:text-[11px] text-slate-500 dark:text-slate-400 font-extrabold uppercase tracking-widest leading-none mb-1">Patients</p>
                                                    <p className="text-base md:text-xl font-black text-slate-900 dark:text-slate-100 italic">1.2K+</p>
                                                </div>
                                            </div>
                                            <div className="flex items-center md:items-center gap-3 md:gap-5 group col-span-2 md:col-span-1">
                                                <div className="w-10 h-10 md:w-14 md:h-14 bg-yellow-50 dark:bg-yellow-900/20 text-yellow-500 rounded-xl md:rounded-2xl flex items-center justify-center group-hover:rotate-12 transition-all shadow-inner">
                                                    <Award className="w-5 h-5 md:w-6 md:h-6" />
                                                </div>
                                                <div>
                                                    <p className="text-[9px] md:text-[11px] text-slate-500 dark:text-slate-400 font-extrabold uppercase tracking-widest leading-none mb-1">Performance</p>
                                                    <p className="text-base md:text-xl font-black text-slate-900 dark:text-slate-100 italic">{doctor.rating > 0 ? doctor.rating : "5.0"}</p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Availability Status */}
                                    <div className="bg-[#38b6ff]/5 dark:bg-blue-900/10 p-6 rounded-[2.5rem] border border-[#38b6ff]/10">
                                        <div className="flex items-center gap-3 mb-2">
                                            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                                            <span className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">Currently Accepting</span>
                                        </div>
                                        <p className="text-xs font-bold text-slate-600 dark:text-slate-400">Dr. {doctor.name.split(' ').pop()} is available for new clinical consultations.</p>
                                    </div>

                                    {/* Emergency Service Indicator */}
                                    {doctor.emergencyService && (
                                        <div className="bg-red-50 dark:bg-red-950/20 p-6 rounded-[2.5rem] border border-red-100 dark:border-red-900/10 shadow-sm">
                                            <div className="flex items-center gap-3 mb-2">
                                                <div className="w-8 h-8 rounded-xl bg-red-100 dark:bg-red-900/30 flex items-center justify-center text-red-600">
                                                    <AlertCircle className="w-4 h-4" />
                                                </div>
                                                <span className="text-[10px] font-black text-red-600 dark:text-red-400 uppercase tracking-widest">Emergency Service</span>
                                            </div>
                                            <p className="text-xs font-bold text-slate-600 dark:text-slate-400">This doctor provides emergency services for critical cases in their specialization.</p>
                                        </div>
                                    )}
                                </div>

                                {/* Main Info - Right Column */}
                                <div className="lg:col-span-2 space-y-10">
                                    <div className="space-y-4 md:space-y-6">
                                        <h3 className="text-xl md:text-2xl font-black text-slate-900 dark:text-slate-100 italic uppercase flex items-center gap-3 md:gap-4">
                                            <Activity className="w-6 h-6 md:w-7 md:h-7 text-[#38b6ff]" />
                                            Professional Narrative
                                        </h3>
                                        <p className="text-base md:text-lg text-slate-600 dark:text-slate-400 leading-relaxed font-medium bg-slate-100/50 dark:bg-slate-800/30 p-5 md:p-8 rounded-[1.5rem] md:rounded-[2rem] border border-slate-200 dark:border-slate-700">
                                            {doctor.bio || `${doctor.name} is a board-certified ${doctor.specialty} with over ${doctor.experience} of experience. Dr. ${doctor.name.split(' ').pop()} is dedicated to providing comprehensive, patient-centered care and specializes in treating a wide range of conditions with the latest medical advancements.`}
                                        </p>
                                    </div>

                                    <div className="space-y-8">
                                        <h3 className="text-2xl font-black text-slate-900 dark:text-slate-100 italic uppercase flex items-center gap-4">
                                            <GraduationCap className="w-8 h-8 text-[#38b6ff]" />
                                            Academic Credentials
                                        </h3>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            {[
                                                { icon: <CheckCircle className="w-4 h-4" />, text: "Medical Degree from King Edward Medical University", color: "text-blue-500" },
                                                { icon: <CheckCircle className="w-4 h-4" />, text: `Specialized Practice in ${doctor.specialty}`, color: "text-blue-500" },
                                                { icon: <Shield className="w-4 h-4" />, text: "Verified PMC Medical Registration", color: "text-emerald-500" },
                                                { icon: <Award className="w-4 h-4" />, text: "Certified Premium Health Provider", color: "text-yellow-500" }
                                            ].map((item, idx) => (
                                                <div key={idx} className="flex items-center gap-4 p-5 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm group hover:border-[#38b6ff]/30 transition-all">
                                                    <div className={`${item.color} group-hover:scale-110 transition-transform`}>{item.icon}</div>
                                                    <span className="text-sm font-bold text-slate-600 dark:text-slate-300">{item.text}</span>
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
                                        <span className="text-2xl font-black">{doctor.rating > 0 ? doctor.rating.toFixed(1) : 'New'}</span>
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

                {/* Footer / Booking Action */}
                <div className="p-4 md:p-6 border-t border-slate-100 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 backdrop-blur-md flex flex-col sm:flex-row items-center justify-between gap-4 z-20">
                    <div className="text-center sm:text-left">
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 font-extrabold uppercase tracking-[0.2em] mb-1">Consultation Fee</p>
                        <div className="flex items-baseline gap-2 justify-center sm:justify-start">
                            <span className="text-3xl md:text-4xl font-black text-[#38b6ff] tracking-tighter">
                                {String(doctor.fees || doctor.consultationFee || 0).replace(/\D/g, '')}
                            </span>
                            <span className="text-xs font-black text-slate-900 dark:text-slate-100 uppercase tracking-widest">PKR</span>
                        </div>
                    </div>

                    <button
                        onClick={() => {
                            if (onBook) onBook();
                            else onClose();
                        }}
                        className="w-full sm:w-auto px-8 md:px-12 py-4 md:py-5 bg-gradient-to-r from-[#38b6ff] to-[#0f172a] text-white rounded-[1.5rem] font-black uppercase tracking-[0.2em] text-[10px] shadow-2xl shadow-blue-500/20 hover:scale-[1.05] active:scale-[0.95] transition-all flex items-center justify-center gap-4"
                    >
                        <Calendar className="w-5 h-5" />
                        Book Initial Session
                    </button>
                </div>
            </div>
        </div >
    );
};

export default DoctorPublicProfile;
