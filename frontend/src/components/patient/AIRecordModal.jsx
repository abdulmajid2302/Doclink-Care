import React, { useState, useEffect, useRef } from 'react';
import {
    X, Mic, Loader2, User, Calendar, MapPin, Activity,
    ShieldCheck, ClipboardList, Info, Trash2, ArrowRight,
    Navigation, Globe, AlertCircle, ImagePlus, Camera, Eye, XCircle, Clock, Sparkles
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
                description: contextDescription,
                filterType: (filter === 'nearest' || filter === 'city') ? 'nearby' : 'all',
                userCity: (filter === 'nearest' || filter === 'city') ? userCity : null,
                imageBase64: uploadedImage?.base64 || null,
                imageMimeType: uploadedImage?.mimeType || null,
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

            {/* ── High-End Location Confirmation Banner (Inline, Non-Blocking) ── */}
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

            <div className="relative bg-white dark:bg-slate-950 w-full max-w-2xl h-auto max-h-[85vh] rounded-[2rem] sm:rounded-[2.5rem] shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col transition-all duration-300 animate-in zoom-in-95 overflow-hidden">

                {/* Mobile drag indicator (removed since it's now a centered modal) */}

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

                {/* ── Scrollable body ── */}
                <div className="flex-1 overflow-y-auto p-5 sm:p-8 no-scrollbar pb-10 sm:pb-8">
                    {!recommendations ? (
                        <div className="space-y-5 sm:space-y-6">

                            {/* ── Instruction Card ── */}
                            <div className="flex gap-3 p-4 bg-blue-50 dark:bg-blue-950/30 rounded-2xl border border-blue-100 dark:border-blue-900/20">
                                <Info className="w-4 h-4 text-[#38b6ff] shrink-0 mt-0.5" />
                                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed font-bold">
                                    Tell us your <span className="text-[#38b6ff]">health problem</span> or upload <span className="text-[#38b6ff]">photos</span> to find the right doctor instantly.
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

                            {/* ── ChatGPT-Style History Area ── */}
                            <div className="flex-1 w-full bg-white dark:bg-slate-950 rounded-3xl p-4 sm:p-6 overflow-y-auto min-h-[300px] max-h-[350px] space-y-4 no-scrollbar">
                                {chatHistory.map((msg, index) => (
                                    <div key={index} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2`}>
                                        <div className={`max-w-[85%] rounded-3xl p-4 sm:px-5 sm:py-4 ${msg.role === 'user'
                                            ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-br-sm shadow-none'
                                            : 'bg-transparent text-slate-800 dark:text-slate-100 shadow-none border-none p-0 sm:px-0 sm:py-2'}`}>

                                            {msg.role === 'ai' && (
                                                <div className="flex items-center gap-2 mb-2">
                                                    <Sparkles className="w-4 h-4 text-[#38b6ff]" />
                                                    <span className="text-[10px] font-black uppercase tracking-widest text-[#38b6ff]">Assistant AI</span>
                                                </div>
                                            )}

                                            {msg.image && (
                                                <img src={msg.image} className="w-32 h-32 object-cover rounded-xl mb-3 shadow-md border-2 border-white/20" alt="Uploaded symptom" />
                                            )}

                                            <p className="text-sm font-semibold leading-relaxed whitespace-pre-wrap">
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
                                        <div className="bg-white dark:bg-slate-800 p-4 rounded-[1.2rem] rounded-bl-sm border border-slate-100 dark:border-slate-700 flex items-center gap-3">
                                            <Loader2 className="w-4 h-4 animate-spin text-[#38b6ff]" />
                                            <span className="text-xs font-black uppercase tracking-widest text-slate-400">Thinking...</span>
                                        </div>
                                    </div>
                                )}
                                <div ref={chatEndRef} />
                            </div>

                            {/* ── ChatGPT-Style Input Bar ── */}
                            <div className="relative flex items-end gap-2 bg-slate-50 dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 focus-within:border-[#38b6ff] dark:focus-within:border-[#38b6ff] rounded-[1.5rem] p-2 transition-all shadow-sm">
                                {!uploadedImage && (
                                    <label htmlFor="symptom-image-input" className="p-3 text-slate-400 hover:text-[#38b6ff] hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-xl cursor-pointer transition-colors shrink-0">
                                        <ImagePlus className="w-5 h-5" />
                                        <input
                                            id="symptom-image-input"
                                            ref={fileInputRef}
                                            type="file"
                                            accept="image/jpeg,image/jpg,image/png,image/webp,image/gif"
                                            className="hidden"
                                            onChange={handleImageSelect}
                                        />
                                    </label>
                                )}

                                {uploadedImage && (
                                    <div className="relative group shrink-0 ml-2 mt-2">
                                        <div className="w-10 h-10 rounded-xl overflow-hidden border-2 border-[#38b6ff] cursor-pointer" onClick={() => setImagePreviewOpen(true)}>
                                            <img src={uploadedImage.preview} alt="Symptom" className="w-full h-full object-cover" />
                                        </div>
                                        <button onClick={removeImage} className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-red-500 text-white rounded-full flex items-center justify-center shadow-lg hover:scale-110 transition-transform">
                                            <X className="w-2.5 h-2.5" />
                                        </button>
                                    </div>
                                )}

                                <div className="flex-1 w-full relative">
                                    <textarea
                                        className="w-full max-h-[120px] min-h-[44px] py-3 px-2 bg-transparent text-slate-800 dark:text-slate-100 text-sm font-bold placeholder:text-slate-400 focus:outline-none resize-none leading-relaxed"
                                        placeholder="Reply to the AI..."
                                        value={description}
                                        onChange={(e) => setDescription(e.target.value)}
                                        readOnly={isRecording}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter' && !e.shiftKey) {
                                                e.preventDefault();
                                                handleFindDoctor(activeFilter);
                                            }
                                        }}
                                        style={{ height: '44px' }}
                                    />
                                </div>

                                <button
                                    onClick={toggleRecording}
                                    className={`p-3 rounded-xl transition-all shrink-0 ${isRecording
                                        ? 'bg-red-50 text-red-500 animate-pulse'
                                        : 'text-slate-400 hover:text-slate-600 hover:bg-slate-200 dark:hover:bg-slate-800'
                                        }`}
                                >
                                    {isTranscribing ? <Loader2 className="w-5 h-5 animate-spin" /> : <Mic className="w-5 h-5" />}
                                </button>

                                <button
                                    onClick={() => handleFindDoctor(activeFilter)}
                                    disabled={!description.trim() && !uploadedImage}
                                    className={`p-3 rounded-xl transition-all shrink-0 ${description.trim() || uploadedImage
                                        ? 'bg-[#38b6ff] text-white shadow-md hover:bg-blue-500 active:scale-95'
                                        : 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                                        }`}
                                >
                                    <ArrowRight className="w-5 h-5" />
                                </button>
                            </div>



                            {/* ── Action Buttons (Redesigned for Clarity) ── */}
                            <div className="pt-2">
                                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-3 px-1 text-center">
                                    Choose Search Scope
                                </p>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    {/* Option 1: Nearest Doctors */}
                                    <button
                                        onClick={() => handleFindDoctor('nearest')}
                                        disabled={isLoading || !canSubmit}
                                        className={`relative py-3.5 rounded-2xl font-black uppercase tracking-[0.15em] text-[9px] shadow-sm active:scale-[0.98] transition-all flex items-center justify-center gap-2.5 sm:col-span-2
                                            ${canSubmit && !isLoading
                                                ? 'bg-blue-50 dark:bg-blue-900/20 text-[#38b6ff] border border-blue-100 dark:border-blue-800'
                                                : 'bg-slate-50 dark:bg-slate-900 text-slate-300 dark:text-slate-600 cursor-not-allowed border border-slate-100 dark:border-slate-800'
                                            }`}
                                    >
                                        {isLoading && activeFilter === 'nearest' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Navigation className="w-4 h-4" />}
                                        <span>Find Doctors Near Me</span>
                                    </button>

                                    {/* Option 2: All in City */}
                                    {canFilterNearby ? (
                                        <button
                                            onClick={() => handleFindDoctor('city')}
                                            disabled={isLoading || !canSubmit}
                                            className={`relative py-3.5 rounded-2xl font-black uppercase tracking-[0.15em] text-[9px] shadow-md active:scale-[0.98] transition-all flex items-center justify-center gap-2.5
                                                ${canSubmit && !isLoading
                                                    ? 'bg-white dark:bg-slate-800 text-[#38b6ff] border border-[#38b6ff]/30 hover:bg-blue-50/50'
                                                    : 'bg-slate-50 dark:bg-slate-900 text-slate-300 dark:text-slate-600 cursor-not-allowed border border-slate-100 dark:border-slate-800'
                                                }`}
                                        >
                                            {isLoading && activeFilter === 'city' ? <Loader2 className="w-4 h-4 animate-spin" /> : <MapPin className="w-4 h-4" />}
                                            <span className="truncate">In {userCity}</span>
                                        </button>
                                    ) : (
                                        <div className="hidden sm:block" /> // spacer
                                    )}

                                    {/* Option 3: All Available (Pakistan Wide) */}
                                    <button
                                        onClick={() => handleFindDoctor('all')}
                                        disabled={isLoading || !canSubmit}
                                        className={`relative py-3.5 rounded-2xl font-black uppercase tracking-[0.15em] text-[9px] shadow-md active:scale-[0.98] transition-all flex items-center justify-center gap-2.5
                                            ${canSubmit && !isLoading
                                                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:bg-slate-800'
                                                : 'bg-slate-50 dark:bg-slate-900 text-slate-300 dark:text-slate-600 cursor-not-allowed border border-slate-100 dark:border-slate-800'
                                            } ${!canFilterNearby ? 'sm:col-span-2' : ''}`}
                                    >
                                        {isLoading && activeFilter === 'all' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Globe className="w-4 h-4" />}
                                        <span>Overall Pakistan</span>
                                    </button>
                                </div>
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
                            <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-[2rem] border border-blue-50/50 dark:border-blue-900/10 shadow-sm relative overflow-hidden">
                                <div className="absolute top-0 right-0 w-24 h-24 bg-blue-50 dark:bg-blue-900/10 rounded-full -mr-12 -mt-12 blur-2xl" />
                                <div className="flex items-center gap-2 mb-3 relative z-10">
                                    <div className="w-6 h-6 rounded-lg bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center">
                                        <ClipboardList className="w-3.5 h-3.5 text-[#38b6ff]" />
                                    </div>
                                    <h4 className="text-[9px] font-black text-[#38b6ff] uppercase tracking-widest">Medical Analysis</h4>
                                </div>
                                <div className="text-slate-800 dark:text-slate-100 text-sm sm:text-base font-bold leading-relaxed relative z-10">
                                    <TypingMessage message={recommendations.message} />
                                </div>
                            </div>

                            {/* Filter Toggle */}
                            <div className="flex items-center gap-1.5 p-1.5 bg-slate-100 dark:bg-slate-900 rounded-2xl sm:rounded-3xl">
                                <button
                                    onClick={() => handleSwitchFilter('nearby')}
                                    disabled={!canFilterNearby || isSwitchingFilter}
                                    className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl sm:rounded-2xl font-black uppercase tracking-widest text-[8px] sm:text-[10px] transition-all duration-300 ${activeFilter === 'nearby'
                                        ? 'bg-[#38b6ff] text-white shadow-md shadow-blue-400/20'
                                        : canFilterNearby
                                            ? 'text-slate-500 hover:bg-white dark:hover:bg-slate-800'
                                            : 'text-slate-300 cursor-not-allowed'
                                        }`}
                                >
                                    {isSwitchingFilter && activeFilter === 'nearby'
                                        ? <Loader2 className="w-3 h-3 animate-spin" />
                                        : <Navigation className="w-3 h-3" />}
                                    {canFilterNearby ? `Near ${userCity}` : 'Nearby'}
                                </button>
                                <button
                                    onClick={() => handleSwitchFilter('all')}
                                    disabled={isSwitchingFilter}
                                    className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl sm:rounded-2xl font-black uppercase tracking-widest text-[8px] sm:text-[10px] transition-all duration-300 ${activeFilter === 'all'
                                        ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-md'
                                        : 'text-slate-500 hover:bg-white dark:hover:bg-slate-800'
                                        }`}
                                >
                                    {isSwitchingFilter && activeFilter === 'all'
                                        ? <Loader2 className="w-3 h-3 animate-spin" />
                                        : <Globe className="w-3 h-3" />}
                                    All Pakistan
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
                            <div className="flex flex-col gap-4">
                                {recommendations.recommendedDoctors.map((doc) => (
                                    <div
                                        key={doc.id || doc._id}
                                        className="group bg-slate-50 dark:bg-slate-900/40 p-4 sm:p-5 rounded-[2rem] border border-slate-100 dark:border-slate-800/80 hover:border-[#38b6ff]/30 transition-all duration-300"
                                    >
                                        <div className="flex flex-row items-center gap-4 sm:gap-5 mb-4">
                                            <div className="w-14 h-14 sm:w-20 sm:h-20 rounded-2xl overflow-hidden bg-white dark:bg-slate-800 shrink-0 border border-slate-200 dark:border-slate-700 shadow-sm">
                                                {doc.profileImage ? (
                                                    <img
                                                        src={doc.profileImage.startsWith('http') ? doc.profileImage : `${(import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, "")}/${doc.profileImage.replace(/\\/g, '/').replace(/^\//, '')}`}
                                                        alt={doc.name}
                                                        className="w-full h-full object-cover"
                                                    />
                                                ) : (
                                                    <div className="w-full h-full bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-slate-800 dark:to-slate-900 flex items-center justify-center">
                                                        <User className="w-7 h-7 sm:w-10 sm:h-10 text-blue-400/60" />
                                                    </div>
                                                )}
                                            </div>

                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2 mb-0.5">
                                                    <h6 className="text-[15px] sm:text-xl font-black text-slate-900 dark:text-white truncate tracking-tight uppercase">Dr. {doc.name}</h6>
                                                    <ShieldCheck className="w-3.5 h-3.5 text-[#38b6ff] shrink-0" />
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <span className="text-[9px] font-black text-[#38b6ff] bg-blue-50 dark:bg-blue-900/30 px-2 py-0.5 rounded-lg uppercase tracking-wider">{doc.specialization}</span>
                                                    <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">• {doc.experience} Yrs</span>
                                                </div>
                                                {(doc.displayCity || doc.clinics?.[0]?.city || doc.city) && (
                                                    <div className="flex items-center gap-1 mt-1">
                                                        <MapPin className="w-2.5 h-2.5 text-slate-400" />
                                                        <span className="text-[9px] text-slate-400 font-bold uppercase tracking-tight">
                                                            {doc.displayCity || doc.clinics?.[0]?.city || doc.city}
                                                        </span>
                                                    </div>
                                                )}
                                            </div>

                                            <div className="text-right shrink-0">
                                                <p className="text-[8px] font-black text-slate-300 uppercase tracking-widest">Fee</p>
                                                <p className="text-xs sm:text-sm font-black text-emerald-600 dark:text-emerald-400">
                                                    Rs.{doc.displayFee || doc.clinics?.[0]?.consultationFee || doc.consultationFee}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="bg-white dark:bg-slate-800/50 p-3 rounded-2xl border border-slate-100 dark:border-slate-800 mb-4">
                                            <p className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-bold italic">
                                                "{doc.reason}"
                                            </p>
                                        </div>

                                        <button
                                            onClick={() => onBookDoctor(doc)}
                                            className="w-full py-3 bg-[#38b6ff] text-white rounded-xl font-black uppercase tracking-widest text-[9px] sm:text-[10px] active:scale-[0.97] transition-all shadow-lg shadow-blue-400/10 flex items-center justify-center gap-2"
                                        >
                                            <Calendar className="w-3.5 h-3.5" />
                                            Book Appointment
                                        </button>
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