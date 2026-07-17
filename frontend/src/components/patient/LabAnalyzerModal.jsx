import React, { useState, useEffect, useRef } from 'react';
import {
    X, Upload, FileText, Activity, AlertCircle, Volume2, Square,
    CheckCircle, Languages, Play, Clock, Save, Trash2,
    ChevronRight, Sparkles, Image as ImageIcon, FileWarning, Search
} from 'lucide-react';
import { useTranslation } from '../../contexts/TranslationContext';
import api, { API_URL } from '../../utils/api';
import toast from 'react-hot-toast';
import { getErrorMessage, TOAST } from '../../utils/toastMessages';
import * as pdfjsLib from 'pdfjs-dist';

// Point PDF.js to its worker (bundled version)
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.mjs',
    import.meta.url
).toString();

const staticTranslations = {
    en: {
        title: "AI Health Vault",
        subtitle: "Intelligent Lab Report Analysis",
        analyzeNew: "Analyze New",
        myVault: "My Vault",
        uploadTitle: "Upload Lab Report",
        uploadDesc: "Drop or click to upload your medical report",
        converting: "Converting PDF to Image...",
        reading: "Reading page 1 of your document",
        pdfPrev: "PDF → Page 1 Preview",
        changeFile: "✕ Change File",
        analyzeBtn: "Analyze with OpenAI Vision",
        analyzing: "OpenAI Vision — Analyzing Report...",
        wait: "This may take up to 15 seconds. Please wait.",
        notMedDoc: "Not a Medical Document",
        detected: "What we detected",
        plsUpload: "Please upload one of these",
        urduEx: "Urdu Explanation",
        sindhiEx: "Sindhi Explanation",
        status: "Status",
        analyzeAnother: "Analyze Another",
        viewVault: "View Vault",
        openDetail: "Open Detailed Analysis",
        vaultEmpty: "Your Health Vault is empty",
        poweredBy: "Powered by OpenAI GPT-4o Vision · DocLink Health Vault",
        playAudio: "Play Audio",
        stopAudio: "Stop Audio",
        docs: ['Blood Test Report', 'X-Ray / MRI Scan', 'CBC / Urinalysis', 'Lab Report (PDF/Photo)', 'Prescription', 'Discharge Summary']
    },
    ur: {
        title: "اے آئی ہیلتھ والٹ",
        subtitle: "لیب رپورٹ کا سمارٹ تجزیہ",
        analyzeNew: "نیا تجزیہ کریں",
        myVault: "میرا والٹ",
        uploadTitle: "لیب رپورٹ اپ لوڈ کریں",
        uploadDesc: "اپنی طبی رپورٹ اپ لوڈ کرنے کے لیے کلک کریں یا ڈراپ کریں",
        converting: "PDF کو تصویر میں تبدیل کیا جا رہا ہے...",
        reading: "آپ کی دستاویز کا پہلا صفحہ پڑھا جا رہا ہے",
        pdfPrev: "پی ڈی ایف کا پہلا صفحہ",
        changeFile: "✕ فائل تبدیل کریں",
        analyzeBtn: "رپورٹ کا تجزیہ کریں",
        analyzing: "تجزیہ کیا جا رہا ہے...",
        wait: "اس میں 15 سیکنڈ لگ سکتے ہیں۔ براہ کرم انتظار کریں۔",
        notMedDoc: "یہ طبی دستاویز نہیں ہے",
        detected: "ہمیں کیا ملا",
        plsUpload: "براہ کرم ان میں سے کوئی ایک اپ لوڈ کریں",
        urduEx: "اردو وضاحت",
        sindhiEx: "سنڌي وضاحت",
        status: "سٹیٹس",
        analyzeAnother: "دوسری رپورٹ چیک کریں",
        viewVault: "والٹ دیکھیں",
        openDetail: "تفصیلی تجزیہ کھولیں",
        vaultEmpty: "آپ کا والٹ خالی ہے",
        poweredBy: "اوپن اے آئی جی پی ٹی 4 وژن سے چلنے والا · ڈاک لنک ہیلتھ والٹ",
        playAudio: "آڈیو سنیں",
        stopAudio: "آڈیو روکیں",
        docs: ['خون کے ٹیسٹ کی رپورٹ', 'ایکسرے / ایم آر آئی سکین', 'سی بی سی / یورینالیزیز', 'لیب رپورٹ (پی ڈی ایف)', 'ڈاکٹر کا نسخہ', 'ڈسچارج سمری']
    },
    sd: {
        title: "اي آءِ هيلٿ والٽ",
        subtitle: "ليب رپورٽ جو سمارٽ تجزيو",
        analyzeNew: "نئون تجزيو ڪيو",
        myVault: "منهنجو والٽ",
        uploadTitle: "ليب رپورٽ اپ لوڊ ڪيو",
        uploadDesc: "پنهنجي طبي رپورٽ اپلوڊ ڪرڻ لاءِ ڪلڪ ڪريو يا ڇڪيو",
        converting: "PDF کي تصوير ۾ تبديل ڪيو پيو وڃي...",
        reading: "توهان جي دستاويز جو پهريون صفحو پڙهيو پيو وڃي",
        pdfPrev: "پي ڊي ايف جو پهريون صفحو",
        changeFile: "✕ فائل تبديل ڪيو",
        analyzeBtn: "رپورٽ جو تجزيو ڪيو",
        analyzing: "تجزيو ڪيو پيو وڃي...",
        wait: "هن ۾ 15 سيڪنڊ لڳي سگھن ٿا. مھرباني ڪري انتظار ڪيو.",
        notMedDoc: "هي طبي دستاويز ناهي",
        detected: "اسان کي ڇا مليو",
        plsUpload: "مهرباني ڪري انهن مان ڪا هڪ اپلوڊ ڪيو",
        urduEx: "اردو وضاحت",
        sindhiEx: "سنڌي وضاحت",
        status: "اسٽيٽس",
        analyzeAnother: "ٻي رپورٽ چيڪ ڪريو",
        viewVault: "والٽ ڏسو",
        openDetail: "تفصيلي تجزيو کوليو",
        vaultEmpty: "توهان جو هيلٿ والٽ خالي آهي",
        poweredBy: "اوپن اي آءِ جي پي ٽي 4 ويزن ذريعي · ڊاڪ لِنڪ هيلٿ والٽ",
        playAudio: "آڊيو ٻڌو",
        stopAudio: "آڊيو روڪيو",
        docs: ['رت جي ٽيسٽ جي رپورٽ', 'ايڪسري / ايم آر آئي اسڪين', 'سي بي سي / پيشاب جو ٽيسٽ', 'ليب رپورٽ (پي ڊي ايف)', 'ڊاڪٽر جو نسخو', 'ڊسچارج سمري']
    }
};

const LabAnalyzerModal = ({ isOpen, onClose }) => {
    const { language = 'en' } = useTranslation() || {};
    const lang = language;
    const t = staticTranslations[language] || staticTranslations.en;
    const isRTL = language === 'ur' || language === 'sd';
    const [file, setFile] = useState(null);
    const [preview, setPreview] = useState(null);   // always a data:image/png base64 URL
    const [isPdf, setIsPdf] = useState(false);
    const [convertingPdf, setConvertingPdf] = useState(false);
    const [analyzing, setAnalyzing] = useState(false);
    const [result, setResult] = useState(null);
    const [history, setHistory] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem('doclink_lab_history')) || [];
        } catch { return []; }
    });
    const [freeUses, setFreeUses] = useState(() => {
        return parseInt(localStorage.getItem('doclink_lab_free_uses') || '0');
    });
    const FREE_LIMIT = 2;
    const isPremium = false; // This can be connected to user context later
    const [activeTab, setActiveTab] = useState('new'); // 'new' or 'history'

    const [speaking, setSpeaking] = useState(null); // 'urdu', 'sindhi', or 'en'
    const audioRef = useRef(null);
    const fetchIdRef = useRef(0); // Prevents overlapping concurrent audio fetches
    const fileInputRef = useRef(null);

    const speakText = async (text, langCode) => {
        if (!text) return;

        // 1. If currently speaking THIS language, STOP IT and exit
        if (speaking === langCode) {
            fetchIdRef.current = Date.now(); // Cancel pending fetches
            if (audioRef.current) {
                audioRef.current.pause();
                audioRef.current.currentTime = 0;
            }
            setSpeaking(null);
            return;
        }

        // 2. Clear any existing audio/fetches from OTHER languages
        fetchIdRef.current = Date.now();
        const currentFetchId = fetchIdRef.current;

        if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.src = ""; // Clear source to stop buffering
            audioRef.current = null;
        }

        setSpeaking(langCode);

        try {
            const token = sessionStorage.getItem('token') || localStorage.getItem('token');
            const baseUrl = API_URL.endsWith('/') ? API_URL.slice(0, -1) : API_URL;
            // Remove markdown characters for cleaner speech
            const cleanText = text.replace(/[*#_`~]/g, '');

            const response = await fetch(`${baseUrl}/api/patient/ai/speech`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
                },
                body: JSON.stringify({ text: cleanText })
            });

            // 3. ABORT if user clicked something else while we were downloading
            if (fetchIdRef.current !== currentFetchId) {
                console.log("Fetch cancelled for:", langCode);
                return;
            }

            if (!response.ok) throw new Error('Audio fetch failed');

            const blob = await response.blob();

            // 4. ABORT AGAIN if user clicked something else while blob was processing
            if (fetchIdRef.current !== currentFetchId) return;

            const url = URL.createObjectURL(blob);
            const audio = new Audio(url);
            audioRef.current = audio;

            audio.onended = () => {
                if (fetchIdRef.current === currentFetchId) {
                    setSpeaking(null);
                }
                URL.revokeObjectURL(url);
            };

            audio.onerror = () => {
                setSpeaking(null);
                URL.revokeObjectURL(url);
            };

            // 5. Final check before playing
            if (fetchIdRef.current === currentFetchId) {
                await audio.play();
            } else {
                URL.revokeObjectURL(url);
            }

        } catch (error) {
            console.error("Speech Error:", error);
            if (fetchIdRef.current === currentFetchId) {
                toast.error("Could not load audio. Please try again.");
                setSpeaking(null);
            }
        }
    };

    useEffect(() => {
        return () => {
            fetchIdRef.current = Date.now(); // Cancel fetches on unmount
            if (audioRef.current) {
                audioRef.current.pause();
            }
        };
    }, []);

    // Stop audio immediately when modal closes
    useEffect(() => {
        if (!isOpen) {
            fetchIdRef.current = Date.now();
            if (audioRef.current) {
                audioRef.current.pause();
                audioRef.current.currentTime = 0;
            }
            setSpeaking(null);
        }
    }, [isOpen]);

    useEffect(() => {
        try {
            localStorage.setItem('doclink_lab_history', JSON.stringify(history));
        } catch (e) {
            // If local storage is full (usually because of Base64 images), trim the oldest history items automatically
            if (e.name === 'QuotaExceededError' || e.message.includes('quota')) {
                if (history.length > 0) {
                    toast.error("Health Vault is full. Auto-removing oldest report...", { id: 'vault-full' });
                    setHistory(prev => prev.slice(0, prev.length - 1));
                }
            }
        }
    }, [history]);
    if (!isOpen) return null;

    // ── Convert first page of a PDF to a PNG data URL ──
    const pdfToImageDataUrl = async (pdfFile) => {
        const arrayBuffer = await pdfFile.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        const page = await pdf.getPage(1);
        const viewport = page.getViewport({ scale: 2.5 }); // high res for clarity
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext('2d');
        await page.render({ canvasContext: ctx, viewport }).promise;
        return canvas.toDataURL('image/png');
    };

    const handleFileChange = async (e) => {
        const selectedFile = e.target.files[0];
        if (!selectedFile) return;

        const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/bmp', 'application/pdf'];
        if (!allowedTypes.includes(selectedFile.type)) {
            toast.error('Please upload an image (JPG, PNG, WEBP) or a PDF file.');
            return;
        }

        setFile(selectedFile);
        setResult(null);

        if (selectedFile.type === 'application/pdf') {
            setIsPdf(true);
            setConvertingPdf(true);
            try {
                toast('Converting PDF page 1 to image...', { icon: '📄' });
                const imageDataUrl = await pdfToImageDataUrl(selectedFile);
                setPreview(imageDataUrl);
                toast.success('PDF converted successfully! Ready to analyze.');
            } catch (err) {
                console.error('PDF conversion failed:', err);
                toast.error('Could not read this PDF. Please try a different file or take a photo of the report.');
                setFile(null);
            } finally {
                setConvertingPdf(false);
            }
        } else {
            setIsPdf(false);
            const reader = new FileReader();
            reader.onloadend = () => setPreview(reader.result);
            reader.readAsDataURL(selectedFile);
        }
    };

    const runAnalysis = async () => {
        if (!file || !preview) {
            toast.error(TOAST.selectFileFirst);
            return;
        }

        setAnalyzing(true);
        setResult(null);

        try {
            console.log("Starting AI Lab Analysis for file:", file.name);
            const base64 = preview.split(',')[1];
            if (!base64) throw new Error("File conversion failed.");

            const res = await api('/api/patient/ai/analyze-report', {
                method: 'POST',
                body: {
                    imageBase64: base64,
                    imageMimeType: isPdf ? 'image/png' : file.type   // PDFs are converted to PNG
                }
            });

            console.log("AI Analysis Response:", res);

            if (res.success && res.data) {
                const data = res.data;

                // ── Case 1: Not a medical document ──
                if (data.isValidMedicalDocument === false) {
                    setResult({
                        id: Date.now(),
                        isRejected: true,
                        rejectionReason: data.rejectionReason || "The uploaded image does not appear to be a medical document.",
                        urduMessage: data.urduMessage || "براہ کرم صرف طبی رپورٹ اپ لوڈ کریں۔",
                        sindhiMessage: data.sindhiMessage || "مهرباني ڪري صرف طبي رپورٽ اپلوڊ ڪريو۔",
                    });
                    toast.error("Not a medical document. Please upload a lab report.", { duration: 5000 });
                    return;
                }

                // ── Case 2: Valid medical document ──
                const analysisData = {
                    id: Date.now(),
                    isRejected: false,
                    date: new Date().toLocaleDateString(),
                    testName: data.testName || "Lab Analysis",
                    summary: data.summary || "Summary not available.",
                    urduExplanation: data.urduExplanation || "اردو ترجمہ دستیاب نہیں۔",
                    romanUrduExplanation: data.romanUrduExplanation || data.urduExplanation || "",
                    sindhiExplanation: data.sindhiExplanation || "سنڌي ترجمو موجود ناهي۔",
                    romanSindhiExplanation: data.romanSindhiExplanation || data.sindhiExplanation || "",
                    status: data.status || 'Normal',
                    disclaimer: data.disclaimer || '',
                    urduDisclaimer: data.urduDisclaimer || "یہ ایک اے آئی تجزئیہ ہے۔ براہ کرم حتمی تشخیص کے لیے ڈاک لنک کے ڈاکٹر سے رجوع کریں۔",
                    sindhiDisclaimer: data.sindhiDisclaimer || "هي هڪ اي آءِ تجزيو آهي. مھرباني ڪري حتمي تشخيص لاءِ ڊاڪ لِنڪ جي ڊاڪٽر سان رجوع ڪريو.",
                    image: preview
                };
                setResult(analysisData);
                setHistory(prev => [analysisData, ...prev]);

                // Track usage
                const newCount = freeUses + 1;
                setFreeUses(newCount);
                localStorage.setItem('doclink_lab_free_uses', newCount.toString());

                toast.success("Analysis Complete! Saved to your Health Vault.");
            } else {
                throw new Error(res.message || "Analysis failed. Please try again.");
            }
        } catch (error) {
            console.error("ANALYSIS ERROR:", error);
            toast.error(getErrorMessage(error, 'Analysis failed. Please try again with a clearer image.'), { duration: 4000 });
        } finally {
            setAnalyzing(false);
        }
    };

    const deleteHistoryItem = (id) => {
        setHistory(prev => prev.filter(item => item.id !== id));
        toast.success("Record removed from vault.");
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-md animate-in fade-in duration-300" onClick={onClose} />

            <div className={`relative w-full max-w-4xl bg-white dark:bg-slate-900 rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300 border border-slate-100 dark:border-slate-800 flex flex-col max-h-[90vh] ${language === 'ur' ? 'urdu-text' : language === 'sd' ? 'sindhi-text' : ''}`}>

                {/* Header */}
                <div className="p-6 md:p-8 border-b border-slate-50 dark:border-slate-800 flex items-center justify-between bg-gradient-to-r from-emerald-500/5 to-teal-500/5">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-emerald-500 rounded-2xl shadow-lg">
                            <Sparkles className="w-6 h-6 text-white" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight uppercase">{t.title}</h2>
                                <span className="px-2 py-0.5 bg-amber-100 text-amber-700 text-[8px] font-black uppercase rounded-md border border-amber-200">PRO AI</span>
                            </div>
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{t.subtitle}</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors">
                        <X className="w-6 h-6 text-slate-400" />
                    </button>
                </div>

                {/* Tabs */}
                <div className="flex px-6 pt-4 border-b border-slate-50 dark:border-slate-800">
                    <button
                        onClick={() => setActiveTab('new')}
                        className={`px-8 py-3 font-black uppercase tracking-widest text-[10px] transition-all relative ${activeTab === 'new' ? 'text-emerald-500' : 'text-slate-400 hover:text-slate-600'}`}
                    >
                        {t.analyzeNew}
                        {activeTab === 'new' && <div className="absolute bottom-0 left-8 right-8 h-1 bg-emerald-500 rounded-full" />}
                    </button>
                    <button
                        onClick={() => setActiveTab('history')}
                        className={`px-8 py-3 font-black uppercase tracking-widest text-[10px] transition-all relative ${activeTab === 'history' ? 'text-emerald-500' : 'text-slate-400 hover:text-slate-600'}`}
                    >
                        {t.myVault} ({history.length})
                        {activeTab === 'history' && <div className="absolute bottom-0 left-8 right-8 h-1 bg-emerald-500 rounded-full" />}
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-6 md:p-8">
                    {activeTab === 'new' ? (
                        <div className="max-w-2xl mx-auto space-y-8">
                            {(!isPremium && freeUses >= FREE_LIMIT && !result) ? (
                                /* Upgrade Wall - Enhanced Payment UI */
                                <div className="space-y-6 animate-in zoom-in-95 duration-500">
                                    <div className="text-center py-8 px-6 bg-amber-50 dark:bg-amber-500/5 rounded-[2.5rem] border-2 border-dashed border-amber-200 dark:border-amber-500/20 space-y-4">
                                        <div className="w-16 h-16 bg-amber-500 rounded-2xl mx-auto flex items-center justify-center shadow-lg shadow-amber-500/20">
                                            <Sparkles className="w-8 h-8 text-white" />
                                        </div>
                                        <div className="space-y-1">
                                            <h3 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight">Upgrade to Premium</h3>
                                            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 leading-relaxed uppercase tracking-wider">
                                                Unlock Unlimited AI Lab Analysis & Advanced Insights
                                            </p>
                                        </div>
                                        <div className="flex items-center justify-center gap-2 py-2">
                                            <span className="text-3xl font-black text-slate-900 dark:text-white">Rs. 1,500</span>
                                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-md">One-Time / Month</span>
                                        </div>
                                    </div>

                                    {/* Payment Methods */}
                                    <div className="grid grid-cols-1 gap-3">
                                        <div className="p-5 bg-white dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 rounded-3xl group hover:border-amber-500 transition-all shadow-sm">
                                            <p className="text-[9px] font-black text-amber-600 uppercase tracking-widest mb-3">Option 1: Mobile Wallets</p>
                                            <div className="flex flex-col gap-3">
                                                <div className="flex items-center justify-between">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-8 h-8 rounded-lg bg-red-600 flex items-center justify-center text-[10px] text-white font-black">JC</div>
                                                        <div>
                                                            <p className="text-[10px] font-black text-slate-900 dark:text-white">JazzCash</p>
                                                            <p className="text-[9px] font-bold text-slate-400">03xx-xxxxxxx</p>
                                                        </div>
                                                    </div>
                                                    <button className="text-[8px] font-black uppercase text-amber-600 hover:bg-amber-50 px-2 py-1 rounded-md border border-amber-100 transition-all">Copy</button>
                                                </div>
                                                <div className="h-px bg-slate-50 dark:bg-slate-800" />
                                                <div className="flex items-center justify-between">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center text-[10px] text-white font-black">EP</div>
                                                        <div>
                                                            <p className="text-[10px] font-black text-slate-900 dark:text-white">EasyPaisa</p>
                                                            <p className="text-[9px] font-bold text-slate-400">03xx-xxxxxxx</p>
                                                        </div>
                                                    </div>
                                                    <button className="text-[8px] font-black uppercase text-amber-600 hover:bg-amber-50 px-2 py-1 rounded-md border border-amber-100 transition-all">Copy</button>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="p-5 bg-white dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 rounded-3xl group hover:border-emerald-500 transition-all shadow-sm">
                                            <p className="text-[9px] font-black text-emerald-600 uppercase tracking-widest mb-3">Option 2: Bank Transfer</p>
                                            <div className="space-y-1">
                                                <div className="flex justify-between items-center">
                                                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Bank</span>
                                                    <span className="text-[10px] font-black text-slate-700 dark:text-slate-300">Habib Bank (HBL)</span>
                                                </div>
                                                <div className="flex justify-between items-center">
                                                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Account</span>
                                                    <span className="text-[10px] font-black text-slate-700 dark:text-slate-300">xxxx-xxxx-xxxx-xxxx</span>
                                                </div>
                                                <div className="flex justify-between items-center pt-2">
                                                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Title</span>
                                                    <span className="text-[10px] font-black text-emerald-600">DocLink Health</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Action Buttons */}
                                    <div className="grid grid-cols-2 gap-3 pt-2">
                                        <button className="py-4 bg-[#38b6ff] text-white rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-lg shadow-blue-500/20 active:scale-95 transition-all flex items-center justify-center gap-2">
                                            <Upload className="w-3.5 h-3.5" /> Upload Slip
                                        </button>
                                        <button className="py-4 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-xl active:scale-95 transition-all flex items-center justify-center gap-2">
                                            <Activity className="w-3.5 h-3.5" /> Support
                                        </button>
                                    </div>
                                    <button onClick={() => setActiveTab('history')} className="w-full text-slate-400 text-[10px] font-black uppercase tracking-widest hover:text-slate-600 transition-colors">
                                        Not now, view my history
                                    </button>
                                </div>
                            ) : !result ? (
                                <div className="space-y-6">
                                    <div
                                        onClick={() => !convertingPdf && fileInputRef.current?.click()}
                                        className="bg-emerald-50 dark:bg-emerald-500/5 border-2 border-dashed border-emerald-200 dark:border-emerald-500/20 rounded-[2rem] p-10 flex flex-col items-center justify-center text-center group hover:border-emerald-500 transition-all cursor-pointer relative overflow-hidden active:scale-[0.98]"
                                    >
                                        <input
                                            ref={fileInputRef}
                                            type="file"
                                            accept="image/jpeg,image/png,image/webp,image/gif,image/bmp,application/pdf"
                                            onChange={handleFileChange}
                                            className="hidden"
                                        />

                                        {/* Converting PDF spinner */}
                                        {convertingPdf ? (
                                            <div className="space-y-4 py-6">
                                                <div className="relative w-16 h-16 mx-auto">
                                                    <div className="absolute inset-0 border-4 border-emerald-500/20 rounded-full" />
                                                    <div className="absolute inset-0 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                                                    <FileText className="absolute inset-0 m-auto w-6 h-6 text-emerald-500" />
                                                </div>
                                                <p className="text-sm font-black uppercase tracking-widest text-emerald-600 dark:text-emerald-400">{t.converting}</p>
                                                <p className="text-xs text-slate-400 font-medium">{t.reading}</p>
                                            </div>
                                        ) : preview ? (
                                            <div className="space-y-4 w-full">
                                                {isPdf && (
                                                    <div className="inline-flex items-center gap-2 bg-emerald-100 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 px-3 py-1 rounded-full mb-2">
                                                        <FileText className="w-3.5 h-3.5" />
                                                        <span className="text-[10px] font-black uppercase tracking-widest">{t.pdfPrev}</span>
                                                    </div>
                                                )}
                                                <img src={preview} alt="Preview" className="max-h-72 mx-auto rounded-xl shadow-lg border border-emerald-100 dark:border-emerald-500/20" />
                                                <p className="text-emerald-600 dark:text-emerald-400 font-bold text-sm truncate max-w-xs mx-auto">📄 {file?.name}</p>
                                                <button className="text-slate-400 text-xs uppercase font-black tracking-widest hover:text-red-500 transition-colors" onClick={(e) => { e.stopPropagation(); setFile(null); setPreview(null); setIsPdf(false); }}>{t.changeFile}</button>
                                            </div>
                                        ) : (
                                            <>
                                                <div className="p-5 bg-emerald-500/10 rounded-full mb-5 group-hover:scale-110 transition-transform">
                                                    <Upload className="w-10 h-10 text-emerald-500" />
                                                </div>
                                                <h3 className="text-lg font-black text-slate-800 dark:text-slate-200 mb-2 uppercase tracking-tight">{t.uploadTitle}</h3>
                                                <p className="text-sm text-slate-500 dark:text-slate-400 font-medium max-w-xs leading-relaxed mb-4">
                                                    {t.uploadDesc}
                                                </p>
                                                {/* Accepted file types */}
                                                <div className="flex flex-wrap justify-center gap-2">
                                                    {['JPG', 'PNG', 'WEBP', 'PDF'].map(type => (
                                                        <span key={type} className="px-3 py-1 bg-white dark:bg-slate-800 border border-emerald-200 dark:border-emerald-500/20 rounded-full text-[10px] font-black uppercase tracking-widest text-emerald-600 dark:text-emerald-400">{type}</span>
                                                    ))}
                                                </div>
                                            </>
                                        )}
                                    </div>

                                    {/* Usage Indicator */}
                                    {!isPremium && (
                                        <div className="flex items-center justify-between px-4 py-3 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                                            <div className="flex items-center gap-2">
                                                <Activity className="w-4 h-4 text-emerald-500" />
                                                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Free Uses Left</span>
                                            </div>
                                            <span className="text-xs font-black text-emerald-600 dark:text-emerald-400">{Math.max(0, FREE_LIMIT - freeUses)} / {FREE_LIMIT}</span>
                                        </div>
                                    )}

                                    {file && !analyzing && !convertingPdf && (
                                        <button
                                            onClick={runAnalysis}
                                            disabled={!preview}
                                            className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed text-slate-900 py-5 rounded-[1.5rem] font-black uppercase tracking-widest flex items-center justify-center gap-3 shadow-xl shadow-emerald-500/20 transition-all active:scale-95"
                                        >
                                            <Sparkles className="w-5 h-5" />
                                            {t.analyzeBtn}
                                        </button>
                                    )}

                                    {analyzing && (
                                        <div className="text-center py-12 space-y-5">
                                            <div className="relative w-20 h-20 mx-auto">
                                                <div className="absolute inset-0 border-4 border-emerald-500/20 rounded-full" />
                                                <div className="absolute inset-0 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                                                <Sparkles className="absolute inset-0 m-auto w-8 h-8 text-emerald-500 animate-pulse" />
                                            </div>
                                            <p className="text-lg font-black text-slate-700 dark:text-slate-300 uppercase tracking-widest">{t.analyzing}</p>
                                            <p className="text-xs font-bold text-slate-400">{t.wait}</p>
                                            <div className="w-64 h-1.5 bg-slate-100 dark:bg-slate-800 mx-auto rounded-full overflow-hidden">
                                                <div className="h-full bg-emerald-500 rounded-full animate-pulse" style={{ width: '70%' }} />
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                /* Result View */
                                <div className="space-y-6 animate-in fade-in slide-in-from-bottom-8 duration-700">

                                    {/* ── REJECTION SCREEN ── */}
                                    {result.isRejected ? (
                                        <div className="rounded-[2.5rem] border-2 border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/5 overflow-hidden">
                                            {/* Header bar */}
                                            <div className="bg-amber-500 px-8 py-4 flex items-center gap-3">
                                                <AlertCircle className="w-6 h-6 text-white shrink-0" />
                                                <span className="text-white font-black uppercase tracking-widest text-sm">{t.notMedDoc}</span>
                                            </div>
                                            <div className="p-8 space-y-6">
                                                {/* English message */}
                                                <div>
                                                    <p className="text-xs font-black uppercase tracking-widest text-amber-600 dark:text-amber-400 mb-2">{t.detected}</p>
                                                    <p className="text-slate-700 dark:text-slate-300 font-semibold text-base leading-relaxed">
                                                        {result.rejectionReason}
                                                    </p>
                                                </div>

                                                <div className="h-px bg-amber-200 dark:bg-amber-500/20" />

                                                {/* Accepted documents guide */}
                                                <div>
                                                    <p className="text-xs font-black uppercase tracking-widest text-amber-600 dark:text-amber-400 mb-3">{t.plsUpload}</p>
                                                    <div className="grid grid-cols-2 gap-2">
                                                        {t.docs.map(doc => (
                                                            <div key={doc} className="flex items-center gap-2 bg-white dark:bg-slate-900 px-3 py-2 rounded-xl border border-amber-100 dark:border-amber-500/10">
                                                                <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                                                                <span className="text-xs font-bold text-slate-600 dark:text-slate-400">{doc}</span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>

                                                <div className="h-px bg-amber-200 dark:bg-amber-500/20" />

                                                {/* Urdu */}
                                                <div className="bg-white/60 dark:bg-slate-900/50 p-5 rounded-2xl border border-amber-100 dark:border-amber-500/10" dir="rtl">
                                                    <p className="urdu-text text-slate-800 dark:text-slate-200 text-right">{result.urduMessage}</p>
                                                </div>

                                                {/* Sindhi */}
                                                <div className="bg-white/60 dark:bg-slate-900/50 p-5 rounded-2xl border border-amber-100 dark:border-amber-500/10" dir="rtl">
                                                    <p className="sindhi-text text-slate-800 dark:text-slate-200 text-right">{result.sindhiMessage}</p>
                                                </div>
                                            </div>
                                        </div>
                                    ) : (
                                        /* ── VALID ANALYSIS RESULT ── */
                                        <div className={`p-8 rounded-[2.5rem] border-2 ${result.status === 'Urgent' ? 'bg-red-50 border-red-200 text-red-900 dark:bg-red-500/5 dark:border-red-500/20' : result.status === 'Warning' ? 'bg-amber-50 border-amber-200 text-amber-900 dark:bg-amber-500/5 dark:border-amber-500/20' : 'bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-500/5 dark:border-emerald-500/20'}`}>
                                            <div className="flex items-center justify-between mb-6">
                                                <div className="flex items-center gap-3">
                                                    {result.status === 'Urgent' ? <AlertCircle className="w-6 h-6" /> : <CheckCircle className="w-6 h-6" />}
                                                    <span className="font-black uppercase tracking-widest text-xs">{t.status}: {result.status}</span>
                                                </div>
                                                <span className="text-[10px] font-black opacity-50">{result.date}</span>
                                            </div>
                                            <h3 className="text-3xl font-black mb-4 uppercase tracking-tighter">{result.testName}</h3>
                                            <div className="mb-8">
                                                <p className="text-base font-semibold opacity-80 leading-relaxed border-l-4 border-current pl-4 mb-4">{result.summary}</p>
                                                <button
                                                    onClick={() => speakText(result.summary, 'en')}
                                                    className="px-6 py-2 bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 rounded-xl flex items-center justify-center gap-2 text-xs font-black uppercase transition-all"
                                                >
                                                    {speaking === 'en' ? <Square className="w-4 h-4 fill-current" /> : <Volume2 className="w-4 h-4" />}
                                                    {speaking === 'en' ? t.stopAudio : t.playAudio}
                                                </button>
                                            </div>

                                            {/* Specialist Recommendation Card */}
                                            {result.doctorType && (result.status === 'Warning' || result.status === 'Urgent') && (
                                                <div className="mb-8 bg-white/50 dark:bg-black/20 rounded-3xl p-6 border border-current/10 space-y-4">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-10 h-10 bg-emerald-500 rounded-2xl flex items-center justify-center shadow-lg">
                                                            <Activity className="w-5 h-5 text-white" />
                                                        </div>
                                                        <div>
                                                            <p className="text-[10px] font-black uppercase tracking-widest opacity-50">Recommended Specialist</p>
                                                            <p className="text-xl font-black uppercase tracking-tight">{result.doctorType}</p>
                                                        </div>
                                                    </div>

                                                    <p className={`text-base font-bold leading-relaxed ${lang === 'en' ? 'opacity-80' : (lang === 'ur' ? 'urdu-text text-xl pt-2' : 'sindhi-text text-xl pt-2')}`}>
                                                        {lang === 'en' ? result.specialistReason : (lang === 'ur' ? result.specialistReasonUrdu : result.specialistReasonSindhi)}
                                                    </p>

                                                    <button
                                                        onClick={() => {
                                                            window.location.href = `/doctors?specialization=${encodeURIComponent(result.doctorType)}`;
                                                        }}
                                                        className="w-full py-4 bg-emerald-500 hover:bg-emerald-600 text-white rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-lg shadow-emerald-500/20 transition-all active:scale-95 flex items-center justify-center gap-2"
                                                    >
                                                        <Search className="w-4 h-4" />
                                                        Find & Book {result.doctorType}
                                                    </button>
                                                </div>
                                            )}

                                            {/* Multilingual Explanations */}
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div className="bg-white/40 dark:bg-black/20 p-6 rounded-2xl">
                                                    <div className="flex items-center gap-2 mb-3">
                                                        <Languages className="w-4 h-4" />
                                                        <span className="font-black uppercase tracking-widest text-[9px]">{t.urduEx}</span>
                                                    </div>
                                                    <p className="urdu-text text-slate-800 dark:text-slate-200 text-right mb-4" dir="rtl">{result.urduExplanation}</p>
                                                    <button
                                                        onClick={() => speakText(result.romanUrduExplanation || result.urduExplanation, 'urdu')}
                                                        className="w-full py-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 rounded-xl flex items-center justify-center gap-2 text-xs font-black uppercase transition-all"
                                                    >
                                                        {speaking === 'urdu' ? <Square className="w-4 h-4 fill-current" /> : <Volume2 className="w-4 h-4" />}
                                                        {speaking === 'urdu' ? t.stopAudio : t.playAudio}
                                                    </button>
                                                </div>
                                                <div className="bg-white/40 dark:bg-black/20 p-6 rounded-2xl flex flex-col justify-between">
                                                    <div className="flex items-center gap-2 mb-3">
                                                        <Languages className="w-4 h-4" />
                                                        <span className="font-black uppercase tracking-widest text-[9px]">{t.sindhiEx}</span>
                                                    </div>
                                                    <p className="sindhi-text text-slate-800 dark:text-slate-200 text-right mb-4" dir="rtl">{result.sindhiExplanation}</p>
                                                    <button
                                                        onClick={() => speakText(result.romanSindhiExplanation || result.sindhiExplanation, 'sindhi')}
                                                        className="w-full py-2 bg-[#38b6ff]/10 hover:bg-[#38b6ff]/20 text-[#38b6ff] rounded-xl flex items-center justify-center gap-2 text-xs font-black uppercase transition-all"
                                                    >
                                                        {speaking === 'sindhi' ? <Square className="w-4 h-4 fill-current" /> : <Volume2 className="w-4 h-4" />}
                                                        {speaking === 'sindhi' ? t.stopAudio : t.playAudio}
                                                    </button>
                                                </div>
                                            </div>

                                            {/* Disclaimer */}
                                            {result.disclaimer && (
                                                <div className="mt-6 flex items-start gap-2 bg-white/30 dark:bg-black/10 p-4 rounded-2xl">
                                                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 opacity-60" />
                                                    <p className={`text-[11px] font-semibold opacity-70 leading-relaxed ${language === 'ur' ? 'urdu-text' : language === 'sd' ? 'sindhi-text' : ''}`}>
                                                        {language === 'ur' ? result.urduDisclaimer : language === 'sd' ? result.sindhiDisclaimer : result.disclaimer}
                                                    </p>
                                                </div>
                                            )}
                                        </div>
                                    )}


                                    <div className="flex gap-4">
                                        <button
                                            onClick={() => { setResult(null); setFile(null); setPreview(null); }}
                                            className="flex-1 py-4 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-2xl font-black uppercase tracking-widest text-[10px] hover:bg-slate-200 transition-all"
                                        >
                                            {t.analyzeAnother}
                                        </button>
                                        <button
                                            onClick={() => setActiveTab('history')}
                                            className="flex-1 py-4 bg-[#38b6ff] text-white rounded-2xl font-black uppercase tracking-widest text-[10px] hover:shadow-lg transition-all"
                                        >
                                            {t.viewVault}
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : (
                        /* History View */
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {history.length > 0 ? history.map((item) => (
                                <div key={item.id} className="bg-slate-50 dark:bg-slate-800/50 rounded-3xl p-6 border border-slate-100 dark:border-slate-800 group hover:border-[#38b6ff] transition-all">
                                    <div className="flex justify-between items-start mb-4">
                                        <div className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${item.status === 'Urgent' ? 'bg-red-500 text-white' :
                                            item.status === 'Warning' ? 'bg-amber-500 text-white' :
                                                'bg-emerald-500 text-white'
                                            }`}>
                                            {item.status}
                                        </div>
                                        <button onClick={() => deleteHistoryItem(item.id)} className="p-2 opacity-0 group-hover:opacity-100 text-slate-300 hover:text-red-500 transition-all">
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                    <h4 className="text-lg font-black text-slate-800 dark:text-slate-100 uppercase tracking-tight mb-1">{item.testName}</h4>
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4">{item.date}</p>

                                    <p className="text-xs font-medium text-slate-500 line-clamp-3 mb-6">
                                        {item.summary}
                                    </p>

                                    <button
                                        onClick={() => { setActiveTab('new'); setResult(item); }}
                                        className="w-full py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-[#38b6ff] hover:border-[#38b6ff] transition-all flex items-center justify-center gap-2"
                                    >
                                        {t.openDetail} <ChevronRight className="w-3 h-3" />
                                    </button>
                                </div>
                            )) : (
                                <div className="col-span-full py-20 text-center flex flex-col items-center">
                                    <div className="p-6 bg-slate-100 dark:bg-slate-800 rounded-full mb-4">
                                        <Clock className="w-8 h-8 text-slate-300" />
                                    </div>
                                    <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">{t.vaultEmpty}</p>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Footer Info */}
                <div className="p-4 bg-slate-50 dark:bg-slate-950/50 border-t border-slate-100 dark:border-slate-800 flex items-center justify-center gap-3">
                    <div className="flex items-center gap-2 opacity-60">
                        <Sparkles className="w-3 h-3 text-emerald-500" />
                        <span className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-400">{t.poweredBy}</span>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LabAnalyzerModal;
