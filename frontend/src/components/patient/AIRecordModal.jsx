import React, { useState, useEffect, useRef } from 'react';
import {
    X, Mic, Loader2, User, Calendar, MapPin, Activity,
    ShieldCheck, ClipboardList, Info, Trash2, ArrowRight,
    Navigation, Globe, AlertCircle, ImagePlus, Camera, Eye, XCircle, Clock
} from 'lucide-react';
import api from '../../utils/api';
import toast from 'react-hot-toast';

const TypingMessage = ({ message }) => {
    const [displayedText, setDisplayedText] = useState('');

    useEffect(() => {
        if (!message) return;
        let i = 0;
        const timer = setInterval(() => {
            setDisplayedText(message.slice(0, i));
            i++;
            if (i > message.length) clearInterval(timer);
        }, 15);
        return () => clearInterval(timer);
    }, [message]);

    return <span>{displayedText || ''}</span>;
};

// Convert a File to base64 string
const fileToBase64 = (file) =>
    new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result.split(',')[1]); // strip the data:image/... prefix
        reader.onerror = reject;
    });

const AIRecordModal = ({ isOpen, onClose, onBookDoctor }) => {
    const [isRecording, setIsRecording] = useState(false);
    const [description, setDescription] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [recommendations, setRecommendations] = useState(null);

    // Image upload state
    const [uploadedImage, setUploadedImage] = useState(null);   // { file, preview, base64, mimeType }
    const [imagePreviewOpen, setImagePreviewOpen] = useState(false);
    const fileInputRef = useRef(null);

    // Location state
    const [userCity, setUserCity] = useState(null);
    const [locationStatus, setLocationStatus] = useState('idle'); // idle | detecting | found | denied
    const [activeFilter, setActiveFilter] = useState('nearby'); // 'nearby' | 'all'
    const [isSwitchingFilter, setIsSwitchingFilter] = useState(false);
    const [showLocationModal, setShowLocationModal] = useState(false);
    const [recentLocations, setRecentLocations] = useState([]);
    const [hasConfirmedLocation, setHasConfirmedLocation] = useState(false);

    const recognitionRef = useRef(null);

    // Initial load: recent locations and detect
    useEffect(() => {
        if (isOpen) {
            const saved = localStorage.getItem('recent_locations');
            if (saved) {
                try { setRecentLocations(JSON.parse(saved)); } catch (e) { setRecentLocations([]); }
            }
            if (!hasConfirmedLocation && locationStatus === 'idle') {
                detectLocation();
            }
        }
    }, [isOpen]);

    // Show modal once location is found
    useEffect(() => {
        if (isOpen && locationStatus === 'found' && !hasConfirmedLocation) {
            setShowLocationModal(true);
        }
    }, [locationStatus, isOpen, hasConfirmedLocation]);

    const detectLocation = () => {
        if (!navigator.geolocation) {
            setLocationStatus('denied');
            setShowLocationModal(true); // Still show modal to allow picking recent/manual
            return;
        }
        setLocationStatus('detecting');
        navigator.geolocation.getCurrentPosition(
            async (pos) => {
                try {
                    const { latitude, longitude } = pos.coords;
                    const geoRes = await fetch(
                        `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json&addressdetails=1`
                    );
                    const geoData = await geoRes.json();
                    const city =
                        geoData?.address?.city ||
                        geoData?.address?.town ||
                        geoData?.address?.village ||
                        geoData?.address?.county ||
                        null;
                    if (city) {
                        setUserCity(city);
                        setLocationStatus('found');
                    } else {
                        setLocationStatus('denied');
                        setShowLocationModal(true);
                    }
                } catch {
                    setLocationStatus('denied');
                    setShowLocationModal(true);
                }
            },
            () => {
                setLocationStatus('denied');
                setActiveFilter('all');
                setShowLocationModal(true);
            },
            { timeout: 8000, maximumAge: 300000 }
        );
    };

    const confirmLocation = (city) => {
        setUserCity(city);
        setHasConfirmedLocation(true);
        setShowLocationModal(false);
        setActiveFilter('nearby');

        // Save to recent
        const updated = [city, ...recentLocations.filter(c => c !== city)].slice(0, 3);
        setRecentLocations(updated);
        localStorage.setItem('recent_locations', JSON.stringify(updated));
        toast.success(`Location set to ${city}`);
    };

    // Speech recognition setup
    useEffect(() => {
        if (typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition)) {
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            recognitionRef.current = new SpeechRecognition();
            recognitionRef.current.continuous = true;
            recognitionRef.current.interimResults = true;
            recognitionRef.current.lang = 'en-US';

            recognitionRef.current.onresult = (event) => {
                let finalTranscript = '';
                for (let i = event.resultIndex; i < event.results.length; ++i) {
                    if (event.results[i].isFinal) {
                        finalTranscript += event.results[i][0].transcript;
                    }
                }
                if (finalTranscript) {
                    setDescription(prev => prev + ' ' + finalTranscript);
                }
            };
            recognitionRef.current.onend = () => setIsRecording(false);
            recognitionRef.current.onerror = () => {
                setIsRecording(false);
                toast.error('Voice capture failed. Please check microphone permissions.');
            };
        }
    }, []);

    const toggleRecording = () => {
        if (isRecording) {
            recognitionRef.current?.stop();
        } else {
            if (!recognitionRef.current) {
                toast.error('Voice input is not supported by your browser.');
                return;
            }
            setIsRecording(true);
            recognitionRef.current.start();
        }
    };

    // Handle image selection
    const handleImageSelect = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
        if (!allowedTypes.includes(file.type)) {
            toast.error('Please upload a JPG, PNG, WebP, or GIF image.');
            return;
        }
        if (file.size > 5 * 1024 * 1024) {
            toast.error('Image must be smaller than 5MB.');
            return;
        }

        try {
            const base64 = await fileToBase64(file);
            const preview = URL.createObjectURL(file);
            setUploadedImage({ file, preview, base64, mimeType: file.type });
        } catch {
            toast.error('Failed to process image. Please try again.');
        }
        // Reset input so the same file can be re-selected
        e.target.value = '';
    };

    const removeImage = () => {
        if (uploadedImage?.preview) URL.revokeObjectURL(uploadedImage.preview);
        setUploadedImage(null);
    };

    const canSubmit = description.trim() || uploadedImage;

    const handleFindDoctor = async (filterOverride) => {
        if (!canSubmit) {
            toast.error('Please describe your symptoms or upload a photo.');
            return;
        }

        const filter = filterOverride || activeFilter;
        setIsLoading(true);

        try {
            const payload = {
                description: description.trim() || '',
                filterType: filter,
                userCity: filter === 'nearby' ? userCity : null,
                // Send image data if present
                imageBase64: uploadedImage?.base64 || null,
                imageMimeType: uploadedImage?.mimeType || null,
            };

            const res = await api('/api/patient/ai-recommend', {
                method: 'POST',
                body: JSON.stringify(payload)
            });

            if (res.success) {
                setRecommendations({ ...res.data, activeFilter: filter });
                setActiveFilter(filter);
            } else {
                toast.error(res.message || 'Symptom analysis failed.');
            }
        } catch {
            toast.error('Network error. Please try again.');
        } finally {
            setIsLoading(false);
            setIsSwitchingFilter(false);
        }
    };

    const handleSwitchFilter = async (newFilter) => {
        if (newFilter === activeFilter || isSwitchingFilter) return;
        setActiveFilter(newFilter);
        setIsSwitchingFilter(true);
        await handleFindDoctor(newFilter);
    };

    if (!isOpen) return null;

    const canFilterNearby = locationStatus === 'found' && userCity;

    return (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center overflow-hidden">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
                onClick={onClose}
            />

            {/* Full-screen image preview overlay */}
            {imagePreviewOpen && uploadedImage && (
                <div
                    className="absolute inset-0 z-[200] bg-black/90 flex items-center justify-center p-6"
                    onClick={() => setImagePreviewOpen(false)}
                >
                    <button
                        className="absolute top-5 right-5 text-white/70 hover:text-white"
                        onClick={() => setImagePreviewOpen(false)}
                    >
                        <X className="w-7 h-7" />
                    </button>
                    <img
                        src={uploadedImage.preview}
                        alt="Symptom"
                        className="max-w-full max-h-full rounded-2xl object-contain shadow-2xl"
                        onClick={e => e.stopPropagation()}
                    />
                </div>
            )}

            {/* ── High-End Location Confirmation Overlay ── */}
            {showLocationModal && (
                <div className="absolute inset-0 z-[250] flex items-center justify-center p-6 bg-slate-950/60 backdrop-blur-xl animate-in fade-in duration-500">
                    <div className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-[3rem] shadow-[0_32px_128px_-12px_rgba(0,0,0,0.4)] border border-white/20 dark:border-slate-800/50 p-8 flex flex-col items-center animate-in zoom-in-95 slide-in-from-bottom-10 duration-700 relative overflow-hidden">

                        {/* Decorative Background Elements */}
                        <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-b from-[#38b6ff]/5 to-transparent pointer-events-none" />
                        <div className="absolute -top-24 -right-24 w-48 h-48 bg-blue-500/10 blur-[80px] rounded-full" />

                        {/* ── Premium Icon Section ── */}
                        <div className="relative mb-8 group">
                            <div className="absolute inset-0 bg-blue-400/30 blur-3xl rounded-full scale-150 animate-pulse" />
                            <div className="relative w-24 h-24 rounded-[2.5rem] bg-slate-900 dark:bg-white flex items-center justify-center shadow-2xl transition-transform duration-500 group-hover:scale-105 group-hover:rotate-3">
                                <MapPin className="w-10 h-10 text-[#38b6ff] animate-[bounce_2s_infinite]" />
                                {/* Orbiting ring effect */}
                                <div className="absolute inset-0 border-2 border-[#38b6ff]/30 rounded-[2.5rem] scale-110 animate-[spin_10s_linear_infinite]" />
                                <div className="absolute inset-0 border border-[#38b6ff]/10 rounded-[2.5rem] scale-125 animate-[spin_15s_linear_infinite_reverse]" />
                            </div>
                        </div>

                        {/* ── Header ── */}
                        <div className="text-center mb-10 relative">
                            <h3 className="text-2xl font-black text-slate-900 dark:text-white uppercase tracking-tight mb-3">
                                <span className="text-[#38b6ff]">Confirm</span> Your City
                            </h3>
                            <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 leading-relaxed max-w-[240px] mx-auto uppercase tracking-wider">
                                We've detected your location to find the <span className="text-slate-900 dark:text-white">perfect specialist</span> nearby.
                            </p>
                        </div>

                        {/* ── Primary Detected Location ── */}
                        <div className="w-full mb-10">
                            <button
                                onClick={() => userCity && confirmLocation(userCity)}
                                disabled={locationStatus !== 'found'}
                                className={`w-full group relative p-6 rounded-[2rem] border-2 transition-all duration-500 flex items-center gap-5
                                    ${locationStatus === 'found'
                                        ? 'border-[#38b6ff]/20 bg-gradient-to-br from-blue-50/50 to-white dark:from-blue-900/10 dark:to-slate-900 hover:border-[#38b6ff] hover:shadow-[0_20px_40px_-12px_rgba(56,182,255,0.2)] active:scale-95'
                                        : 'border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 cursor-not-allowed opacity-60'
                                    }`}
                            >
                                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 shadow-lg transition-colors duration-500
                                    ${locationStatus === 'found' ? 'bg-[#38b6ff] text-white shadow-blue-400/30' : 'bg-slate-200 dark:bg-slate-800 text-slate-400'}`}>
                                    {locationStatus === 'detecting' ? <Loader2 className="w-7 h-7 animate-spin" /> : <Navigation className="w-7 h-7" />}
                                </div>
                                <div className="text-left flex-1 min-w-0">
                                    <p className="text-[10px] font-black text-[#38b6ff] uppercase tracking-widest mb-1">Detected City</p>
                                    <p className="text-xl font-black text-slate-900 dark:text-white truncate tracking-tight uppercase">
                                        {locationStatus === 'found' ? userCity : locationStatus === 'detecting' ? 'Locating...' : 'City Not Found'}
                                    </p>
                                </div>
                                {locationStatus === 'found' && (
                                    <div className="w-10 h-10 rounded-full bg-white dark:bg-slate-800 border border-blue-100 dark:border-blue-900/30 flex items-center justify-center shadow-sm group-hover:bg-[#38b6ff] group-hover:text-white transition-all">
                                        <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-0.5" />
                                    </div>
                                )}
                            </button>
                        </div>

                        {/* ── Recent Selections ── */}
                        {recentLocations.length > 0 && (
                            <div className="w-full mb-10">
                                <div className="flex items-center gap-3 mb-5 px-2">
                                    <span className="h-[1px] flex-1 bg-slate-100 dark:bg-slate-800" />
                                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.25em]">Recent History</p>
                                    <span className="h-[1px] flex-1 bg-slate-100 dark:bg-slate-800" />
                                </div>
                                <div className="grid gap-3">
                                    {recentLocations.map((city, idx) => (
                                        <button
                                            key={idx}
                                            onClick={() => confirmLocation(city)}
                                            className="w-full flex items-center justify-between p-4 rounded-2xl bg-slate-50/50 dark:bg-slate-800/40 border border-transparent hover:border-slate-200 dark:hover:border-slate-700 hover:bg-white dark:hover:bg-slate-800 transition-all active:scale-98 group/item"
                                        >
                                            <div className="flex items-center gap-4">
                                                <div className="w-8 h-8 rounded-xl bg-white dark:bg-slate-700 flex items-center justify-center shadow-sm group-hover/item:text-[#38b6ff] transition-colors">
                                                    <Clock className="w-4 h-4" />
                                                </div>
                                                <span className="text-sm font-black text-slate-700 dark:text-slate-300 uppercase tracking-tight">{city}</span>
                                            </div>
                                            <ArrowRight className="w-4 h-4 text-slate-300 group-hover/item:text-[#38b6ff] transition-transform group-hover/item:translate-x-0.5" />
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* ── Footer Actions ── */}
                        <div className="w-full flex flex-col gap-4">
                            <button
                                onClick={() => { setHasConfirmedLocation(true); setShowLocationModal(false); setActiveFilter('all'); }}
                                className="w-full py-5 rounded-2xl border-2 border-slate-100 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-black uppercase text-[10px] tracking-[0.2em] hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white hover:border-slate-200 transition-all active:scale-[0.98]"
                            >
                                Browse All Doctors
                            </button>
                            <p className="text-[9px] text-slate-400 font-bold text-center italic">
                                Your location is used only to improve search accuracy.
                            </p>
                        </div>
                    </div>
                </div>
            )}

            <div className="relative bg-white dark:bg-slate-950 w-full max-w-2xl h-[95vh] sm:h-auto sm:max-h-[90vh] rounded-t-[2.5rem] sm:rounded-[2.5rem] shadow-2xl border-t sm:border border-slate-200 dark:border-slate-800 flex flex-col transition-all duration-300 animate-in slide-in-from-bottom-full sm:zoom-in-95 overflow-hidden">

                {/* Mobile drag indicator */}
                <div className="w-12 h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full mx-auto my-3 sm:hidden" />

                {/* ── Header ── */}
                <div className="px-6 py-4 sm:px-8 sm:py-5 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-white dark:bg-slate-950 sticky top-0 z-20">
                    <div className="flex items-center gap-3 sm:gap-4">
                        <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-[#38b6ff] text-white flex items-center justify-center shadow-lg shadow-blue-400/20 shrink-0">
                            <ShieldCheck className="w-5 h-5 sm:w-6 sm:h-6" />
                        </div>
                        <div className="min-w-0">
                            <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white leading-tight truncate tracking-tight">
                                Medical Assistant AI
                            </h2>
                            <div className="flex items-center gap-2">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                {locationStatus === 'detecting' ? (
                                    <p className="text-[10px] font-bold text-amber-500 uppercase tracking-[0.15em] flex items-center gap-1">
                                        <Loader2 className="w-2.5 h-2.5 animate-spin" /> Detecting Location...
                                    </p>
                                ) : locationStatus === 'found' ? (
                                    <button
                                        onClick={() => setShowLocationModal(true)}
                                        className="text-[10px] font-bold text-emerald-500 uppercase tracking-[0.15em] flex items-center gap-1.5 hover:text-[#38b6ff] transition-colors group/loc"
                                    >
                                        <Navigation className="w-2.5 h-2.5 group-hover/loc:animate-bounce" /> {userCity}
                                    </button>
                                ) : (
                                    <button
                                        onClick={() => setShowLocationModal(true)}
                                        className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] hover:text-[#38b6ff] transition-colors"
                                    >
                                        Set Location
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 text-slate-400 hover:text-[#38b6ff] hover:bg-blue-50 dark:hover:bg-blue-900/10 rounded-full transition-colors"
                    >
                        <X className="w-5 h-5 sm:w-6 sm:h-6" />
                    </button>
                </div>

                {/* ── Scrollable body ── */}
                <div className="flex-1 overflow-y-auto p-5 sm:p-8 no-scrollbar pb-10 sm:pb-8">
                    {!recommendations ? (
                        <div className="space-y-5 sm:space-y-6">

                            {/* ── Instruction Card ── */}
                            <div className="flex gap-3 p-4 bg-blue-50 dark:bg-blue-950/30 rounded-2xl border border-blue-100 dark:border-blue-900/20">
                                <Info className="w-4 h-4 text-[#38b6ff] shrink-0 mt-0.5" />
                                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed font-semibold">
                                    Describe your symptoms in the text box, <strong>upload a photo</strong> of the affected area, or do both — our AI will analyze and find the right specialist.
                                </p>
                            </div>

                            {/* ── Location Banner ── */}
                            {locationStatus === 'denied' && (
                                <div className="flex items-center gap-3 p-3.5 bg-amber-50 dark:bg-amber-900/10 rounded-2xl border border-amber-100 dark:border-amber-900/20">
                                    <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />
                                    <p className="text-[11px] text-amber-700 dark:text-amber-400 font-bold flex-1">
                                        Location access denied — showing all available doctors.
                                    </p>
                                    <button onClick={detectLocation} className="text-[10px] font-black text-amber-600 uppercase tracking-wider hover:underline shrink-0">
                                        Retry
                                    </button>
                                </div>
                            )}
                            {locationStatus === 'found' && (
                                <div className="flex items-center gap-3 p-3.5 bg-emerald-50 dark:bg-emerald-900/10 rounded-2xl border border-emerald-100 dark:border-emerald-900/20">
                                    <Navigation className="w-4 h-4 text-emerald-500 shrink-0" />
                                    <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-bold flex-1">
                                        Location detected: <span className="font-black">{userCity}</span>. We'll prioritize nearby doctors first.
                                    </p>
                                </div>
                            )}

                            {/* ── Text Input ── */}
                            <div className="relative border-2 border-slate-100 dark:border-slate-800 rounded-3xl overflow-hidden focus-within:border-[#38b6ff] transition-all bg-slate-50 dark:bg-slate-900/50">
                                <textarea
                                    className="w-full min-h-[130px] sm:min-h-[170px] p-5 sm:p-7 bg-transparent text-slate-800 dark:text-slate-100 text-sm sm:text-base font-bold placeholder:text-slate-300 dark:placeholder:text-slate-600 focus:outline-none resize-none leading-relaxed"
                                    placeholder="e.g. I have a rash on my arm, a persistent cough, or blurry vision... (optional if uploading a photo)"
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    readOnly={isRecording}
                                />
                                <div className="px-5 py-3 flex justify-between items-center bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800">
                                    {description ? (
                                        <button onClick={() => setDescription('')} className="p-2 text-slate-300 hover:text-red-500 transition-colors">
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    ) : <div />}
                                    <button
                                        onClick={toggleRecording}
                                        className={`flex items-center gap-2 px-4 py-2 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all ${isRecording
                                            ? 'bg-red-500 text-white shadow-lg shadow-red-500/20'
                                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 active:scale-95'
                                            }`}
                                    >
                                        <Mic className={`w-3.5 h-3.5 ${isRecording ? 'animate-bounce' : ''}`} />
                                        {isRecording ? 'Listening...' : 'Voice Input'}
                                    </button>
                                </div>
                            </div>

                            {/* ── Image Upload Section ── */}
                            <div>
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-2 px-1">
                                    📸 Upload Symptom Photo <span className="normal-case text-slate-300 font-bold tracking-normal">(optional)</span>
                                </p>

                                {!uploadedImage ? (
                                    /* Drop / click zone */
                                    <label
                                        htmlFor="symptom-image-input"
                                        className="group flex flex-col items-center justify-center gap-3 p-6 rounded-3xl border-2 border-dashed border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40 hover:border-[#38b6ff] hover:bg-blue-50/40 dark:hover:bg-blue-900/10 cursor-pointer transition-all duration-300"
                                    >
                                        <div className="w-14 h-14 rounded-2xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform duration-300">
                                            <ImagePlus className="w-7 h-7 text-[#38b6ff]" />
                                        </div>
                                        <div className="text-center">
                                            <p className="text-sm font-black text-slate-700 dark:text-slate-200">
                                                Tap to upload a photo
                                            </p>
                                            <p className="text-[11px] text-slate-400 font-semibold mt-0.5">
                                                Skin rash, wound, eye, X-ray, report… · JPG, PNG, WebP · Max 5MB
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-3 mt-1">
                                            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-800 rounded-xl border border-slate-100 dark:border-slate-700 shadow-sm">
                                                <Camera className="w-3 h-3 text-[#38b6ff]" />
                                                <span className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider">Camera / Gallery</span>
                                            </div>
                                        </div>
                                        <input
                                            id="symptom-image-input"
                                            ref={fileInputRef}
                                            type="file"
                                            accept="image/jpeg,image/jpg,image/png,image/webp,image/gif"
                                            className="hidden"
                                            onChange={handleImageSelect}
                                            capture="environment"
                                        />
                                    </label>
                                ) : (
                                    /* Image preview card */
                                    <div className="relative rounded-3xl overflow-hidden border-2 border-[#38b6ff]/40 bg-slate-50 dark:bg-slate-900/50 shadow-sm">
                                        <div className="flex items-center gap-4 p-4">
                                            {/* Thumbnail */}
                                            <div
                                                className="w-20 h-20 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 shrink-0 cursor-pointer relative group"
                                                onClick={() => setImagePreviewOpen(true)}
                                            >
                                                <img
                                                    src={uploadedImage.preview}
                                                    alt="Symptom"
                                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                                />
                                                <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-2xl">
                                                    <Eye className="w-5 h-5 text-white" />
                                                </div>
                                            </div>

                                            {/* Info */}
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2 mb-1">
                                                    <span className="text-[9px] font-black text-[#38b6ff] bg-blue-50 dark:bg-blue-900/30 px-2 py-0.5 rounded-lg uppercase tracking-wide">
                                                        ✓ Photo Ready
                                                    </span>
                                                </div>
                                                <p className="text-xs font-black text-slate-700 dark:text-slate-200 truncate">
                                                    {uploadedImage.file.name}
                                                </p>
                                                <p className="text-[10px] text-slate-400 font-semibold mt-0.5">
                                                    {(uploadedImage.file.size / 1024).toFixed(0)} KB · {uploadedImage.mimeType.split('/')[1].toUpperCase()}
                                                </p>
                                                <p className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold mt-1.5">
                                                    AI will visually analyze this image
                                                </p>
                                            </div>

                                            {/* Actions */}
                                            <div className="flex flex-col gap-2 shrink-0">
                                                <button
                                                    onClick={() => setImagePreviewOpen(true)}
                                                    className="p-2 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-[#38b6ff] transition-colors shadow-sm"
                                                    title="Preview"
                                                >
                                                    <Eye className="w-4 h-4" />
                                                </button>
                                                <button
                                                    onClick={removeImage}
                                                    className="p-2 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-red-500 transition-colors shadow-sm"
                                                    title="Remove"
                                                >
                                                    <XCircle className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </div>

                                        {/* Replace photo link */}
                                        <label
                                            htmlFor="symptom-image-input-replace"
                                            className="block w-full text-center py-2.5 text-[10px] font-black text-[#38b6ff] uppercase tracking-widest border-t border-slate-100 dark:border-slate-800 cursor-pointer hover:bg-blue-50 dark:hover:bg-blue-900/10 transition-colors"
                                        >
                                            Replace Photo
                                            <input
                                                id="symptom-image-input-replace"
                                                type="file"
                                                accept="image/jpeg,image/jpg,image/png,image/webp,image/gif"
                                                className="hidden"
                                                onChange={handleImageSelect}
                                                capture="environment"
                                            />
                                        </label>
                                    </div>
                                )}
                            </div>

                            {/* ── Action Buttons ── */}
                            <div className="grid grid-cols-2 gap-3">
                                {/* Nearby Doctors */}
                                <button
                                    onClick={() => { setActiveFilter('nearby'); handleFindDoctor('nearby'); }}
                                    disabled={isLoading || !canSubmit || !canFilterNearby}
                                    title={!canFilterNearby ? 'Location not available' : ''}
                                    className={`relative py-4 sm:py-5 rounded-2xl font-black uppercase tracking-[0.15em] text-[9px] sm:text-[10px] shadow-lg active:scale-[0.98] transition-all flex flex-col items-center justify-center gap-1.5 overflow-hidden
                                        ${canFilterNearby && canSubmit && !isLoading
                                            ? 'bg-[#38b6ff] text-white shadow-blue-400/20 hover:brightness-105'
                                            : 'bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed shadow-none'
                                        }`}
                                >
                                    {isLoading && activeFilter === 'nearby'
                                        ? <Loader2 className="w-5 h-5 animate-spin" />
                                        : <Navigation className="w-5 h-5" />}
                                    <span>Nearby Doctors</span>
                                    {canFilterNearby
                                        ? <span className="text-[8px] font-bold opacity-80 truncate max-w-full px-2 text-blue-100">{userCity}</span>
                                        : locationStatus === 'detecting'
                                            ? <span className="text-[8px] opacity-60 flex items-center gap-1"><Loader2 className="w-2 h-2 animate-spin" />Finding you...</span>
                                            : <span className="text-[8px] font-bold opacity-60">Location needed</span>}
                                </button>

                                {/* All Doctors */}
                                <button
                                    onClick={() => { setActiveFilter('all'); handleFindDoctor('all'); }}
                                    disabled={isLoading || !canSubmit}
                                    className={`py-4 sm:py-5 rounded-2xl font-black uppercase tracking-[0.15em] text-[9px] sm:text-[10px] shadow-lg active:scale-[0.98] transition-all flex flex-col items-center justify-center gap-1.5
                                        ${canSubmit && !isLoading
                                            ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:brightness-110 shadow-slate-900/10'
                                            : 'bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed shadow-none'
                                        }`}
                                >
                                    {isLoading && activeFilter === 'all'
                                        ? <Loader2 className="w-5 h-5 animate-spin" />
                                        : <Globe className="w-5 h-5" />}
                                    <span>All Doctors</span>
                                    <span className="text-[8px] font-bold opacity-60">Pakistan-wide</span>
                                </button>
                            </div>
                        </div>
                    ) : (
                        /* ────────────────── Results View ────────────────── */
                        <div className="space-y-5 animate-in slide-in-from-bottom-5 duration-500">

                            {/* Uploaded image reminder */}
                            {uploadedImage && (
                                <div className="flex items-center gap-3 p-3 bg-blue-50 dark:bg-blue-900/10 rounded-2xl border border-blue-100 dark:border-blue-900/20">
                                    <div
                                        className="w-10 h-10 rounded-xl overflow-hidden cursor-pointer shrink-0"
                                        onClick={() => setImagePreviewOpen(true)}
                                    >
                                        <img src={uploadedImage.preview} alt="Symptom" className="w-full h-full object-cover" />
                                    </div>
                                    <p className="text-[11px] text-[#38b6ff] font-black flex-1">
                                        AI analyzed your uploaded photo
                                    </p>
                                </div>
                            )}

                            {/* Medical Summary */}
                            <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-blue-50 dark:border-blue-900/20 shadow-sm relative overflow-hidden">
                                <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50 dark:bg-blue-900/10 rounded-full -mr-16 -mt-16 blur-3xl" />
                                <div className="flex items-center gap-2 mb-4 relative z-10">
                                    <div className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center">
                                        <ClipboardList className="w-4 h-4 text-[#38b6ff]" />
                                    </div>
                                    <h4 className="text-[10px] font-black text-[#38b6ff] uppercase tracking-widest">Medical Insights</h4>
                                </div>
                                <div className="text-slate-800 dark:text-slate-100 text-sm sm:text-base font-bold leading-relaxed relative z-10">
                                    <TypingMessage message={recommendations.message} />
                                </div>
                            </div>

                            {/* Filter Toggle */}
                            <div className="flex items-center gap-2 p-1.5 bg-slate-100 dark:bg-slate-900 rounded-2xl">
                                <button
                                    onClick={() => handleSwitchFilter('nearby')}
                                    disabled={!canFilterNearby || isSwitchingFilter}
                                    className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-black uppercase tracking-widest text-[9px] sm:text-[10px] transition-all ${activeFilter === 'nearby'
                                        ? 'bg-[#38b6ff] text-white shadow-md shadow-blue-400/20'
                                        : canFilterNearby
                                            ? 'text-slate-500 hover:bg-white dark:hover:bg-slate-800'
                                            : 'text-slate-300 cursor-not-allowed'
                                        }`}
                                >
                                    {isSwitchingFilter && activeFilter === 'nearby'
                                        ? <Loader2 className="w-3 h-3 animate-spin" />
                                        : <Navigation className="w-3 h-3" />}
                                    {canFilterNearby ? `Near ${userCity}` : 'Nearby (No Location)'}
                                </button>
                                <button
                                    onClick={() => handleSwitchFilter('all')}
                                    disabled={isSwitchingFilter}
                                    className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-black uppercase tracking-widest text-[9px] sm:text-[10px] transition-all ${activeFilter === 'all'
                                        ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-md'
                                        : 'text-slate-500 hover:bg-white dark:hover:bg-slate-800'
                                        }`}
                                >
                                    {isSwitchingFilter && activeFilter === 'all'
                                        ? <Loader2 className="w-3 h-3 animate-spin" />
                                        : <Globe className="w-3 h-3" />}
                                    All Doctors
                                </button>
                            </div>

                            {/* Results header */}
                            <div className="flex items-center justify-between px-1">
                                <h5 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">
                                    {activeFilter === 'nearby' && userCity
                                        ? `Top Matches · ${userCity}`
                                        : 'Top Matches · All Pakistan'}
                                </h5>
                                <button
                                    onClick={() => setRecommendations(null)}
                                    className="text-[10px] font-black text-[#38b6ff] uppercase tracking-widest hover:underline"
                                >
                                    Edit Details
                                </button>
                            </div>

                            {/* Doctor Cards */}
                            <div className="grid gap-4">
                                {recommendations.recommendedDoctors.map((doc) => (
                                    <div
                                        key={doc.id || doc._id}
                                        className="group bg-slate-50 dark:bg-slate-900/50 p-5 rounded-[2rem] border border-slate-100 dark:border-slate-800/80 hover:border-blue-200 dark:hover:border-blue-900 transition-all duration-300"
                                    >
                                        <div className="flex flex-col sm:flex-row gap-5">
                                            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden bg-white dark:bg-slate-800 shrink-0 border border-slate-200 dark:border-slate-700 shadow-sm">
                                                {doc.profileImage ? (
                                                    <img
                                                        src={doc.profileImage.startsWith('http') ? doc.profileImage : `${(import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, "")}/${doc.profileImage.replace(/\\/g, '/').replace(/^\//, '')}`}
                                                        alt={doc.name}
                                                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                                                    />
                                                ) : (
                                                    <div className="w-full h-full bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-slate-800 dark:to-slate-900 flex items-center justify-center">
                                                        <User className="w-8 h-8 sm:w-10 sm:h-10 text-blue-400/60 group-hover:scale-110 transition-transform duration-500" />
                                                    </div>
                                                )}
                                            </div>

                                            <div className="flex-1 min-w-0 flex flex-col">
                                                <div className="flex justify-between items-start mb-2">
                                                    <div className="min-w-0">
                                                        <h6 className="text-base sm:text-xl font-black text-slate-900 dark:text-white truncate tracking-tight">Dr. {doc.name}</h6>
                                                        <div className="flex flex-wrap items-center gap-2 mt-1">
                                                            <span className="text-[9px] sm:text-[10px] font-black text-[#38b6ff] bg-blue-50 dark:bg-blue-900/30 px-2 py-0.5 rounded-lg uppercase">{doc.specialization}</span>
                                                            <span className="text-[9px] sm:text-[10px] text-slate-400 font-bold uppercase">• {doc.experience} Yrs</span>
                                                        </div>
                                                        {(doc.displayCity || doc.clinics?.[0]?.city || doc.city) && (
                                                            <div className="flex items-center gap-1 mt-1.5">
                                                                <MapPin className="w-2.5 h-2.5 text-slate-400" />
                                                                <span className="text-[9px] text-slate-400 font-bold">
                                                                    {doc.displayCity || doc.clinics?.[0]?.city || doc.city}
                                                                </span>
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div className="text-right shrink-0 ml-2">
                                                        <p className="text-[8px] font-black text-slate-300 uppercase">Consult Fee</p>
                                                        <p className="text-xs sm:text-sm font-black text-emerald-600 dark:text-emerald-400">
                                                            PKR {doc.displayFee || doc.clinics?.[0]?.consultationFee || doc.consultationFee}
                                                        </p>
                                                    </div>
                                                </div>

                                                <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-bold italic border-l-2 border-[#38b6ff]/30 pl-3 mb-5">
                                                    "{doc.reason}"
                                                </p>

                                                <button
                                                    onClick={() => onBookDoctor(doc)}
                                                    className="w-full py-3 bg-[#38b6ff] text-white rounded-2xl font-black uppercase tracking-[0.15em] text-[9px] sm:text-[10px] active:scale-[0.97] transition-all shadow-lg shadow-blue-400/10 flex items-center justify-center gap-2 group/btn"
                                                >
                                                    <Calendar className="w-3.5 h-3.5 group-hover/btn:scale-110 transition-transform" />
                                                    Book Appointment
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Empty state */}
                            {recommendations.recommendedDoctors.length === 0 && (
                                <div className="text-center py-12 bg-white dark:bg-slate-900 rounded-[2.5rem] border-2 border-dashed border-slate-100 dark:border-slate-800">
                                    <Activity className="w-10 h-10 text-slate-200 mx-auto mb-4" />
                                    <h6 className="text-slate-900 dark:text-white font-black uppercase tracking-widest text-sm mb-2">
                                        {activeFilter === 'nearby' && userCity ? `No Specialists in ${userCity}` : 'No Specialists Found'}
                                    </h6>
                                    <p className="text-slate-400 text-xs px-10 font-bold mb-4">
                                        {activeFilter === 'nearby' && canFilterNearby
                                            ? 'No matching doctors found in your city. Try searching across all of Pakistan.'
                                            : 'Please broaden your symptom description or check again later.'}
                                    </p>
                                    <div className="flex gap-2 justify-center">
                                        {activeFilter === 'nearby' && canFilterNearby && (
                                            <button
                                                onClick={() => handleSwitchFilter('all')}
                                                className="px-6 py-3 bg-[#38b6ff] text-white rounded-2xl font-black uppercase text-[10px] tracking-widest hover:brightness-105 transition-all"
                                            >
                                                <Globe className="w-3 h-3 inline mr-1.5" />Show All
                                            </button>
                                        )}
                                        <button
                                            onClick={() => setRecommendations(null)}
                                            className="px-6 py-3 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-2xl font-black uppercase text-[10px] tracking-widest border border-slate-100 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 transition-all"
                                        >
                                            Try Again
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AIRecordModal;