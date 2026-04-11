import React, { useState, useEffect, useRef } from 'react';
import { X, Send, Sparkles, MessageCircle, Bot, User, Loader2, Globe, Languages } from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';

const HelpAIModal = ({ isOpen, onClose }) => {
    const [isOpenState, setIsOpenState] = useState(isOpen || false);
    const [message, setMessage] = useState('');
    const [chatHistory, setChatHistory] = useState([
        {
            role: 'model',
            parts: [{ text: "👋 Welcome to DocLink Support! I am your personal AI Guide.\n\nI can help you with:\n• Booking appointments 🏥\n• Finding specialist doctors 🔍\n• Retrieving medical records 📄\n• Technical platform help ⚙️\n\nAap mujhse Roman Urdu ya English kisi bhi zaban mein sawal puch sakte hain. Main aapki har tarah se madad karunga. How can I guide you today?" }]
        }
    ]);
    const [isLoading, setIsLoading] = useState(false);
    const scrollRef = useRef(null);
    const apiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, "");

    useEffect(() => {
        setIsOpenState(isOpen);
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
            const response = await axios.post(`${apiUrl}/api/patient/ai/help`, {
                message: userMsg,
                history: chatHistory
            });

            if (response.data.success) {
                setChatHistory(prev => [...prev, { role: 'model', parts: [{ text: response.data.reply }] }]);
            } else {
                toast.error("AI service error. Please try again.");
            }
        } catch (error) {
            console.error("AI Error:", error);
            toast.error("Failed to connect to AI assistant.");
        } finally {
            setIsLoading(false);
        }
    };

    if (!isOpenState) return null;

    return (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 sm:p-6 transition-all duration-300">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-slate-900/60 backdrop-blur-md animate-in fade-in duration-300"
                onClick={handleClose}
            ></div>

            {/* Modal Container */}
            <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-[2.5rem] shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden flex flex-col h-[85vh] animate-in zoom-in slide-in-from-bottom-10 duration-500">

                {/* Header */}
                <div className="p-6 md:p-8 bg-gradient-to-r from-[#38b6ff] to-[#7ed957] text-white flex items-center justify-between shadow-lg shrink-0">
                    <div className="flex items-center gap-4">
                        <div className="w-14 h-14 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center border border-white/30 shadow-inner group overflow-hidden">
                            <Sparkles size={28} className="animate-pulse" />
                        </div>
                        <div>
                            <h3 className="text-xl md:text-2xl font-black uppercase tracking-tight">DocLink AI Guide</h3>
                            <div className="flex items-center gap-2 mt-1">
                                <div className="w-2 h-2 bg-white rounded-full animate-ping"></div>
                                <p className="text-white/80 text-xs font-bold uppercase tracking-widest">Always active & Multi-lingual</p>
                            </div>
                        </div>
                    </div>
                    <button
                        onClick={handleClose}
                        className="p-3 bg-white/10 hover:bg-white/20 rounded-2xl transition-all active:scale-95 border border-white/10"
                    >
                        <X size={24} />
                    </button>
                </div>

                {/* Sub-header: Language Indicator */}
                <div className="bg-slate-50 dark:bg-slate-800/50 px-6 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0">
                    <div className="flex items-center gap-2 text-[#38b6ff]">
                        <Languages size={14} />
                        <span className="text-[10px] font-black uppercase tracking-[0.2em]">Ask in any language (English, Roman Urdu, etc.)</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-400">
                        <span className="text-[10px] font-bold uppercase">v1.2 Guide AI</span>
                    </div>
                </div>

                {/* Chat Body */}
                <div
                    ref={scrollRef}
                    className="flex-1 overflow-y-auto p-6 md:p-10 space-y-8 scroll-smooth"
                >
                    {chatHistory.map((chat, index) => (
                        <div
                            key={index}
                            className={`flex ${chat.role === 'user' ? 'justify-end' : 'justify-start'} animate-in slide-in-from-bottom-4 duration-300`}
                        >
                            <div className={`flex gap-3 sm:gap-4 max-w-[85%] ${chat.role === 'user' ? 'flex-row-reverse' : ''}`}>
                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-md ${chat.role === 'user'
                                    ? 'bg-[#38b6ff] text-white'
                                    : 'bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 text-[#7ed957]'
                                    }`}>
                                    {chat.role === 'user' ? <User size={20} /> : <Bot size={20} />}
                                </div>
                                <div className={`p-4 md:p-5 rounded-3xl text-sm md:text-base font-medium leading-relaxed shadow-sm ${chat.role === 'user'
                                    ? 'bg-[#38b6ff] text-white rounded-tr-none'
                                    : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-tl-none border border-slate-100 dark:border-slate-700/50'
                                    }`}>
                                    {chat.parts[0].text.split('\n').map((line, i) => (
                                        <p key={i} className={i > 0 ? 'mt-3' : ''}>{line}</p>
                                    ))}
                                </div>
                            </div>
                        </div>
                    ))}
                    {isLoading && (
                        <div className="flex justify-start animate-pulse">
                            <div className="flex gap-4 max-w-[80%]">
                                <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0 border border-slate-200 dark:border-slate-700">
                                    <Loader2 className="w-5 h-5 text-slate-400 animate-spin" />
                                </div>
                                <div className="p-5 bg-slate-100 dark:bg-slate-800/50 rounded-3xl rounded-tl-none border border-dashed border-slate-200 dark:border-slate-700 w-32">
                                    <div className="h-2 bg-slate-200 dark:bg-slate-700 rounded-full w-full mb-2"></div>
                                    <div className="h-2 bg-slate-200 dark:bg-slate-700 rounded-full w-2/3"></div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Input Footer */}
                <div className="p-6 md:p-8 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 shrink-0">
                    <form onSubmit={handleSend} className="relative group">
                        <input
                            type="text"
                            placeholder="Type your question here..."
                            className="w-full pl-6 pr-20 py-5 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border-2 border-transparent focus:border-[#38b6ff] focus:outline-none focus:ring-4 focus:ring-[#38b6ff]/5 transition-all text-sm md:text-base font-bold placeholder:text-slate-400"
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            disabled={isLoading}
                        />
                        <button
                            type="submit"
                            disabled={!message.trim() || isLoading}
                            className={`absolute right-3 top-1/2 -translate-y-1/2 p-3.5 rounded-xl transition-all shadow-lg active:scale-95 ${!message.trim() || isLoading
                                ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                                : 'bg-gradient-to-r from-[#38b6ff] to-[#7ed957] text-white hover:shadow-[#38b6ff]/20'
                                }`}
                        >
                            {isLoading ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
                        </button>
                    </form>
                    <p className="text-center mt-4 text-[10px] text-slate-400 font-bold uppercase tracking-widest">
                        DocLink System Knowledge Base v1.2.0 • HIPAA Compliant AI
                    </p>
                </div>
            </div>
        </div>
    );
};

export default HelpAIModal;
