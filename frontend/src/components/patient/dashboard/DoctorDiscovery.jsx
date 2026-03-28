import React, { useState } from 'react';
import { Search, MapPin, Sparkles, Star, Shield, Calendar, Navigation, User, ChevronDown, Phone } from 'lucide-react';
import { DoctorCardSkeleton } from '../SkeletonLoaders';
import toast from 'react-hot-toast';

const DoctorDiscovery = ({
    doctors,
    loading,
    onBookAppointment,
    onShowAIModal,
    onViewProfile
}) => {
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedSpecialty, setSelectedSpecialty] = useState("all");
    const [showNearbyOnly, setShowNearbyOnly] = useState(false);
    const [userCoords, setUserCoords] = useState(null);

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
            {/* UI Redesign: Premium AI Assistant Hero */}
            <div className="relative mb-32 md:mb-32">
                {/* Main Hero Card */}
                <div className="relative overflow-hidden bg-gradient-to-br from-[#0f172a] via-[#1e293b] to-[#0f172a] rounded-[2rem] md:rounded-[3rem] p-6 md:p-10 text-white shadow-[0_20px_50px_rgba(0,0,0,0.3)] border border-white/5">
                    {/* Decorative Background Effects */}
                    <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-blue-600/20 blur-[120px] rounded-full -translate-y-1/2 translate-x-1/2 pointer-events-none" />
                    <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-indigo-600/20 blur-[100px] rounded-full translate-y-1/2 -translate-x-1/2 pointer-events-none" />

                    {/* Mesh Pattern Overlay */}
                    <div className="absolute inset-0 opacity-[0.03] pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')]" />

                    <div className="relative z-20 flex flex-col items-center md:items-start text-center md:text-left gap-4 md:gap-6 pb-4 md:pb-0">
                        {/* Status Badge */}
                        <div className="inline-flex items-center gap-3 bg-white/5 border border-white/10 px-5 py-2.5 rounded-full backdrop-blur-xl shadow-inner">
                            <div className="relative flex h-2.5 w-2.5">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#38b6ff] opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#38b6ff] shadow-[0_0_10px_#38b6ff]"></span>
                            </div>
                            <span className="text-[10px] md:text-xs font-black uppercase tracking-[0.25em] text-[#38b6ff]">Smart AI Assistant Active</span>
                        </div>

                        {/* High-Impact Headline */}
                        {/* Ultra-Compact Headline */}
                        <div className="max-w-4xl space-y-2 md:space-y-3">
                            <h2 className="text-2xl md:text-4xl font-black tracking-tighter leading-[0.95] md:leading-[1]">
                                Not sure which <span className="text-[#38b6ff]" style={{ textShadow: '0 0 20px rgba(56,182,255,0.5)' }}>Doctor</span> to visit?
                            </h2>
                            <p className="text-xs md:text-lg text-slate-400 font-medium leading-relaxed max-w-2xl mx-auto md:mx-0">
                                Tell us how you are feeling. Our AI will find the right specialist instantly.
                            </p>
                        </div>

                        {/* AI Input Area */}
                        <div className="w-full max-w-4xl pt-4">
                            <div
                                onClick={onShowAIModal}
                                className="group relative cursor-pointer bg-slate-900/60 hover:bg-slate-900/80 border border-white/10 hover:border-[#38b6ff]/50 rounded-[2rem] md:rounded-[3.5rem] p-3 md:p-5 transition-all duration-500 shadow-2xl backdrop-blur-md"
                            >
                                <div className="flex flex-col md:flex-row items-center gap-6">
                                    <div className="flex-1 px-4 md:px-10 text-center md:text-left py-4 md:py-0">
                                        <span className="text-xl md:text-2xl font-bold text-slate-500 group-hover:text-slate-200 transition-colors block md:inline mb-1">
                                            How are you feeling right now?
                                        </span>
                                        <span className="hidden md:block text-xs text-slate-600 font-bold uppercase tracking-[0.3em] mt-2 group-hover:text-[#38b6ff]/60 transition-colors">
                                            Instant expert recommendations
                                        </span>
                                    </div>

                                    <button className="w-full md:w-auto flex items-center justify-center gap-3 bg-[#38b6ff] hover:bg-[#2a9bdb] px-8 md:px-10 py-3 md:py-4 rounded-xl md:rounded-[1.5rem] text-white font-black uppercase tracking-[0.1em] text-sm md:text-base shadow-[0_10px_30px_rgba(56,182,255,0.3)] group-hover:scale-105 active:scale-95 transition-all">
                                        <Sparkles className="w-5 h-5 md:w-6 md:h-6" />
                                        Analyze Now
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* The Floating Search Bridge - Further Downside Alignment */}
                <div className="absolute left-1/2 -translate-x-1/2 -bottom-24 md:-bottom-20 w-[92%] md:w-[85%] z-30">
                    <div className="bg-white dark:bg-[#1e293b] p-3 md:p-5 rounded-[1.5rem] md:rounded-[2rem] shadow-[0_30px_60px_rgba(0,0,0,0.15)] border border-slate-100 dark:border-white/5 flex flex-col md:flex-row items-center gap-4">
                        {/* Manual Search */}
                        <div className="flex-1 relative w-full">
                            <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-6 h-6 text-slate-300 dark:text-slate-500" />
                            <input
                                type="text"
                                placeholder="Search Doctor by name/specialty manually..."
                                className="w-full pl-16 pr-6 py-3 md:py-4 bg-slate-50 dark:bg-slate-900/50 rounded-xl md:rounded-2xl text-sm md:text-base font-bold text-slate-800 dark:text-slate-200 outline-none border border-transparent focus:border-[#38b6ff]/40 transition-all shadow-inner"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>

                        <div className="flex items-center gap-4 w-full md:w-auto">
                            <div className="relative flex-1 md:w-64">
                                <select
                                    className="w-full pl-6 pr-12 py-3 md:py-4 bg-slate-50 dark:bg-slate-900/50 rounded-xl md:rounded-2xl text-[10px] md:text-xs font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 outline-none border border-transparent focus:border-[#38b6ff]/40 cursor-pointer appearance-none shadow-inner hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors"
                                    value={selectedSpecialty}
                                    onChange={(e) => setSelectedSpecialty(e.target.value)}
                                >
                                    {currentSpecialties.map(s => <option key={s} value={s === 'All Specialties' ? 'all' : s.toLowerCase()}>{s}</option>)}
                                </select>
                                <ChevronDown className="absolute right-5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                            </div>

                            <button
                                onClick={() => {
                                    if (showNearbyOnly) {
                                        setShowNearbyOnly(false);
                                    } else {
                                        if (!navigator.geolocation) {
                                            toast.error("Geolocation is not supported");
                                            return;
                                        }
                                        const loadingId = toast.loading("Locating...");
                                        navigator.geolocation.getCurrentPosition(
                                            (position) => {
                                                setUserCoords({
                                                    lat: position.coords.latitude,
                                                    lng: position.coords.longitude
                                                });
                                                setShowNearbyOnly(true);
                                                toast.dismiss(loadingId);
                                                toast.success("Nearby Experts Found");
                                            },
                                            () => {
                                                toast.dismiss(loadingId);
                                                toast.error("Location denied");
                                            },
                                            { enableHighAccuracy: true }
                                        );
                                    }
                                }}
                                className={`flex items-center gap-3 px-6 md:px-8 py-3 md:py-4 rounded-xl md:rounded-2xl transition-all shadow-lg active:scale-95 group whitespace-nowrap ${showNearbyOnly ? 'bg-[#38b6ff] text-white shadow-[#38b6ff]/40' : 'bg-blue-50/50 dark:bg-[#38b6ff]/10 text-[#38b6ff] border border-blue-100/50 dark:border-[#38b6ff]/20 hover:bg-blue-100/50 dark:hover:bg-[#38b6ff]/20'}
                                `}
                            >
                                {showNearbyOnly ? (
                                    <div className="relative flex h-2.5 w-2.5">
                                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
                                        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-white"></span>
                                    </div>
                                ) : (
                                    <div className="relative">
                                        <div className="absolute inset-0 bg-[#38b6ff] blur-md opacity-0 group-hover:opacity-40 transition-opacity rounded-full" />
                                        <Navigation className="relative w-5 h-5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                                    </div>
                                )}
                                <span className="font-black uppercase tracking-widest text-[10px] md:text-xs">
                                    {showNearbyOnly ? 'Nearby Active' : 'Doctors Near Me'}
                                </span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Doctors Grid */}
            <div className="max-w-full grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
                {loading ? (
                    <div className="col-span-full py-20 text-center">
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
            </div>
        </div>
    );
};

export default DoctorDiscovery;
