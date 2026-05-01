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
                                className="snap-start shrink-0 w-[260px] md:w-[310px] group relative bg-white rounded-[2rem] border border-slate-100 p-5 shadow-xl hover:shadow-[#38b6ff]/20 transition-all duration-700 cursor-pointer overflow-hidden flex flex-col gap-4"
                            >
                                <div className="relative z-10 flex items-start justify-between">
                                    <div className="w-16 h-16 md:w-20 md:h-20 rounded-2xl overflow-hidden border-2 border-white shadow-xl group-hover:rotate-2 transition-transform duration-500">
                                        {doc.profileImage ? (
                                            <img src={getProfileImageUrl(doc.profileImage)} alt={doc.name} className="w-full h-full object-cover transform group-hover:scale-110 transition-transform duration-700" />
                                        ) : (
                                            <div className="w-full h-full bg-slate-50 flex items-center justify-center text-slate-300">
                                                <User size={28} />
                                            </div>
                                        )}
                                    </div>

                                    <div className="flex flex-col items-end gap-2">
                                        <div className="px-3 py-1 bg-amber-500 text-white rounded-lg text-[8px] font-black uppercase tracking-widest shadow-lg shadow-amber-500/20">
                                            Elite
                                        </div>
                                        <div className="flex items-center gap-1.5 px-2 py-1 bg-slate-50 rounded-xl border border-slate-100">
                                            <Star size={12} className="text-amber-500 fill-amber-500" />
                                            <span className="text-sm font-black text-slate-900">{Number(doc.rating || 0).toFixed(1)}</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="relative z-10 space-y-1">
                                    <h4 className="text-lg md:text-xl font-black text-slate-900 tracking-tight leading-none group-hover:text-[#38b6ff] transition-colors truncate">
                                        Dr. {doc.name.replace(/^(Dr\.|Dr)\s*/i, '')}
                                    </h4>
                                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">{doc.specialty}</span>
                                </div>

                                <div className="relative z-10 flex items-center justify-between mt-auto pt-4 border-t border-slate-50">
                                    <div className="flex flex-col">
                                        <span className="text-sm font-black text-slate-900">{doc.numReviews || 0}</span>
                                        <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Reviews</span>
                                    </div>
                                    <button
                                        onClick={(e) => { e.stopPropagation(); onBookAppointment(doc); }}
                                        className="h-10 px-6 bg-slate-900 text-white rounded-xl font-black uppercase text-[8px] tracking-widest hover:bg-[#38b6ff] transition-all shadow-lg active:scale-95 group/btn flex items-center gap-2"
                                    >
                                        Book
                                        <ArrowRight size={10} className="group-hover/btn:translate-x-1 transition-transform" />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* RESULTS LIST */}
            <div className="w-full max-w-full px-4 md:px-10" id="doctors">
                <div className="flex items-center justify-between mb-12 px-4">
                    <div className="flex items-center gap-6">
                        <div className="w-16 h-16 rounded-[2rem] bg-[#38b6ff] flex items-center justify-center text-white shadow-[0_20px_40px_-10px_rgba(56,182,255,0.4)] -rotate-3">
                            <Stethoscope size={28} />
                        </div>
                        <div>
                            <h3 className="text-3xl md:text-4xl font-black text-slate-900 uppercase tracking-tighter leading-none">Available Specialists</h3>
                            <p className="text-[11px] font-black text-slate-400 uppercase tracking-[0.3em] mt-2 flex items-center gap-2">
                                <span className="w-8 h-[2px] bg-slate-200"></span>
                                {filtered.length} Specialized Professionals Found
                            </p>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 p-4">
                    {loading ? (
                        Array(limitCount || 4).fill(0).map((_, i) => <DoctorCardSkeleton key={i} />)
                    ) : filtered.length === 0 ? (
                        <div className="col-span-full py-20 text-center bg-slate-50 dark:bg-slate-900/50 rounded-[4rem] border-2 border-dashed border-slate-200 dark:border-slate-800">
                            <p className="text-2xl font-black text-slate-300 uppercase tracking-widest">No matching experts</p>
                            <button onClick={() => setSearchTerm('')} className="mt-4 px-8 py-3 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-2xl font-black uppercase text-[10px] shadow-sm">Clear Search</button>
                        </div>
                    ) : (
                        filtered.map((doc) => (
                            <div
                                key={doc.id}
                                onClick={() => onViewProfile(doc)}
                                className="group relative bg-white rounded-[1.5rem] border border-slate-100 p-4 shadow-sm hover:shadow-xl hover:shadow-[#38b6ff]/10 hover:-translate-y-1.5 transition-all duration-500 cursor-pointer overflow-hidden flex flex-col md:flex-row gap-5"
                            >
                                <div className="absolute top-0 right-0 w-24 h-24 bg-[#38b6ff]/5 blur-[30px] rounded-full" />

                                <div className="relative shrink-0 flex flex-col items-center gap-2">
                                    <div className="w-24 h-24 md:w-28 md:h-28 rounded-2xl overflow-hidden border-2 border-white shadow-lg group-hover:scale-105 transition-transform duration-500">
                                        {doc.profileImage ? (
                                            <img src={getProfileImageUrl(doc.profileImage)} alt={doc.name} className="w-full h-full object-cover" />
                                        ) : (
                                            <div className="w-full h-full bg-slate-50 flex items-center justify-center text-slate-300">
                                                <User size={32} />
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-1.5 px-2 py-0.5 bg-amber-500/10 text-amber-600 rounded-full text-[9px] font-black uppercase tracking-widest border border-amber-500/20">
                                        <Star size={10} className="fill-amber-500" />
                                        {Number(doc.rating || 0).toFixed(1)}
                                    </div>
                                </div>

                                <div className="flex-1 flex flex-col justify-center gap-2">
                                    <div className="space-y-1">
                                        <div className="flex items-center gap-1.5">
                                            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                            <span className="text-[8px] font-black text-emerald-600 uppercase tracking-widest">Live Now</span>
                                        </div>
                                        <h3 className="text-lg md:text-xl font-black text-slate-900 tracking-tighter leading-none group-hover:text-[#38b6ff] transition-colors truncate font-outfit">
                                            Dr. {doc.name.replace(/^(Dr\.|Dr)\s*/i, '')}
                                        </h3>
                                        <div className="flex flex-wrap gap-2">
                                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{doc.specialty}</span>
                                            <span className="text-[10px] font-black text-[#38b6ff] uppercase tracking-widest border-l border-slate-200 pl-2">
                                                {doc.numReviews || 0} Reviews
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between pt-2 border-t border-slate-50">
                                        <div className="flex flex-col">
                                            <span className="text-lg font-black text-slate-900">{doc.fees} <span className="text-[8px] uppercase text-slate-400">PKR</span></span>
                                        </div>
                                        <button
                                            onClick={(e) => { e.stopPropagation(); onBookAppointment(doc); }}
                                            className="h-9 px-5 bg-[#38b6ff] text-white rounded-xl font-black uppercase text-[8px] tracking-widest hover:bg-slate-900 transition-all shadow-md active:scale-95 flex items-center gap-2"
                                        >
                                            Book
                                            <ArrowRight size={10} />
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
                            className="bg-white dark:bg-slate-900 px-10 py-5 rounded-full border-2 border-slate-100 dark:border-slate-800 hover:border-[#38b6ff] transition-all shadow-xl font-black uppercase text-xs tracking-widest flex items-center gap-4 group"
                        >
                            View All Specialized Experts
                            <ArrowRight className="group-hover:translate-x-2 transition-transform" />
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default DoctorDiscovery;
