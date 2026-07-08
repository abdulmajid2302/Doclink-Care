import React, { useState, useEffect, useRef } from 'react';
import { X, Send, Sparkles, MessageCircle, Bot, User, Loader2, Globe, Languages } from 'lucide-react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { getErrorMessage, TOAST } from '../../utils/toastMessages';
import { useTranslation } from '../../contexts/TranslationContext';

const translations = {
    en: {
        welcome: "👋 Welcome to DocLink Support! I am your personal AI Guide.\n\nI can help you with:\n• Booking appointments 🏥\n• Finding specialist doctors 🔍\n• Retrieving medical records 📄\n• Technical platform help ⚙️\n\nHow can I guide you today?",
        supportTitle: "DocLink AI Guide",
        activeAssistant: "Active Assistant",
        subHeader: "Supports English, Urdu & Sindhi",
        placeholder: "How can I help you today?",
        poweredBy: "Powered by DocLink AI Core"
    },
    ur: {
        welcome: "👋 ڈاک لنک سپورٹ میں خوش آمدید! میں آپ کا اے آئی گائیڈ ہوں۔\n\nمیں درج ذیل کاموں میں آپ کی مدد کر سکتا ہوں:\n• اپائنٹمنٹ بک کرنا 🏥\n• ماہر ڈاکٹرز تلاش کرنا 🔍\n• طبی ریکارڈ حاصل کرنا 📄\n• پلیٹ فارم کے تکنیکی مسائل ⚙️\n\nآج میں آپ کی کیا مدد کر سکتا ہوں؟",
        supportTitle: "ڈاک لنک اے آئی گائیڈ",
        activeAssistant: "فعال اسسٹنٹ",
        subHeader: "انگلش، اردو اور سندھی میں دستیاب ہے",
        placeholder: "میں آج آپ کی کیا مدد کر سکتا ہوں؟",
        poweredBy: "ڈاک لنک اے آئی کور کی طرف سے پیش کردہ"
    },
    sd: {
        welcome: "👋 ڊاڪ لنڪ سپورٽ ۾ ڀليڪار! مان اوهان جو اي آئي گائيڊ آهيان.\n\nمان هيٺين ڪمن ۾ اوهان جي مدد ڪري سگهان ٿو:\n• اپائنٽمينٽ بڪ ڪرڻ 🏥\n• ماهر ڊاڪٽر ڳولڻ 🔍\n• طبي رڪارڊ حاصل ڪرڻ 📄\n• پليٽ فارم جا فني مسئلا ⚙️\n\nاڄ مان اوهان جي ڪهڙي مدد ڪري سگهان ٿو؟",
        supportTitle: "ڊاڪ لنڪ اي آئي گائيڊ",
        activeAssistant: "فعال اسسٽنٽ",
        subHeader: "انگريزي، اردو ۽ سنڌي ۾ دستياب آهي",
        placeholder: "مان اڄ اوهان جي ڪهڙي مدد ڪري سگهان ٿو؟",
        poweredBy: "ڊاڪ لنڪ اي آئي ڪور پاران تيار ڪيل"
    }
};

const HelpAIModal = ({ isOpen, onClose }) => {
    const { language: lang } = useTranslation();
    const activeLang = (lang === 'ur' || lang === 'sd') ? lang : 'en';
    const t = translations[activeLang];
    const isRTL = activeLang === 'ur' || activeLang === 'sd';

    const [isOpenState, setIsOpenState] = useState(isOpen || false);
    const [message, setMessage] = useState('');
    const [chatHistory, setChatHistory] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const scrollRef = useRef(null);

    useEffect(() => {
        if (chatHistory.length <= 1) {
            setChatHistory([
                {
                    role: 'model',
                    parts: [{ text: t.welcome }]
                }
            ]);
        }
    }, [activeLang]);

    useEffect(() => {
        // Only sync if isOpen is explicitly true or false (not undefined from App.jsx usage)
        if (typeof isOpen === 'boolean') {
            setIsOpenState(isOpen);
        }
    }, [isOpen]);

    useEffect(() => {
        const handleOpen = () => setIsOpenState(true);
        window.addEventListener('openHelpAI', handleOpen);
        return () => window.removeEventListener('openHelpAI', handleOpen);
    }, []);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [chatHistory]);

    const handleClose = () => {
        setIsOpenState(false);
        if (onClose) onClose();
    };

    const handleSend = async (e) => {
        e.preventDefault();
        if (!message.trim() || isLoading) return;

        const userMsg = message;
        setMessage('');
        setChatHistory(prev => [...prev, { role: 'user', parts: [{ text: userMsg }] }]);
        setIsLoading(true);

        try {
            const data = await api('/api/patient/ai/help', {
                method: 'POST',
                skipAuth: true,
                body: {
                    message: userMsg,
                    history: chatHistory,
                    preferredLanguage: activeLang
                }
            });

            if (data.success) {
                setChatHistory(prev => [...prev, { role: 'model', parts: [{ text: data.reply }] }]);
            } else {
                toast.error(getErrorMessage(data, TOAST.aiUnavailable), { duration: 4000 });
            }
        } catch (error) {
            console.error("AI Error:", error);
            toast.error(getErrorMessage(error, TOAST.aiUnavailable), { duration: 4000 });
        } finally {
            setIsLoading(false);
        }
    };

    if (!isOpenState) return null;

    return (
        <div className="fixed inset-0 z-[1000] pointer-events-none">
            {/* Minimal Backdrop - only captures clicks to close if needed, or we allows interacting with bg */}
            <div
                className={`absolute inset-0 bg-slate-900/10 backdrop-blur-[2px] transition-opacity duration-500 pointer-events-auto ${isOpenState ? 'opacity-100' : 'opacity-0'}`}
                onClick={handleClose}
            ></div>

            {/* Chat Window Container */}
            <div
                className={`absolute bottom-0 right-0 sm:bottom-6 sm:right-6 w-full sm:w-[420px] max-h-[100vh] sm:max-h-[700px] h-[100vh] sm:h-auto bg-white dark:bg-slate-900 sm:rounded-[2rem] shadow-[0_20px_60px_rgba(0,0,0,0.2)] border border-slate-100 dark:border-slate-800 overflow-hidden flex flex-col transition-all duration-500 ease-out pointer-events-auto ${isOpenState
                        ? 'translate-y-0 opacity-100 scale-100'
                        : 'translate-y-20 opacity-0 scale-95 pointer-events-none'
                    }`}
            >
                {/* Compact Professional Header */}
                <div className="px-6 py-5 bg-gradient-to-br from-[#0f172a] to-[#1e293b] text-white flex items-center justify-between shrink-0 relative overflow-hidden">
                    {/* Background Glow */}
                    <div className="absolute top-0 right-0 w-32 h-32 bg-[#38b6ff]/10 blur-3xl rounded-full translate-x-1/2 -translate-y-1/2 pointer-events-none" />

                    <div className={`flex items-center gap-3 relative z-10 ${isRTL ? 'flex-row-reverse text-right' : ''}`}>
                        <div className="w-10 h-10 bg-gradient-to-tr from-[#38b6ff] to-[#7ed957] rounded-xl flex items-center justify-center shadow-lg border border-white/20">
                            <Sparkles size={20} className="text-white animate-pulse" />
                        </div>
                        <div className={isRTL ? 'text-right' : 'text-left'}>
                            <h3 className="text-sm font-black uppercase tracking-wider">{t.supportTitle}</h3>
                            <div className={`flex items-center gap-1.5 ${isRTL ? 'flex-row-reverse' : ''}`}>
                                <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.8)]"></div>
                                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{t.activeAssistant}</span>
                            </div>
                        </div>
                    </div>

                    <button
                        onClick={handleClose}
                        className="p-2 hover:bg-white/10 rounded-xl transition-all active:scale-95 text-slate-400 hover:text-white"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Sub-header: Subtle Info Bar */}
                <div className={`bg-slate-50 dark:bg-slate-800/30 px-6 py-2 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0 ${isRTL ? 'flex-row-reverse' : ''}`}>
                    <div className={`flex items-center gap-1.5 text-slate-400 ${isRTL ? 'flex-row-reverse' : ''}`}>
                        <Languages size={12} />
                        <span className="text-[9px] font-bold uppercase tracking-widest">{t.subHeader}</span>
                    </div>
                </div>

                {/* Chat Body - Refined Spacing */}
                <div
                    ref={scrollRef}
                    className="flex-1 overflow-y-auto p-5 space-y-6 scroll-smooth bg-slate-50/30 dark:bg-slate-900/50"
                >
                    {chatHistory.map((chat, index) => (
                        <div
                            key={index}
                            className={`flex ${chat.role === 'user' ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2 duration-300`}
                        >
                            <div className={`flex gap-2.5 max-w-[88%] ${chat.role === 'user' ? 'flex-row-reverse' : ''} ${isRTL ? 'flex-row-reverse' : ''}`}>
                                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 shadow-sm mt-1 ${chat.role === 'user'
                                        ? 'bg-[#38b6ff] text-white'
                                        : 'bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 text-[#7ed957]'
                                    }`}>
                                    {chat.role === 'user' ? <User size={16} /> : <Bot size={16} />}
                                </div>
                                <div 
                                    dir="auto"
                                    className={`p-3.5 rounded-2xl text-[13px] font-semibold leading-relaxed ${chat.role === 'user' ? '' : (isRTL ? 'urdu-font' : '')} ${chat.role === 'user'
                                        ? 'bg-[#38b6ff] text-white rounded-tr-none shadow-md shadow-blue-500/10'
                                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-tl-none border border-slate-100 dark:border-slate-700/50 shadow-sm'
                                    }`}
                                >
                                    {chat.parts[0].text.split('\n').map((line, i) => (
                                        <p key={i} className={i > 0 ? 'mt-2' : ''}>{line}</p>
                                    ))}
                                </div>
                            </div>
                        </div>
                    ))}
                    {isLoading && (
                        <div className="flex justify-start">
                            <div className="flex gap-2.5 max-w-[80%] items-center">
                                <div className="w-8 h-8 rounded-lg bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 flex items-center justify-center shrink-0 shadow-sm">
                                    <Loader2 className="w-4 h-4 text-[#7ed957] animate-spin" />
                                </div>
                                <div className="flex gap-1 px-3 py-4 bg-white dark:bg-slate-800 rounded-2xl rounded-tl-none border border-slate-100 dark:border-slate-700 shadow-sm">
                                    <div className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce delay-0"></div>
                                    <div className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce delay-150"></div>
                                    <div className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce delay-300"></div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Input Footer - Ultra Clean */}
                <div className="p-4 sm:p-5 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 shrink-0">
                    <form onSubmit={handleSend} className="relative">
                        <input
                            type="text"
                            dir="auto"
                            placeholder={t.placeholder}
                            className={`w-full pl-5 pr-14 py-4 bg-slate-50 dark:bg-slate-800/80 rounded-2xl border border-slate-200 dark:border-slate-700 focus:border-[#38b6ff] focus:outline-none focus:ring-4 focus:ring-[#38b6ff]/5 transition-all text-sm font-bold text-slate-800 dark:text-slate-200 placeholder:text-slate-400 ${isRTL ? 'text-right' : 'text-left'}`}
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            disabled={isLoading}
                        />
                        <button
                            type="submit"
                            disabled={!message.trim() || isLoading}
                            className={`absolute right-2 top-1/2 -translate-y-1/2 p-2.5 rounded-xl transition-all shadow-md active:scale-95 ${!message.trim() || isLoading
                                    ? 'bg-slate-100 text-slate-300 cursor-not-allowed'
                                    : 'bg-[#38b6ff] text-white hover:bg-blue-600'
                                }`}
                        >
                            {isLoading ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} className={isRTL ? 'rotate-180' : ''} />}
                        </button>
                    </form>
                    <div className="flex items-center justify-center gap-2 mt-3 opacity-40">
                        <div className="h-px w-8 bg-slate-300"></div>
                        <p className="text-[8px] text-slate-500 font-bold uppercase tracking-widest whitespace-nowrap">
                            {t.poweredBy}
                        </p>
                        <div className="h-px w-8 bg-slate-300"></div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default HelpAIModal;
