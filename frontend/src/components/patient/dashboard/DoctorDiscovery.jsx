import React, { useState, useEffect } from 'react';
import { Search, MapPin, Sparkles, Star, Shield, Calendar, Navigation, User, ChevronDown, Phone, Activity, ArrowRight } from 'lucide-react';
import { DoctorCardSkeleton } from '../SkeletonLoaders';
import toast from 'react-hot-toast';
import aiHeroImage from "../../../assets/AI_image.png";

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
    setUserCoords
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

    return (
        <div className="space-y-5 md:space-y-10 animate-in fade-in slide-in-from-bottom-8 duration-700">
            {/* UI Redesign: Ultra-Compact Structured AI Widget */}
            <div className="relative mb-12 md:mb-24 flex justify-center px-2 md:px-0">
                {/* Main Hero Card - Compact Structured Widget */}
                <div className="relative overflow-hidden bg-[#0f172a] rounded-[2rem] md:rounded-[2.5rem] p-4 md:p-8 text-white shadow-[0_20px_40px_rgba(0,0,0,0.4)] border border-white/5 w-full max-w-6xl">
                    {/* Background Accents */}
                    <div className="absolute top-0 right-0 w-[200px] h-[200px] md:w-[300px] md:h-[300px] bg-blue-600/10 blur-[60px] md:blur-[90px] rounded-full -translate-y-1/2 translate-x-1/2 pointer-events-none" />

                    <div className="relative z-20 flex flex-col md:flex-row items-center gap-6 md:gap-14">
                        {/* LEFT CONTENT AREA */}
                        <div className="flex-1 flex flex-col items-center md:items-start text-center md:text-left gap-3 md:gap-6">
                            {/* AI Badge - Centered on Mobile */}
                            <div className="inline-flex items-center gap-2 bg-white/5 border border-white/10 px-3 py-1.5 md:px-4 md:py-2 rounded-full backdrop-blur-xl">
                                <div className="relative flex h-1.5 w-1.5">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#38b6ff] opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#38b6ff]"></span>
                                </div>
                                <span className="text-[8px] md:text-[9px] font-black uppercase tracking-[0.2em] text-[#38b6ff]">Smart AI Assistant</span>
                            </div>

                            {/* Headline - Balanced focus */}
                            <div className="space-y-1 md:space-y-2">
                                <h2 className="text-2xl md:text-5xl font-black tracking-tighter leading-tight text-white">
                                    Analyze Your <br className="hidden md:block" />
                                    <span className="text-[#38b6ff]">Symptoms</span>
                                </h2>
                                <p className="text-[10px] md:text-lg text-slate-400 font-bold leading-tight max-w-[240px] md:max-w-md mx-auto md:mx-0">
                                    Get instant specialist recommendations based on how you feel.
                                </p>
                            </div>

                            {/* Command Bar - The main mobile action */}
                            <div className="w-full mt-1 md:mt-4">
                                <div
                                    onClick={onShowAIModal}
                                    className="group relative cursor-pointer flex flex-col md:flex-row items-stretch md:items-center bg-white/5 hover:bg-white/10 border border-white/10 hover:border-[#38b6ff]/40 rounded-2xl md:rounded-full p-1.5 md:p-1 transition-all duration-300 shadow-xl backdrop-blur-2xl overflow-hidden"
                                >
                                    <div className="flex-1 px-4 md:px-8 py-3 md:py-0 border-b border-white/5 md:border-none">
                                        <span className="text-[11px] md:text-base font-bold text-slate-400 group-hover:text-white transition-colors">
                                            How are you feeling?
                                        </span>
                                    </div>

                                    <button className="flex items-center justify-center gap-2 bg-[#38b6ff] hover:bg-white hover:text-[#38b6ff] px-6 md:px-10 py-3.5 md:py-3.5 rounded-xl md:rounded-full text-white font-black uppercase tracking-[0.1em] text-[10px] md:text-xs shadow-lg group-hover:scale-[1.02] active:scale-95 transition-all duration-500">
                                        <Sparkles className="w-3.5 h-3.5 md:w-4 md:h-4" />
                                        Analyze Now
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* RIGHT IMAGE AREA - HIDDEN ON MOBILE FOR BEST UX */}
                        <div className="hidden md:flex flex-shrink-0 relative w-full md:w-auto items-center justify-center">
                            <div className="relative w-72 h-72 animate-in fade-in zoom-in duration-1000">
                                <div className="absolute inset-0 bg-[#38b6ff]/10 blur-[60px] rounded-full" />
                                <img
                                    src={aiHeroImage}
                                    alt="Medical AI Assistant"
                                    className="w-full h-full object-contain relative z-10 drop-shadow-[0_20px_40px_rgba(0,0,0,0.5)] animate-float"
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Custom Float Animation Styles */}
            <style dangerouslySetInnerHTML={{
                __html: `
                    @keyframes float {
                        0%, 100% { transform: translateY(0px); }
                        50% { transform: translateY(-20px); }
                    }
                    .animate-float {
                        animation: float 6s ease-in-out infinite;
                    }
                `
            }} />

            {/* Doctors Grid */}
            <div className="max-w-full grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
                {
                    loading ? (
                        <div className="col-span-full py-20 text-center" >
                            <div className="animate-spin w-12 h-12 border-4 border-blue-200 border-t-blue-500 rounded-full mx-auto mb-4"></div>
                            <p className="text-slate-400 font-bold uppercase tracking-widest">Searching Experts...</p>
                        </div>
                    ) : filtered.length === 0 ? (
                        <div className="col-span-full py-20 text-center bg-white dark:bg-slate-950 rounded-[3rem] border-2 border-dashed border-slate-200 dark:border-slate-800">
                            <p className="text-2xl font-black text-slate-300 uppercase mb-4">No Doctors Found</p>
                            <button
                                onClick={() => { setSearchTerm(''); setSelectedSpecialty('all'); }}
                                className="px-8 py-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-600 dark:text-slate-400 rounded-2xl font-bold transition-all"
                            >
                                Reset Filters
                            </button>
                        </div>
                    ) : (
                        filtered.map((doc) => (
                            <div
                                key={doc.id}
                                className="group relative bg-white dark:bg-slate-950 rounded-[2rem] border border-slate-200 dark:border-slate-800 shadow-lg hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 overflow-hidden flex flex-col h-full cursor-pointer"
                                onClick={() => onViewProfile(doc)}
                            >
                                {/* Top Section - Image/Initial */}
                                <div className="h-[140px] md:h-[180px] bg-[#38b6ff] relative flex items-center justify-center overflow-hidden shrink-0 transition-all duration-300">
                                    {/* Pattern Overlay */}
                                    <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_1px_1px,#fff_1px,transparent_0)] [background-size:20px_20px]" />

                                    {doc.profileImage ? (
                                        <img
                                            src={getProfileImageUrl(doc.profileImage)}
                                            alt={doc.name}
                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                                        />
                                    ) : (
                                        <div className="w-full h-full bg-gradient-to-br from-blue-50 to-indigo-50 flex items-center justify-center">
                                            <User className="w-20 h-20 md:w-24 md:h-24 text-blue-200/80 group-hover:scale-110 transition-transform duration-700" />
                                        </div>
                                    )}

                                    {/* Rating Badge */}
                                    <div className="absolute top-3 left-3 md:top-5 md:left-5 bg-white/95 backdrop-blur-md px-2 md:px-3 py-1 md:py-1.5 rounded-full flex items-center gap-1 md:gap-1.5 shadow-sm">
                                        <Star className="w-3 h-3 md:w-3.5 md:h-3.5 fill-yellow-400 text-yellow-400" />
                                        <span className="font-bold text-slate-800 text-[10px] md:text-xs">{doc.rating > 0 ? doc.rating : '4.9'}</span>
                                    </div>
                                </div>

                                {/* Content Section */}
                                <div className="flex-1 p-4 md:p-6 flex flex-col bg-white dark:bg-slate-950 relative z-10">

                                    {/* Header: Name & Spec */}
                                    <div className="flex justify-between items-start mb-4 md:mb-6">
                                        <div className="space-y-0.5 md:space-y-1">
                                            <h3 className="text-base md:text-lg font-black text-slate-900 dark:text-slate-50 uppercase tracking-tight leading-none group-hover:text-[#38b6ff] transition-colors line-clamp-2">
                                                Dr. {doc.name.replace(/^(Dr\.|Dr)\s*/i, '')}
                                            </h3>
                                            <p className="text-[10px] md:text-xs font-bold text-[#38b6ff] tracking-[0.15em] uppercase pt-1">
                                                {doc.specialty}
                                            </p>
                                        </div>
                                        {/* Verified Icon */}
                                        <div className="text-blue-500">
                                            <Shield className="w-5 h-5 md:w-6 md:h-6 fill-blue-50" />
                                        </div>
                                    </div>

                                    {/* Stats Grid - Clean Professional Look */}
                                    <div className="grid grid-cols-2 gap-2 md:gap-3 mb-4 md:mb-6">
                                        {/* Experience */}
                                        <div className="bg-white dark:bg-slate-900 p-2 md:p-3 rounded-2xl border border-slate-100 dark:border-slate-800 flex flex-col items-center text-center gap-0.5 md:gap-1 shadow-sm">
                                            <p className="text-[8px] md:text-[10px] font-bold text-slate-400 uppercase tracking-wider">Experience</p>
                                            <p className="text-sm md:text-base font-black text-slate-800 dark:text-slate-200">{doc.experience || 5}+ Years</p>
                                        </div>

                                        {/* Fee */}
                                        <div className="bg-white dark:bg-slate-900 p-2 md:p-3 rounded-2xl border border-slate-100 dark:border-slate-800 flex flex-col items-center text-center gap-0.5 md:gap-1 shadow-sm">
                                            <p className="text-[8px] md:text-[10px] font-bold text-slate-400 uppercase tracking-wider">Fee</p>
                                            <p className="text-sm md:text-base font-black text-emerald-600 dark:text-emerald-400">{doc.fees} <span className="text-[8px] md:text-[10px] text-slate-400">PKR</span></p>
                                        </div>
                                    </div>

                                    {/* Location & Contact */}
                                    <div className="space-y-2 mb-4 md:mb-6">
                                        {/* Location */}
                                        <div className="flex items-center gap-2 md:gap-3 p-2 md:p-3 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                                            <MapPin className="w-3.5 h-3.5 md:w-4 md:h-4 text-slate-400 shrink-0" />
                                            <div className="min-w-0">
                                                <p className="text-xs md:text-sm font-bold text-slate-800 dark:text-slate-200 truncate">{doc.city}</p>
                                                <p className="text-[9px] md:text-[10px] font-medium text-slate-500 truncate uppercase">{doc.location}</p>
                                            </div>
                                        </div>

                                        {/* Contact Phone */}
                                        {doc.phone && (
                                            <div className="flex items-center gap-2 md:gap-3 p-2 md:p-3 bg-emerald-50 dark:bg-emerald-950/20 rounded-2xl border border-emerald-100 dark:border-emerald-900/10">
                                                <Phone className="w-3.5 h-3.5 md:w-4 md:h-4 text-emerald-500 shrink-0" />
                                                <div className="min-w-0">
                                                    <p className="text-xs md:text-sm font-black text-emerald-600 dark:text-emerald-400 truncate">{doc.phone}</p>
                                                    <p className="text-[8px] md:text-[9px] font-bold text-emerald-500/70 truncate uppercase">Direct Contact</p>
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {/* Availability Status - Enhances Interaction */}
                                    <div className="flex items-center justify-between mb-4 md:mb-6 px-1">
                                        <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                                            <div className="relative flex h-2 w-2">
                                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                                            </div>
                                            <span className="text-[10px] md:text-xs font-bold uppercase tracking-wider">Available Today</span>
                                        </div>
                                        <span className="text-[10px] md:text-xs font-medium text-slate-400">Next: 4:00 PM</span>
                                    </div>

                                    {/* Footer Actions */}
                                    <div className="mt-auto flex gap-2 md:gap-3">
                                        <button
                                            className="flex-1 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 py-3 md:py-3.5 rounded-xl font-bold uppercase tracking-widest text-[10px] md:text-[11px] shadow-lg hover:bg-[#38b6ff] dark:hover:bg-[#38b6ff] hover:text-white transition-all flex items-center justify-center gap-2"
                                            onClick={(e) => { e.stopPropagation(); onBookAppointment(doc); }}
                                        >
                                            <Calendar className="w-3.5 h-3.5 md:w-4 md:h-4" />
                                            Book Session
                                        </button>

                                        <button
                                            className="w-10 md:w-12 bg-slate-50 dark:bg-slate-800 text-slate-400 rounded-xl flex items-center justify-center hover:bg-white hover:text-[#38b6ff] hover:shadow-md border border-slate-100 dark:border-slate-700 transition-all"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                const lat = doc.coordinates?.coordinates?.[1] || doc.coordinates?.[1];
                                                const lng = doc.coordinates?.coordinates?.[0] || doc.coordinates?.[0];
                                                if (lat && lng) {
                                                    window.open(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`, '_blank');
                                                } else {
                                                    const query = encodeURIComponent(`${doc.location || 'Clinic'}, ${doc.city}`);
                                                    window.open(`https://www.google.com/maps/search/?api=1&query=${query}`, '_blank');
                                                }
                                            }}
                                        >
                                            <Navigation className="w-3.5 h-3.5 md:w-4 md:h-4" />
                                        </button>
                                    </div>

                                </div>
                            </div>
                        ))
                    )}
            </div >
        </div >
    );
};

export default DoctorDiscovery;
