import React, { useState, useEffect } from 'react';
import {
    Search, MapPin, Sparkles, Star, ShieldCheck,
    Calendar, Navigation, User, ChevronDown,
    Phone, Activity, ArrowRight, Stethoscope, MessageSquare
} from 'lucide-react';
import { DoctorCardSkeleton } from '../SkeletonLoaders';
import toast from 'react-hot-toast';
import aiHeroImage from "../../../assets/AI_image.png";
import doctorConsultImage from "../../../assets/doctor_consult.png";
import medicalJourneyImage from "../../../assets/medical_journey.png";
import carePathwayBg from "../../../assets/care_pathway_bg.png";
import carePathwayPortrait from "../../../assets/care_pathway_portrait.png";


const DoctorDiscovery = ({
    doctors,
    loading,
    onBookAppointment,
    onShowAIModal,
    onViewProfile,
    searchTerm,
    setSearchTerm,
    selectedSpecialty,
    setSelectedSpecialty,
    showNearbyOnly,
    setShowNearbyOnly,
    userCoords,
    setUserCoords,
    hideHero = false,
    showInstantDoctorCard = false,
    onInstantDoctorClick = null,
    showCareJourneyCard = false,
    showHealthInsightsCard = false,
    limitCount = null,
    onShowMoreDoctors = null,
    eliteDoctors = [],
    eliteLoading = false
}) => {
    const formattedApiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, "");

    const getProfileImageUrl = (profileImage) => {
        if (!profileImage) return null;
        if (profileImage.startsWith('http')) return profileImage;
        return `${formattedApiUrl}/${profileImage.replace(/\\/g, '/').replace(/^\//, '')}`;
    };

    const currentSpecialties = ["All Specialties", ...new Set(doctors.map(d => d.specialty).filter(Boolean))];

    const filtered = doctors.map(d => {
        // 1. Specialty Filter
        const docSpec = (d.specialty || d.specialization || '').toLowerCase();
        const selectedSpec = (selectedSpecialty || 'all').toLowerCase();
        if (selectedSpec !== 'all' && docSpec !== selectedSpec) return null;

        // 2. Location Filter
        let locationMatch = true;
        if (showNearbyOnly && userCoords) {
            const docLat = d.coordinates?.coordinates?.[1] || d.coordinates?.[1] || d.lat;
            const docLng = d.coordinates?.coordinates?.[0] || d.coordinates?.[0] || d.lng;
            if (docLat && docLng) {
                const R = 6371;
                const dLat = (docLat - userCoords.lat) * Math.PI / 180;
                const dLon = (docLng - userCoords.lng) * Math.PI / 180;
                const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(userCoords.lat * Math.PI / 180) * Math.cos(docLat * Math.PI / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
                const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
                locationMatch = (R * c) <= 10;
            } else {
                locationMatch = false;
            }
        }
        if (!locationMatch) return null;

        // 3. Search Term & Scoring
        const query = searchTerm.toLowerCase().trim();
        if (!query) return { ...d, _score: 1 };

        let relevanceScore = 0;
        const normalize = (str) => (str || '')
            .toLowerCase()
            .replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, "")
            .replace(/0/g, 'o')
            .replace(/1/g, 'i')
            .replace(/5/g, 's')
            .trim();

        const queryWords = normalize(query).split(/\s+/).filter(Boolean);
        if (queryWords.length === 0) return { ...d, _score: 1 };

        const weightMap = [
            { key: 'name', val: normalize(d.name), weight: 10 },
            { key: 'specialty', val: normalize(d.specialty), weight: 8 },
            { key: 'specialization', val: normalize(d.specialization), weight: 8 },
            { key: 'bio', val: normalize(d.bio), weight: 5 },
            { key: 'city', val: normalize(d.city), weight: 5 },
            { key: 'clinicName', val: normalize(d.clinicName), weight: 4 },
            { key: 'location', val: normalize(d.location), weight: 3 }
        ];

        const synonyms = ['dr', 'doctor', 'dactor', 'docter', 'doc', 'dctr'];
        const searchBufferWords = [...weightMap.map(f => f.val), ...synonyms].join(' ').split(/\s+/);

        const matchesAll = queryWords.every(qWord => {
            let foundInField = false;
            weightMap.forEach(field => {
                if (!field.val) return;
                if (field.val === qWord) {
                    relevanceScore += field.weight * 50;
                    foundInField = true;
                }
                else if (field.val.startsWith(qWord)) {
                    relevanceScore += field.weight * 20;
                    foundInField = true;
                }
                else if (field.val.includes(qWord)) {
                    relevanceScore += field.weight * 5;
                    foundInField = true;
                }
                else if (qWord.length >= 3) {
                    let m = 0; let li = 0;
                    for (let c of qWord) {
                        let i = field.val.indexOf(c, li);
                        if (i !== -1) { m++; li = i + 1; }
                    }
                    if (m / qWord.length >= 0.85) {
                        relevanceScore += field.weight * 2;
                        foundInField = true;
                    }
                }
            });
            return foundInField || searchBufferWords.some(w => w === qWord);
        });

        return matchesAll ? { ...d, _score: relevanceScore } : null;
    })
        .filter(Boolean)
        .sort((a, b) => b._score - a._score);

    const eliteList = (eliteDoctors && eliteDoctors.length > 0)
        ? [...eliteDoctors].sort((a, b) => {
            const ratingA = Number(a.rating || 0);
            const ratingB = Number(b.rating || 0);
            if (ratingB !== ratingA) return ratingB - ratingA;
            return (b.numReviews || 0) - (a.numReviews || 0);
        })
        : (doctors.filter(d => (d.rating || 0) >= 4.0).length > 0)
            ? doctors.filter(d => (d.rating || 0) >= 4.0).sort((a, b) => (b.rating || 0) - (a.rating || 0))
            : doctors.slice(0, 5);

    return (
        <div className="space-y-4 md:space-y-8">
            <style dangerouslySetInnerHTML={{
                __html: `
                    .no-scrollbar::-webkit-scrollbar { display: none; }
                    .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
                    @keyframes float {
                        0%, 100% { transform: translateY(0px); }
                        50% { transform: translateY(-15px); }
                    }
                    .animate-float { animation: float 5s ease-in-out infinite; }
                `
            }} />

            {/* AI HERO WIDGET */}
            {!hideHero && (
                <div className="relative mb-6 flex justify-center px-4">
                    <div className="relative overflow-hidden bg-[#0f172a] rounded-[2.5rem] p-4 md:p-8 text-white shadow-2xl border border-white/5 w-full max-w-5xl">
                        <div className="absolute top-0 right-0 w-[300px] h-[300px] bg-blue-600/10 blur-[90px] rounded-full -translate-y-1/2 translate-x-1/2 pointer-events-none" />
                        <div className="relative z-20 flex flex-col md:flex-row items-center gap-8 md:gap-12">
                            <div className="flex-1 text-center md:text-left space-y-4">
                                <div className="inline-flex items-center gap-2 bg-white/5 border border-white/10 px-4 py-2 rounded-full backdrop-blur-xl">
                                    <Sparkles size={14} className="text-[#38b6ff] animate-pulse" />
                                    <span className="text-[10px] font-black uppercase tracking-widest text-[#38b6ff]">Smart AI Discovery</span>
                                </div>
                                <h2 className="text-3xl md:text-5xl font-black tracking-tight leading-none text-white">
                                    Find Your Perfect <br />
                                    <span className="text-[#38b6ff]">Medical Expert</span>
                                </h2>
                                <p className="text-slate-400 font-bold max-w-md mx-auto md:mx-0">
                                    Describe your symptoms and our AI will instantly match you with the most qualified specialist.
                                </p>
                                <div
                                    onClick={onShowAIModal}
                                    className="group relative cursor-pointer flex items-center bg-white/5 hover:bg-white/10 border border-white/10 hover:border-[#38b6ff]/40 rounded-full p-1.5 transition-all duration-300"
                                >
                                    <span className="flex-1 px-6 text-slate-400 group-hover:text-white font-bold truncate">I feel...</span>
                                    <button className="bg-[#38b6ff] text-white px-8 py-3 rounded-full font-black uppercase text-[10px] tracking-widest shadow-lg shadow-blue-500/20 group-hover:scale-105 transition-transform">
                                        Ask AI Help
                                    </button>
                                </div>
                            </div>
                            <div className="hidden md:block relative w-64 h-64">
                                <img src={aiHeroImage} alt="AI" className="w-full h-full object-contain relative z-10 animate-float" />
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* QUICK HELP CARDS */}
            {(showInstantDoctorCard || showCareJourneyCard) && (
                <div className="max-w-7xl mx-auto px-4 grid grid-cols-1 md:grid-cols-2 gap-8 mb-16">
                    {showInstantDoctorCard && (
                        <div
                            onClick={onInstantDoctorClick}
                            className="group relative overflow-hidden bg-[#38b6ff] rounded-[3rem] p-8 text-white cursor-pointer shadow-xl transition-all hover:-translate-y-2"
                        >
                            <div className="absolute right-0 bottom-0 w-1/2 h-full opacity-20 pointer-events-none">
                                <img src={doctorConsultImage} className="object-cover h-full w-full" />
                            </div>
                            <div className="relative z-10 space-y-4">
                                <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center">
                                    <Phone size={24} />
                                </div>
                                <div>
                                    <h3 className="text-2xl font-black uppercase tracking-tight">Talk to Doctor</h3>
                                    <p className="text-white/80 font-bold uppercase text-[10px] tracking-widest">Instant Consult Hub</p>
                                </div>
                            </div>
                        </div>
                    )}
                    {showCareJourneyCard && (
                        <div className="bg-white dark:bg-slate-900 rounded-[3rem] p-8 border border-slate-100 dark:border-slate-800 shadow-sm relative overflow-hidden">
                            <div className="absolute right-0 top-0 w-40 h-full opacity-10">
                                <img src={carePathwayPortrait} className="object-cover h-full" />
                            </div>
                            <div className="relative z-10 space-y-6">
                                <div className="flex items-center gap-3">
                                    <ShieldCheck className="text-emerald-500" />
                                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Your Journey</span>
                                </div>
                                <div className="flex gap-4">
                                    {[Activity, User, Search, Calendar].map((Icon, i) => (
                                        <div key={i} className="flex-1 flex flex-col items-center gap-2">
                                            <div className="w-10 h-10 rounded-full bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 flex items-center justify-center text-[#38b6ff]">
                                                <Icon size={18} />
                                            </div>
                                            <span className="text-[8px] font-black text-slate-400 uppercase">Step 0{i + 1}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* TOP CHOICE CAROUSEL */}
            {!hideHero && eliteList.length > 0 && (
                <div className="w-screen relative left-1/2 right-1/2 ml-[-50vw] mr-[-50vw] mb-20 overflow-hidden">
                    <div className="flex items-center justify-between mb-12 px-4 md:px-8">
                        <div className="flex items-center gap-6">
                            <div className="relative">
                                <div className="w-16 h-16 rounded-[2rem] bg-amber-500 flex items-center justify-center text-white shadow-[0_20px_40px_-10px_rgba(245,158,11,0.4)] rotate-3">
                                    <Star size={28} className="fill-white" />
                                </div>
                                <div className="absolute -top-1 -right-1 w-6 h-6 bg-white rounded-full flex items-center justify-center shadow-sm">
                                    <Sparkles size={12} className="text-amber-500 animate-pulse" />
                                </div>
                            </div>
                            <div>
                                <h3 className="text-3xl md:text-4xl font-black text-slate-900 uppercase tracking-tighter leading-none">Our Top Choice Doctors</h3>
                                <p className="text-[11px] font-black text-amber-500 uppercase tracking-[0.3em] mt-2 flex items-center gap-2">
                                    <span className="w-8 h-[2px] bg-amber-500/30"></span>
                                    Highly Recommended Professionals
                                </p>
                            </div>
                        </div>
                    </div>
                    <div className="flex gap-6 overflow-x-auto pb-10 no-scrollbar snap-x px-4 md:px-8">
                        {eliteList.map((doc) => (
                            <div
                                key={doc.id}
                                onClick={() => onViewProfile(doc)}
                                className="snap-start shrink-0 w-[260px] md:w-[300px] group bg-white rounded-3xl border border-slate-100 p-6 shadow-sm hover:shadow-xl transition-all duration-500 cursor-pointer flex flex-col items-center text-center gap-5"
                            >
                                <div className="w-24 h-24 md:w-28 md:h-28 rounded-full overflow-hidden border-4 border-slate-50 shadow-md group-hover:scale-105 transition-transform duration-500 bg-slate-50">
                                    {doc.profileImage ? (
                                        <img src={getProfileImageUrl(doc.profileImage)} alt={doc.name} className="w-full h-full object-cover" />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center text-slate-300">
                                            <User size={32} />
                                        </div>
                                    )}
                                </div>

                                <div className="space-y-1">
                                    <div className="flex items-center justify-center gap-1.5 mb-1 px-3 py-1 bg-amber-50 rounded-full w-fit mx-auto">
                                        <Star size={12} className="text-amber-500 fill-amber-500" />
                                        <span className="text-xs font-bold text-amber-700">{Number(doc.rating || 0).toFixed(1)}</span>
                                    </div>
                                    <h4 className="text-lg md:text-xl font-bold text-slate-900 tracking-tight leading-tight group-hover:text-[#38b6ff] transition-colors line-clamp-1">
                                        Dr. {doc.name.replace(/^(Dr\.|Dr)\s*/i, '')}
                                    </h4>
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">{doc.specialty}</p>
                                </div>

                                <div className="w-full pt-5 border-t border-slate-50 flex items-center justify-between mt-auto">
                                    <div className="text-left">
                                        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Fees</p>
                                        <p className="text-base font-black text-slate-900 leading-none">PKR {doc.fees || 0}</p>
                                    </div>
                                    <button
                                        onClick={(e) => { e.stopPropagation(); onBookAppointment(doc); }}
                                        className="bg-slate-900 text-white px-5 py-2.5 rounded-2xl text-[10px] font-bold uppercase tracking-widest hover:bg-[#38b6ff] transition-all shadow-lg active:scale-95"
                                    >
                                        Book Now
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* RESULTS LIST */}
            <div className="w-full mx-auto px-4 md:px-8 pt-4 pb-8" id="doctors">
                <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4 sm:gap-6 px-2 sm:px-4">
                    <div className="flex items-center gap-4 sm:gap-5">
                        <div className="relative">
                            <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-[1.5rem] sm:rounded-[2rem] bg-[#38b6ff] flex items-center justify-center text-white shadow-[0_20px_40px_-10px_rgba(56,182,255,0.4)] -rotate-3">
                                <Stethoscope size={24} className="sm:w-[28px] sm:h-[28px]" />
                            </div>
                            <div className="absolute -top-1 -right-1 w-5 h-5 sm:w-6 sm:h-6 bg-white dark:bg-slate-800 rounded-full flex items-center justify-center shadow-sm">
                                <Sparkles size={10} className="sm:w-[12px] sm:h-[12px] text-[#38b6ff] animate-pulse" />
                            </div>
                        </div>
                        <div>
                            <h3 className="text-2xl sm:text-3xl md:text-4xl font-black text-slate-900 dark:text-white uppercase tracking-tighter leading-none">Available Specialists</h3>
                            <p className="text-[9px] sm:text-[11px] font-black text-slate-400 uppercase tracking-[0.3em] sm:tracking-[0.4em] mt-1.5 sm:mt-2 flex items-center gap-1.5 sm:gap-2">
                                <span className="w-6 sm:w-8 h-[2px] bg-slate-200 dark:bg-slate-700"></span>
                                {filtered.length} Specialized Professionals Found
                            </p>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-2 2xl:grid-cols-3 gap-5 sm:gap-6 md:gap-8 lg:gap-10 p-2 sm:p-4 w-full">
                    {loading ? (
                        Array(limitCount || 4).fill(0).map((_, i) => <DoctorCardSkeleton key={i} />)
                    ) : filtered.length === 0 ? (
                        <div className="col-span-full py-16 sm:py-20 text-center bg-slate-50 dark:bg-slate-900/50 rounded-[3rem] sm:rounded-[4rem] border-2 border-dashed border-slate-200 dark:border-slate-800">
                            <p className="text-xl sm:text-2xl font-black text-slate-300 uppercase tracking-widest">No matching experts</p>
                            <button onClick={() => setSearchTerm('')} className="mt-4 px-6 sm:px-8 py-2.5 sm:py-3 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-2xl font-black uppercase text-[10px] shadow-sm">Clear Search</button>
                        </div>
                    ) : (
                        filtered.map((doc) => (
                            <div
                                key={doc.id}
                                onClick={() => onViewProfile(doc)}
                                className="group relative bg-white dark:bg-slate-900 rounded-[2rem] sm:rounded-[3rem] border border-slate-100 dark:border-slate-800 p-5 sm:p-8 shadow-sm hover:shadow-2xl hover:border-[#38b6ff]/30 hover:-translate-y-1 transition-all duration-500 cursor-pointer flex flex-col gap-6 sm:gap-8 flex-1 overflow-hidden"
                            >
                                {/* Advanced Hover Glow */}
                                <div className="absolute top-0 right-0 w-48 h-48 sm:w-64 sm:h-64 bg-gradient-to-br from-[#38b6ff]/5 to-transparent rounded-full blur-[60px] sm:blur-[80px] opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" />

                                <div className="flex flex-col sm:flex-row gap-4 sm:gap-6 items-center sm:items-start text-center sm:text-left relative z-10">
                                    {/* Corner Portrait */}
                                    <div className="shrink-0 relative">
                                        <div className="w-20 h-20 sm:w-28 sm:h-28 md:w-32 md:h-32 rounded-2xl sm:rounded-[2rem] overflow-hidden border-2 sm:border-4 border-slate-50 dark:border-slate-800 shadow-md bg-slate-50 dark:bg-slate-800 group-hover:shadow-[0_0_20px_rgba(56,182,255,0.2)] transition-shadow duration-500">
                                            {doc.profileImage ? (
                                                <img src={getProfileImageUrl(doc.profileImage)} alt={doc.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center text-slate-300">
                                                    <User size={30} className="sm:w-[40px] sm:h-[40px]" />
                                                </div>
                                            )}
                                        </div>
                                        {/* Status Shield */}
                                        <div className="absolute -bottom-1.5 -right-1.5 sm:-bottom-2 sm:-right-2 bg-gradient-to-br from-emerald-400 to-emerald-600 text-white p-1.5 sm:p-2 rounded-lg sm:rounded-xl border-2 sm:border-4 border-white dark:border-slate-900 shadow-sm sm:shadow-lg hidden sm:flex items-center justify-center">
                                            <ShieldCheck size={14} className="sm:w-[16px] sm:h-[16px]" />
                                        </div>
                                    </div>

                                    {/* Doctor Info */}
                                    <div className="flex-1 flex flex-col justify-center pt-2">
                                        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 sm:gap-2 mb-2 sm:mb-3">
                                            <div className="flex items-center gap-1.5 px-3 py-1 bg-[#38b6ff]/10 dark:bg-[#38b6ff]/20 text-[#38b6ff] rounded-full border border-[#38b6ff]/20">
                                                <div className="w-1.5 h-1.5 rounded-full bg-[#38b6ff] shadow-[0_0_5px_#38b6ff] animate-pulse" />
                                                <span className="text-[9px] font-black uppercase tracking-widest">Available</span>
                                            </div>
                                            <div className="flex items-center gap-1 px-3 py-1 bg-amber-50 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400 rounded-full border border-amber-200/50 dark:border-amber-800/50">
                                                <Star size={12} className="fill-amber-500 text-amber-500" />
                                                <span className="text-[10px] font-black">{Number(doc.rating || 0).toFixed(1)}</span>
                                            </div>
                                        </div>
                                        <h3 className="text-xl sm:text-2xl md:text-3xl font-black text-slate-900 dark:text-white tracking-tight leading-none mb-1.5 sm:mb-2 group-hover:text-[#38b6ff] transition-colors">
                                            Dr. {doc.name.replace(/^(Dr\.|Dr)\s*/i, '')}
                                        </h3>
                                        <p className="text-[10px] sm:text-xs font-black text-slate-400 uppercase tracking-widest group-hover:text-slate-500 transition-colors">
                                            {doc.specialty}
                                        </p>
                                    </div>
                                </div>

                                {/* Stats Grid */}
                                <div className="grid grid-cols-2 gap-3 sm:gap-4 relative z-10">
                                    <div className="bg-slate-50 dark:bg-slate-800/50 p-3 sm:p-4 md:p-5 rounded-xl sm:rounded-2xl border border-slate-100 dark:border-slate-800 group-hover:bg-white dark:group-hover:bg-slate-800 group-hover:border-[#38b6ff]/20 transition-all duration-300">
                                        <p className="text-[8px] sm:text-[9px] font-black text-slate-400 uppercase tracking-widest mb-0.5 sm:mb-1">Experience</p>
                                        <p className="text-sm border-0 sm:text-lg md:text-xl font-black text-slate-900 dark:text-white">{doc.experience}+ Years</p>
                                    </div>
                                    <div className="bg-slate-50 dark:bg-slate-800/50 p-3 sm:p-4 md:p-5 rounded-xl sm:rounded-2xl border border-slate-100 dark:border-slate-800 group-hover:bg-white dark:group-hover:bg-slate-800 group-hover:border-[#38b6ff]/20 transition-all duration-300">
                                        <p className="text-[8px] sm:text-[9px] font-black text-slate-400 uppercase tracking-widest mb-0.5 sm:mb-1">Reviews</p>
                                        <p className="text-sm border-0 sm:text-lg md:text-xl font-black text-slate-900 dark:text-white">{doc.numReviews} Verified</p>
                                    </div>
                                </div>

                                {/* Footer: Fees + Book */}
                                <div className="pt-4 sm:pt-6 border-t border-slate-100 dark:border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4 sm:gap-6 mt-auto relative z-10 w-full">
                                    <div className="text-center md:text-left w-full md:w-auto shrink-0 mb-1 md:mb-0">
                                        <p className="text-[8px] sm:text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1 sm:mb-1.5">Consultation Fee</p>
                                        <div className="flex items-baseline justify-center md:justify-start gap-1 sm:gap-1.5">
                                            <span className="text-[10px] sm:text-sm font-bold text-slate-400">PKR</span>
                                            <span className="text-2xl sm:text-3xl md:text-4xl font-black text-slate-900 dark:text-white tracking-tighter">{doc.fees}</span>
                                        </div>
                                    </div>

                                    <div className="flex flex-col sm:flex-row w-full md:w-auto gap-2.5 sm:gap-3 items-stretch md:items-center md:justify-end shrink-0">
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                const query = encodeURIComponent(`${doc.clinicName || 'Clinic'}, ${doc.address || ''} ${doc.city || ''} (Dr. ${doc.name.replace(/^(Dr\.|Dr)\s*/i, '')})`);
                                                window.open(`https://www.google.com/maps/search/?api=1&query=${query}`, '_blank', 'noopener,noreferrer');
                                            }}
                                            className="h-12 sm:h-14 md:h-16 px-4 sm:px-6 bg-slate-50 dark:bg-slate-800 rounded-xl sm:rounded-2xl flex items-center justify-center gap-2 text-slate-500 hover:text-[#38b6ff] hover:bg-blue-50 dark:hover:bg-blue-900/20 border border-slate-100 dark:border-slate-700 transition-all hover:scale-[1.02] active:scale-95 shadow-sm whitespace-nowrap shrink-0"
                                            title="View Map"
                                        >
                                            <MapPin size={18} className="sm:w-[20px] sm:h-[20px] shrink-0" />
                                            <span className="font-bold text-[10px] sm:text-[11px] uppercase tracking-widest sm:block">Clinic Map</span>
                                        </button>
                                        <button
                                            onClick={(e) => { e.stopPropagation(); onBookAppointment(doc); }}
                                            className="group/btn sm:flex-1 md:flex-none w-full md:w-[220px] lg:w-64 h-12 sm:h-14 md:h-16 px-4 sm:px-6 bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-black uppercase text-[10px] sm:text-xs tracking-widest rounded-xl sm:rounded-2xl hover:bg-gradient-to-r hover:from-[#38b6ff] hover:to-[#009dff] hover:text-white dark:hover:text-white hover:shadow-[0_10px_20px_-10px_rgba(56,182,255,0.6)] active:scale-95 transition-all duration-300 flex items-center justify-center overflow-hidden relative shadow-lg whitespace-nowrap"
                                        >
                                            <span className="relative z-10 flex items-center justify-center gap-2 sm:gap-3 w-full">
                                                Book Now
                                                <ArrowRight size={16} className="sm:w-[18px] sm:h-[18px] group-hover/btn:translate-x-1.5 transition-transform shrink-0" />
                                            </span>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>

                {limitCount && filtered.length > limitCount && (
                    <div className="flex justify-center py-16">
                        <button
                            onClick={onShowMoreDoctors}
                            className="bg-white dark:bg-slate-900 px-16 py-7 rounded-full border-2 border-slate-50 dark:border-slate-800 hover:border-[#38b6ff] transition-all shadow-2xl font-black uppercase text-xs tracking-[0.4em] flex items-center gap-6 group hover:-translate-y-2"
                        >
                            View Entire Medical Faculty
                            <ArrowRight className="group-hover:translate-x-2 transition-transform" />
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default DoctorDiscovery;
