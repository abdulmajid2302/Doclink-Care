import React, { useState, useEffect, useRef } from 'react';
import {
    X, Mic, Loader2, User, Calendar, MapPin, Activity,
    ShieldCheck, ClipboardList, Info, Trash2, ArrowRight,
    Navigation, Globe, AlertCircle, ImagePlus, Camera, Eye, XCircle, Clock, Sparkles, Target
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
    const [chatHistory, setChatHistory] = useState([
        { role: 'ai', content: "Hi! How are you feeling today? Tell me about your symptoms or upload a photo." }
    ]);
    const chatEndRef = useRef(null);

    // Auto-scroll to bottom of chat
    useEffect(() => {
        if (chatEndRef.current) {
            chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [chatHistory, isLoading]);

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
                        `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`
                    );
                    const geoData = await geoRes.json();
                    const city =
                        geoData?.city ||
                        geoData?.locality ||
                        geoData?.principalSubdivision ||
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

    const mediaRecorderRef = useRef(null);
    const audioChunksRef = useRef([]);
    const [isTranscribing, setIsTranscribing] = useState(false);

    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const mediaRecorder = new MediaRecorder(stream);
            mediaRecorderRef.current = mediaRecorder;
            audioChunksRef.current = [];

            mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    audioChunksRef.current.push(event.data);
                }
            };

            mediaRecorder.onstop = async () => {
                const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
                await handleTranscription(audioBlob);
                stream.getTracks().forEach(track => track.stop());
            };

            mediaRecorder.start();
            setIsRecording(true);
        } catch (err) {
            console.error("Error accessing microphone:", err);
            toast.error("Microphone access denied or not available.");
        }
    };

    const stopRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop();
            setIsRecording(false);
        }
    };

    const handleTranscription = async (blob) => {
        setIsTranscribing(true);
        const loadingId = toast.loading("Transcribing your voice...");
        try {
            const formData = new FormData();
            formData.append('audio', blob, 'recording.webm');

            const res = await api('/api/patient/ai/transcribe', {
                method: 'POST',
                body: formData,
            });

            if (res.success && res.text) {
                setDescription(res.text); // Place transcribed text into the input box
                toast.success("Transcription successful", { id: loadingId });
            } else {
                throw new Error(res.message || "Failed to transcribe");
            }
        } catch (error) {
            console.error("Transcription error:", error);
            toast.error("Could not understand the audio. Please try typing.", { id: loadingId });
        } finally {
            setIsTranscribing(false);
        }
    };

    const toggleRecording = () => {
        if (isRecording) {
            stopRecording();
        } else {
            startRecording();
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

    const canSubmit = description.trim() || uploadedImage || chatHistory.length > 1;

    const handleFindDoctor = async (filterOverride) => {
        if (!canSubmit) {
            toast.error('Please describe your symptoms or upload a photo.');
            return;
        }

        const filter = filterOverride || activeFilter;
        setIsLoading(true);
        setActiveFilter(filter);

        let currentDescription = description.trim();
        const newHistory = [...chatHistory];

        // Add the current input to the chat history if it's not empty
        if (currentDescription || uploadedImage) {
            newHistory.push({ role: 'user', content: currentDescription, image: uploadedImage?.preview });
            setChatHistory(newHistory);
            // Clear input
            setDescription('');
        }

        // Build the full context for the AI from the history
        const contextDescription = newHistory.map(m => `${m.role.toUpperCase()}: ${m.content}`).join('\n');

        try {
            const payload = {
                description: currentDescription,
                filterType: (filter === 'nearest' || filter === 'city') ? 'nearby' : 'all',
                userCity: (filter === 'nearest' || filter === 'city') ? userCity : null,
                imageBase64: uploadedImage?.base64 || null,
                imageMimeType: uploadedImage?.mimeType || null,
                history: newHistory,
            };

            const res = await api('/api/patient/ai-recommend', {
                method: 'POST',
                body: JSON.stringify(payload)
            });

            if (res.success) {
                if (res.data.isClarificationNeeded && res.data.followUpQuestion) {
                    // Chat-like flow: push the AI's question to the chat history
                    setChatHistory(prev => [...prev, { role: 'ai', content: res.data.followUpQuestion }]);
                    setUploadedImage(null); // clear uploaded image state so it's not reused
                } else {
                    // Success! Display results
                    setRecommendations({ ...res.data, activeFilter: filter });
                }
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
        setIsSwitchingFilter(true);
        await handleFindDoctor(newFilter);
    };

    if (!isOpen) return null;

    const canFilterNearby = locationStatus === 'found' && userCity;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden p-4">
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

            {/* ── Location Confirmation Banner ── */}
            {showLocationModal && (
                <div className="absolute top-20 left-1/2 -translate-x-1/2 z-[250] w-[92%] animate-in slide-in-from-top-4 duration-500">
                    <div className="bg-slate-900 dark:bg-white p-3 rounded-2xl shadow-2xl border border-white/10 dark:border-slate-200 flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-[#38b6ff] flex items-center justify-center shrink-0">
                            <MapPin className="w-5 h-5 text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-[10px] font-black text-white dark:text-slate-900 uppercase tracking-tight truncate">
                                Detect In: <span className="text-[#38b6ff]">{userCity || '...'}</span>?
                            </p>
                        </div>
                        <div className="flex gap-1.5">
                            <button
                                onClick={() => confirmLocation(userCity)}
                                className="px-3 py-1.5 bg-[#38b6ff] text-white text-[9px] font-black uppercase rounded-lg active:scale-95"
                            >
                                OK
                            </button>
                            <button
                                onClick={() => { setShowLocationModal(false); setHasConfirmedLocation(true); setActiveFilter('all'); }}
                                className="p-1.5 bg-white/10 dark:bg-slate-100 text-white dark:text-slate-500 rounded-lg"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <div className="relative bg-white dark:bg-slate-950 w-full max-w-2xl h-auto max-h-[90vh] rounded-[2rem] sm:rounded-[2.5rem] shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col transition-all duration-300 animate-in zoom-in-95 overflow-hidden">

                {/* ── Header ── */}
                <div className="px-5 py-4 sm:px-8 sm:py-5 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-white dark:bg-slate-950 sticky top-0 z-20">
                    <div className="flex items-center gap-3 sm:gap-4 flex-1 min-w-0">
                        <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-[#38b6ff] text-white flex items-center justify-center shadow-lg shadow-blue-400/20 shrink-0">
                            <ShieldCheck className="w-5 h-5 sm:w-6 sm:h-6" />
                        </div>
                        <div className="min-w-0 flex-1">
                            <h2 className="text-base sm:text-xl font-black text-slate-900 dark:text-white leading-tight truncate tracking-tight uppercase">
                                Assistant AI
                            </h2>
                            <div className="flex items-center gap-2">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                {locationStatus === 'detecting' ? (
                                    <p className="text-[9px] sm:text-[10px] font-bold text-amber-500 uppercase tracking-widest flex items-center gap-1">
                                        <Loader2 className="w-2.5 h-2.5 animate-spin" /> Locating...
                                    </p>
                                ) : locationStatus === 'found' ? (
                                    <button
                                        onClick={() => setShowLocationModal(true)}
                                        className="text-[9px] sm:text-[10px] font-bold text-emerald-500 uppercase tracking-widest flex items-center gap-1.5 hover:text-[#38b6ff] transition-colors group/loc"
                                    >
                                        <Navigation className="w-2.5 h-2.5" /> <span className="truncate max-w-[120px]">{userCity}</span>
                                    </button>
                                ) : (
                                    <button
                                        onClick={() => setShowLocationModal(true)}
                                        className="text-[9px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-widest hover:text-[#38b6ff] transition-colors"
                                    >
                                        Set Location
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 ml-2 text-slate-400 hover:text-red-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all active:scale-90"
                    >
                        <X className="w-5 h-5 sm:w-6 sm:h-6" />
                    </button>
                </div>

                {/* ── Scrollable Body ── */}
                <div className="flex-1 overflow-y-auto p-5 sm:p-8 no-scrollbar pb-10 sm:pb-8">
                    <div className="space-y-8">
                        {/* Chat History History */}
                        <div className="space-y-6">
                            {chatHistory.map((msg, index) => (
                                <div key={index} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2`}>
                                    <div className={`max-w-[85%] rounded-3xl p-4 sm:px-6 sm:py-4 ${msg.role === 'user'
                                        ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-br-sm shadow-none'
                                        : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 shadow-xl border border-slate-100 dark:border-slate-800 rounded-bl-sm'}`}>

                                        {msg.role === 'ai' && (
                                            <div className="flex items-center gap-2 mb-2">
                                                <Sparkles className="w-4 h-4 text-[#38b6ff]" />
                                                <span className="text-[10px] font-black uppercase tracking-widest text-[#38b6ff]">Assistant AI</span>
                                            </div>
                                        )}

                                        {msg.image && (
                                            <img src={msg.image} className="w-48 h-48 object-cover rounded-2xl mb-4 shadow-md border-2 border-white/20" alt="Uploaded symptom" />
                                        )}

                                        <p className="text-sm sm:text-base font-semibold leading-relaxed whitespace-pre-wrap">
                                            {msg.role === 'ai' && index === chatHistory.length - 1 ? (
                                                <TypingMessage message={msg.content} />
                                            ) : (
                                                msg.content
                                            )}
                                        </p>
                                    </div>
                                </div>
                            ))}

                            {isLoading && (
                                <div className="flex justify-start">
                                    <div className="bg-white dark:bg-slate-800 p-4 rounded-[1.5rem] rounded-bl-sm border border-slate-100 dark:border-slate-700 flex items-center gap-3 shadow-lg">
                                        <Loader2 className="w-4 h-4 animate-spin text-[#38b6ff]" />
                                        <span className="text-xs font-black uppercase tracking-widest text-[#38b6ff]">Analyzing Symptoms...</span>
                                    </div>
                                </div>
                            )}
                            <div ref={chatEndRef} />
                        </div>

                        {/* ── Integrated Results ── */}
                        {recommendations && (
                            <div className="animate-in slide-in-from-bottom-8 duration-700 space-y-6 pt-8 border-t border-slate-100 dark:border-slate-800">
                                {/* Medical Analysis Card */}
                                <div className="bg-white dark:bg-slate-900 p-6 rounded-[2.5rem] border border-blue-100 dark:border-blue-900/20 shadow-2xl relative overflow-hidden">
                                    <div className="absolute top-0 right-0 w-48 h-48 bg-blue-50 dark:bg-blue-900/10 rounded-full -mr-24 -mt-24 blur-3xl opacity-50" />

                                    <div className="flex items-center gap-3 mb-6 relative z-10">
                                        <div className="w-10 h-10 rounded-2xl bg-[#38b6ff] text-white flex items-center justify-center shadow-lg shadow-blue-400/20">
                                            <Activity className="w-5 h-5" />
                                        </div>
                                        <div>
                                            <h4 className="text-[12px] font-black text-[#38b6ff] uppercase tracking-widest">Medical Insights</h4>
                                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tight">AI Generated Analysis</p>
                                        </div>
                                    </div>

                                    <div className="space-y-6 relative z-10">
                                        <div className="grid grid-cols-2 gap-4">
                                            {recommendations.riskLevel && (
                                                <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                                                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Risk Status</p>
                                                    <div className="flex items-center gap-2">
                                                        <span className={`w-2.5 h-2.5 rounded-full animate-pulse ${recommendations.riskLevel.toLowerCase() === 'high' ? 'bg-red-500' :
                                                            recommendations.riskLevel.toLowerCase() === 'medium' ? 'bg-amber-500' : 'bg-emerald-500'
                                                            }`} />
                                                        <span className={`text-[13px] font-black uppercase ${recommendations.riskLevel.toLowerCase() === 'high' ? 'text-red-500' :
                                                            recommendations.riskLevel.toLowerCase() === 'medium' ? 'text-amber-500' : 'text-emerald-500'
                                                            }`}>{recommendations.riskLevel}</span>
                                                    </div>
                                                </div>
                                            )}
                                            {recommendations.doctorType && (
                                                <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                                                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Specialist</p>
                                                    <p className="text-[13px] font-black text-[#38b6ff] uppercase truncate">{recommendations.doctorType}</p>
                                                </div>
                                            )}
                                        </div>

                                        {recommendations.possibleConditions && (
                                            <div>
                                                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                                                    <Target className="w-3 h-3" /> Related Potential Factors
                                                </p>
                                                <div className="flex flex-wrap gap-2">
                                                    {recommendations.possibleConditions.map((c, i) => (
                                                        <span key={i} className="px-3 py-1.5 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-[11px] font-black border border-slate-200 dark:border-slate-700 shadow-sm uppercase tracking-tight">
                                                            {c}
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        <div className="bg-emerald-50/50 dark:bg-emerald-900/10 p-4 rounded-2xl border border-emerald-100 dark:border-emerald-900/20">
                                            <p className="text-[9px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest mb-2">AI Recommendation</p>
                                            <p className="text-[12px] font-bold text-emerald-700 dark:text-emerald-300 leading-relaxed italic">
                                                "{recommendations.recommendedAction}"
                                            </p>
                                        </div>

                                        <p className="text-[10px] text-slate-400 text-center italic font-medium px-4">
                                            Notice: {recommendations.disclaimer}
                                        </p>
                                    </div>
                                </div>

                                {/* Filter Switching */}
                                <div className="flex items-center gap-2 p-2 bg-slate-100 dark:bg-slate-900 rounded-3xl">
                                    <button
                                        onClick={() => handleSwitchFilter('nearby')}
                                        disabled={!canFilterNearby || isSwitchingFilter}
                                        className={`flex-1 flex items-center justify-center gap-3 py-3 rounded-2xl font-black uppercase tracking-widest text-[10px] transition-all duration-300 ${activeFilter === 'nearby'
                                            ? 'bg-[#38b6ff] text-white shadow-lg shadow-blue-400/20'
                                            : 'text-slate-500 hover:bg-white dark:hover:bg-slate-800'
                                            }`}
                                    >
                                        {isSwitchingFilter && activeFilter === 'nearby' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Navigation className="w-4 h-4" />}
                                        Near {userCity || 'Me'}
                                    </button>
                                    <button
                                        onClick={() => handleSwitchFilter('all')}
                                        disabled={isSwitchingFilter}
                                        className={`flex-1 flex items-center justify-center gap-3 py-3 rounded-2xl font-black uppercase tracking-widest text-[10px] transition-all duration-300 ${activeFilter === 'all'
                                            ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-lg'
                                            : 'text-slate-500 hover:bg-white dark:hover:bg-slate-800'
                                            }`}
                                    >
                                        {isSwitchingFilter && activeFilter === 'all' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Globe className="w-4 h-4" />}
                                        Whole Pakistan
                                    </button>
                                </div>

                                {/* Doctor List Header */}
                                <div className="flex items-center justify-between px-2">
                                    <h5 className="text-[11px] font-black text-slate-500 uppercase tracking-[0.2em]">
                                        Top Matches from DocLink ({recommendations.recommendedDoctors.length})
                                    </h5>
                                    <button onClick={() => setRecommendations(null)} className="text-[10px] font-black text-[#38b6ff] uppercase hover:underline">
                                        Adjust Symptoms
                                    </button>
                                </div>

                                {/* Doctor Cards */}
                                <div className="space-y-4">
                                    {recommendations.recommendedDoctors.map((doc) => (
                                        <div key={doc.id || doc._id} className="group bg-slate-50 dark:bg-slate-900/40 p-5 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 hover:border-[#38b6ff]/40 transition-all duration-300 shadow-sm hover:shadow-xl">
                                            <div className="flex items-center gap-5 mb-5">
                                                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden bg-white dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 shadow-md">
                                                    {doc.profileImage ? (
                                                        <img src={doc.profileImage.startsWith('http') ? doc.profileImage : `${(import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, "")}/${doc.profileImage.replace(/\\/g, '/').replace(/^\//, '')}`} alt={doc.name} className="w-full h-full object-cover" />
                                                    ) : (
                                                        <div className="w-full h-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                                                            <User className="w-8 h-8 text-slate-300" />
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center gap-2 mb-1">
                                                        <h6 className="text-[16px] sm:text-lg font-black text-slate-900 dark:text-white truncate uppercase tracking-tight">Dr. {doc.name}</h6>
                                                        <ShieldCheck className="w-4 h-4 text-[#38b6ff]" />
                                                    </div>
                                                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                                        <span className="text-[10px] font-black text-[#38b6ff] bg-blue-50 dark:bg-blue-900/30 px-2.5 py-1 rounded-lg uppercase">{doc.specialization}</span>
                                                        <span className="text-[10px] text-slate-400 font-bold uppercase">• {doc.experience} Yrs exp</span>
                                                        {(doc.displayCity || doc.city) && (
                                                            <span className="text-[10px] text-slate-400 font-bold uppercase flex items-center gap-1">
                                                                <MapPin className="w-2.5 h-2.5" /> {doc.displayCity || doc.city}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                                <div className="text-right hidden sm:block">
                                                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Clinic Fee</p>
                                                    <p className="text-lg font-black text-emerald-600 dark:text-emerald-400">Rs.{doc.displayFee || doc.consultationFee}</p>
                                                </div>
                                            </div>
                                            <div className="bg-white/60 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 text-[12px] text-slate-600 dark:text-slate-400 font-bold italic mb-5 leading-relaxed">
                                                "{doc.reason}"
                                            </div>
                                            <button onClick={() => onBookDoctor(doc)} className="w-full py-4 bg-[#38b6ff] text-white rounded-2xl font-black uppercase tracking-widest text-[11px] hover:brightness-105 active:scale-[0.98] transition-all shadow-xl shadow-blue-400/20 flex items-center justify-center gap-3">
                                                <Calendar className="w-4 h-4" /> Book Appointment Now
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* ── Fixed Footer Area ── */}
                <div className="p-5 sm:p-8 pt-6 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-950 sticky bottom-0 z-30">
                    <div className="relative flex items-end gap-3 bg-slate-50 dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 focus-within:border-[#38b6ff] rounded-[1.8rem] p-2.5 transition-all shadow-inner">
                        {!uploadedImage && (
                            <label htmlFor="symptom-image-input" className="p-3.5 text-slate-400 hover:text-[#38b6ff] hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-2xl cursor-pointer transition-all">
                                <ImagePlus className="w-6 h-6" />
                                <input id="symptom-image-input" ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageSelect} />
                            </label>
                        )}

                        {uploadedImage && (
                            <div className="relative group shrink-0 ml-1">
                                <div className="w-12 h-12 rounded-2xl overflow-hidden border-2 border-[#38b6ff] cursor-pointer" onClick={() => setImagePreviewOpen(true)}>
                                    <img src={uploadedImage.preview} alt="Symptom" className="w-full h-full object-cover" />
                                </div>
                                <button onClick={removeImage} className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center shadow-lg hover:scale-110 transition-transform">
                                    <X className="w-3 h-3" />
                                </button>
                            </div>
                        )}

                        <div className="flex-1 w-full">
                            <textarea
                                className="w-full max-h-[140px] min-h-[48px] py-3.5 px-3 bg-transparent text-slate-800 dark:text-slate-100 text-sm sm:text-base font-bold placeholder:text-slate-400 focus:outline-none resize-none leading-relaxed"
                                placeholder={recommendations ? "Ask for more details..." : "Tell me about your symptoms..."}
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                readOnly={isRecording}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' && !e.shiftKey) {
                                        e.preventDefault();
                                        handleFindDoctor();
                                    }
                                }}
                                style={{ height: '48px' }}
                            />
                        </div>

                        <div className="flex gap-2 pr-1">
                            <button onClick={toggleRecording} className={`p-3.5 rounded-2xl transition-all ${isRecording ? 'bg-red-50 text-red-500 animate-pulse' : 'text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800'}`}>
                                {isTranscribing ? <Loader2 className="w-6 h-6 animate-spin" /> : <Mic className="w-6 h-6" />}
                            </button>
                            <button onClick={() => handleFindDoctor()} disabled={!description.trim() && !uploadedImage} className={`p-3.5 rounded-2xl transition-all ${description.trim() || uploadedImage ? 'bg-[#38b6ff] text-white shadow-xl hover:bg-blue-500 active:scale-95' : 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'}`}>
                                <ArrowRight className="w-6 h-6" />
                            </button>
                        </div>
                    </div>

                    {!recommendations && (
                        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3 animate-in fade-in duration-500">
                            <button onClick={() => handleFindDoctor('nearest')} disabled={isLoading || !canSubmit} className={`py-4 rounded-[1.5rem] font-black uppercase tracking-[0.1em] text-[10px] shadow-sm transition-all flex items-center justify-center gap-3 sm:col-span-2 ${canSubmit && !isLoading ? 'bg-blue-50 dark:bg-blue-900/20 text-[#38b6ff] border border-blue-100 dark:border-blue-800' : 'bg-slate-50 dark:bg-slate-900 text-slate-300 pointer-events-none border border-slate-100 dark:border-slate-800'}`}>
                                <Navigation className="w-4 h-4" /> Find Nearby Specialists
                            </button>
                            {canFilterNearby && (
                                <button onClick={() => handleFindDoctor('city')} disabled={isLoading || !canSubmit} className={`py-4 rounded-[1.5rem] font-black uppercase tracking-[0.1em] text-[10px] shadow-sm transition-all flex items-center justify-center gap-3 ${canSubmit && !isLoading ? 'bg-white dark:bg-slate-800 text-[#38b6ff] border border-[#38b6ff]/30 shadow-md' : 'bg-slate-50 dark:bg-slate-900 text-slate-300 pointer-events-none'}`}>
                                    <MapPin className="w-4 h-4" /> Specialists in {userCity}
                                </button>
                            )}
                            <button onClick={() => handleFindDoctor('all')} disabled={isLoading || !canSubmit} className={`py-4 rounded-[1.5rem] font-black uppercase tracking-[0.1em] text-[10px] shadow-sm transition-all flex items-center justify-center gap-3 ${canSubmit && !isLoading ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:brightness-110 shadow-lg' : 'bg-slate-50 dark:bg-slate-900 text-slate-300 pointer-events-none'} ${!canFilterNearby ? 'sm:col-span-2' : ''}`}>
                                <Globe className="w-4 h-4" /> All Available Doctors
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AIRecordModal;
