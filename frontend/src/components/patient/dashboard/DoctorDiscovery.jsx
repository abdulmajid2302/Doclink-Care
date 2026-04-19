import React, { useState, useEffect } from 'react';
import {
    Search, MapPin, Sparkles, Star, ShieldCheck,
    Calendar, Navigation, User, ChevronDown,
    Phone, Activity, ArrowRight, Thermometer,
    Zap, Heart, Brain, Baby, Stethoscope,
    ChevronLeft, ChevronRight, Eye, Droplets,
    Activity as StomachIcon, User as MentalIcon,
    Accessibility as BoneIcon, Smile as ToothIcon,
    Wind as LungIcon, Ear as EarIcon
} from 'lucide-react';
import { DoctorCardSkeleton } from '../SkeletonLoaders';
import toast from 'react-hot-toast';
import aiHeroImage from "../../../assets/AI_image.png";
import doctorConsultImage from "../../../assets/doctor_consult.png";
import medicalJourneyImage from "../../../assets/medical_journey.png";
import carePathwayBg from "../../../assets/care_pathway_bg.png";
import carePathwayPortrait from "../../../assets/care_pathway_portrait.png";

// Custom generated images
import feverImg from "../../../assets/diseases/fever.png";
import eyesImg from "../../../assets/diseases/eyes.png";
import childCareImg from "../../../assets/diseases/child_care.png";
import skinImg from "../../../assets/diseases/skin.png";
import stomachImg from "../../../assets/diseases/stomach.png";
import heartImg from "../../../assets/diseases/heart.png";
import migraineImg from "../../../assets/diseases/migraine.png";
import bonesImg from "../../../assets/diseases/bones.png";
import mentalImg from "../../../assets/diseases/mental.png";
import headacheImg from "../../../assets/diseases/headache.png";
import dentalImg from "../../../assets/diseases/dental.png";
import lungsImg from "../../../assets/diseases/lungs.png";
import musclesImg from "../../../assets/diseases/muscles.png";
import earImg from "../../../assets/diseases/ear.png";
import kidneysImg from "../../../assets/diseases/kidneys.png";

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
    onDiseaseClick = null
}) => {
    const formattedApiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, "");

    const commonDiseases = [
        { name: "Fever", icon: <Thermometer className="w-4 h-4" />, searchTerm: "Fever", color: "bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400", image: feverImg },
        { name: "Heart", icon: <Heart className="w-4 h-4" />, searchTerm: "Heart", color: "bg-rose-100 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400", image: heartImg },
        { name: "Migraine", icon: <Zap className="w-4 h-4" />, searchTerm: "Migraine", color: "bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400", image: migraineImg },
        { name: "Eyes", icon: <Eye className="w-4 h-4" />, searchTerm: "Eye", color: "bg-indigo-100 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400", image: eyesImg },
        { name: "Child Care", icon: <Baby className="w-4 h-4" />, searchTerm: "Pediatric", color: "bg-sky-100 text-sky-600 dark:bg-sky-900/30 dark:text-sky-400", image: childCareImg },
        { name: "Skin", icon: <Droplets className="w-4 h-4" />, searchTerm: "Skin", color: "bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400", image: skinImg },
        { name: "Stomach", icon: <StomachIcon className="w-4 h-4" />, searchTerm: "Stomach", color: "bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400", image: stomachImg },
        { name: "Bones", icon: <BoneIcon className="w-4 h-4" />, searchTerm: "Bone", color: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400", image: bonesImg },
        { name: "Mental", icon: <MentalIcon className="w-4 h-4" />, searchTerm: "Mental", color: "bg-violet-100 text-violet-600 dark:bg-violet-900/30 dark:text-violet-400", image: mentalImg },
        { name: "Headache", icon: <Brain className="w-4 h-4" />, searchTerm: "Headache", color: "bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400", image: headacheImg },
        { name: "Dental", icon: <ToothIcon className="w-4 h-4" />, searchTerm: "Dentist", color: "bg-teal-100 text-teal-600 dark:bg-teal-900/30 dark:text-teal-400", image: dentalImg },
        { name: "Lungs", icon: <LungIcon className="w-4 h-4" />, searchTerm: "Pulmonologist", color: "bg-cyan-100 text-cyan-600 dark:bg-cyan-900/30 dark:text-cyan-400", image: lungsImg },
        { name: "Muscles", icon: <Activity className="w-4 h-4" />, searchTerm: "Orthopedic", color: "bg-fuchsia-100 text-fuchsia-600 dark:bg-fuchsia-900/30 dark:text-fuchsia-400", image: musclesImg },
        { name: "Ear & Throat", icon: <EarIcon className="w-4 h-4" />, searchTerm: "ENT", color: "bg-lime-100 text-lime-600 dark:bg-lime-900/30 dark:text-lime-400", image: earImg },
        { name: "Kidneys", icon: <Droplets className="w-4 h-4" />, searchTerm: "Urologist", color: "bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400", image: kidneysImg },
    ];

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

    return (
        <div className="space-y-4 md:space-y-8">
            {/* UI Redesign: Ultra-Compact Structured AI Widget */}
            {!hideHero && (
                <div className="relative mb-8 md:mb-12 flex justify-center px-2 md:px-0">
                    {/* Main Hero Card - Compact Structured Widget */}
                    <div className="relative overflow-hidden bg-[#0f172a] rounded-[2rem] md:rounded-[2.5rem] p-3 md:p-6 text-white shadow-[0_20px_40px_rgba(0,0,0,0.4)] border border-white/5 w-full max-w-4xl">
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
                                    <h2 className="text-2xl md:text-3xl font-black tracking-tighter leading-tight text-white mb-2">
                                        Analyze Your <br className="hidden md:block" />
                                        <span className="text-[#38b6ff]">Health</span>
                                    </h2>
                                    <p className="text-[10px] md:text-base text-slate-400 font-bold leading-tight max-w-[240px] md:max-w-md mx-auto md:mx-0">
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
            )}
            {/* 1. QUICK DISCOVERY AREA (SYMPTOMS CAROUSEL - Removed) */}


            {/* 2. ACTION GRID (SIDE-BY-SIDE MODULAR CARDS) */}
            {(showInstantDoctorCard || showCareJourneyCard) && (
                <div className="max-w-7xl mx-auto px-4 mb-16 md:mb-24">
                    <div className="flex items-center gap-4 mb-10 overflow-hidden">
                        <h3 className="text-xl font-black text-slate-800 dark:text-white uppercase tracking-tighter shrink-0">Priority Care Channels</h3>
                        <div className="h-px w-full bg-gradient-to-r from-slate-200 via-slate-100 to-transparent dark:from-slate-800 dark:via-slate-900" />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12">

                        {/* 1. CLINICAL CONSULTATION CARD WITH DOCTOR IMAGE */}
                        {showInstantDoctorCard && (
                            <div
                                onClick={onInstantDoctorClick}
                                className="group relative overflow-hidden bg-[#38b6ff] dark:bg-blue-600 rounded-[2.5rem] p-8 text-white cursor-pointer shadow-lg shadow-blue-500/20 transition-all duration-300 hover:shadow-xl hover:-translate-y-1 h-full flex flex-col justify-center border-0"
                            >
                                {/* Background glow */}
                                <div className="absolute top-0 right-0 w-64 h-64 bg-white/20 blur-[60px] rounded-full -translate-y-1/2 translate-x-1/2 pointer-events-none" />

                                {/* Professional Doctor Image */}
                                <div className="absolute right-0 bottom-0 h-full w-[55%] pointer-events-none flex justify-end items-end overflow-hidden">
                                    {/* Gradient fade overlay so image blends into the blue card background */}
                                    <div className="absolute inset-0 bg-gradient-to-r from-[#38b6ff] via-transparent to-transparent z-10" />
                                    <img
                                        src={doctorConsultImage}
                                        alt="Doctor Professional"
                                        className="h-full w-full object-cover object-top group-hover:scale-105 transition-transform duration-700"
                                    />
                                </div>

                                {/* Content Overlay */}
                                <div className="relative z-10 w-[65%] md:w-2/3 flex flex-col justify-center h-full">
                                    <div className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center shadow-inner mb-4 transition-transform group-hover:scale-110 duration-300">
                                        <Phone className="w-6 h-6 text-white" />
                                    </div>
                                    <div className="space-y-2">
                                        <h3 className="text-2xl md:text-3xl font-black text-white tracking-tight leading-none drop-shadow-md">Instant Consult</h3>
                                        <p className="text-[10px] md:text-[11px] font-bold text-white/90 uppercase tracking-widest leading-relaxed drop-shadow-sm">Connect with a specialist now</p>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* 2. MEDICAL CARE PATHWAY - Clean Professional Horizontal Design */}
                        {showCareJourneyCard && (
                            <div className="group relative overflow-hidden bg-white dark:bg-slate-900 rounded-[2.5rem] border border-slate-200 dark:border-slate-800 p-8 shadow-sm h-full flex flex-col justify-center transition-all duration-300 hover:shadow-lg">

                                {/* Doctor image — beautifully faded into the right side */}
                                <div className="absolute right-0 top-0 h-full w-[45%] md:w-[40%] pointer-events-none overflow-hidden">
                                    <div className="absolute inset-0 bg-gradient-to-r from-white via-white/80 to-transparent dark:from-slate-900 z-10" />
                                    <img
                                        src={carePathwayPortrait}
                                        alt="Healthcare Professional"
                                        className="h-full w-full object-cover object-top opacity-90 transition-transform duration-700 group-hover:scale-105"
                                    />
                                </div>

                                <div className="relative z-10 w-full md:pr-[25%] space-y-6">
                                    <div className="flex items-center gap-3">
                                        <ShieldCheck className="w-5 h-5 text-emerald-500" />
                                        <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest">Medical Care Pathway</h4>
                                    </div>

                                    <div className="grid grid-cols-4 gap-2 relative">
                                        {[
                                            { icon: Activity, step: "Step 01", label: "Describe" },
                                            { icon: User, step: "Step 02", label: "Analyze" },
                                            { icon: Search, step: "Step 03", label: "Connect" },
                                            { icon: Calendar, step: "Step 04", label: "Confirm" }
                                        ].map((item, idx) => (
                                            <div key={idx} className="relative flex flex-col items-center gap-3 group/step">
                                                {/* Connecting Line */}
                                                {idx < 3 && (
                                                    <div className="hidden md:block absolute top-[22px] left-[65%] w-[70%] h-[1px] bg-slate-100 dark:bg-slate-700/50" />
                                                )}

                                                {/* Icon Circle */}
                                                <div className="relative w-11 h-11 md:w-12 md:h-12 rounded-full bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 shadow-sm flex items-center justify-center text-[#38b6ff] z-10 transition-all duration-300 group-hover/step:-translate-y-1 group-hover/step:shadow-md group-hover/step:bg-[#38b6ff] group-hover/step:border-[#38b6ff] group-hover/step:text-white">
                                                    <item.icon className="w-5 h-5" />
                                                </div>

                                                {/* Text block */}
                                                <div className="text-center space-y-1">
                                                    <p className="text-[8px] md:text-[9px] font-black text-[#38b6ff] uppercase tracking-widest">{item.step}</p>
                                                    <p className="text-[10px] md:text-xs font-black text-slate-800 dark:text-white uppercase tracking-tight relative z-20 px-1">{item.label}</p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}

                    </div>
                </div>
            )}


            {/* DYNAMIC RESULTS HEADER */}
            {searchTerm && (
                <div className="max-w-7xl mx-auto px-6 mb-12">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 p-8 md:p-12 bg-gradient-to-br from-[#38b6ff] to-blue-600 rounded-[3rem] text-white overflow-hidden relative shadow-2xl">
                        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 blur-[80px] rounded-full translate-x-1/2 -translate-y-1/2" />
                        <div className="relative z-10 space-y-2">
                            <h3 className="text-3xl md:text-5xl font-black uppercase tracking-tighter leading-none">
                                {searchTerm} Specialists
                            </h3>
                            <p className="text-[11px] md:text-xs font-bold text-white/80 uppercase tracking-[0.3em]">
                                Verified top-tier experts matching your condition
                            </p>
                        </div>
                        <div className="relative z-10">
                            <div className="bg-white/20 backdrop-blur-xl border border-white/30 px-6 py-4 rounded-2xl flex items-center gap-4">
                                <Activity className="w-6 h-6 animate-pulse" />
                                <span className="text-xl font-black tracking-tight">{filtered.length} Experts Found</span>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <style dangerouslySetInnerHTML={{
                __html: `
                    .no-scrollbar::-webkit-scrollbar { display: none; }
                    .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
                    .scroll-snap-align-start { scroll-snap-align: start; }
                    @keyframes float {
                        0%, 100% { transform: translateY(0px); }
                        50% { transform: translateY(-20px); }
                    }
                    .animate-float {
                        animation: float 6s ease-in-out infinite;
                    }
                `
            }} />

            {/* 3. DOCTORS GRID SECTION */}
            <div className="max-w-7xl mx-auto px-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
                    {
                        loading ? (
                            <>
                                {Array(limitCount || 6).fill(0).map((_, i) => (
                                    <DoctorCardSkeleton key={i} />
                                ))}
                            </>
                        ) : filtered.length === 0 ? (
                            <div className="col-span-full py-12 text-center bg-white dark:bg-slate-950 rounded-[3rem] border-2 border-dashed border-slate-200 dark:border-slate-800">
                                <p className="text-2xl font-black text-slate-300 uppercase mb-4">No Doctors Found</p>
                                <button
                                    onClick={() => { setSearchTerm(''); setSelectedSpecialty('all'); }}
                                    className="px-8 py-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-600 dark:text-slate-400 rounded-2xl font-bold transition-all"
                                >
                                    Reset Filters
                                </button>
                            </div>
                        ) : (
                            <>
                                {(limitCount ? filtered.slice(0, limitCount) : filtered).map((doc) => (
                                    <div
                                        key={doc.id}
                                        className="group relative bg-white dark:bg-slate-900 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 shadow-[0_15px_45px_rgba(0,0,0,0.03)] hover:shadow-[0_25px_60px_rgba(56,182,255,0.15)] transition-all duration-500 overflow-hidden flex flex-col h-full cursor-pointer"
                                        onClick={() => onViewProfile(doc)}
                                    >
                                        {/* Elite Header: Integrated Portrait & Verified Status */}
                                        <div className="relative p-6 pb-0 flex items-center gap-5">
                                            <div className="relative shrink-0">
                                                <div className="w-20 h-20 md:w-24 md:h-24 rounded-full overflow-hidden border-4 border-white dark:border-slate-800 shadow-xl group-hover:scale-105 transition-transform duration-500">
                                                    {doc.profileImage ? (
                                                        <img
                                                            src={getProfileImageUrl(doc.profileImage)}
                                                            alt={doc.name}
                                                            className="w-full h-full object-cover"
                                                        />
                                                    ) : (
                                                        <div className="w-full h-full bg-gradient-to-br from-blue-50 to-indigo-50 flex items-center justify-center text-[#38b6ff]">
                                                            <User size={40} />
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="absolute -bottom-1 -right-1 w-8 h-8 bg-white dark:bg-slate-900 rounded-full flex items-center justify-center shadow-lg border-2 border-slate-50 dark:border-slate-800 text-blue-500">
                                                    <ShieldCheck size={16} className="fill-blue-500/10" />
                                                </div>
                                            </div>

                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2 mb-1">
                                                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                                    <span className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">Available</span>
                                                </div>
                                                <h3 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white tracking-tighter leading-none group-hover:text-[#38b6ff] transition-colors truncate">
                                                    Dr. {doc.name.replace(/^(Dr\.|Dr)\s*/i, '')}
                                                </h3>
                                                <p className="text-[10px] font-bold text-[#38b6ff] uppercase tracking-[0.2em] mt-2">
                                                    {doc.specialty}
                                                </p>
                                            </div>
                                        </div>

                                        {/* Discovery Pods: Experience & Fee */}
                                        <div className="p-6 grid grid-cols-2 gap-4">
                                            <div className="bg-slate-50 dark:bg-slate-800/80 p-4 rounded-3xl border border-slate-100 dark:border-slate-700/50 flex flex-col items-center text-center group-hover:bg-white dark:group-hover:bg-slate-800 transition-colors shadow-sm">
                                                <Star className="w-5 h-5 text-yellow-400 fill-yellow-400 mb-2" />
                                                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Rating</p>
                                                <p className="text-sm font-black text-slate-900 dark:text-white">{doc.rating || '4.9'}</p>
                                            </div>
                                            <div className="bg-slate-50 dark:bg-slate-800/80 p-4 rounded-3xl border border-slate-100 dark:border-slate-700/50 flex flex-col items-center text-center group-hover:bg-white dark:group-hover:bg-slate-800 transition-colors shadow-sm">
                                                <Activity className="w-5 h-5 text-[#38b6ff] mb-2" />
                                                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Practice</p>
                                                <p className="text-sm font-black text-slate-900 dark:text-white">{doc.experience || 5}Y+</p>
                                            </div>
                                        </div>

                                        {/* Clinical Details Strip */}
                                        <div className="px-6 pb-6 space-y-3">
                                            {doc.phone && (
                                                <div className="flex items-center gap-3 p-3 bg-emerald-50 dark:bg-emerald-950/20 rounded-2xl border border-emerald-100 dark:border-emerald-800/10 mb-1">
                                                    <div className="w-8 h-8 rounded-xl bg-emerald-500 text-white flex items-center justify-center">
                                                        <Phone size={14} />
                                                    </div>
                                                    <div>
                                                        <p className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">{doc.phone}</p>
                                                        <p className="text-[8px] font-bold text-emerald-500/60 uppercase">Direct Booking Contact</p>
                                                    </div>
                                                </div>
                                            )}

                                            <div className="flex items-center justify-between p-3 bg-slate-900 dark:bg-slate-800 text-white rounded-2xl shadow-lg shadow-slate-900/10">
                                                <div className="flex items-center gap-3 min-w-0">
                                                    <div className="p-2 bg-white/10 rounded-xl">
                                                        <MapPin size={14} />
                                                    </div>
                                                    <div className="truncate">
                                                        <p className="text-xs font-black uppercase tracking-tight truncate">{doc.city}</p>
                                                        <p className="text-[9px] opacity-60 truncate uppercase tracking-widest">{doc.location || 'Consultant'}</p>
                                                    </div>
                                                </div>
                                                <p className="text-xs font-black text-emerald-400 whitespace-nowrap ml-4">{doc.fees} PKR</p>
                                            </div>

                                            {/* Action Control Hub */}
                                            <div className="flex gap-2 pt-2">
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); onBookAppointment(doc); }}
                                                    className="flex-[2] h-12 bg-[#38b6ff] text-white rounded-2xl font-black uppercase tracking-[0.2em] text-[10px] flex items-center justify-center gap-3 hover:bg-slate-900 dark:hover:bg-white dark:hover:text-slate-900 transition-all duration-300 shadow-lg shadow-[#38b6ff]/20"
                                                >
                                                    Book Profile
                                                </button>
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        const lat = doc.coordinates?.coordinates?.[1] || doc.coordinates?.[1];
                                                        const lng = doc.coordinates?.coordinates?.[0] || doc.coordinates?.[0];
                                                        const url = (lat && lng)
                                                            ? `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`
                                                            : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${doc.location || 'Clinic'}, ${doc.city}`)}`;
                                                        window.open(url, '_blank');
                                                    }}
                                                    className="flex-1 h-12 bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-2xl border border-slate-200 dark:border-slate-700 flex items-center justify-center gap-2 hover:bg-white dark:hover:bg-slate-700 hover:text-[#38b6ff] hover:border-[#38b6ff]/50 transition-all duration-300"
                                                >
                                                    <Navigation size={14} />
                                                    <span className="text-[9px] font-black uppercase tracking-widest">Map</span>
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                                {/* SHOW MORE BUTTON */}
                                {limitCount && filtered.length > limitCount && (
                                    <div className="col-span-full flex justify-center py-10">
                                        <button
                                            onClick={onShowMoreDoctors}
                                            className="group relative flex items-center gap-4 bg-white dark:bg-slate-950 px-10 py-5 rounded-[2rem] border-2 border-slate-100 dark:border-slate-800 hover:border-[#38b6ff] transition-all duration-500 shadow-xl"
                                        >
                                            <div className="flex flex-col items-center">
                                                <span className="text-[10px] font-black text-[#38b6ff] uppercase tracking-[0.3em] mb-1">Discovery Hub</span>
                                                <span className="text-lg font-black text-slate-900 dark:text-white uppercase tracking-tighter">Explore All Specialists</span>
                                            </div>
                                            <div className="w-12 h-12 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-2xl flex items-center justify-center group-hover:scale-110 group-hover:bg-[#38b6ff] group-hover:text-white transition-all duration-500">
                                                <ArrowRight size={20} />
                                            </div>
                                        </button>
                                    </div>
                                )}
                            </>
                        )
                    }
                </div>
            </div>
        </div>
    );
};

export default DoctorDiscovery;
