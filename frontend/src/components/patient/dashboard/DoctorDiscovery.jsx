import React, { useState } from 'react';
import { Search, MapPin, Sparkles, Star, Shield, Calendar, Navigation, User } from 'lucide-react';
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

    const filtered = doctors.filter(d => {
        const s = searchTerm.toLowerCase();
        const textMatch = (d.name.toLowerCase().includes(s) || d.specialty.toLowerCase().includes(s));
        const specialtyMatch = (selectedSpecialty === 'all' || d.specialty.toLowerCase() === selectedSpecialty.toLowerCase());

        let locationMatch = true;
        if (showNearbyOnly && userCoords) {
            const docLat = d.coordinates?.coordinates?.[1] || d.coordinates?.[1] || d.lat;
            const docLng = d.coordinates?.coordinates?.[0] || d.coordinates?.[0] || d.lng;

            if (docLat && docLng) {
                const R = 6371; // Radius of the earth in km
                const dLat = (docLat - userCoords.lat) * Math.PI / 180;
                const dLon = (docLng - userCoords.lng) * Math.PI / 180;
                const a =
                    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                    Math.cos(userCoords.lat * Math.PI / 180) * Math.cos(docLat * Math.PI / 180) *
                    Math.sin(dLon / 2) * Math.sin(dLon / 2);
                const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
                const dist = R * c;
                locationMatch = dist <= 10; // 10km radius
            } else {
                locationMatch = false;
            }
        }

        return textMatch && specialtyMatch && locationMatch;
    });

    return (
        <div className="space-y-8 md:space-y-12 animate-in fade-in slide-in-from-bottom-8 duration-700">
            {/* Simple Search Header */}
            <div className="text-center space-y-3 mb-2">
                <h2 className="text-2xl md:text-5xl font-black text-slate-900 dark:text-slate-100 tracking-tighter">Find Your <span className="text-[#38b6ff] dark:text-[#5cc4ff]">Doctor</span></h2>
                <p className="text-base md:text-xl text-slate-500 dark:text-slate-400 font-medium">Search by name or specialist below.</p>

                <button
                    onClick={onShowAIModal}
                    className="mt-4 md:mt-8 px-6 md:px-12 py-3 md:py-6 bg-gradient-to-br from-[#38b6ff] via-[#38b6ff] to-[#0f172a] text-white rounded-2xl md:rounded-[2.5rem] font-black uppercase tracking-widest text-[9px] md:text-[11px] shadow-lg md:shadow-[0_20px_50px_-15px_rgba(56,182,255,0.4)] hover:shadow-xl transform hover:-translate-y-1 active:translate-y-0 transition-all duration-500 flex items-center justify-center gap-3 md:gap-6 mx-auto group relative overflow-hidden"
                >
                    {/* Glossy Overlay */}
                    <div className="absolute inset-0 bg-gradient-to-tr from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>

                    <div className="relative z-10 flex items-center gap-3 md:gap-5">
                        <div className="w-8 h-8 md:w-12 md:h-12 rounded-xl md:rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center group-hover:scale-110 group-hover:rotate-[15deg] transition-all duration-500 border border-white/20 shadow-inner">
                            <Sparkles className="w-4 h-4 md:w-6 md:h-6 text-white animate-pulse" />
                        </div>
                        <div className="text-left">
                            <span className="block leading-none mb-0.5 md:mb-1">Describe Symptoms</span>
                            <span className="block text-[6px] md:text-[8px] text-white/60 tracking-[0.2em] md:tracking-[0.3em] font-bold">AI SMART DIAGNOSTIC</span>
                        </div>
                    </div>
                </button>
            </div>
            <div className="w-full bg-white dark:bg-slate-950 rounded-3xl md:rounded-[3rem] p-6 md:p-8 lg:p-10 shadow-xl border border-slate-100 dark:border-slate-800">
                <div className="flex flex-col xl:flex-row items-stretch xl:items-center gap-6">
                    {/* Search Input - Grows */}
                    <div className="flex-[2] relative">
                        <Search className="absolute left-6 md:left-8 top-1/2 -translate-y-1/2 w-6 h-6 md:w-7 md:h-7 text-slate-400 dark:text-slate-500" />
                        <input
                            type="text"
                            placeholder="Search doctor..."
                            className="w-full pl-16 md:pl-20 pr-6 md:pr-8 py-5 md:py-6 bg-slate-50 dark:bg-slate-800 rounded-3xl md:rounded-[2.5rem] text-lg md:text-xl font-bold text-slate-800 dark:text-slate-200 focus:outline-none transition-all"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>

                    {/* Filters Group */}
                    <div className="flex flex-col md:flex-row gap-4 flex-1">
                        <div className="flex-1">
                            <select
                                className="w-full h-full px-8 md:px-10 py-5 md:py-6 bg-slate-50 dark:bg-slate-800 rounded-3xl md:rounded-[2.5rem] text-lg md:text-xl font-bold text-slate-600 dark:text-slate-300 focus:outline-none cursor-pointer appearance-none"
                                value={selectedSpecialty}
                                onChange={(e) => setSelectedSpecialty(e.target.value)}
                            >
                                {currentSpecialties.map(s => <option key={s} value={s === 'All Specialties' ? 'all' : s.toLowerCase()}>{s}</option>)}
                            </select>
                        </div>

                        {/* Nearby Toggle */}
                        <button
                            onClick={() => {
                                if (showNearbyOnly) {
                                    setShowNearbyOnly(false);
                                    toast.success("Nearby filter cleared");
                                } else {
                                    if (!navigator.geolocation) {
                                        toast.error("Geolocation is not supported by your browser");
                                        return;
                                    }
                                    const loadingToast = toast.loading("Locating nearby experts...");
                                    navigator.geolocation.getCurrentPosition(
                                        (position) => {
                                            setUserCoords({
                                                lat: position.coords.latitude,
                                                lng: position.coords.longitude
                                            });
                                            setShowNearbyOnly(true);
                                            toast.dismiss(loadingToast);
                                            toast.success("Found experts within 10km");
                                        },
                                        (error) => {
                                            console.error(error);
                                            toast.dismiss(loadingToast);
                                            toast.error("Location access denied. Please enable permissions.");
                                        },
                                        { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
                                    );
                                }
                            }}
                            className={`flex items-center justify-center gap-3 px-8 py-4 rounded-3xl md:rounded-[2.5rem] font-black uppercase tracking-widest text-[10px] md:text-sm transition-all shadow-md active:scale-95 whitespace-nowrap ${showNearbyOnly ? 'bg-emerald-500 text-white shadow-emerald-500/30' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                                }`}
                        >
                            <MapPin className="w-5 h-5" />
                            {showNearbyOnly ? "Nearby Active" : "Find Nearby"}
                        </button>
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
                            className="group relative bg-white dark:bg-slate-950 rounded-[2rem] border border-slate-200 dark:border-slate-800 shadow-lg hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 overflow-hidden flex flex-col h-full"
                        >
                            {/* Top Section - Image/Initial */}
                            <div className="h-[150px] md:h-[220px] bg-[#38b6ff] relative flex items-center justify-center overflow-hidden shrink-0 transition-all duration-300">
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
                            <div className="flex-1 p-4 md:p-6 flex flex-col bg-white dark:bg-slate-950 relative z-10" onClick={() => onViewProfile(doc)}>

                                {/* Header: Name & Spec */}
                                <div className="flex justify-between items-start mb-4 md:mb-6">
                                    <div className="space-y-0.5 md:space-y-1">
                                        <h3 className="text-lg md:text-2xl font-black text-slate-900 dark:text-slate-50 uppercase tracking-tight leading-none group-hover:text-[#38b6ff] transition-colors line-clamp-2">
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

                                {/* Location */}
                                <div className="flex items-center gap-2 md:gap-3 p-2 md:p-3 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border border-slate-100 dark:border-slate-800 mb-4 md:mb-6">
                                    <MapPin className="w-3.5 h-3.5 md:w-4 md:h-4 text-slate-400 shrink-0" />
                                    <div className="min-w-0">
                                        <p className="text-xs md:text-sm font-bold text-slate-800 dark:text-slate-200 truncate">{doc.city}</p>
                                        <p className="text-[9px] md:text-[10px] font-medium text-slate-500 truncate uppercase">{doc.location}</p>
                                    </div>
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
        </div >
    );
};

export default DoctorDiscovery;
