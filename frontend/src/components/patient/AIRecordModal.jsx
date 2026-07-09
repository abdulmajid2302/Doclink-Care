import React, { useState, useEffect, useRef } from 'react';
import {
    X, Bot, Sparkles, User, MapPin, Navigation,
    ArrowRight, Mic, ImagePlus, Loader2, Trash2,
    ShieldCheck, Calendar, Globe, Info, Stethoscope,
    Volume2, VolumeX
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { getErrorMessage, TOAST } from '../../utils/toastMessages';
import api, { API_URL } from '../../utils/api';
import { useTranslation } from '../../contexts/TranslationContext';
import CitySelect from '../common/CitySelect';

const translations = {
    en: {
        aiAssistant: "AI Health Assistant",
        aiInitial: "Assalam-o-Alaikum! How can I help you today?",
        detecting: "Detecting...",
        setLocation: "Set Location",
        chooseCity: "Choose your city",
        useMyLocation: "Use my location",
        confirmLocation: "Confirm location",
        locationPrompt: "Select your city so we can find nearby doctors accurately.",
        detectIn: "Detected in",
        risk: "Risk",
        healthGuidance: "Health Tip",
        note: "Note",
        recommendedDoctors: "Recommended Doctors",
        askMore: "Ask more...",
        howFeeling: "How are you feeling?",
        listening: "Listening… speak now",
        stopListening: "Done",
        refiningVoice: "Writing your words in the box…",
        voiceReady: "Check your message, then tap Send",
        editThenSend: "Edit if needed, then tap Send to ask AI",
        findNearby: "Find Nearby Doctors",
        specialistsIn: "Specialists in",
        wholePakistan: "Whole Pakistan",
        confirmReset: "This will clear all messages.",
        clearChat: "Clear Chat",
        cancel: "Cancel",
        assistantAdvisor: "Expert Analysis",
        analyzingHealth: "Analyzing...",
        bookAppointment: "Book Appointment",
        restartSession: "Restart Session?",
        requiredSpecialist: "Required Specialist"
    },
    ur: {
        aiAssistant: "اے آئی ہیلتھ اسسٹنٹ",
        aiInitial: "اسلام علیکم! میں آپ کی کیا مدد کر سکتا ہوں؟",
        detecting: "تلاش جاری ہے...",
        setLocation: "مقام منتخب کریں",
        chooseCity: "اپنا شہر منتخب کریں",
        useMyLocation: "میرا مقام استعمال کریں",
        confirmLocation: "مقام کی تصدیق کریں",
        locationPrompt: "قریبی ڈاکٹرز تلاش کرنے کے لیے اپنا شہر منتخب کریں۔",
        detectIn: "آپ کا مقام",
        risk: "خطرہ",
        healthGuidance: "صحت کے لیے مشورہ",
        note: "نوٹ",
        recommendedDoctors: "تجویز کردہ ڈاکٹرز",
        askMore: "مزید سوالات پوچھیں...",
        howFeeling: "آپ کیسا محسوس کر رہے ہیں؟",
        listening: "سن رہا ہے… بولیں",
        stopListening: "مکمل",
        refiningVoice: "آپ کی بات باکس میں لکھی جا رہی ہے…",
        voiceReady: "پیغام چیک کریں، پھر بھیجیں دبائیں",
        editThenSend: "ضرورت ہو تو درست کریں، پھر بھیجیں دبا کر AI سے پوچھیں",
        findNearby: "قریبی ڈاکٹرز تلاش کریں",
        specialistsIn: "میں ماہرین",
        wholePakistan: "پورے پاکستان میں",
        confirmReset: "یہ تمام چیٹ ختم کر دے گا۔",
        clearChat: "چیٹ صاف کریں",
        cancel: "منسوخ کریں",
        assistantAdvisor: "تجزیہ رپورٹ",
        analyzingHealth: "تجزیہ کیا جا رہا ہے...",
        bookAppointment: "بکنگ کریں",
        restartSession: "نیا سیشن شروع کریں؟",
        requiredSpecialist: "تجویز کردہ ماہرِ امراض"
    },
    sd: {
        aiAssistant: "اي آئي هيلٿ اسسٽنٽ",
        aiInitial: "السلام عليڪم! مان اوهان جي ڪهڙي مدد ڪري سگهان ٿو؟",
        detecting: "ڳولا جاري آهي...",
        setLocation: "مقام چونڊيو",
        chooseCity: "پنهنجو شهر چونڊيو",
        useMyLocation: "منهنجو مقام استعمال ڪريو",
        confirmLocation: "مقام جي تصديق ڪريو",
        locationPrompt: "ويجها ڊاڪٽر ڳولڻ لاءِ پنهنجو شهر چونڊيو.",
        detectIn: "توهان جو مقام",
        risk: "خطرو",
        healthGuidance: "صحت لاءِ صلاح",
        note: "نوٽ",
        recommendedDoctors: "تجويز ڪيل ڊاڪٽر",
        askMore: "وڌيڪ سوال پڇو...",
        howFeeling: "توهان ڪيئن محسوس ڪري رهيا آهيو؟",
        listening: "ٻڌي رهيو آهي… ڳالهايو",
        stopListening: "ٿي ويو",
        refiningVoice: "توهان جي ڳالهه باڪس ۾ لکي پئي وڃي…",
        voiceReady: "پيغام چيڪ ڪريو، پوءِ موڪليو دٻايو",
        editThenSend: "جي ضرورت هجي ته درست ڪريو، پوءِ موڪليو دٻائي AI کان پڇو",
        findNearby: "ويجها ڊاڪٽر ڳوليو",
        specialistsIn: "۾ ماهر",
        wholePakistan: "سڄي پاڪستان ۾",
        confirmReset: "هي سڀ چيٽ ختم ڪري ڇڏيندو.",
        clearChat: "چيٽ صاف ڪريو",
        cancel: "رد ڪريو",
        assistantAdvisor: "تجزيي جي رپورٽ",
        analyzingHealth: "تجزيي ٿي رهيو آهي...",
        bookAppointment: "بڪنگ ڪريو",
        restartSession: "نئون سيشن شروع ڪريون؟",
        requiredSpecialist: "تجويز ڪيل ماهرِ امراض"
    }
};

const formattedApiUrl = API_URL.replace(/\/$/, "");
const getProfileImageUrl = (profileImage) => {
    if (!profileImage) return null;
    if (profileImage.startsWith('http')) return profileImage;
    return `${formattedApiUrl}/${profileImage.replace(/\\/g, '/').replace(/^\//, '')}`;
};

const DoctorCard = ({ doctor, reason, t, isRTL, onBookDoctor }) => {
    const fee = doctor.consultationFee || doctor.displayFee || doctor.fee;
    const city = doctor.city || doctor.displayCity || 'Pakistan';
    const exp = doctor.experience ? (typeof doctor.experience === 'string' ? doctor.experience : `${doctor.experience} yrs`) : null;
    return (
        <div className="group bg-white dark:bg-slate-900 p-4 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between h-full">
            <div className="space-y-3">
                <div className={`flex items-center gap-3 ${isRTL ? 'flex-row-reverse' : ''}`}>
                    <div className="w-14 h-14 rounded-2xl overflow-hidden bg-gradient-to-br from-slate-100 to-blue-50 border-2 border-[#38b6ff]/20 shrink-0">
                        {doctor.profileImage ? (
                            <img src={getProfileImageUrl(doctor.profileImage)} alt={doctor.name} className="w-full h-full object-cover" />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center">
                                <User className="w-7 h-7 text-[#38b6ff]/40" />
                            </div>
                        )}
                    </div>
                    <div className={`flex-1 min-w-0 ${isRTL ? 'text-right' : ''}`}>
                        <h4 className="text-xs font-black text-slate-900 dark:text-white truncate uppercase tracking-tight">{doctor.name}</h4>
                        <p className="text-[10px] font-bold text-[#38b6ff] uppercase mt-0.5">{doctor.specialization || doctor.specialty}</p>
                        <div className={`flex items-center gap-2 mt-1 flex-wrap ${isRTL ? 'flex-row-reverse' : ''}`}>
                            {city && <span className="text-[9px] text-slate-400 font-bold flex items-center gap-0.5"><MapPin className="w-2.5 h-2.5" />{city}</span>}
                            {exp && <span className="text-[9px] text-slate-400 font-bold">{exp}</span>}
                            {fee && fee !== 'N/A' && <span className="text-[9px] font-black text-emerald-600">PKR {fee}</span>}
                        </div>
                    </div>
                </div>
                {reason && (
                    <div className="p-3 bg-blue-50/60 dark:bg-blue-950/20 rounded-2xl border border-blue-100 dark:border-blue-900/40 text-[10px] text-blue-700 dark:text-blue-300 font-semibold italic leading-relaxed">
                        {reason}
                    </div>
                )}
            </div>
            <button
                onClick={() => onBookDoctor && onBookDoctor(doctor)}
                className="mt-4 w-full py-2.5 bg-[#38b6ff] hover:bg-blue-500 active:scale-95 text-white rounded-2xl text-[10px] font-black uppercase tracking-wider transition-all duration-200 flex items-center justify-center gap-1.5 shrink-0 shadow-md shadow-blue-200 dark:shadow-blue-900/30"
            >
                <Calendar className="w-3.5 h-3.5" /> {t?.bookAppointment || 'Book Appointment'}
            </button>
        </div>
    );
};

const TypingMessage = ({ message }) => {
    const [displayedText, setDisplayedText] = useState('');
    useEffect(() => {
        if (!message) return;
        let i = 0;
        const timer = setInterval(() => {
            setDisplayedText(message.slice(0, i));
            i++;
            if (i > message.length) clearInterval(timer);
        }, 10);
        return () => clearInterval(timer);
    }, [message]);
    return <span>{displayedText}</span>;
};

const AIRecordModal = ({
    isOpen,
    onClose,
    t: propT = {},
    isRTL: propIsRTL,
    userCity,
    locationStatus,
    hasConfirmedLocation = false,
    confirmLocation,
    onRequestLocation,
    onBookDoctor,
}) => {
    const { language: lang } = useTranslation();
    const activeLang = (lang === 'ur' || lang === 'sd') ? lang : 'en';
    const t = { ...translations[activeLang], ...propT };
    const isRTL = propIsRTL !== undefined ? propIsRTL : (activeLang === 'ur' || activeLang === 'sd');

    const [description, setDescription] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [chatHistory, setChatHistory] = useState([
        { role: 'assistant', content: translations[activeLang]?.aiInitial || 'Assalam-o-Alaikum! How can I help you today?' }
    ]);

    // Update greeting message whenever the language changes
    useEffect(() => {
        const greeting = translations[activeLang]?.aiInitial || 'Assalam-o-Alaikum! How can I help you today?';
        setChatHistory(prev => {
            // Only update the very first assistant message (the greeting)
            if (prev.length > 0 && prev[0].role === 'assistant') {
                const updated = [...prev];
                updated[0] = { ...updated[0], content: greeting };
                return updated;
            }
            return prev;
        });
    }, [activeLang]);
    const [uploadedImage, setUploadedImage] = useState(null);
    const [imagePreviewOpen, setImagePreviewOpen] = useState(false);
    const [showLocationModal, setShowLocationModal] = useState(false);
    const [pendingCity, setPendingCity] = useState('');
    const [isLocating, setIsLocating] = useState(false);
    const [activeFilter, setActiveFilter] = useState('all');
    const [recommendations, setRecommendations] = useState(null);
    const [showConfirmReset, setShowConfirmReset] = useState(false);
    const [isRecording, setIsRecording] = useState(false);
    const [isTranscribing, setIsTranscribing] = useState(false);
    const [recordingDuration, setRecordingDuration] = useState(0);
    const [liveInterim, setLiveInterim] = useState('');
    const [voiceDraftReady, setVoiceDraftReady] = useState(false);
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [speakingIndex, setSpeakingIndex] = useState(null);

    const chatEndRef = useRef(null);
    const fileInputRef = useRef(null);
    const textareaRef = useRef(null);
    const lastMessageRef = useRef(null);
    const mediaRecorderRef = useRef(null);
    const audioChunksRef = useRef([]);
    const recordingIntervalRef = useRef(null);
    const ttsAudioRef = useRef(null);
    const recognitionRef = useRef(null);
    const baseTextBeforeVoiceRef = useRef('');
    const finalLiveTranscriptRef = useRef('');
    const descriptionRef = useRef('');

    useEffect(() => {
        descriptionRef.current = description;
    }, [description]);

    const resizeTextarea = () => {
        const el = textareaRef.current;
        if (!el) return;
        el.style.height = 'auto';
        el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
    };

    useEffect(() => {
        resizeTextarea();
    }, [description, liveInterim, isRecording]);

    const stopLiveRecognition = () => {
        const recognition = recognitionRef.current;
        if (!recognition) return;
        try {
            recognition.onresult = null;
            recognition.onerror = null;
            recognition.onend = null;
            recognition.stop();
        } catch {
            // ignore
        }
        recognitionRef.current = null;
    };

    const applyLiveTranscript = (finalPart, interimPart = '') => {
        const base = baseTextBeforeVoiceRef.current.trim();
        const spokenFinal = (finalPart || '').replace(/\s+/g, ' ').trim();
        const interim = (interimPart || '').replace(/\s+/g, ' ').trim();
        // Show finals + interim together in the input so the user sees words immediately
        const spokenVisible = [spokenFinal, interim].filter(Boolean).join(spokenFinal && interim ? ' ' : '');
        const next = [base, spokenVisible].filter(Boolean).join(base && spokenVisible ? ' ' : '');
        setDescription(next);
        setLiveInterim(interim);
    };

    useEffect(() => {
        return () => {
            if (recordingIntervalRef.current) clearInterval(recordingIntervalRef.current);
            stopLiveRecognition();
            if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
                try { mediaRecorderRef.current.stop(); } catch { /* ignore */ }
            }
            if (ttsAudioRef.current) {
                ttsAudioRef.current.pause();
                ttsAudioRef.current = null;
            }
        };
    }, []);

    useEffect(() => {
        if (!isOpen) {
            setShowLocationModal(false);
            stopLiveRecognition();
            if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
                try {
                    mediaRecorderRef.current.onstop = null;
                    mediaRecorderRef.current.stop();
                    mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
                } catch { /* ignore */ }
            }
            if (recordingIntervalRef.current) {
                clearInterval(recordingIntervalRef.current);
                recordingIntervalRef.current = null;
            }
            setIsRecording(false);
            setIsTranscribing(false);
            setLiveInterim('');
            return;
        }

        setPendingCity(userCity || '');

        if (!userCity || locationStatus === 'fallback' || !hasConfirmedLocation) {
            setShowLocationModal(true);
        }
    }, [isOpen, userCity, locationStatus, hasConfirmedLocation]);

    const handleDetectLocation = async () => {
        if (!onRequestLocation) return;

        setIsLocating(true);
        try {
            const result = await onRequestLocation(true);
            if (result?.city) {
                setPendingCity(result.city);
                if (result.status === 'found' && result.source !== 'blocked') {
                    setShowLocationModal(false);
                }
            }
        } catch {
            toast.error(t?.setLocation || 'Could not detect location. Please choose your city.');
        } finally {
            setIsLocating(false);
        }
    };

    const handleConfirmCity = () => {
        const city = pendingCity || userCity;
        if (!city) {
            toast.error(t?.chooseCity || 'Please select your city');
            return;
        }

        confirmLocation?.(city);
        setShowLocationModal(false);
    };

    useEffect(() => {
        if (!isLoading && chatHistory.length > 1) {
            const lastMsg = chatHistory[chatHistory.length - 1];
            if (lastMsg.role === 'assistant' && lastMessageRef.current) {
                lastMessageRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
                return;
            }
        }
        if (chatEndRef.current) {
            chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [chatHistory, isLoading]);

    const processImageFile = async (file) => {
        if (!file) return;
        const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];
        if (!allowedTypes.includes(file.type) && !file.type.startsWith('image/')) {
            toast.error('Please upload a valid image file (JPG, PNG, or WebP)');
            return;
        }
        try {
            toast.loading('Processing image for analysis...', { id: 'img-load' });
            const compressedBase64 = await new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.readAsDataURL(file);
                reader.onload = (event) => {
                    const img = new Image();
                    img.src = event.target.result;
                    img.onload = () => {
                        const canvas = document.createElement('canvas');
                        let { width, height } = img;
                        // Use higher resolution (1280px) for better AI analysis accuracy
                        const maxSide = 1280;
                        if (width > height && width > maxSide) { height = Math.round(height * maxSide / width); width = maxSide; }
                        else if (height > maxSide) { width = Math.round(width * maxSide / height); height = maxSide; }
                        canvas.width = width; canvas.height = height;
                        const ctx = canvas.getContext('2d');
                        ctx.drawImage(img, 0, 0, width, height);
                        // Higher quality (0.85) so AI can see details clearly
                        resolve(canvas.toDataURL('image/jpeg', 0.85).split(',')[1]);
                    };
                    img.onerror = reject;
                };
                reader.onerror = reject;
            });
            toast.dismiss('img-load');
            toast.success('Image ready! You can describe what you need or just send it.');
            setUploadedImage({ file, preview: URL.createObjectURL(file), base64: compressedBase64, mimeType: 'image/jpeg' });
        } catch {
            toast.dismiss('img-load');
            toast.error('Image could not be processed. Please try another photo.');
        }
    };

    const handleImageSelect = async (e) => {
        const file = e.target.files?.[0];
        if (file) await processImageFile(file);
        // Reset input so same file can be re-selected
        e.target.value = '';
    };

    const removeImage = () => {
        if (uploadedImage?.preview) URL.revokeObjectURL(uploadedImage.preview);
        setUploadedImage(null);
    };

    const handleFindDoctor = async (filterOverride, voiceText) => {
        // voiceText: passed directly from voice transcription (bypasses description state)
        const textToSend = voiceText || description;
        if (isLoading || (!textToSend.trim() && !uploadedImage)) return;

        const filter = filterOverride || activeFilter;
        setIsLoading(true);
        setActiveFilter(filter);

        const currentDesc = textToSend;
        const newHistory = [...chatHistory, { role: 'user', content: currentDesc, image: uploadedImage?.preview }];
        setChatHistory(newHistory);
        setDescription(''); // Clear input after sending
        setVoiceDraftReady(false);

        try {
            const res = await api('/api/patient/ai-recommend', {
                method: 'POST',
                skipAuth: true,
                body: {
                    description: currentDesc,
                    filterType: (filter === 'nearest' || filter === 'city') ? 'nearby' : 'all',
                    userCity: (filter === 'nearest' || filter === 'city') ? userCity : null,
                    imageBase64: uploadedImage?.base64 || null,
                    imageMimeType: uploadedImage?.mimeType || null,
                    history: newHistory.map(m => ({ role: m.role, content: m.analysis ? (m.analysis.message || m.analysis.explanation || '') : (m.content || '') })).filter(m => m.content),
                    preferredLanguage: activeLang
                }
            });

            if (res.success) {
                if (res.data.isClarificationNeeded) {
                    // Try every possible field the AI might have put the question in
                    const clarificationText =
                        res.data.followUpQuestion ||
                        res.data.message ||
                        res.data.explanation ||
                        'Please provide more details so I can help you better.';
                    setChatHistory(prev => [...prev, { role: 'assistant', content: clarificationText }]);
                    setRecommendations(null);
                } else {
                    const aiContent = res.data.message || res.data.explanation || '';
                    const aiResponse = {
                        role: 'assistant',
                        content: aiContent,
                        analysis: res.data
                    };
                    // Only add to chat if there is actual content or doctor recommendations
                    if (aiContent || (res.data.recommendedDoctors && res.data.recommendedDoctors.length > 0)) {
                        setChatHistory(prev => [...prev, aiResponse]);
                        setRecommendations(res.data);
                    } else {
                        // Fallback: AI returned success but empty content — treat as clarification
                        const fallback = res.data.recommendedAction || res.data.disclaimer || 'I need a bit more detail to help you — could you describe your symptoms further?';
                        setChatHistory(prev => [...prev, { role: 'assistant', content: fallback }]);
                    }
                }
                setUploadedImage(null);
            } else {
                toast.error(getErrorMessage(res, TOAST.aiUnavailable), { duration: 4000 });
            }
        } catch (error) {
            toast.error(getErrorMessage(error, TOAST.aiUnavailable), { duration: 4000 });
        } finally {
            setIsLoading(false);
        }
    };


    const resetChat = () => {
        setChatHistory([{ role: 'assistant', content: t?.aiInitial || 'Ready for a new session.' }]);
        setRecommendations(null);
        setDescription('');
        setUploadedImage(null);
        setVoiceDraftReady(false);
        setShowConfirmReset(false);
    };

    const startRecording = async () => {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            toast.error('Microphone access is not supported by your browser.');
            return;
        }

        try {
            stopSpeech();
            stopLiveRecognition();

            baseTextBeforeVoiceRef.current = descriptionRef.current.trim();
            finalLiveTranscriptRef.current = '';
            setLiveInterim('');
            setVoiceDraftReady(false);

            const stream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    channelCount: 1,
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true,
                }
            });

            audioChunksRef.current = [];

            const mimeTypes = [
                'audio/webm;codecs=opus',
                'audio/ogg;codecs=opus',
                'audio/webm',
                'audio/mp4',
            ];
            const supportedMime = mimeTypes.find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t)) || '';

            if (window.MediaRecorder) {
                const mediaRecorder = new MediaRecorder(stream, {
                    ...(supportedMime ? { mimeType: supportedMime } : {}),
                    audioBitsPerSecond: 128000,
                });
                mediaRecorderRef.current = mediaRecorder;

                mediaRecorder.ondataavailable = (event) => {
                    if (event.data.size > 0) {
                        audioChunksRef.current.push(event.data);
                    }
                };

                mediaRecorder.onstop = async () => {
                    stream.getTracks().forEach(track => track.stop());
                    const mimeType = mediaRecorder.mimeType || supportedMime || 'audio/webm';
                    const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
                    audioChunksRef.current = [];
                    await uploadAndTranscribe(audioBlob, mimeType);
                };

                mediaRecorder.start(250);
            } else {
                mediaRecorderRef.current = null;
            }

            // Live dictation: Web Speech API writes into the input while speaking
            const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
            if (SpeechRecognitionAPI) {
                const langCandidates = activeLang === 'en'
                    ? ['ur-PK', 'ur', 'en-PK', 'en-US', 'hi-IN']
                    : ['ur-PK', 'ur', 'hi-IN', 'en-PK', 'en-US'];
                let langIndex = 0;

                const recognition = new SpeechRecognitionAPI();
                recognition.continuous = true;
                recognition.interimResults = true;
                recognition.maxAlternatives = 1;
                recognition.lang = langCandidates[langIndex];

                recognition.onresult = (event) => {
                    let interim = '';
                    let sessionFinals = '';
                    for (let i = 0; i < event.results.length; i++) {
                        const result = event.results[i];
                        const piece = (result[0]?.transcript || '').trim();
                        if (!piece) continue;
                        if (result.isFinal) sessionFinals = `${sessionFinals} ${piece}`.trim();
                        else interim = `${interim} ${piece}`.trim();
                    }

                    // If recognition restarted, event.results resets — keep earlier committed text
                    const prev = finalLiveTranscriptRef.current.trim();
                    let merged = sessionFinals;
                    if (prev && sessionFinals && !sessionFinals.includes(prev) && !prev.includes(sessionFinals)) {
                        merged = `${prev} ${sessionFinals}`.replace(/\s+/g, ' ').trim();
                    } else if (prev && !sessionFinals) {
                        merged = prev;
                    } else if (sessionFinals) {
                        merged = sessionFinals;
                    } else {
                        merged = prev;
                    }

                    finalLiveTranscriptRef.current = merged;
                    applyLiveTranscript(merged, interim);
                };

                recognition.onerror = (event) => {
                    const err = event.error;
                    if (err === 'not-allowed') {
                        toast.error('Microphone permission denied. Please allow microphone access.');
                        return;
                    }
                    if (err === 'language-not-supported' || err === 'service-not-allowed') {
                        langIndex += 1;
                        if (langIndex < langCandidates.length) {
                            try {
                                recognition.lang = langCandidates[langIndex];
                                recognition.start();
                            } catch { /* ignore */ }
                        }
                        return;
                    }
                    // no-speech / aborted / network — keep trying via onend restart
                };

                recognition.onend = () => {
                    const stillRecording = mediaRecorderRef.current
                        ? mediaRecorderRef.current.state === 'recording'
                        : Boolean(recognitionRef.current);
                    if (stillRecording && recognitionRef.current === recognition) {
                        try {
                            recognition.start();
                        } catch { /* ignore */ }
                    }
                };

                recognitionRef.current = recognition;
                try {
                    recognition.start();
                } catch (startErr) {
                    console.warn('SpeechRecognition start failed, will rely on Whisper after Done:', startErr);
                }
            } else {
                toast((isRTL
                    ? 'لائیو ٹائپنگ اس براؤزر میں نہیں چلتی — بولیں، Done دبائیں، پھر باکس میں متن آئے گا۔'
                    : 'Live typing is limited in this browser — speak, tap Done, then text will appear in the box.'),
                    { icon: '🎤', duration: 3500 });
            }

            setIsRecording(true);
            setRecordingDuration(0);
            // Seed input so user sees the box is active
            if (!descriptionRef.current.trim()) {
                setDescription(baseTextBeforeVoiceRef.current);
            }
            requestAnimationFrame(() => textareaRef.current?.focus());

            recordingIntervalRef.current = setInterval(() => {
                setRecordingDuration(prev => prev + 1);
            }, 1000);
        } catch (error) {
            console.error('Microphone error:', error);
            stopLiveRecognition();
            if (error.name === 'NotAllowedError') {
                toast.error('Microphone permission denied. Please allow microphone access in your browser settings.');
            } else if (error.name === 'NotFoundError') {
                toast.error('No microphone found. Please connect a microphone.');
            } else {
                toast.error('Could not access microphone. Please try again.');
            }
        }
    };

    const stopRecording = () => {
        stopLiveRecognition();
        setLiveInterim('');

        // Keep whatever live text we already have visible immediately
        const liveSoFar = finalLiveTranscriptRef.current.trim();
        if (liveSoFar) {
            const base = baseTextBeforeVoiceRef.current.trim();
            const next = [base, liveSoFar].filter(Boolean).join(base && liveSoFar ? ' ' : '');
            setDescription(next);
        }

        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
            try {
                mediaRecorderRef.current.stop();
            } catch {
                mediaRecorderRef.current.stream?.getTracks?.().forEach(track => track.stop());
                // No MediaRecorder stop callback — still try Whisper path if chunks exist
                const chunks = audioChunksRef.current;
                if (chunks.length) {
                    const blob = new Blob(chunks, { type: 'audio/webm' });
                    audioChunksRef.current = [];
                    uploadAndTranscribe(blob, 'audio/webm');
                } else if (liveSoFar) {
                    setVoiceDraftReady(true);
                }
            }
        } else if (liveSoFar) {
            // Speech-only mode (no MediaRecorder)
            setVoiceDraftReady(true);
            toast.success(t?.voiceReady || 'Check your message, then tap Send');
        } else {
            toast.error(isRTL ? 'آواز سمجھ نہیں آئی، دوبارہ کوشش کریں۔' : 'Could not understand audio. Please speak clearly and try again.');
        }

        if (recordingIntervalRef.current) {
            clearInterval(recordingIntervalRef.current);
            recordingIntervalRef.current = null;
        }
        setIsRecording(false);
    };

    const uploadAndTranscribe = async (audioBlob, mimeType) => {
        const liveText = finalLiveTranscriptRef.current.trim();
        const base = baseTextBeforeVoiceRef.current.trim();
        const hasUsableAudio = audioBlob && audioBlob.size > 1200;

        const putDraftInInput = (spoken) => {
            const next = [base, spoken].filter(Boolean).join(base && spoken ? ' ' : '');
            setDescription(next);
            setLiveInterim('');
            finalLiveTranscriptRef.current = spoken;
            setVoiceDraftReady(Boolean(next.trim()));
            toast.success(t?.voiceReady || 'Check your message, then tap Send');
            requestAnimationFrame(() => {
                resizeTextarea();
                const el = textareaRef.current;
                if (el) {
                    el.focus();
                    const len = el.value.length;
                    try { el.setSelectionRange(len, len); } catch { /* ignore */ }
                }
            });
        };

        const pickBestTranscript = (whisperText, live) => {
            const whisper = (whisperText || '').trim();
            const liveT = (live || '').trim();
            if (!whisper) return liveT;
            if (!liveT) return whisper;
            const hasArabic = (s) => /[\u0600-\u06FF]/.test(s);
            const romanUrdu = (s) => /\b(hai|hain|mujhe|aap|kya|kia|mein|main|dard|bukhar|pet|sar|takleef)\b/i.test(s);
            // If Whisper kept Urdu but live browser forced English, always prefer Whisper
            if ((hasArabic(whisper) || romanUrdu(whisper)) && !hasArabic(liveT) && !romanUrdu(liveT)) {
                return whisper;
            }
            return whisper;
        };

        // Tiny audio: keep whatever live dictation already wrote — never auto-send
        if (!hasUsableAudio) {
            if (liveText) {
                putDraftInInput(liveText);
            } else {
                toast.error(isRTL ? 'آواز سمجھ نہیں آئی، دوبارہ کوشش کریں۔' : 'Could not understand audio. Please speak clearly and try again.');
            }
            return;
        }

        setIsTranscribing(true);
        const formData = new FormData();
        const ext = (mimeType || 'audio/webm').includes('ogg') ? '.ogg'
            : (mimeType || '').includes('mp4') || (mimeType || '').includes('m4a') ? '.m4a'
            : '.webm';
        formData.append('audio', audioBlob, `symptom-voice${ext}`);
        formData.append('preferredLanguage', activeLang);
        if (liveText) formData.append('liveTranscript', liveText);

        try {
            const res = await api('/api/patient/ai/transcribe', {
                method: 'POST',
                skipAuth: true,
                body: formData
            });

            if (res.success && (res.text || liveText)) {
                // Prefer server text (Urdu-aware Whisper). Never auto-send — user taps Send.
                putDraftInInput(pickBestTranscript(res.text, liveText) || liveText);
            } else if (liveText) {
                putDraftInInput(liveText);
            } else {
                toast.error(isRTL ? 'آواز سمجھ نہیں آئی، دوبارہ کوشش کریں۔' : 'Could not understand audio. Please speak clearly and try again.');
            }
        } catch (error) {
            console.error('Transcription error:', error);
            if (liveText) {
                putDraftInInput(liveText);
            } else {
                toast.error(isRTL ? 'آواز تبدیل نہیں ہو سکی۔' : 'Could not understand your voice. Please try again.');
            }
        } finally {
            setIsTranscribing(false);
        }
    };


    const speakText = async (text, index) => {
        if (isSpeaking && speakingIndex === index) {
            stopSpeech();
            return;
        }
        if (ttsAudioRef.current) {
            ttsAudioRef.current.pause();
            ttsAudioRef.current = null;
        }
        if (!text || !text.trim()) return;
        setIsSpeaking(true);
        setSpeakingIndex(index);

        const cleanText = text.replace(/[*#_`~]/g, '').substring(0, 4000);
        let objectUrl = null;

        try {
            const response = await fetch(`${API_URL.replace(/\/$/, '')}/api/patient/ai/speech`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text: cleanText }),
            });

            if (!response.ok) throw new Error(`Server error: ${response.status}`);

            // ── STREAMING PLAYBACK via MediaSource ──────────────────────────────
            // Starts playing the moment the FIRST audio bytes arrive from the
            // server stream — no waiting for the full file to download.
            if ('MediaSource' in window && MediaSource.isTypeSupported('audio/mpeg')) {
                const mediaSource = new MediaSource();
                objectUrl = URL.createObjectURL(mediaSource);
                const audio = new Audio(objectUrl);
                ttsAudioRef.current = audio;

                const cleanup = () => {
                    URL.revokeObjectURL(objectUrl);
                    setIsSpeaking(false);
                    setSpeakingIndex(null);
                    ttsAudioRef.current = null;
                };
                audio.onended = cleanup;
                audio.onerror = cleanup;

                mediaSource.addEventListener('sourceopen', async () => {
                    let sourceBuffer;
                    try {
                        sourceBuffer = mediaSource.addSourceBuffer('audio/mpeg');
                    } catch (e) {
                        console.error('MediaSource buffer error:', e);
                        return;
                    }

                    const reader = response.body.getReader();

                    const pumpChunk = async () => {
                        try {
                            const { done, value } = await reader.read();
                            if (done) {
                                // End stream after buffer finishes updating
                                const endStream = () => {
                                    if (mediaSource.readyState === 'open') mediaSource.endOfStream();
                                };
                                if (sourceBuffer.updating) sourceBuffer.addEventListener('updateend', endStream, { once: true });
                                else endStream();
                                return;
                            }
                            // Wait for previous append to finish before appending next
                            if (sourceBuffer.updating) {
                                await new Promise(r => sourceBuffer.addEventListener('updateend', r, { once: true }));
                            }
                            sourceBuffer.appendBuffer(value);
                            sourceBuffer.addEventListener('updateend', pumpChunk, { once: true });
                        } catch (e) {
                            console.error('Chunk pump error:', e);
                        }
                    };

                    pumpChunk();
                });

                // Start playback — browser plays as soon as enough data is buffered
                audio.play().catch(e => console.error('Audio play error:', e));

            } else {
                // ── FALLBACK: Full blob for browsers without MediaSource ──────────
                const blob = await response.blob();
                objectUrl = URL.createObjectURL(blob);
                const audio = new Audio(objectUrl);
                ttsAudioRef.current = audio;
                const cleanup = () => { URL.revokeObjectURL(objectUrl); setIsSpeaking(false); setSpeakingIndex(null); ttsAudioRef.current = null; };
                audio.onended = cleanup;
                audio.onerror = cleanup;
                await audio.play();
            }

        } catch (error) {
            if (objectUrl) URL.revokeObjectURL(objectUrl);
            console.error('TTS Error:', error);
            // ── LAST RESORT: Browser built-in SpeechSynthesis ───────────────────
            try {
                const utterance = new SpeechSynthesisUtterance(text.substring(0, 2000));
                const arabicScript = /[\u0600-\u06FF]/.test(text);
                if (arabicScript) {
                    const urduVoice = window.speechSynthesis.getVoices().find(v => v.lang.startsWith('ur') || v.lang.startsWith('ar'));
                    if (urduVoice) { utterance.voice = urduVoice; utterance.lang = urduVoice.lang; }
                    utterance.rate = 0.9;
                }
                utterance.onend = () => { setIsSpeaking(false); setSpeakingIndex(null); };
                utterance.onerror = () => { setIsSpeaking(false); setSpeakingIndex(null); };
                window.speechSynthesis.speak(utterance);
            } catch {
                toast.error('Could not play audio. Please try again.');
                setIsSpeaking(false);
                setSpeakingIndex(null);
            }
        }
    };

    const stopSpeech = () => {
        if (ttsAudioRef.current) {
            ttsAudioRef.current.pause();
            ttsAudioRef.current = null;
        }
        setIsSpeaking(false);
        setSpeakingIndex(null);
    };

    const toggleRecording = () => {
        if (isRecording) {
            stopRecording();
        } else {
            startRecording();
        }
    };

    if (!isOpen) return null;

    const canSubmit = description.trim() || uploadedImage;
    const canFilterNearby = Boolean(userCity) && locationStatus === 'found';

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden p-4">
            <style dangerouslySetInnerHTML={{ __html: `.urdu-font { font-family: 'Scheherazade New', 'Noto Naskh Arabic', 'Segoe UI', Tahoma, Arial, sans-serif; }` }} />

            {/* Backdrop */}
            <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity" onClick={onClose} />

            {/* Full-screen image preview overlay */}
            {imagePreviewOpen && uploadedImage && (
                <div className="absolute inset-0 z-[200] bg-black/90 flex items-center justify-center p-6" onClick={() => setImagePreviewOpen(false)}>
                    <button className="absolute top-5 right-5 text-white/70 hover:text-white" onClick={() => setImagePreviewOpen(false)}><X className="w-7 h-7" /></button>
                    <img src={uploadedImage.preview} alt="Symptom" className="max-w-full max-h-full rounded-2xl object-contain shadow-2xl" onClick={e => e.stopPropagation()} />
                </div>
            )}

            {showLocationModal && (
                <div className="absolute inset-0 z-[250] flex items-start justify-center p-4 pt-16 sm:pt-20 animate-in fade-in duration-300">
                    <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]" onClick={() => hasConfirmedLocation && setShowLocationModal(false)} aria-hidden="true" />
                    <div className={`relative w-full max-w-md bg-white dark:bg-slate-900 rounded-[1.75rem] shadow-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4 ${isRTL ? 'text-right' : 'text-left'}`}>
                        <div className={`flex items-start justify-between gap-3 ${isRTL ? 'flex-row-reverse' : ''}`}>
                            <div className={`flex items-center gap-3 min-w-0 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                <div className="w-11 h-11 rounded-2xl bg-[#38b6ff] flex items-center justify-center shrink-0">
                                    <MapPin className="w-5 h-5 text-white" />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-tight">{t?.chooseCity || 'Choose your city'}</p>
                                    <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-1 leading-snug">{t?.locationPrompt || 'Select your city so we can find nearby doctors accurately.'}</p>
                                </div>
                            </div>
                            {hasConfirmedLocation && (
                                <button
                                    type="button"
                                    onClick={() => setShowLocationModal(false)}
                                    className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
                                    aria-label="Close location picker"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            )}
                        </div>

                        <CitySelect
                            value={pendingCity || userCity || ''}
                            onChange={setPendingCity}
                            placeholder={t?.chooseCity || 'Choose your city'}
                        />

                        <div className={`flex flex-col sm:flex-row gap-2.5 ${isRTL ? 'sm:flex-row-reverse' : ''}`}>
                            <button
                                type="button"
                                onClick={handleDetectLocation}
                                disabled={isLocating || locationStatus === 'detecting'}
                                className={`flex-1 py-3 px-4 rounded-xl border border-[#38b6ff]/30 text-[#38b6ff] bg-[#38b6ff]/5 font-black uppercase tracking-widest text-[10px] transition-all disabled:opacity-60 flex items-center justify-center gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}
                            >
                                {(isLocating || locationStatus === 'detecting') ? <Loader2 className="w-4 h-4 animate-spin" /> : <Navigation className="w-4 h-4" />}
                                {t?.useMyLocation || 'Use my location'}
                            </button>
                            <button
                                type="button"
                                onClick={handleConfirmCity}
                                className="flex-1 py-3 px-4 rounded-xl bg-[#38b6ff] text-white font-black uppercase tracking-widest text-[10px] shadow-lg shadow-blue-500/20"
                            >
                                {t?.confirmLocation || 'Confirm location'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <div className={`relative bg-white dark:bg-slate-950 w-full max-w-2xl h-auto max-h-[90vh] rounded-[2.5rem] shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col transition-all duration-300 animate-in zoom-in-95 overflow-hidden ${isRTL ? 'local-font text-right' : 'text-left'}`} dir={isRTL ? 'rtl' : 'ltr'}>

                {/* Header */}
                <div className={`px-5 py-4 sm:px-8 sm:py-5 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-white dark:bg-slate-950 sticky top-0 z-20 ${isRTL ? 'flex-row-reverse' : ''}`}>
                    <div className={`flex items-center gap-3 sm:gap-4 flex-1 min-w-0 ${isRTL ? 'flex-row-reverse' : ''}`}>
                        <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-[#38b6ff] text-white flex items-center justify-center shadow-lg shrink-0"><Bot className="w-5 h-5 sm:w-6 sm:h-6" /></div>
                        <div className={`min-w-0 flex-1 ${isRTL ? 'text-right' : 'text-left'}`}>
                            <h2 className="text-base sm:text-xl font-black text-slate-800 dark:text-white leading-tight truncate tracking-tight uppercase">
                                {t?.aiAssistant || 'AI Health Assistant'}
                            </h2>
                            <div className={`flex items-center gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                {locationStatus === 'detecting' || isLocating ? (
                                    <p className="text-[9px] sm:text-[10px] font-bold text-amber-500 uppercase tracking-widest flex items-center gap-1"><Loader2 className="w-2.5 h-2.5 animate-spin" /> {t?.detecting || 'Detecting...'}</p>
                                ) : (
                                    <button onClick={() => setShowLocationModal(true)} className="text-[9px] sm:text-[10px] font-bold text-emerald-500 uppercase tracking-widest hover:text-[#38b6ff] transition-colors">{userCity || t?.setLocation || 'Set Location'}</button>
                                )}
                            </div>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <button onClick={() => chatHistory.length > 1 ? setShowConfirmReset(true) : resetChat()} className="p-2 text-slate-500 hover:text-[#38b6ff] transition-all"><Trash2 className="w-5 h-5" /></button>
                        <button onClick={onClose} className="p-2 text-slate-500 hover:text-red-500 transition-all"><X className="w-5 h-5 sm:w-6 sm:h-6" /></button>
                    </div>
                </div>

                {/* Body Content */}
                <div className="flex-1 overflow-y-auto p-5 sm:p-8 no-scrollbar pb-10 sm:pb-8">
                    <div className="space-y-8">
                        {chatHistory.map((msg, index) => {
                            const isLast = index === chatHistory.length - 1;
                            return (
                                <div key={index} ref={isLast ? lastMessageRef : null} className={`flex ${msg.role === 'user' ? (isRTL ? 'justify-start' : 'justify-end') : (isRTL ? 'justify-end' : 'justify-start')} animate-in fade-in slide-in-from-bottom-2`}>
                                    <div className={`max-w-[95%] sm:max-w-[85%] rounded-3xl ${msg.role === 'user' ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 p-4 sm:px-6 rounded-br-sm' : msg.analysis ? 'w-full' : 'bg-white dark:bg-slate-900 p-4 sm:px-6 shadow-xl border border-slate-100 dark:border-slate-800 rounded-bl-sm'}`}>

                                        {msg.role === 'assistant' && !msg.analysis && (
                                            <div className="flex items-center justify-between gap-2 mb-2">
                                                <div className="flex items-center gap-2">
                                                    <Sparkles className="w-4 h-4 text-[#38b6ff]" />
                                                    <span className="text-[10px] font-black uppercase text-[#38b6ff]">{t?.aiAssistant || 'AI Health Assistant'}</span>
                                                </div>
                                                {msg.content && (
                                                    <button
                                                        onClick={() => speakText(msg.content, index)}
                                                        className={`p-1.5 rounded-lg transition-all active:scale-95 ${isSpeaking && speakingIndex === index ? 'text-red-500 bg-red-50 hover:bg-red-100' : 'text-slate-400 hover:text-[#38b6ff] hover:bg-blue-50'}`}
                                                        title={isSpeaking && speakingIndex === index ? 'Stop Audio' : 'Listen to Response'}
                                                    >
                                                        {isSpeaking && speakingIndex === index ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                                                    </button>
                                                )}
                                            </div>
                                        )}

                                        {msg.image && <img src={msg.image} className="w-48 h-48 object-cover rounded-2xl mb-4 shadow-md" alt="Symptom" />}

                                        {msg.analysis ? (
                                            <div className="bg-white dark:bg-slate-900 rounded-[2rem] p-6 sm:p-10 shadow-2xl border border-slate-100 dark:border-slate-800 relative overflow-hidden group/box text-left">
                                                <div className="space-y-6 relative z-10">
                                                    <div className={`flex items-center gap-2 mb-4 ${isRTL ? 'flex-row-reverse text-right' : ''}`}>
                                                        <ShieldCheck className="w-4 h-4 text-[#38b6ff]" />
                                                        <span className="text-[10px] font-black uppercase text-[#38b6ff]">{t?.assistantAdvisor || 'Expert Analysis'}</span>
                                                        <div className="ml-auto flex items-center gap-2">
                                                            {msg.analysis.explanation && (
                                                                <button
                                                                    onClick={() => speakText(`${msg.analysis.message ? msg.analysis.message + '. ' : ''}${msg.analysis.explanation}. ${msg.analysis.recommendedAction || ''}`, index)}
                                                                    className={`p-1.5 rounded-lg transition-all active:scale-95 ${isSpeaking && speakingIndex === index ? 'text-red-500 bg-red-50 hover:bg-red-100' : 'text-slate-400 hover:text-[#38b6ff] hover:bg-blue-50'}`}
                                                                    title={isSpeaking && speakingIndex === index ? 'Stop Audio' : 'Listen to Analysis'}
                                                                >
                                                                    {isSpeaking && speakingIndex === index ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                                                                </button>
                                                            )}
                                                            <div className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-50 dark:bg-slate-800 rounded-lg">
                                                                <span className={`w-1.5 h-1.5 rounded-full ${msg.analysis.riskLevel?.toLowerCase() === 'high' ? 'bg-red-500' : 'bg-emerald-500'}`} />
                                                                <span className="text-[9px] text-slate-500 font-bold uppercase">{msg.analysis.riskLevel || 'Normal'} {t?.risk || 'Risk'}</span>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {(() => {
                                                        const opening = (msg.analysis.message || '').trim();
                                                        const body = (msg.analysis.explanation || '').trim();
                                                        const hasDoctors = msg.analysis.recommendedDoctors?.length > 0;
                                                        const hasTip = Boolean(msg.analysis.recommendedAction?.trim());
                                                        const hasSpecialist = Boolean(msg.analysis.doctorType?.trim());
                                                        // Only show the blue opening line when it adds something new —
                                                        // e.g. full analysis with tip/doctors. Never repeat the same text twice.
                                                        const openingIsUnique = opening && body && opening !== body && !body.startsWith(opening);
                                                        const showOpening = openingIsUnique && (hasDoctors || hasTip || hasSpecialist || body.length > opening.length + 40);
                                                        return (
                                                            <>
                                                                {showOpening && (
                                                                    <p className="text-sm font-bold text-[#38b6ff] mb-2">{opening}</p>
                                                                )}
                                                                {(body || (!showOpening && opening)) && (
                                                                    <p className="text-base sm:text-lg font-bold text-slate-800 dark:text-slate-100 leading-relaxed whitespace-pre-wrap">
                                                                        {body || opening}
                                                                    </p>
                                                                )}
                                                            </>
                                                        );
                                                    })()}

                                                    {msg.analysis.doctorType && (
                                                        <div className={`flex items-center gap-3 p-4 bg-blue-50/50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/60 rounded-2xl ${isRTL ? 'flex-row-reverse text-right' : ''}`}>
                                                            <div className="w-10 h-10 rounded-xl bg-[#38b6ff] text-white flex items-center justify-center shrink-0 shadow-md">
                                                                <Stethoscope className="w-5 h-5" />
                                                            </div>
                                                            <div className="min-w-0 flex-1">
                                                                <span className="text-[9px] font-black uppercase text-slate-400 tracking-wider block">{t?.requiredSpecialist || 'Required Specialist'}</span>
                                                                <span className="text-sm font-black text-slate-850 dark:text-white uppercase tracking-tight block truncate">{msg.analysis.doctorType}</span>
                                                            </div>
                                                        </div>
                                                    )}

                                                    {msg.analysis.recommendedAction && (
                                                        <div className="bg-emerald-50/50 p-5 rounded-2xl border border-emerald-100">
                                                            <span className="text-[9px] font-black uppercase text-emerald-600 mb-2 block">{t?.healthGuidance || 'Health Tip'}</span>
                                                            <p className="text-sm sm:text-base font-bold italic text-emerald-800 leading-relaxed">{msg.analysis.recommendedAction}</p>
                                                        </div>
                                                    )}

                                                    {/* Recommended Doctors Section */}
                                                    {msg.analysis.recommendedDoctors && msg.analysis.recommendedDoctors.length > 0 ? (
                                                        <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                                                            <h5 className={`text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-2 ${isRTL ? 'flex-row-reverse text-right' : ''}`}>
                                                                <Stethoscope className="w-4 h-4 text-[#38b6ff]" />
                                                                {t?.recommendedDoctors || 'Recommended Doctors'}
                                                            </h5>
                                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                                {msg.analysis.recommendedDoctors.map((doc, docIdx) => (
                                                                    <DoctorCard
                                                                        key={doc.id || doc._id || docIdx}
                                                                        doctor={doc}
                                                                        reason={doc.reason}
                                                                        t={t}
                                                                        isRTL={isRTL}
                                                                        onBookDoctor={onBookDoctor}
                                                                    />
                                                                ))}
                                                            </div>
                                                        </div>
                                                    ) : msg.analysis.doctorType && (
                                                        <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                                                            <div className={`flex items-center gap-3 p-4 bg-amber-50/50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/40 rounded-2xl ${isRTL ? 'flex-row-reverse' : ''}`}>
                                                                <Info className="w-5 h-5 text-amber-500 shrink-0" />
                                                                <div>
                                                                    <p className="text-xs font-black text-amber-700 dark:text-amber-400 uppercase">No Matching Doctors Found Nearby</p>
                                                                    <p className="text-[10px] text-amber-600 dark:text-amber-500 font-semibold mt-0.5">Try searching Whole Pakistan or use the Doctors tab to find a {msg.analysis.doctorType}.</p>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    )}

                                                    <div className="pt-4 border-t border-slate-100 mt-6"><p className="text-[9px] italic text-slate-400 font-medium">{t?.note || 'Note'}: {msg.analysis.disclaimer}</p></div>
                                                </div>
                                            </div>
                                        ) : (
                                            <p className="text-sm sm:text-base font-semibold leading-relaxed whitespace-pre-wrap">
                                                {msg.role === 'assistant' && index === chatHistory.length - 1 ? <TypingMessage message={msg.content} /> : msg.content}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                        {isLoading && (
                            <div className="flex justify-start"><div className="bg-white p-4 rounded-2xl border border-slate-100 flex items-center gap-3 shadow-lg"><Loader2 className="w-4 h-4 animate-spin text-[#38b6ff]" /><span className="text-xs font-black uppercase text-[#38b6ff]">{t?.analyzingHealth || 'Analyzing...'}</span></div></div>
                        )}
                        <div ref={chatEndRef} />
                    </div>
                </div>

                {/* Footer Input Area */}
                <div className="p-4 sm:p-8 pt-5 sm:pt-6 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-950 sticky bottom-0 z-30">
                    <div className={`relative flex flex-col gap-2 bg-slate-50 dark:bg-slate-900 border-2 ${isRecording ? 'border-red-400 dark:border-red-500' : 'border-slate-200 dark:border-slate-700 focus-within:border-[#38b6ff]'} rounded-[1.8rem] p-2.5 sm:p-3 transition-all shadow-inner`}>
                        {isTranscribing ? (
                            <div className={`flex items-center justify-center gap-3 py-3.5 text-slate-500 dark:text-slate-400 font-black text-[10px] sm:text-[11px] uppercase tracking-widest ${isRTL ? 'flex-row-reverse' : ''}`}>
                                <Loader2 className="w-5 h-5 animate-spin text-[#38b6ff]" />
                                <span>{t?.refiningVoice || (isRTL ? 'آپ کی بات باکس میں لکھی جا رہی ہے…' : 'Writing your words in the box…')}</span>
                            </div>
                        ) : (
                            <>
                                {/* Text row: optional image preview + textarea (stays visible while dictating) */}
                                <div className={`flex items-end gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                    {uploadedImage && (
                                        <div className="relative shrink-0 group">
                                            <div
                                                className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl overflow-hidden border-2 border-[#38b6ff] cursor-pointer shadow-md hover:shadow-lg transition-all"
                                                onClick={() => setImagePreviewOpen(true)}
                                                title="Click to preview image"
                                            >
                                                <img src={uploadedImage.preview} className="w-full h-full object-cover" alt="Symptom" />
                                            </div>
                                            <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 bg-[#38b6ff] text-white text-[7px] font-black uppercase px-1.5 py-0.5 rounded-full whitespace-nowrap shadow">
                                                AI Ready
                                            </div>
                                            <button
                                                onClick={removeImage}
                                                className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center shadow-lg hover:scale-110 transition-transform"
                                            >
                                                <X className="w-3 h-3" />
                                            </button>
                                        </div>
                                    )}
                                    <div className="flex-1 min-w-0">
                                        <textarea
                                            ref={textareaRef}
                                            className={`w-full max-h-[140px] min-h-[44px] py-2.5 sm:py-3.5 px-2 sm:px-3 bg-transparent text-slate-800 dark:text-slate-100 text-sm font-bold placeholder:text-slate-500 focus:outline-none resize-none ${isRTL ? 'text-right' : ''} ${isRecording ? 'caret-red-500' : ''}`}
                                            placeholder={isRecording ? (t?.listening || 'Listening… speak now') : (recommendations ? (t?.askMore || 'Ask more...') : (t?.howFeeling || 'How are you feeling?'))}
                                            value={description}
                                            onChange={(e) => {
                                                if (isRecording) return;
                                                const val = e.target.value;
                                                setDescription(val);
                                                if (!val.trim()) setVoiceDraftReady(false);
                                            }}
                                            onKeyDown={(e) => {
                                                if (isRecording) return;
                                                if (e.key === 'Enter' && !e.shiftKey) {
                                                    e.preventDefault();
                                                    handleFindDoctor();
                                                }
                                            }}
                                            readOnly={isRecording}
                                            rows={1}
                                        />
                                        {isRecording && (
                                            <p className={`px-2 pb-1 text-[10px] font-black uppercase tracking-widest text-red-400 ${isRTL ? 'text-right' : ''}`}>
                                                {t?.listening || 'Listening… speak now'} · {recordingDuration}s
                                                {description.trim() ? '' : (isRTL ? ' — بولیں' : ' — speak now')}
                                            </p>
                                        )}
                                        {!isRecording && voiceDraftReady && description.trim() && (
                                            <p className={`px-2 pb-1 text-[10px] font-bold text-[#38b6ff] ${isRTL ? 'text-right' : ''}`}>
                                                {t?.editThenSend || 'Edit if needed, then tap Send to ask AI'}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                {/* Toolbar row */}
                                <div className={`flex items-center justify-between border-t border-slate-200/70 dark:border-slate-700/60 pt-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                    <div className={`flex items-center gap-1 min-w-0 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                        {isRecording ? (
                                            <div className={`flex items-center gap-2 px-2 min-w-0 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                                <span className="relative flex h-2.5 w-2.5 shrink-0">
                                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                                                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500"></span>
                                                </span>
                                                <span className="text-[10px] font-black text-red-500 uppercase tracking-widest">
                                                    Live
                                                </span>
                                            </div>
                                        ) : (
                                            !uploadedImage && (
                                                <>
                                                    <label
                                                        htmlFor="symptom-image-input"
                                                        className="p-2.5 text-slate-500 hover:text-[#38b6ff] transition-colors cursor-pointer rounded-xl hover:bg-blue-50 dark:hover:bg-blue-950/20"
                                                        title="Upload image for AI analysis"
                                                    >
                                                        <ImagePlus className="w-5 h-5" />
                                                        <input id="symptom-image-input" ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageSelect} />
                                                    </label>
                                                    <label
                                                        htmlFor="symptom-camera-input"
                                                        className="p-2.5 text-slate-500 hover:text-[#38b6ff] transition-colors cursor-pointer rounded-xl hover:bg-blue-50 dark:hover:bg-blue-950/20 sm:hidden"
                                                        title="Take photo for AI analysis"
                                                    >
                                                        <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                                                        <input id="symptom-camera-input" type="file" accept="image/*" capture="environment" className="hidden" onChange={handleImageSelect} />
                                                    </label>
                                                </>
                                            )
                                        )}
                                    </div>
                                    <div className={`flex items-center gap-1.5 sm:gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                        {isRecording ? (
                                            <button
                                                onClick={stopRecording}
                                                className="px-3 sm:px-4 py-2 bg-red-500 hover:bg-red-600 text-white font-black text-[9px] uppercase tracking-wider rounded-xl shadow-md transition-all active:scale-95 shrink-0"
                                            >
                                                {t?.stopListening || 'Done'}
                                            </button>
                                        ) : (
                                            <>
                                                <button
                                                    onClick={toggleRecording}
                                                    className="p-2.5 sm:p-3 rounded-2xl text-slate-500 hover:text-[#38b6ff] hover:bg-blue-50 dark:hover:bg-blue-950/20 transition-all"
                                                    title="Dictate into input"
                                                >
                                                    <Mic className="w-5 h-5 sm:w-6 sm:h-6" />
                                                </button>
                                                <button
                                                    onClick={() => handleFindDoctor()}
                                                    disabled={isLoading || (!description.trim() && !uploadedImage)}
                                                    className={`p-2.5 sm:p-3 rounded-2xl transition-all ${description.trim() || uploadedImage || isLoading ? 'bg-[#38b6ff] text-white shadow-xl hover:bg-blue-500' : 'bg-slate-200 dark:bg-slate-700 text-slate-500 cursor-not-allowed'}`}
                                                >
                                                    {isLoading ? <Loader2 className="w-5 h-5 sm:w-6 sm:h-6 animate-spin" /> : <ArrowRight className={`w-5 h-5 sm:w-6 sm:h-6 ${isRTL ? 'rotate-180' : ''}`} />}
                                                </button>
                                            </>
                                        )}
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                    {!recommendations && (
                        <div className="mt-3 sm:mt-5 grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3 animate-in fade-in duration-500">
                            <button onClick={() => handleFindDoctor('nearest')} disabled={isLoading || !canSubmit} className={`py-3 sm:py-4 rounded-[1.5rem] font-black uppercase tracking-[0.1em] text-[10px] shadow-sm transition-all flex items-center justify-center gap-2 sm:gap-3 sm:col-span-2 ${canSubmit && !isLoading ? 'bg-blue-50 dark:bg-blue-900/20 text-[#38b6ff] border border-blue-100 dark:border-blue-800 hover:bg-blue-100 transition-colors' : 'bg-slate-50 dark:bg-slate-900 text-slate-400 pointer-events-none border border-slate-100 dark:border-slate-800'} ${isRTL ? 'flex-row-reverse' : ''}`}>
                                <Navigation className="w-4 h-4 shrink-0" /> {t?.findNearby || 'Find Nearby Doctors'}
                            </button>
                            {canFilterNearby && (
                                <button onClick={() => handleFindDoctor('city')} disabled={isLoading || !canSubmit} className={`py-3 sm:py-4 rounded-[1.5rem] font-black uppercase tracking-[0.1em] text-[10px] shadow-sm transition-all flex items-center justify-center gap-2 sm:gap-3 ${canSubmit && !isLoading ? 'bg-white dark:bg-slate-800 text-[#38b6ff] border border-[#38b6ff]/30 shadow-md hover:shadow-lg' : 'bg-slate-50 dark:bg-slate-900 text-slate-400 pointer-events-none'} ${isRTL ? 'flex-row-reverse' : ''}`}>
                                    <MapPin className="w-4 h-4 shrink-0" /> {t?.specialistsIn || 'Specialists in'} {userCity}
                                </button>
                            )}
                            <button onClick={() => handleFindDoctor('all')} disabled={isLoading || !canSubmit} className={`py-3 sm:py-4 rounded-[1.5rem] font-black uppercase tracking-[0.1em] text-[10px] shadow-sm transition-all flex items-center justify-center gap-2 sm:gap-3 ${canSubmit && !isLoading ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:brightness-110 shadow-lg' : 'bg-slate-50 dark:bg-slate-900 text-slate-400 pointer-events-none'} ${!canFilterNearby ? 'sm:col-span-2' : ''} ${isRTL ? 'flex-row-reverse' : ''}`}>
                                <Globe className="w-4 h-4 shrink-0" /> {t?.wholePakistan || 'Whole Pakistan'}
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* Reset Modal */}
            {showConfirmReset && (
                <div className="absolute inset-0 z-[300] flex items-center justify-center p-6 animate-in fade-in duration-300">
                    <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-md" onClick={() => setShowConfirmReset(false)} />
                    <div className="relative bg-white dark:bg-slate-900 w-full max-w-sm p-8 rounded-[2.5rem] shadow-2xl border border-slate-200 dark:border-slate-800 text-center space-y-6">
                        <div className="w-20 h-20 bg-red-50 rounded-[2rem] flex items-center justify-center mx-auto shadow-inner"><Trash2 className="w-10 h-10 text-red-500" /></div>
                        <div className="space-y-2"><h4 className="text-xl font-black uppercase text-slate-900">Restart Session?</h4><p className="text-sm font-bold text-slate-500">{t?.confirmReset || 'This will clear all messages.'}</p></div>
                        <div className="flex flex-col gap-3 pt-2">
                            <button onClick={resetChat} className="w-full py-4 bg-red-500 text-white rounded-2xl font-black uppercase text-xs shadow-xl shadow-red-500/20">Clear Chat</button>
                            <button onClick={() => setShowConfirmReset(false)} className="w-full py-4 bg-slate-100 text-slate-500 rounded-2xl font-black uppercase text-xs">Cancel</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AIRecordModal;
