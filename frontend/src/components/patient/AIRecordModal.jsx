import { useState, useEffect, useRef } from 'react';
import {
    X, Mic, Loader2, User, Trash2, ArrowRight, Square,
    AlertCircle, ImagePlus, Camera, Clock, Sparkles, MapPin,
    Navigation, Globe, Bot, ShieldCheck, Calendar
} from 'lucide-react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { useTranslation } from '../../contexts/TranslationContext';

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

const fileToBase64 = (file) =>
    new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result.split(',')[1]);
        reader.onerror = reject;
    });

const translations = {
    en: {
        aiAssistant: "Assistant AI",
        locating: "Locating...",
        setLocation: "Set Location",
        detectIn: "Detect In:",
        analyzingHealth: "Analyzing Health...",
        assistantAdvisor: "Assistant Advisor",
        risk: "Risk",
        immediateGuidance: "Immediate Guidance",
        visit: "Visit:",
        note: "Note",
        near: "Near",
        wholePakistan: "Whole Pakistan",
        topMatches: "Top Matches from DocLink",
        adjustProblem: "Adjust My Problem",
        yrsExp: "Yrs exp",
        clinicFee: "Clinic Fee",
        bookNow: "Book Appointment Now",
        askMore: "Ask for more details...",
        howFeeling: "Aapko kya takleef hai? (How are you feeling?)...",
        findNearby: "Find Nearby Specialists",
        specialistsIn: "Specialists in",
        detecting: "Detecting...",
        locationSet: "Location set to",
        micDenied: "Microphone access denied or not available.",
        transcribing: "Transcribing your voice...",
        transcriptionSuccess: "Transcription successful",
        transcriptionError: "Could not understand the audio. Please try typing.",
        uploadLimit: "Please upload a JPG, PNG, WebP, or GIF image.",
        sizeLimit: "Image must be smaller than 5MB.",
        processError: "Failed to process image. Please try again.",
        aiInitial: "Hi! How are you feeling today? Aap mujhse Urdu (اردو), English, ya Roman Urdu mein baat kar sakte hain. Aapko kya takleef hai? Tell me how you're feeling or upload a photo.",
        pkr: "Rs.",
        confirmReset: "Are you sure you want to delete this conversation and start fresh?"
    },
    ur: {
        aiAssistant: "اے آئی اسسٹنٹ",
        locating: "تلاش جاری ہے...",
        setLocation: "مقام منتخب کریں",
        detectIn: "مقام مقرر کریں:",
        analyzingHealth: "صحت کا تجزیہ ہو رہا ہے...",
        assistantAdvisor: "اے آئی مشیر",
        risk: "خطرہ",
        immediateGuidance: "فوری مشورہ",
        visit: "رجوع کریں:",
        note: "نوٹ",
        near: "قریب",
        wholePakistan: "پورا پاکستان",
        topMatches: "ڈاک لنک سے بہترین مماثلت",
        adjustProblem: "مسئلہ تبدیل کریں",
        yrsExp: "تجربہ",
        clinicFee: "کلینک فیس",
        bookNow: "ابھی بکنگ کریں",
        askMore: "مزید تفصیلات پوچھیں...",
        howFeeling: "آپ کو کیا تکلیف ہے؟ (کیسا محسوس کر رہے ہیں؟)...",
        findNearby: "قریبی ماہرین تلاش کریں",
        specialistsIn: "ماہرین یہاں کے",
        detecting: "تلاش ہو رہی ہے...",
        locationSet: "مقام مقرر کیا گیا",
        micDenied: "مائیکروفون تک رسائی نہیں دی گئی۔",
        transcribing: "آپ کی آواز کا متن تیار ہو رہا ہے...",
        transcriptionSuccess: "کامیابی سے متن تیار ہو گیا",
        transcriptionError: "آواز سمجھ نہیں آسکی۔ براہ کرم ٹائپ کریں۔",
        uploadLimit: "براہ کرم JPG، PNG یا WebP تصویر اپ لوڈ کریں۔",
        sizeLimit: "تصویر 5MB سے چھوٹی ہونی چاہیے۔",
        processError: "تصویر پر کارروائی نہیں ہو سکی۔",
        aiInitial: "اسلام علیکم! میں آپ کا اے آئی ہیلتھ اسسٹنٹ ہوں۔ آپ مجھ سے اردو، انگلش یا رومن اردو میں بات کر سکتے ہیں۔ آپ کو کیا تکلیف ہے؟",
        pkr: "روپے",
        confirmReset: "کیا آپ واقعی یہ گفتگو مٹانا اور نئی تشخیص شروع کرنا چاہتے ہیں؟"
    },
    sd: {
        aiAssistant: "اي آئي اسسٽنٽ",
        locating: "ڳولا جاري آهي...",
        setLocation: "مقام چونڊيو",
        detectIn: "مقام مقرر ڪريو:",
        analyzingHealth: "صحت جو تجزيو ٿي رهيو آهي...",
        assistantAdvisor: "اي آئي صلاحڪار",
        risk: "خطرو",
        immediateGuidance: "فوري صلاح",
        visit: "رجوع ڪريو:",
        note: "نوٽ",
        near: "ويجهو",
        wholePakistan: "سڄو پاڪستان",
        topMatches: "ڊاڪ لنڪ مان بهترين نتيجا",
        adjustProblem: "مسئلو تبديل ڪريو",
        yrsExp: "تجربو",
        clinicFee: "ڪلينڪ فيس",
        bookNow: "هاڻي بڪنگ ڪريو",
        askMore: "وڌيڪ تفصيل پڇو...",
        howFeeling: "توهان کي ڪهڙي تڪليف آهي؟ (ڪيئن محسوس ڪري رهيا آهيو؟)...",
        findNearby: "ويجها ماهر ڳوليو",
        specialistsIn: "ماهر هتي جا",
        detecting: "ڳولا ٿي رهي آهي...",
        locationSet: "مقام مقرر ڪيو ويو",
        micDenied: "مائيڪروفون تائين پهچ نه ملي سگهي.",
        transcribing: "توهان جي آواز جو متن تيار ٿي رهيو آهي...",
        transcriptionSuccess: "ڪاميابي سان متن تيار ٿي ويو",
        transcriptionError: "آواز سمجهڻ ۾ چڪ ٿي. مهرباني ڪري ٽائيپ ڪريو.",
        uploadLimit: "مهرباني ڪري JPG، PNG يا WebP تصوير اپ لوڊ ڪريو.",
        sizeLimit: "تصویر 5MB کان ننڍي هجڻ گھرجي.",
        processError: "تصوير تي ڪم ڪرڻ ۾ ناڪامي ٿي. وري ڪوشش ڪريو.",
        aiInitial: "ڀلي ڪري آيا! توهان اڄ ڪيئن محسوس ڪري رهيا آهيو؟ توهان مون سان سنڌي، اردو يا انگريزي ۾ ڳالهائي سگهو ٿا. توهان کي ڪهڙي تڪليف آهي؟ ٻڌايو يا ڪا فوٽو اپ لوڊ ڪريو.",
        pkr: "روپيا",
        confirmReset: "ڇا توهان واقعي هي گفتگو ختم ڪري نئين تشخيص شروع ڪرڻ چاهيو ٿا؟"
    }
};

const AIRecordModal = ({ isOpen, onClose, onBookDoctor }) => {
    const { language: lang } = useTranslation();
    const activeLang = (lang === 'ur' || lang === 'sd') ? lang : 'en';
    const t = translations[activeLang];
    const isRTL = activeLang === 'ur' || activeLang === 'sd';

    const [isRecording, setIsRecording] = useState(false);
    const [description, setDescription] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [recommendations, setRecommendations] = useState(null);
    const [chatHistory, setChatHistory] = useState([
        { role: 'assistant', content: t.aiInitial }
    ]);
    const chatEndRef = useRef(null);

    useEffect(() => {
        if (chatEndRef.current) {
            chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [chatHistory, isLoading]);

    const [uploadedImage, setUploadedImage] = useState(null);
    const [imagePreviewOpen, setImagePreviewOpen] = useState(false);
    const fileInputRef = useRef(null);

    const [userCity, setUserCity] = useState(null);
    const [locationStatus, setLocationStatus] = useState('idle');
    const [activeFilter, setActiveFilter] = useState('nearby');
    const [isSwitchingFilter, setIsSwitchingFilter] = useState(false);
    const [showLocationModal, setShowLocationModal] = useState(false);
    const [recentLocations, setRecentLocations] = useState([]);
    const [hasConfirmedLocation, setHasConfirmedLocation] = useState(false);
    const [showConfirmReset, setShowConfirmReset] = useState(false);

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

    useEffect(() => {
        if (isOpen && locationStatus === 'found' && !hasConfirmedLocation) {
            setShowLocationModal(true);
        }
    }, [locationStatus, isOpen, hasConfirmedLocation]);

    const detectLocation = () => {
        if (!navigator.geolocation) {
            setLocationStatus('denied');
            setShowLocationModal(true);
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

        const updated = [city, ...recentLocations.filter(c => c !== city)].slice(0, 3);
        setRecentLocations(updated);
        localStorage.setItem('recent_locations', JSON.stringify(updated));
        toast.success(`${t.locationSet} ${city}`);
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
            toast.error(t.micDenied);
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
        const loadingId = toast.loading(t.transcribing);
        try {
            const formData = new FormData();
            formData.append('audio', blob, 'recording.webm');

            const res = await api('/api/patient/ai/transcribe', {
                method: 'POST',
                body: formData,
            });

            if (res.success && res.text) {
                setDescription(res.text);
                toast.success(t.transcriptionSuccess, { id: loadingId });
            } else {
                throw new Error(res.message || "Failed to transcribe");
            }
        } catch (error) {
            console.error("Transcription error:", error);
            toast.error(t.transcriptionError, { id: loadingId });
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

    const handleImageSelect = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
        if (!allowedTypes.includes(file.type)) {
            toast.error(t.uploadLimit);
            return;
        }
        if (file.size > 5 * 1024 * 1024) {
            toast.error(t.sizeLimit);
            return;
        }

        try {
            const base64 = await fileToBase64(file);
            const preview = URL.createObjectURL(file);
            setUploadedImage({ file, preview, base64, mimeType: file.type });
        } catch {
            toast.error(t.processError);
        }
        e.target.value = '';
    };

    const removeImage = () => {
        if (uploadedImage?.preview) URL.revokeObjectURL(uploadedImage.preview);
        setUploadedImage(null);
    };

    const canSubmit = description.trim() || uploadedImage || chatHistory.length > 1;

    const handleFindDoctor = async (filterOverride) => {
        if (isLoading || !canSubmit) {
            if (!canSubmit) toast.error(isRTL ? 'Ø¢Ù¾ Ú©Ùˆ Ú©ÛŒØ§ ØªÚ©Ù„ÛŒÙ ÛÛ’ØŸ Ø¨Ø±Ø§Û Ú©Ø±Ù… Ù…Ø¬Ú¾Û’ Ø¨ØªØ§Ø¦ÛŒÚºÛ”' : 'Aapko kya takleef hai? Please describe how you feel.');
            return;
        }

        const filter = filterOverride || activeFilter;
        setIsLoading(true);
        setActiveFilter(filter);

        let currentDescription = description.trim();
        const newHistory = [...chatHistory];

        if (currentDescription || uploadedImage) {
            newHistory.push({ role: 'user', content: currentDescription, image: uploadedImage?.preview });
            setChatHistory(newHistory);
            setDescription('');
        }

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
                    setChatHistory(prev => [...prev, { role: 'assistant', content: res.data.followUpQuestion }]);
                    setRecommendations(null);
                    setUploadedImage(null);
                } else {
                    setChatHistory(prev => [...prev, { role: 'assistant', content: res.data.message || res.data.explanation }]);
                    setRecommendations({ ...res.data, activeFilter: filter });
                    setUploadedImage(null);
                }
            } else {
                toast.error(res.message || 'Health analysis failed.');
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

    const resetChat = () => {
        setChatHistory([{ role: 'assistant', content: t.aiInitial }]);
        setRecommendations(null);
        setDescription('');
        setUploadedImage(null);
        setShowConfirmReset(false);
        toast.success(isRTL ? 'نئی تشخیص شروع ہو گئی' : 'New assessment started.');
    };

    if (!isOpen) return null;

    const canFilterNearby = locationStatus === 'found' && userCity;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden p-4">
            <style dangerouslySetInnerHTML={{ __html: `.urdu-font { font-family: 'Jameel Noori Nastaleeq', 'Noto Nastaliq Urdu', Tahoma, sans-serif; }` }} />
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

            {/* â”€â”€ Location Confirmation Banner â”€â”€ */}
            {showLocationModal && (
                <div className="absolute top-20 left-1/2 -translate-x-1/2 z-[250] w-[92%] animate-in slide-in-from-top-4 duration-500">
                    <div className={`bg-slate-900 dark:bg-white p-3 rounded-2xl shadow-2xl border border-white/10 dark:border-slate-200 flex items-center gap-3 ${isRTL ? 'flex-row-reverse' : ''}`}>
                        <div className="w-10 h-10 rounded-xl bg-[#38b6ff] flex items-center justify-center shrink-0">
                            <MapPin className="w-5 h-5 text-white" />
                        </div>
                        <div className={`flex-1 min-w-0 ${isRTL ? 'text-right' : 'text-left'}`}>
                            <p className="text-[10px] font-black text-white dark:text-slate-900 uppercase tracking-tight truncate">
                                {t.detectIn} <span className="text-[#38b6ff]">{userCity || '...'}</span>?
                            </p>
                        </div>
                        <div className={`flex gap-1.5 ${isRTL ? 'flex-row-reverse' : ''}`}>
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

            <div className={`relative bg-white dark:bg-slate-950 w-full max-w-2xl h-auto max-h-[90vh] rounded-[2rem] sm:rounded-[2.5rem] shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col transition-all duration-300 animate-in zoom-in-95 overflow-hidden ${isRTL ? 'local-font text-right' : 'text-left'}`} dir={isRTL ? 'rtl' : 'ltr'}>

                {/* Header */}
                <div className={`px-5 py-4 sm:px-8 sm:py-5 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-white dark:bg-slate-950 sticky top-0 z-20 ${isRTL ? 'flex-row-reverse' : ''}`}>
                    <div className={`flex items-center gap-3 sm:gap-4 flex-1 min-w-0 ${isRTL ? 'flex-row-reverse' : ''}`}>
                        <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-[#38b6ff] text-white flex items-center justify-center shadow-lg shadow-blue-400/20 shrink-0">
                            <Bot className="w-5 h-5 sm:w-6 sm:h-6" />
                        </div>
                        <div className={`min-w-0 flex-1 ${isRTL ? 'text-right' : 'text-left'}`}>
                            <h2 className="text-base sm:text-xl font-black text-slate-900 dark:text-white leading-tight truncate tracking-tight uppercase">
                                {t.aiAssistant}
                            </h2>
                            <div className={`flex items-center gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                {locationStatus === 'detecting' ? (
                                    <p className={`text-[9px] sm:text-[10px] font-bold text-amber-500 uppercase tracking-widest flex items-center gap-1 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                        <Loader2 className="w-2.5 h-2.5 animate-spin" /> {t.detecting}
                                    </p>
                                ) : locationStatus === 'found' ? (
                                    <button
                                        onClick={() => setShowLocationModal(true)}
                                        className={`text-[9px] sm:text-[10px] font-bold text-emerald-500 uppercase tracking-widest flex items-center gap-1.5 hover:text-[#38b6ff] transition-colors group/loc ${isRTL ? 'flex-row-reverse' : ''}`}
                                    >
                                        <Navigation className="w-2.5 h-2.5" /> <span className="truncate max-w-[120px]">{userCity}</span>
                                    </button>
                                ) : (
                                    <button
                                        onClick={() => setShowLocationModal(true)}
                                        className="text-[9px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-widest hover:text-[#38b6ff] transition-colors"
                                    >
                                        {t.setLocation}
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => {
                                if (chatHistory.length > 1) {
                                    setShowConfirmReset(true);
                                } else {
                                    resetChat();
                                }
                            }}
                            className={`p-2 text-slate-400 hover:text-[#38b6ff] hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all active:scale-90 group/refresh relative`}
                            title="Restart Chat"
                        >
                            <Trash2 className="w-5 h-5" />
                        </button>
                        <button
                            onClick={onClose}
                            className={`p-2 ${isRTL ? 'mr-0' : 'ml-0'} text-slate-400 hover:text-red-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all active:scale-90`}
                        >
                            <X className="w-5 h-5 sm:w-6 sm:h-6" />
                        </button>
                    </div>
                </div>

                {/* â”€â”€ Scrollable Body â”€â”€ */}
                <div className="flex-1 overflow-y-auto p-5 sm:p-8 no-scrollbar pb-10 sm:pb-8">
                    <div className="space-y-8">
                        {/* Chat History */}
                        <div className="space-y-6">
                            {chatHistory.map((msg, index) => (
                                <div key={index} className={`flex ${msg.role === 'user' ? (isRTL ? 'justify-start' : 'justify-end') : (isRTL ? 'justify-end' : 'justify-start')} animate-in fade-in slide-in-from-bottom-2`}>
                                    <div className={`max-w-[85%] rounded-3xl p-4 sm:px-6 sm:py-4 ${msg.role === 'user'
                                        ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-br-sm shadow-none'
                                        : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 shadow-xl border border-slate-100 dark:border-slate-800 rounded-bl-sm'}`}>

                                        {msg.role === 'assistant' && (
                                            <div className={`flex items-center gap-2 mb-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                                <Sparkles className="w-4 h-4 text-[#38b6ff]" />
                                                <span className="text-[10px] font-black uppercase tracking-widest text-[#38b6ff]">{t.aiAssistant}</span>
                                            </div>
                                        )}

                                        {msg.image && (
                                            <img src={msg.image} className="w-48 h-48 object-cover rounded-2xl mb-4 shadow-md border-2 border-white/20" alt="Uploaded symptom" />
                                        )}

                                        <p className="text-sm sm:text-base font-semibold leading-relaxed whitespace-pre-wrap">
                                            {msg.role === 'assistant' && index === chatHistory.length - 1 ? (
                                                <TypingMessage message={msg.content} />
                                            ) : (
                                                msg.content
                                            )}
                                        </p>
                                    </div>
                                </div>
                            ))}

                            {isLoading && (
                                <div className={`flex ${isRTL ? 'justify-end' : 'justify-start'}`}>
                                    <div className={`bg-white dark:bg-slate-800 p-4 rounded-[1.5rem] rounded-bl-sm border border-slate-100 dark:border-slate-700 flex items-center gap-3 shadow-lg ${isRTL ? 'flex-row-reverse' : ''}`}>
                                        <Loader2 className="w-4 h-4 animate-spin text-[#38b6ff]" />
                                        <span className="text-xs font-black uppercase tracking-widest text-[#38b6ff]">{t.analyzingHealth}</span>
                                    </div>
                                </div>
                            )}
                            <div ref={chatEndRef} />
                        </div>

                        {/* â”€â”€ Integrated Results â”€â”€ */}
                        {recommendations && (
                            <div className="animate-in slide-in-from-bottom-8 duration-700 space-y-8 pt-4">
                                <div className={`flex ${isRTL ? 'justify-end' : 'justify-start'}`}>
                                    <div className="max-w-[95%] bg-white dark:bg-slate-900 rounded-[2rem] rounded-bl-sm p-6 sm:p-8 shadow-2xl border border-blue-100 dark:border-blue-900/20 relative overflow-hidden">
                                        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50 dark:bg-blue-900/10 rounded-full -mr-16 -mt-16 blur-3xl opacity-50" />

                                        <div className="space-y-6 relative z-10">
                                            <div className={`flex items-center gap-2 mb-4 ${isRTL ? 'flex-row-reverse text-right' : ''}`}>
                                                <Sparkles className="w-4 h-4 text-[#38b6ff]" />
                                                <span className="text-[10px] font-black uppercase tracking-widest text-[#38b6ff]">{t.assistantAdvisor}</span>
                                                <div className={`${isRTL ? 'mr-auto' : 'ml-auto'} flex items-center gap-1.5 px-2.5 py-1 bg-slate-50 dark:bg-slate-800 rounded-lg ${isRTL ? 'flex-row-reverse' : ''}`}>
                                                    <span className={`w-1.5 h-1.5 rounded-full ${recommendations.riskLevel?.toLowerCase() === 'high' ? 'bg-red-500' : 'bg-emerald-500'}`} />
                                                    <span className="text-[9px] text-slate-500 font-bold uppercase tracking-tight">{recommendations.riskLevel} {t.risk}</span>
                                                </div>
                                            </div>

                                            <p className={`text-base sm:text-lg font-bold text-slate-800 dark:text-slate-100 leading-relaxed ${isRTL ? 'text-right' : ''}`}>
                                                {recommendations.explanation}
                                            </p>

                                            <div className="bg-emerald-50/50 dark:bg-emerald-900/10 p-5 rounded-2xl border border-emerald-100 dark:border-emerald-900/20">
                                                <p className={`text-[9px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest mb-2 ${isRTL ? 'text-right' : ''}`}>{t.immediateGuidance}</p>
                                                <p className={`text-[14px] font-extrabold text-emerald-800 dark:text-emerald-300 leading-relaxed italic ${isRTL ? 'text-right' : ''}`}>
                                                    "{recommendations.recommendedAction}"
                                                </p>
                                            </div>

                                            {recommendations.doctorType && recommendations.doctorType !== 'null' && (
                                                <div className={`flex items-center gap-3 py-3 px-4 bg-blue-50/50 dark:bg-blue-900/10 rounded-xl border border-blue-100 dark:border-blue-800/30 ${isRTL ? 'flex-row-reverse text-right' : ''}`}>
                                                    <User className="w-4 h-4 text-[#38b6ff]" />
                                                    <p className="text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-tight">
                                                        {t.visit} <span className="text-[#38b6ff]">{recommendations.doctorType}</span>
                                                    </p>
                                                </div>
                                            )}

                                            <p className={`text-[10px] text-slate-400 font-medium italic border-t border-slate-100 dark:border-slate-800 pt-4 ${isRTL ? 'text-right' : ''}`}>
                                                {t.note}: {recommendations.disclaimer}
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                {/* Filter Switching */}
                                <div className={`flex items-center gap-2 p-2 bg-slate-100 dark:bg-slate-900 rounded-3xl ${isRTL ? 'flex-row-reverse' : ''}`}>
                                    <button
                                        onClick={() => handleSwitchFilter('nearby')}
                                        disabled={!canFilterNearby || isSwitchingFilter}
                                        className={`flex-1 flex items-center justify-center gap-3 py-3 rounded-2xl font-black uppercase tracking-widest text-[10px] transition-all duration-300 ${activeFilter === 'nearby'
                                            ? 'bg-[#38b6ff] text-white shadow-lg shadow-blue-400/20'
                                            : 'text-slate-500 hover:bg-white dark:hover:bg-slate-800'
                                            } ${isRTL ? 'flex-row-reverse' : ''}`}
                                    >
                                        {isSwitchingFilter && activeFilter === 'nearby' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Navigation className="w-4 h-4" />}
                                        {t.near} {userCity || 'Me'}
                                    </button>
                                    <button
                                        onClick={() => handleSwitchFilter('all')}
                                        disabled={isSwitchingFilter}
                                        className={`flex-1 flex items-center justify-center gap-3 py-3 rounded-2xl font-black uppercase tracking-widest text-[10px] transition-all duration-300 ${activeFilter === 'all'
                                            ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-lg'
                                            : 'text-slate-500 hover:bg-white dark:hover:bg-slate-800'
                                            } ${isRTL ? 'flex-row-reverse' : ''}`}
                                    >
                                        {isSwitchingFilter && activeFilter === 'all' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Globe className="w-4 h-4" />}
                                        {t.wholePakistan}
                                    </button>
                                </div>

                                {/* Doctor List Header */}
                                {recommendations.recommendedDoctors.length > 0 && (
                                    <div className="space-y-6">
                                        <div className={`flex items-center justify-between px-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                            <h5 className="text-[11px] font-black text-slate-500 uppercase tracking-[0.2em]">
                                                {t.topMatches} ({recommendations.recommendedDoctors.length})
                                            </h5>
                                            <button onClick={() => setRecommendations(null)} className="text-[10px] font-black text-[#38b6ff] uppercase hover:underline">
                                                {t.adjustProblem}
                                            </button>
                                        </div>

                                        {/* Doctor Cards */}
                                        <div className="space-y-4">
                                            {recommendations.recommendedDoctors.map((doc) => (
                                                <div key={doc.id || doc._id} className="group bg-slate-50 dark:bg-slate-900/40 p-5 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 hover:border-[#38b6ff]/40 transition-all duration-300 shadow-sm hover:shadow-xl">
                                                    <div className={`flex items-center gap-5 mb-5 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                                        <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden bg-white dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 shadow-md">
                                                            {doc.profileImage ? (
                                                                <img src={doc.profileImage.startsWith('http') ? doc.profileImage : `${(import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, "")}/${doc.profileImage.replace(/\\/g, '/').replace(/^\//, '')}`} alt={doc.name} className="w-full h-full object-cover" />
                                                            ) : (
                                                                <div className="w-full h-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                                                                    <User className="w-8 h-8 text-slate-300" />
                                                                </div>
                                                            )}
                                                        </div>
                                                        <div className={`flex-1 min-w-0 ${isRTL ? 'text-right' : ''}`}>
                                                            <div className={`flex items-center gap-2 mb-1 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                                                <h6 className="text-[16px] sm:text-lg font-black text-slate-900 dark:text-white truncate uppercase tracking-tight">{isRTL ? '' : 'Dr.'} {doc.name} {isRTL ? 'ÚˆØ§Ú©Ù¹Ø±' : ''}</h6>
                                                                <ShieldCheck className="w-4 h-4 text-[#38b6ff]" />
                                                            </div>
                                                            <div className={`flex flex-wrap items-center gap-x-3 gap-y-1 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                                                <span className="text-[10px] font-black text-[#38b6ff] bg-blue-50 dark:bg-blue-900/30 px-2.5 py-1 rounded-lg uppercase">{doc.specialization}</span>
                                                                <span className="text-[10px] text-slate-400 font-bold uppercase">â€¢ {doc.experience} {t.yrsExp}</span>
                                                                {(doc.displayCity || doc.city) && (
                                                                    <span className="text-[10px] text-slate-400 font-bold uppercase flex items-center gap-1">
                                                                        <MapPin className="w-2.5 h-2.5" /> {doc.displayCity || doc.city}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </div>
                                                        <div className={`text-right hidden sm:block ${isRTL ? 'text-left mr-auto ml-0' : ''}`}>
                                                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">{t.clinicFee}</p>
                                                            <p className="text-lg font-black text-emerald-600 dark:text-emerald-400">{t.pkr}{doc.displayFee || doc.consultationFee}</p>
                                                        </div>
                                                    </div>
                                                    <div className={`bg-white/60 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 text-[12px] text-slate-600 dark:text-slate-400 font-bold italic mb-5 leading-relaxed ${isRTL ? 'text-right' : ''}`}>
                                                        "{doc.reason}"
                                                    </div>
                                                    <button onClick={() => onBookDoctor(doc)} className={`w-full py-4 bg-[#38b6ff] text-white rounded-2xl font-black uppercase tracking-widest text-[11px] hover:brightness-105 active:scale-[0.98] transition-all shadow-xl shadow-blue-400/20 flex items-center justify-center gap-3 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                                        <Calendar className="w-4 h-4" /> {t.bookNow}
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div >

                {/* â”€â”€ Fixed Footer Area â”€â”€ */}
                < div className="p-5 sm:p-8 pt-6 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-950 sticky bottom-0 z-30" >
                    <div className={`relative flex items-end gap-3 bg-slate-50 dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 focus-within:border-[#38b6ff] rounded-[1.8rem] p-2.5 transition-all shadow-inner ${isRTL ? 'flex-row-reverse' : ''}`}>
                        {!uploadedImage && (
                            <label htmlFor="symptom-image-input" className="p-3.5 text-slate-400 hover:text-[#38b6ff] hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-2xl cursor-pointer transition-all">
                                <ImagePlus className="w-6 h-6" />
                                <input id="symptom-image-input" ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageSelect} />
                            </label>
                        )}

                        {uploadedImage && (
                            <div className={`relative group shrink-0 ${isRTL ? 'mr-1' : 'ml-1'}`}>
                                <div className="w-12 h-12 rounded-2xl overflow-hidden border-2 border-[#38b6ff] cursor-pointer" onClick={() => setImagePreviewOpen(true)}>
                                    <img src={uploadedImage.preview} alt="Symptom" className="w-full h-full object-cover" />
                                </div>
                                <button onClick={removeImage} className={`absolute -top-2 ${isRTL ? '-left-2' : '-right-2'} w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center shadow-lg hover:scale-110 transition-transform`}>
                                    <X className="w-3 h-3" />
                                </button>
                            </div>
                        )}

                        <div className="flex-1 w-full">
                            <textarea
                                className={`w-full max-h-[140px] min-h-[48px] py-3.5 px-3 bg-transparent text-slate-800 dark:text-slate-100 text-sm sm:text-base font-bold placeholder:text-slate-400 focus:outline-none resize-none leading-relaxed ${isRTL ? 'text-right' : ''}`}
                                placeholder={recommendations ? t.askMore : t.howFeeling}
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

                        <div className={`flex gap-2 ${isRTL ? 'pl-1' : 'pr-1'}`}>
                            <button onClick={toggleRecording} className={`p-3.5 rounded-2xl transition-all ${isRecording ? 'bg-red-50 text-red-500 animate-pulse' : 'text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800'}`}>
                                {isTranscribing ? <Loader2 className="w-6 h-6 animate-spin" /> : <Mic className="w-6 h-6" />}
                            </button>
                            <button
                                onClick={() => handleFindDoctor()}
                                disabled={isLoading || (!description.trim() && !uploadedImage)}
                                className={`p-3.5 rounded-2xl transition-all ${description.trim() || uploadedImage || isLoading ? 'bg-[#38b6ff] text-white shadow-xl hover:bg-blue-500 active:scale-95' : 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'}`}
                            >
                                {isLoading ? <Loader2 className="w-6 h-6 animate-spin" /> : <ArrowRight className={`w-6 h-6 ${isRTL ? 'rotate-180' : ''}`} />}
                            </button>
                        </div>
                    </div>

                    {
                        !recommendations && (
                            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3 animate-in fade-in duration-500">
                                <button onClick={() => handleFindDoctor('nearest')} disabled={isLoading || !canSubmit} className={`py-4 rounded-[1.5rem] font-black uppercase tracking-[0.1em] text-[10px] shadow-sm transition-all flex items-center justify-center gap-3 sm:col-span-2 ${canSubmit && !isLoading ? 'bg-blue-50 dark:bg-blue-900/20 text-[#38b6ff] border border-blue-100 dark:border-blue-800' : 'bg-slate-50 dark:bg-slate-900 text-slate-300 pointer-events-none border border-slate-100 dark:border-slate-800'} ${isRTL ? 'flex-row-reverse' : ''}`}>
                                    <Navigation className="w-4 h-4" /> {t.findNearby}
                                </button>
                                {canFilterNearby && (
                                    <button onClick={() => handleFindDoctor('city')} disabled={isLoading || !canSubmit} className={`py-4 rounded-[1.5rem] font-black uppercase tracking-[0.1em] text-[10px] shadow-sm transition-all flex items-center justify-center gap-3 ${canSubmit && !isLoading ? 'bg-white dark:bg-slate-800 text-[#38b6ff] border border-[#38b6ff]/30 shadow-md' : 'bg-slate-50 dark:bg-slate-900 text-slate-300 pointer-events-none'} ${isRTL ? 'flex-row-reverse' : ''}`}>
                                        <MapPin className="w-4 h-4" /> {t.specialistsIn} {userCity}
                                    </button>
                                )}
                                <button onClick={() => handleFindDoctor('all')} disabled={isLoading || !canSubmit} className={`py-4 rounded-[1.5rem] font-black uppercase tracking-[0.1em] text-[10px] shadow-sm transition-all flex items-center justify-center gap-3 ${canSubmit && !isLoading ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:brightness-110 shadow-lg' : 'bg-slate-50 dark:bg-slate-900 text-slate-300 pointer-events-none'} ${!canFilterNearby ? 'sm:col-span-2' : ''} ${isRTL ? 'flex-row-reverse' : ''}`}>
                                    <Globe className="w-4 h-4" /> {t.wholePakistan}
                                </button>
                            </div>
                        )
                    }
                </div >
            </div >

            {/* â”€â”€ Custom Confirmation Modal â”€â”€ */}
            {showConfirmReset && (
                <div className="absolute inset-0 z-[300] flex items-center justify-center p-6 animate-in fade-in duration-300">
                    <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-md" onClick={() => setShowConfirmReset(false)} />
                    <div className="relative bg-white dark:bg-slate-900 w-full max-w-sm p-8 rounded-[2.5rem] shadow-2xl border border-slate-200 dark:border-slate-800 text-center space-y-6 animate-in zoom-in-95 duration-300">
                        <div className="w-20 h-20 bg-red-50 dark:bg-red-500/10 rounded-[2rem] flex items-center justify-center mx-auto shadow-inner">
                            <Trash2 className="w-10 h-10 text-red-500" />
                        </div>
                        <div className="space-y-2">
                            <h4 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight">Confirm Refresh</h4>
                            <p className={`text-sm font-bold text-slate-500 leading-relaxed ${isRTL ? 'urdu-text' : ''}`}>
                                {t.confirmReset}
                            </p>
                        </div>
                        <div className="flex flex-col gap-3 pt-2">
                            <button
                                onClick={resetChat}
                                className="w-full py-4 bg-red-500 hover:bg-red-600 text-white rounded-2xl font-black uppercase tracking-widest text-xs transition-all active:scale-95 shadow-xl shadow-red-500/20"
                            >
                                Yes, Delete All
                            </button>
                            <button
                                onClick={() => setShowConfirmReset(false)}
                                className="w-full py-4 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-2xl font-black uppercase tracking-widest text-xs transition-all active:scale-95"
                            >
                                No, Keep Chat
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div >
    );
};

export default AIRecordModal;
