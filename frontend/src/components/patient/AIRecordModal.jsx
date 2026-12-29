import React, { useState, useEffect, useRef } from 'react';
import {
    X, Bot, Sparkles, User, MapPin, Navigation,
    ArrowRight, Mic, ImagePlus, Loader2, Trash2,
    ShieldCheck, Calendar, Globe, Info, Stethoscope,
    Volume2, VolumeX, Headphones, History,
    Thermometer, Brain, Activity, Wind, Baby, Bandage,
    AlertTriangle, RotateCcw
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { getErrorMessage, TOAST } from '../../utils/toastMessages';
import api, { API_URL } from '../../utils/api';
import { getAuthToken } from '../../utils/authStorage';
import { hydrateChats, loadChats, lastChat, saveSession, deleteSession, clearAllChats, newSessionId } from '../../utils/aiChatStore';
import { useTranslation } from '../../contexts/TranslationContext';
import CitySelect from '../common/CitySelect';
import OptimizedImage from '../common/OptimizedImage';
import { getProfileImageUrl as resolveProfileImage } from '../../utils/imageUrl';
import { translateText } from '../../i18n/useT';
import AIAnswerCard from './AIAnswerCard';

// Common problems a patient can tap instead of typing. Icons, not emojis —
// a medical chat must look professional, not playful.
const STARTERS = {
    en: [[Thermometer, 'Fever', 'I have a fever'], [Brain, 'Headache', 'I have a headache'], [Activity, 'Stomach pain', 'I have stomach pain'], [Wind, 'Cough & cold', 'I have a cough and cold'], [Baby, 'Child is sick', 'My child is not well'], [Bandage, 'Skin problem', 'I have a skin problem']],
    ur: [[Thermometer, 'بخار', 'مجھے بخار ہے'], [Brain, 'سر درد', 'میرے سر میں درد ہے'], [Activity, 'پیٹ درد', 'میرے پیٹ میں درد ہے'], [Wind, 'کھانسی نزلہ', 'مجھے کھانسی اور نزلہ ہے'], [Baby, 'بچہ بیمار ہے', 'میرا بچہ بیمار ہے'], [Bandage, 'جلد کا مسئلہ', 'میری جلد پر مسئلہ ہے']],
    sd: [[Thermometer, 'بخار', 'مونکي بخار آهي'], [Brain, 'مٿي جو سور', 'منهنجي مٿي ۾ سور آهي'], [Activity, 'پيٽ جو سور', 'منهنجي پيٽ ۾ سور آهي'], [Wind, 'کنگهه زڪام', 'مونکي کنگهه ۽ زڪام آهي'], [Baby, 'ٻار بيمار آهي', 'منهنجو ٻار بيمار آهي'], [Bandage, 'چمڙي جو مسئلو', 'منهنجي چمڙي تي مسئلو آهي']],
};

/** Age and sex of the signed-in patient, so the assistant asks less. */
const getPatientContext = () => {
    try {
        const p = JSON.parse(localStorage.getItem('patientData') || 'null');
        if (!p) return undefined;
        const dob = p.dateOfBirth ? new Date(p.dateOfBirth) : null;
        const age = dob && !Number.isNaN(dob.getTime()) ? Math.floor((Date.now() - dob.getTime()) / 31557600000) : undefined;
        const gender = ['male', 'female'].includes(String(p.gender || '').toLowerCase()) ? String(p.gender).toLowerCase() : undefined;
        return age || gender ? { age, gender } : undefined;
    } catch {
        return undefined;
    }
};

const AUTO_READ_KEY = 'doclink_ai_autoread';

// Guests (not signed in) may ask a few questions for free; after that the
// input turns into a sign-in gate. Counted per device so it survives reloads.
const GUEST_MSG_KEY = 'doclink:ai-guest-msgs';
const GUEST_MSG_LIMIT = 3;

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
        doNow: "What you can do now",
        questionLabel: "Question {n}",
        commonProblems: "Tap a problem or type / speak",
        askNext: "You can also ask",
        autoRead: "Read answers aloud",
        warnTitle: "Go to a doctor quickly if",
        note: "Note",
        recommendedDoctors: "Recommended Doctors",
        askMore: "Ask more...",
        howFeeling: "How are you feeling?",
        listening: "Listening… speak now",
        stopListening: "Done",
        refiningVoice: "Understanding every word…",
        voiceReady: "Written in the box — check then Send",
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
        requiredSpecialist: "Required Specialist",
        chatHistory: "Chat History",
        historyEmpty: "No chats saved yet. Ask a question — it will be saved here.",
        clearAll: "Clear all chats",
        clearAllSure: "Tap again to delete all chats",
        deleteOne: "Delete",
        msgs: "messages",
        guestLimitTitle: "You used your 3 free questions",
        guestLimitBody: "Sign in free to keep asking the AI — your chats stay saved.",
        guestSignIn: "Sign in",
        guestLimitToast: "Guests can ask 3 questions. Please sign in to continue.",
        aiSendFailed: "Could not send",
        aiRetry: "Try again"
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
        doNow: "ابھی آپ یہ کریں",
        questionLabel: "سوال {n}",
        commonProblems: "مسئلہ چنیں یا لکھیں / بولیں",
        askNext: "آپ یہ بھی پوچھ سکتے ہیں",
        autoRead: "جواب سن کر سنائیں",
        warnTitle: "فوراً ڈاکٹر کے پاس جائیں اگر",
        note: "نوٹ",
        recommendedDoctors: "تجویز کردہ ڈاکٹرز",
        askMore: "مزید سوالات پوچھیں...",
        howFeeling: "آپ کیسا محسوس کر رہے ہیں؟",
        listening: "سن رہا ہے… بولیں",
        stopListening: "مکمل",
        refiningVoice: "ہر لفظ سمجھا جا رہا ہے…",
        voiceReady: "باکس میں لکھ دیا — چیک کر کے بھیجیں",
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
        requiredSpecialist: "تجویز کردہ ماہرِ امراض",
        chatHistory: "چیٹ ہسٹری",
        historyEmpty: "ابھی کوئی چیٹ محفوظ نہیں۔ سوال پوچھیں — یہاں محفوظ ہو جائے گی۔",
        clearAll: "تمام چیٹیں صاف کریں",
        clearAllSure: "تمام چیٹیں حذف کرنے کے لیے دوبارہ دبائیں",
        deleteOne: "حذف کریں",
        msgs: "پیغامات",
        guestLimitTitle: "آپ نے اپنے 3 مفت سوال استعمال کر لیے",
        guestLimitBody: "AI سے پوچھنا جاری رکھنے کے لیے مفت میں سائن اِن کریں — آپ کی چیٹیں محفوظ رہیں گی۔",
        guestSignIn: "سائن اِن",
        guestLimitToast: "مہمان 3 سوال پوچھ سکتے ہیں۔ جاری رکھنے کے لیے سائن اِن کریں۔",
        aiSendFailed: "نہیں بھیجا جا سکا",
        aiRetry: "دوبارہ کوشش کریں"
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
        doNow: "هاڻي توهان هي ڪريو",
        questionLabel: "سوال {n}",
        commonProblems: "مسئلو چونڊيو يا لکو / ڳالهايو",
        askNext: "توهان هي به پڇي سگهو ٿا",
        autoRead: "جواب ٻڌايو",
        warnTitle: "جلدي ڊاڪٽر وٽ وڃو جيڪڏهن",
        note: "نوٽ",
        recommendedDoctors: "تجويز ڪيل ڊاڪٽر",
        askMore: "وڌيڪ سوال پڇو...",
        howFeeling: "توهان ڪيئن محسوس ڪري رهيا آهيو؟",
        listening: "ٻڌي رهيو آهي… ڳالهايو",
        stopListening: "ٿي ويو",
        refiningVoice: "هر لفظ سمجهيو پيو وڃي…",
        voiceReady: "باڪس ۾ لکي ڇڏيو — چيڪ ڪري موڪليو",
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
        requiredSpecialist: "تجويز ڪيل ماهرِ امراض",
        chatHistory: "چيٽ هسٽري",
        historyEmpty: "هاڻيڪا به چيٽ محفوظ ناهي. سوال پڇو — هتي محفوظ ٿي ويندو.",
        clearAll: "سڀ چيٽ صاف ڪريو",
        clearAllSure: "سڀ چيٽ ڊٺڻ لاء وري ٻاڻ ٻڌايو",
        deleteOne: "ڊٺو",
        msgs: "پيغام",
        guestLimitTitle: "توهڻا پنهنجا 3 مفت سوال استعمال ڪريڇڏيا",
        guestLimitBody: "AI کان پڇو جاريرکڻ لاء مفت ۾ سائن ان ڪريو — تنهنجا چيٽ محفوظ رهيندا.",
        guestSignIn: "سائن ان",
        guestLimitToast: "مھمان 3 سوال پڇي سگهن ٿا. جاري رکڻ لاء سائن ان ڪريو.",
        aiSendFailed: "پيغام نٿو ويو",
        aiRetry: "ٻيو ڪوشش ڪريو"
    }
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
                            <OptimizedImage
                                src={resolveProfileImage(doctor.profileImage, { width: 112 })}
                                alt={`Dr. ${doctor.name} — ${doctor.specialization || doctor.specialty || 'recommended specialist'}`}
                                title={`Dr. ${doctor.name}`}
                                width={56}
                                height={56}
                                loading="lazy"
                                className="w-full h-full object-cover"
                            />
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
    initialPanel = 'chat',
    userCity,
    locationStatus,
    hasConfirmedLocation = false,
    confirmLocation,
    onRequestLocation,
    onOpenPinPicker,
    onConfirmPinLocation,
    onBookDoctor,
}) => {
    const { language: lang } = useTranslation();
    const activeLang = (lang === 'ur' || lang === 'sd') ? lang : 'en';
    const t = { ...translations[activeLang], ...propT };
    const isRTL = propIsRTL !== undefined ? propIsRTL : (activeLang === 'ur' || activeLang === 'sd');

    const [description, setDescription] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    // Reopening the modal continues the last saved chat; "Restart session"
    // starts a fresh one (the old conversation stays in the history list).
    // Chats are stored encrypted, so the mirror is empty until hydrateChats()
    // finishes — start from the greeting, then restore underneath it without
    // overwriting anything the patient has already typed.
    const [chatHistory, setChatHistory] = useState(() => [
        { role: 'assistant', content: translations[activeLang]?.aiInitial || 'Assalam-o-Alaikum! How can I help you today?' },
    ]);
    const sessionIdRef = useRef(newSessionId());
    const startedRef = useRef(false);
    const [storeReady, setStoreReady] = useState(false);
    const [showHistory, setShowHistory] = useState(initialPanel === 'history');
    const [historyChats, setHistoryChats] = useState([]);
    const [confirmClear, setConfirmClear] = useState(false);

    // Free questions for guests: after GUEST_MSG_LIMIT sends the input is
    // replaced by a sign-in gate (signed-in patients are never limited).
    // Evaluated on render so signing in without unmounting lifts the gate immediately.
    const isGuestUser = (() => {
        try { return !getAuthToken() && !localStorage.getItem('authRole'); } catch { return true; }
    })();
    const [guestSent, setGuestSent] = useState(() => {
        try { return Number(localStorage.getItem(GUEST_MSG_KEY) || 0); } catch { return 0; }
    });
    const guestLimitReached = isGuestUser && guestSent >= GUEST_MSG_LIMIT;

    // Unlock the stored history once. The greeting renders immediately so the
    // modal never opens on a blank frame; the saved conversation takes its
    // place as soon as the session key is available.
    useEffect(() => {
        let alive = true;
        hydrateChats().then(() => {
            if (!alive) return;
            const last = lastChat();
            if (last?.messages?.length && !startedRef.current) {
                sessionIdRef.current = last.id;
                setChatHistory(last.messages.map((m) => ({ role: m.role, content: m.content })));
            }
            setHistoryChats(loadChats());
            setStoreReady(true);
        });
        return () => { alive = false; };
    }, []);

    // Persist every real conversation so the sidebar's "AI history" can list it.
    useEffect(() => {
        if (!chatHistory.some((m) => m.role === 'user')) return;
        // Once the patient has typed, hydration must not replace their thread.
        startedRef.current = true;
        const plain = (m) => {
            if (m.role === 'user') return m.content;
            const parts = [m.content, m.analysis?.explanation].filter(Boolean);
            return [...new Set(parts)].join(' ');
        };
        const messages = chatHistory
            .map((m) => ({ role: m.role, content: plain(m) }))
            .filter((m) => m.content && String(m.content).trim());
        const firstUser = messages.find((m) => m.role === 'user');
        saveSession({ id: sessionIdRef.current, title: firstUser?.content, messages });
    }, [chatHistory]);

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
    const [autoRead, setAutoRead] = useState(() => {
        try { return localStorage.getItem(AUTO_READ_KEY) === '1'; } catch { return false; }
    });
    const toggleAutoRead = () => setAutoRead((on) => {
        try { localStorage.setItem(AUTO_READ_KEY, on ? '0' : '1'); } catch { /* ignore */ }
        return !on;
    });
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
    const isRecordingRef = useRef(false);
    const uploadAndTranscribeRef = useRef(null);

    useEffect(() => {
        descriptionRef.current = description;
    }, [description]);

    useEffect(() => {
        isRecordingRef.current = isRecording;
    }, [isRecording]);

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

    const handleFindDoctor = async (filterOverride, voiceText, opts = {}) => {
        // voiceText: passed directly from voice transcription (bypasses description state)
        // opts.resend re-sends a question that already failed. It is still on screen,
        // so it must not be appended to the chat a second time.
        const resend = Boolean(opts.resend);
        const textToSend = voiceText || description;
        if (isLoading || (!textToSend.trim() && !uploadedImage)) return;
        if (guestLimitReached) {
            toast.error(t?.guestLimitToast || 'Guests can ask 3 questions. Please sign in to continue.');
            return;
        }

        // Only a first attempt spends one of a guest's free questions. A failed send
        // gives it straight back, so an outage never costs someone their quota.
        let chargedGuest = false;
        if (isGuestUser && !resend) {
            const next = guestSent + 1;
            setGuestSent(next);
            chargedGuest = true;
            try { localStorage.setItem(GUEST_MSG_KEY, String(next)); } catch { /* ignore */ }
        }

        const filter = filterOverride || activeFilter;
        setIsLoading(true);
        setActiveFilter(filter);

        const currentDesc = textToSend;
        const newHistory = [
            ...chatHistory.filter((m) => m.role !== 'error'),
            ...(resend ? [] : [{ role: 'user', content: currentDesc, image: uploadedImage?.preview }]),
        ];
        setChatHistory(newHistory);
        if (!resend) {
            setDescription(''); // Clear input after sending
            setVoiceDraftReady(false);
        }

        /** A failed attempt: give the guest question back, then leave a retryable error. */
        const failWith = (message) => {
            if (chargedGuest) {
                setGuestSent((s) => {
                    const n = Math.max(0, s - 1);
                    try { localStorage.setItem(GUEST_MSG_KEY, String(n)); } catch { /* ignore */ }
                    return n;
                });
            }
            setChatHistory((prev) => [
                ...prev.filter((m) => m.role !== 'error'),
                { role: 'error', content: message, retryText: currentDesc },
            ]);
            toast.error(message, { duration: 5000 });
        };

        try {
            const res = await api('/api/patient/ai-recommend', {
                method: 'POST',
                body: {
                    description: currentDesc,
                    filterType: (filter === 'nearest' || filter === 'city') ? 'nearby' : 'all',
                    userCity: (filter === 'nearest' || filter === 'city') ? userCity : null,
                    imageBase64: uploadedImage?.base64 || null,
                    imageMimeType: uploadedImage?.mimeType || null,
                    history: newHistory
                        .filter(m => (m.role === 'user' || m.role === 'assistant') && (m.analysis || m.content))
                        .map(m => ({ role: m.role, content: m.analysis ? (m.analysis.message || m.analysis.explanation || '') : (m.content || '') }))
                        .filter(m => m.content),
                    preferredLanguage: activeLang,
                    patientContext: getPatientContext()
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
                    setChatHistory(prev => [...prev, { role: 'assistant', content: clarificationText, questionNo: Number(res.data.questionsAsked) || undefined, quickReplies: Array.isArray(res.data.quickReplies) ? res.data.quickReplies : [] }]);
                    if (autoRead) speakText(clarificationText, newHistory.length);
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
                        if (autoRead) {
                            const d = res.data;
                            speakText([d.possibleCause, d.explanation, ...(d.reliefSteps?.length ? d.reliefSteps : [d.recommendedAction]), ...(d.warningSigns || [])].filter(Boolean).join('. '), newHistory.length);
                        }
                    } else {
                        // Fallback: AI returned success but empty content — treat as clarification
                        const fallback = res.data.recommendedAction || res.data.disclaimer || 'I need a bit more detail to help you — could you describe your symptoms further?';
                        setChatHistory(prev => [...prev, { role: 'assistant', content: fallback }]);
                    }
                }
                setUploadedImage(null);
            } else {
                failWith(getErrorMessage(res, TOAST.aiUnavailable));
            }
        } catch (error) {
            failWith(getErrorMessage(error, TOAST.aiUnavailable));
        } finally {
            setIsLoading(false);
        }
    };


    const resetChat = () => {
        // The old conversation stays saved in history; this one starts fresh.
        sessionIdRef.current = newSessionId();
        setChatHistory([{ role: 'assistant', content: t?.aiInitial || 'Ready for a new session.' }]);
        setRecommendations(null);
        setDescription('');
        setUploadedImage(null);
        setVoiceDraftReady(false);
        setShowConfirmReset(false);
        setShowHistory(false);
    };

    const writeToInput = (spoken) => {
        const clean = String(spoken || '').trim();
        if (!clean) return false;
        const base = String(baseTextBeforeVoiceRef.current || '').trim();
        // If spoken already includes base, do not duplicate
        const next = base && clean.startsWith(base) ? clean : [base, clean].filter(Boolean).join(base && clean ? ' ' : '');
        descriptionRef.current = next;
        setDescription(next);
        setLiveInterim('');
        setVoiceDraftReady(true);
        finalLiveTranscriptRef.current = clean;
        const el = textareaRef.current;
        if (el) {
            el.value = next;
            el.style.height = 'auto';
            el.style.height = Math.min(el.scrollHeight, 140) + 'px';
            try {
                el.focus();
                el.setSelectionRange(next.length, next.length);
            } catch { /* ignore */ }
        }
        console.log('[Voice] Wrote to input:', next);
        return true;
    };

    const uploadAndTranscribe = async (audioBlob, mimeType) => {
        if (!audioBlob || audioBlob.size < 400) {
            toast.error(isRTL ? 'آواز بہت چھوٹی ہے۔ دوبارہ بولیں۔' : 'Recording too short. Please speak again.');
            return;
        }

        setIsTranscribing(true);
        toast.loading(t?.refiningVoice || (isRTL ? 'ہر لفظ سمجھا جا رہا ہے…' : 'Understanding every word…'), { id: 'voice-tx' });

        try {
            const formData = new FormData();
            const mt = mimeType || audioBlob.type || 'audio/webm';
            const ext = mt.includes('ogg') ? '.ogg' : (mt.includes('mp4') || mt.includes('m4a') ? '.m4a' : '.webm');
            formData.append('audio', audioBlob, 'symptom-voice' + ext);
            formData.append('preferredLanguage', activeLang || 'en');

            // Direct fetch — avoid any wrapper issues putting text into the box
            const baseUrl = (API_URL || 'http://localhost:5000').replace(/\/$/, '');
            const response = await fetch(baseUrl + '/api/patient/ai/transcribe', {
                method: 'POST',
                body: formData,
                credentials: 'include',
            });
            const data = await response.json().catch(() => ({}));
            console.log('[Voice] API response:', response.status, data);

            // Prefer clear translated/display text; fall back to raw transcript
            const fullText = String(data?.text || data?.rawText || data?.data?.text || '').trim();

            if (response.ok && data?.success && fullText) {
                writeToInput(fullText);
                toast.success(isRTL ? 'باکس میں لکھ دیا — چیک کر کے بھیجیں' : 'Written in the box — check then Send', { id: 'voice-tx', duration: 4000 });
            } else {
                toast.error(data?.message || (isRTL ? 'آواز سمجھ نہیں آئی۔' : 'Could not understand audio.'), { id: 'voice-tx' });
            }
        } catch (error) {
            console.error('Transcription error:', error);
            toast.error(isRTL ? 'آواز تبدیل نہیں ہو سکی۔' : 'Voice transcription failed.', { id: 'voice-tx' });
        } finally {
            setIsTranscribing(false);
        }
    };

    // Keep stable ref so MediaRecorder onstop always calls latest function
    useEffect(() => { uploadAndTranscribeRef.current = uploadAndTranscribe; });

    const startRecording = async () => {
        if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
            toast.error(isRTL ? 'Chrome یا Edge استعمال کریں۔' : 'Please use Chrome or Edge.');
            return;
        }

        try {
            stopSpeech();
            stopLiveRecognition();

            baseTextBeforeVoiceRef.current = String(descriptionRef.current || '').trim();
            finalLiveTranscriptRef.current = '';
            audioChunksRef.current = [];
            setLiveInterim('');
            setVoiceDraftReady(false);
            setIsTranscribing(false);

            const stream = await navigator.mediaDevices.getUserMedia({
                audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true }
            });

            const mimeTypes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4'];
            const supportedMime = mimeTypes.find((t) => MediaRecorder.isTypeSupported(t)) || '';
            const mediaRecorder = new MediaRecorder(stream, {
                ...(supportedMime ? { mimeType: supportedMime } : {}),
                audioBitsPerSecond: 128000,
            });
            mediaRecorderRef.current = mediaRecorder;

            mediaRecorder.ondataavailable = (event) => {
                if (event.data && event.data.size > 0) {
                    audioChunksRef.current.push(event.data);
                }
            };

            mediaRecorder.onstop = async () => {
                try { stream.getTracks().forEach((t) => t.stop()); } catch { /* ignore */ }
                const mimeType = mediaRecorder.mimeType || supportedMime || 'audio/webm';
                const chunks = audioChunksRef.current.slice();
                audioChunksRef.current = [];
                const audioBlob = new Blob(chunks, { type: mimeType });
                console.log('[Voice] Recording stopped. bytes=', audioBlob.size);
                await uploadAndTranscribeRef.current(audioBlob, mimeType);
            };

            mediaRecorder.start(250);

            setIsRecording(true);
            isRecordingRef.current = true;
            setRecordingDuration(0);
            if (recordingIntervalRef.current) clearInterval(recordingIntervalRef.current);
            recordingIntervalRef.current = setInterval(() => {
                setRecordingDuration((prev) => prev + 1);
            }, 1000);

            toast.success(isRTL ? 'بولیں، پھر Done دبائیں — متن باکس میں آئے گا' : 'Speak, then tap Done — text will appear in the box', { duration: 3000 });
        } catch (error) {
            console.error('Microphone error:', error);
            isRecordingRef.current = false;
            setIsRecording(false);
            if (recordingIntervalRef.current) {
                clearInterval(recordingIntervalRef.current);
                recordingIntervalRef.current = null;
            }
            toast.error(error?.name === 'NotAllowedError'
                ? 'Microphone permission denied.'
                : (isRTL ? 'مائیکروفون شروع نہیں ہو سکا۔' : 'Could not start microphone.'));
        }
    };

    const stopRecording = () => {
        isRecordingRef.current = false;
        stopLiveRecognition();
        setLiveInterim('');
        if (recordingIntervalRef.current) {
            clearInterval(recordingIntervalRef.current);
            recordingIntervalRef.current = null;
        }
        setIsRecording(false);

        const recorder = mediaRecorderRef.current;
        if (recorder && recorder.state === 'recording') {
            try {
                try { recorder.requestData(); } catch { /* ignore */ }
                recorder.stop();
            } catch (err) {
                console.warn('MediaRecorder stop failed:', err);
                toast.error(isRTL ? 'ریکارڈنگ بند نہیں ہوئی۔' : 'Could not stop recording.');
            }
        } else {
            toast.error(isRTL ? 'ریکارڈنگ نہیں ملی۔ دوبارہ کوشش کریں۔' : 'No recording found. Please try again.');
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

    // The floating voice-guide button would sit on top of the chat's photo
    // buttons, so it is hidden while the chat is open (the chat has its own Listen).
    useEffect(() => {
        if (!isOpen) return undefined;
        document.body.classList.add('ai-chat-open');
        return () => document.body.classList.remove('ai-chat-open');
    }, [isOpen]);

    if (!isOpen) return null;

    const canSubmit = description.trim() || uploadedImage;
    const canFilterNearby = Boolean(userCity) && locationStatus === 'found';

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden p-0 sm:p-4">
            <style dangerouslySetInnerHTML={{ __html: `.urdu-font { font-family: 'Scheherazade New', 'Noto Naskh Arabic', 'Segoe UI', Tahoma, Arial, sans-serif; }` }} />

            {/* Backdrop */}
            <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity" onClick={onClose} />

            {/* Full-screen image preview overlay */}
            {imagePreviewOpen && uploadedImage && (
                <div className="absolute inset-0 z-[200] bg-black/90 flex items-center justify-center p-6" onClick={() => setImagePreviewOpen(false)}>
                    <button className="absolute top-5 right-5 text-white/70 hover:text-white" onClick={() => setImagePreviewOpen(false)}><X className="w-7 h-7" /></button>
                    <img src={uploadedImage.preview} alt="Uploaded symptom photo for AI analysis" title="Symptom photo" className="max-w-full max-h-full rounded-2xl object-contain shadow-2xl" loading="lazy" decoding="async" onClick={e => e.stopPropagation()} />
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

                            <button
                                type="button"
                                onClick={() => {
                                    setShowLocationModal(false);
                                    onOpenPinPicker?.();
                                }}
                                className="w-full py-3 px-4 rounded-xl border-2 border-dashed border-[#38b6ff]/40 text-[#38b6ff] bg-[#38b6ff]/5 font-black uppercase tracking-widest text-[10px] flex items-center justify-center gap-2"
                            >
                                <MapPin className="w-4 h-4" />
                                Set exact pin on map
                            </button>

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

            <div className={`relative bg-white dark:bg-slate-950 w-full max-w-2xl h-[100dvh] sm:h-auto sm:max-h-[90vh] rounded-none sm:rounded-[2.5rem] shadow-2xl border-0 sm:border border-slate-200 dark:border-slate-800 flex flex-col transition-all duration-300 animate-in zoom-in-95 overflow-hidden ${isRTL ? 'local-font text-right' : 'text-left'}`} dir={isRTL ? 'rtl' : 'ltr'}>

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
                        <button
                            data-testid="ai-history"
                            onClick={() => { setHistoryChats(loadChats()); setShowHistory(true); }}
                            title={t?.chatHistory || 'Chat History'}
                            className="p-2 text-slate-500 hover:text-[#38b6ff] transition-all"
                        >
                            <History className="w-5 h-5" />
                        </button>
                        <button
                            data-testid="ai-autoread"
                            onClick={toggleAutoRead}
                            title={t?.autoRead || 'Read answers aloud'}
                            aria-pressed={autoRead}
                            className={`p-2 rounded-xl transition-all ${autoRead ? 'bg-[#38b6ff] text-white' : 'text-slate-500 hover:text-[#38b6ff]'}`}
                        >
                            <Headphones className="w-5 h-5" />
                        </button>
                        <button onClick={() => chatHistory.length > 1 ? setShowConfirmReset(true) : resetChat()} className="p-2 text-slate-500 hover:text-[#38b6ff] transition-all"><Trash2 className="w-5 h-5" /></button>
                        <button onClick={onClose} className="p-2 text-slate-500 hover:text-red-500 transition-all"><X className="w-5 h-5 sm:w-6 sm:h-6" /></button>
                    </div>
                </div>

                {/* Chat history — saved on this device, one tap to reopen */}
                {showHistory && (
                    <div data-testid="ai-history-panel" className={`absolute inset-0 z-40 bg-white dark:bg-slate-950 flex flex-col animate-in fade-in duration-200 ${isRTL ? 'text-right' : 'text-left'}`}>
                        <div className={`px-5 py-4 sm:px-8 sm:py-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between ${isRTL ? 'flex-row-reverse' : ''}`}>
                            <h3 className="text-sm font-black uppercase tracking-widest text-slate-800 dark:text-white">{t?.chatHistory || 'Chat History'}</h3>
                            <button
                                onClick={() => setShowHistory(false)}
                                className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-white transition-all"
                                aria-label="Close history"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-2.5 no-scrollbar">
                            {historyChats.length === 0 ? (
                                <div className="h-full flex flex-col items-center justify-center text-center gap-3 px-6">
                                    <div className="w-14 h-14 rounded-2xl bg-sky-50 dark:bg-sky-500/10 flex items-center justify-center">
                                        <History className="w-7 h-7 text-[#38b6ff]" />
                                    </div>
                                    <p className="text-sm font-bold text-slate-500 leading-relaxed">
                                        {t?.historyEmpty || 'No chats saved yet. Ask a question — it will be saved here.'}
                                    </p>
                                    <button
                                        onClick={() => setShowHistory(false)}
                                        className="px-5 py-2.5 rounded-xl bg-[#38b6ff] text-white text-[10px] font-black uppercase tracking-widest"
                                    >
                                        {t?.askMore || 'Ask more...'}
                                    </button>
                                </div>
                            ) : historyChats.map((c) => (
                                <div key={c.id} className={`flex items-center gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                    <button
                                        onClick={() => {
                                            setChatHistory((c.messages || []).map((m) => ({ role: m.role, content: m.content })));
                                            setRecommendations(null);
                                            sessionIdRef.current = c.id;
                                            setShowHistory(false);
                                        }}
                                        className={`flex-1 min-w-0 px-4 py-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 hover:border-[#38b6ff]/50 hover:bg-sky-50 dark:hover:bg-sky-500/10 transition-all ${isRTL ? 'text-right' : 'text-left'}`}
                                    >
                                        <p className="text-[13px] font-black text-slate-800 dark:text-slate-100 truncate">{c.title}</p>
                                        <p className="text-[10px] font-bold text-slate-400 mt-1">
                                            {new Date(c.updatedAt || Date.now()).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}
                                            {' · '}{(c.messages || []).length} {t?.msgs || 'messages'}
                                        </p>
                                    </button>
                                    <button
                                        onClick={() => { deleteSession(c.id); setHistoryChats(loadChats()); }}
                                        title={t?.deleteOne || 'Delete'}
                                        className="shrink-0 p-2.5 text-slate-400 hover:text-red-500 transition-all"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            ))}
                        </div>
                        {historyChats.length > 0 && (
                            <div className="p-4 border-t border-slate-100 dark:border-slate-800">
                                <button
                                    onClick={() => {
                                        if (confirmClear) {
                                            clearAllChats();
                                            setHistoryChats([]);
                                            setConfirmClear(false);
                                        } else {
                                            setConfirmClear(true);
                                            window.setTimeout(() => setConfirmClear(false), 3000);
                                        }
                                    }}
                                    className={`w-full py-3 rounded-xl border text-[10px] font-black uppercase tracking-widest transition-all ${confirmClear ? 'border-red-500 bg-red-500 text-white' : 'border-red-200 text-red-500 hover:bg-red-50'}`}
                                >
                                    {confirmClear ? (t?.clearAllSure || 'Tap again to delete all chats') : (t?.clearAll || 'Clear all chats')}
                                </button>
                            </div>
                        )}
                    </div>
                )}

                {/* Body Content */}
                <div className="flex-1 overflow-y-auto p-5 sm:p-8 no-scrollbar pb-10 sm:pb-8">
                    <div className="space-y-8">
                        {!storeReady ? (
                            <div className="flex items-center justify-center gap-3 py-16 text-slate-400 dark:text-slate-500">
                                <Loader2 className="w-5 h-5 animate-spin" />
                                <span className="text-[10px] font-black uppercase tracking-widest">{t?.unlocking || 'Opening your chats'}</span>
                            </div>
                        ) : chatHistory.map((msg, index) => {
                            const isLast = index === chatHistory.length - 1;
                            return (
                                <div key={index} ref={isLast ? lastMessageRef : null} className={`flex ${msg.role === 'user' ? (isRTL ? 'justify-start' : 'justify-end') : (isRTL ? 'justify-end' : 'justify-start')} animate-in fade-in slide-in-from-bottom-2`}>
                                    <div className={`max-w-[95%] sm:max-w-[85%] rounded-3xl ${msg.role === 'user' ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 p-4 sm:px-6 rounded-br-sm' : msg.role === 'error' ? 'bg-amber-50 dark:bg-amber-500/10 border-2 border-amber-300 dark:border-amber-500/40 p-4 sm:px-6 rounded-bl-sm' : msg.analysis ? 'w-full' : 'bg-white dark:bg-slate-900 p-4 sm:px-6 shadow-xl border border-slate-100 dark:border-slate-800 rounded-bl-sm'}`}>

                                        {msg.role === 'error' && (
                                            <div className="flex items-center gap-2 mb-2">
                                                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                                                <span className="text-[10px] font-black uppercase text-amber-600 dark:text-amber-400">{t?.aiSendFailed || 'Could not send'}</span>
                                            </div>
                                        )}

                                        {msg.role === 'assistant' && !msg.analysis && (
                                            <div className="flex items-center justify-between gap-2 mb-2">
                                                <div className="flex items-center gap-2">
                                                    <Sparkles className="w-4 h-4 text-[#38b6ff]" />
                                                    <span className="text-[10px] font-black uppercase text-[#38b6ff]">{t?.aiAssistant || 'AI Health Assistant'}</span>
                                                    {msg.questionNo > 0 && (
                                                        <span data-testid="ai-question-no" className="px-2 py-0.5 rounded-full bg-sky-50 dark:bg-sky-500/10 text-[10px] font-black text-[#0369a1] dark:text-sky-300">
                                                            {(t?.questionLabel || 'Question {n}').replace('{n}', msg.questionNo)}
                                                        </span>
                                                    )}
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

                                        {msg.image && <img src={msg.image} className="w-48 h-48 object-cover rounded-2xl mb-4 shadow-md" alt="Symptom photo shared in chat" loading="lazy" decoding="async" />}

                                        {msg.analysis ? (
                                            <AIAnswerCard
                                                analysis={msg.analysis}
                                                lang={activeLang}
                                                t={t}
                                                isRTL={isRTL}
                                                DoctorCard={DoctorCard}
                                                onBookDoctor={onBookDoctor}
                                                speaking={isSpeaking && speakingIndex === index}
                                                onSpeak={() => speakText([msg.analysis.urgency && msg.analysis.possibleCause, msg.analysis.possibleCause, msg.analysis.explanation, ...(msg.analysis.reliefSteps?.length ? msg.analysis.reliefSteps : [msg.analysis.recommendedAction]), ...(msg.analysis.warningSigns || [])].filter(Boolean).filter((v, i, arr) => arr.indexOf(v) === i).join('. '), index)}
                                            />
                                        ) : (
                                            <p className="text-sm sm:text-base font-semibold leading-relaxed whitespace-pre-wrap">
                                                {msg.role === 'assistant' && index === chatHistory.length - 1 ? <TypingMessage message={msg.content} /> : msg.content}
                                            </p>
                                        )}
                                        {msg.role === 'error' && isLast && !isLoading && (
                                            <button
                                                data-testid="ai-retry"
                                                onClick={() => handleFindDoctor(undefined, msg.retryText, { resend: true })}
                                                className="mt-3 inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#38b6ff] text-white text-sm font-bold hover:bg-[#2a9df4] active:scale-95 transition-all"
                                            >
                                                <RotateCcw className="w-4 h-4" />
                                                {t?.aiRetry || 'Try again'}
                                            </button>
                                        )}
                                        {msg.role === 'assistant' && isLast && !isLoading && msg.quickReplies?.length > 0 && (
                                            <div data-testid="ai-quick-replies" className={`flex flex-wrap gap-2 mt-4 ${isRTL ? 'justify-end' : ''}`}>
                                                {msg.quickReplies.map((reply) => (
                                                    <button
                                                        key={reply}
                                                        onClick={() => handleFindDoctor(undefined, reply)}
                                                        className="px-4 py-2.5 rounded-2xl border-2 border-[#38b6ff]/40 bg-sky-50 dark:bg-sky-500/10 text-[#0369a1] dark:text-sky-300 text-sm font-bold hover:bg-[#38b6ff] hover:text-white hover:border-[#38b6ff] active:scale-95 transition-all"
                                                    >
                                                        {reply}
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                        {chatHistory.length === 1 && !isLoading && (
                            <div data-testid="ai-starters" className="space-y-3">
                                <p className={`text-xs font-bold text-slate-500 ${isRTL ? 'text-right' : ''}`}>{t?.commonProblems || 'Tap a problem or type / speak'}</p>
                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5" dir={isRTL ? 'rtl' : 'ltr'}>
                                    {(STARTERS[activeLang] || STARTERS.en).map(([Icon, label, text]) => (
                                        <button
                                            key={label}
                                            onClick={() => handleFindDoctor(undefined, text)}
                                            className="flex items-center gap-2.5 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-start hover:border-[#38b6ff] hover:bg-sky-50 dark:hover:bg-sky-500/10 active:scale-95 transition-all"
                                        >
                                            <span className="text-sky-500 shrink-0" aria-hidden="true"><Icon className="w-5 h-5" /></span>
                                            <span className="text-sm font-bold text-slate-800 dark:text-slate-100">{label}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                        {(() => {
                            const last = chatHistory[chatHistory.length - 1];
                            const followUps = last?.analysis?.followUps;
                            if (isLoading || !followUps?.length) return null;
                            return (
                                <div data-testid="ai-followups" className="space-y-2">
                                    <p className={`text-xs font-bold text-slate-500 ${isRTL ? 'text-right' : ''}`}>{t?.askNext || 'You can also ask'}</p>
                                    <div className={`flex flex-wrap gap-2 ${isRTL ? 'justify-end' : ''}`}>
                                        {followUps.map((q) => (
                                            <button
                                                key={q}
                                                onClick={() => handleFindDoctor(undefined, q)}
                                                className="px-4 py-2.5 rounded-2xl border-2 border-[#38b6ff]/40 bg-sky-50 dark:bg-sky-500/10 text-[#0369a1] dark:text-sky-300 text-sm font-bold hover:bg-[#38b6ff] hover:text-white hover:border-[#38b6ff] active:scale-95 transition-all"
                                            >
                                                {q}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            );
                        })()}
                        {isLoading && (
                            <div className="flex justify-start"><div className="bg-white p-4 rounded-2xl border border-slate-100 flex items-center gap-3 shadow-lg"><Loader2 className="w-4 h-4 animate-spin text-[#38b6ff]" /><span className="text-xs font-black uppercase text-[#38b6ff]">{t?.analyzingHealth || 'Analyzing...'}</span></div></div>
                        )}
                        <div ref={chatEndRef} />
                    </div>
                </div>

                {/* Footer Input Area */}
                <div className="p-4 sm:p-8 pt-5 sm:pt-6 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-950 sticky bottom-0 z-30">
                    {guestLimitReached ? (
                        /* Guests get 3 free questions, then a simple sign-in gate */
                        <div data-testid="ai-guest-limit" className="rounded-[1.8rem] border-2 border-[#7ed957] bg-[#7ed957]/10 p-4 sm:p-6 text-center">
                            <span className="w-10 h-10 rounded-xl bg-[#7ed957] text-[#123008] flex items-center justify-center mx-auto mb-2.5">
                                <Bot className="w-5 h-5" />
                            </span>
                            <p className="text-sm font-black text-slate-800 dark:text-white">{t?.guestLimitTitle || 'You used your 3 free questions'}</p>
                            <p className="text-xs font-bold text-slate-500 mt-1.5 leading-relaxed max-w-sm mx-auto">{t?.guestLimitBody || 'Sign in free to keep asking the AI — your chats stay saved.'}</p>
                            <button
                                onClick={() => window.location.assign('/patient/login')}
                                className="mt-4 px-8 py-3 rounded-xl bg-[#7ed957] text-[#123008] text-[11px] font-black uppercase tracking-widest hover:brightness-95 active:scale-95 transition-all"
                            >
                                {t?.guestSignIn || 'Sign in'}
                            </button>
                        </div>
                    ) : (
                        <>
                    <div className={`relative flex flex-col gap-2 bg-slate-50 dark:bg-slate-900 border-2 ${isRecording ? 'border-red-400 dark:border-red-500' : 'border-slate-200 dark:border-slate-700 focus-within:border-[#38b6ff]'} rounded-[1.8rem] p-2.5 sm:p-3 transition-all shadow-inner`}>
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
                                                <img src={uploadedImage.preview} className="w-full h-full object-cover" alt="Symptom photo preview" loading="lazy" decoding="async" />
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
                                            placeholder={isRecording ? (isRTL ? 'بول رہے ہیں… Done دبائیں' : 'Recording… tap Done when finished') : (recommendations ? (t?.askMore || 'Ask more...') : (t?.howFeeling || 'How are you feeling?'))}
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
                                        {isTranscribing && (
                                            <p className={`px-2 pb-1 text-[10px] font-black uppercase tracking-widest text-[#38b6ff] flex items-center gap-2 ${isRTL ? 'flex-row-reverse text-right' : ''}`}>
                                                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                                                {t?.refiningVoice || (isRTL ? 'آپ کی پوری بات لکھی جا رہی ہے…' : 'Writing everything you said…')}
                                            </p>
                                        )}
                                        {!isRecording && !isTranscribing && voiceDraftReady && description.trim() && (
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
                                                    Rec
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
                                                    disabled={isTranscribing}
                                                    className="p-2.5 sm:p-3 rounded-2xl text-slate-500 hover:text-[#38b6ff] hover:bg-blue-50 dark:hover:bg-blue-950/20 transition-all disabled:opacity-50"
                                                    title="Dictate into input"
                                                >
                                                    <Mic className="w-5 h-5 sm:w-6 sm:h-6" />
                                                </button>
                                                <button
                                                    onClick={() => handleFindDoctor()}
                                                    disabled={isLoading || isTranscribing || (!description.trim() && !uploadedImage)}
                                                    className={`p-2.5 sm:p-3 rounded-2xl transition-all ${description.trim() || uploadedImage || isLoading ? 'bg-[#38b6ff] text-white shadow-xl hover:bg-blue-500' : 'bg-slate-200 dark:bg-slate-700 text-slate-500 cursor-not-allowed'}`}
                                                >
                                                    {isLoading || isTranscribing ? <Loader2 className="w-5 h-5 sm:w-6 sm:h-6 animate-spin" /> : <ArrowRight className={`w-5 h-5 sm:w-6 sm:h-6 ${isRTL ? 'rotate-180' : ''}`} />}
                                                </button>
                                            </>
                                        )}
                                    </div>
                                </div>
                        </>
                    </div>
                    {!recommendations && (
                        <div className={`mt-2.5 grid gap-2 animate-in fade-in duration-500 ${canFilterNearby ? 'grid-cols-3' : 'grid-cols-2'}`} data-testid="ai-search-row">
                            {[
                                { key: 'nearest', icon: Navigation, label: translateText(activeLang, 'Nearby') },
                                ...(canFilterNearby ? [{ key: 'city', icon: MapPin, label: translateText(activeLang, userCity) }] : []),
                                { key: 'all', icon: Globe, label: translateText(activeLang, 'All Pakistan') },
                            ].map(({ key, icon: Icon, label }) => (
                                <button
                                    key={key}
                                    onClick={() => handleFindDoctor(key)}
                                    disabled={isLoading || !canSubmit}
                                    className={`min-w-0 py-2.5 px-2 rounded-xl text-[11px] font-black flex items-center justify-center gap-1.5 transition-colors ${canSubmit && !isLoading ? (key === 'all' ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900' : 'bg-sky-50 dark:bg-sky-900/20 text-[#0369a1] dark:text-sky-300 border border-sky-100 dark:border-sky-800') : 'bg-slate-50 dark:bg-slate-900 text-slate-400 border border-slate-100 dark:border-slate-800'}`}
                                >
                                    <Icon className="w-3.5 h-3.5 shrink-0" /> <span className="truncate">{label}</span>
                                </button>
                            ))}
                        </div>
                    )}
                        </>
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
