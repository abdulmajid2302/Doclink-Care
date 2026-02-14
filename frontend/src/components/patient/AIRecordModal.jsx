import React, { useState, useEffect, useRef } from 'react';
import { X, Mic, Send, Loader2, Sparkles, User, Calendar, MapPin, Activity, Edit3, Save, Trash2 } from 'lucide-react';
import api from '../../utils/api';
import toast from 'react-hot-toast';

const AIRecordModal = ({ isOpen, onClose, onBookDoctor }) => {
    const [isRecording, setIsRecording] = useState(false);
    const [description, setDescription] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [recommendations, setRecommendations] = useState(null);

    const recognitionRef = useRef(null);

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
                toast.error('We couldn\'t hear you clearly. Please try again or type it out.');
            };
        }
    }, []);

    const toggleRecording = () => {
        if (isRecording) {
            recognitionRef.current?.stop();
        } else {
            if (!recognitionRef.current) {
                toast.error('Voice input isn\'t supported on this browser.');
                return;
            }
            setIsRecording(true);
            recognitionRef.current.start();
        }
    };

    const handleFindDoctor = async () => {
        if (!description.trim()) {
            toast.error('Please tell us what\'s wrong first.');
            return;
        }

        setIsLoading(true);
        try {
            const res = await api('/api/patient/ai-recommend', {
                method: 'POST',
                body: JSON.stringify({ description })
            });

            if (res.success) {
                setRecommendations(res.data);
                toast.success('Here are your personalized recommendations.');
            } else {
                toast.error(res.message || "We couldn't process your request.");
            }
        } catch (error) {
            toast.error('We are having trouble connecting right now. Please try again later.');
        } finally {
            setIsLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 lg:p-8">
            {/* Backdrop with extreme glassmorphism */}
            <div
                className="absolute inset-0 bg-slate-900/60 backdrop-blur-xl animate-in fade-in duration-500"
                onClick={onClose}
            ></div>

            <div className="relative bg-white dark:bg-slate-950 w-full max-w-2xl rounded-[3rem] shadow-[0_0_50px_-12px_rgba(0,0,0,0.5)] border border-white/20 dark:border-slate-800 overflow-hidden flex flex-col max-h-[85vh] animate-in zoom-in-95 duration-300">

                {/* Premium Header with animated gradient */}
                <div className="p-8 pb-6 relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-[#38b6ff] to-[#0f172a]"></div>
                    <div className="flex justify-between items-start relative z-10">
                        <div className="flex items-center gap-5">
                            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#38b6ff] to-[#0f172a] text-white flex items-center justify-center shadow-lg shadow-blue-500/20 rotate-3">
                                <Sparkles className="w-7 h-7 animate-pulse" />
                            </div>
                            <div>
                                <h2 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-slate-100 uppercase tracking-tighter leading-none mb-1">AI Assistant</h2>
                                <div className="flex items-center gap-2">
                                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
                                    <p className="text-[10px] text-slate-400 font-black uppercase tracking-[0.2em]">Active & Listening</p>
                                </div>
                            </div>
                        </div>
                        <button
                            onClick={onClose}
                            className="p-3 bg-slate-50 dark:bg-slate-800 text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 rounded-2xl transition-all hover:rotate-90"
                        >
                            <X className="w-6 h-6" />
                        </button>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto px-8 pb-8 space-y-8 no-scrollbar">

                    {!recommendations ? (
                        <div className="space-y-8 animate-in slide-in-from-bottom-4 duration-500">
                            <div className="bg-slate-50 dark:bg-slate-900/50 p-6 rounded-[2rem] border border-slate-100 dark:border-slate-800">
                                <h3 className="text-lg font-black text-slate-800 dark:text-slate-200 mb-2 uppercase tracking-tight">How can we help?</h3>
                                <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">Describe your health concern in detail. You can use your voice for convenience.</p>
                            </div>

                            <div className="relative group">
                                <textarea
                                    className={`w-full min-h-[180px] p-8 bg-slate-50 dark:bg-slate-900/80 rounded-[2.5rem] border-2 transition-all text-lg font-bold text-slate-700 dark:text-slate-100 placeholder:text-slate-300 dark:placeholder:text-slate-600 focus:outline-none ${isRecording ? 'border-[#38b6ff] ring-4 ring-blue-500/10' : 'border-transparent focus:border-blue-400'
                                        }`}
                                    placeholder="Enter your symptoms here..."
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    readOnly={isRecording}
                                />

                                <div className="absolute bottom-6 right-6 flex items-center gap-3">
                                    {description && (
                                        <button
                                            onClick={() => setDescription('')}
                                            className="p-4 bg-white dark:bg-slate-700 text-slate-400 hover:text-red-500 rounded-2xl shadow-sm transition-all"
                                        >
                                            <Trash2 className="w-5 h-5" />
                                        </button>
                                    )}
                                    <button
                                        onClick={toggleRecording}
                                        className={`px-8 py-4 rounded-2xl transition-all flex items-center gap-3 font-black uppercase tracking-widest text-xs ${isRecording
                                            ? 'bg-red-500 text-white shadow-xl shadow-red-500/30 animate-pulse'
                                            : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 shadow-xl border border-slate-100 dark:border-slate-700 hover:scale-105 active:scale-95'
                                            }`}
                                    >
                                        <Mic className={`w-5 h-5 ${isRecording ? 'animate-bounce' : ''}`} />
                                        {isRecording ? 'System Listening...' : 'Voice Command'}
                                    </button>
                                </div>
                            </div>

                            <button
                                onClick={handleFindDoctor}
                                disabled={isLoading || !description.trim()}
                                className="w-full py-6 bg-gradient-to-r from-[#38b6ff] to-[#0f172a] text-white rounded-[2rem] font-black uppercase tracking-[0.2em] text-sm shadow-2xl shadow-blue-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-30 disabled:scale-100 flex items-center justify-center gap-4 group"
                            >
                                {isLoading ? (
                                    <>
                                        <Loader2 className="w-6 h-6 animate-spin" />
                                        Processing Symptoms...
                                    </>
                                ) : (
                                    <>
                                        <span>Initialize AI Search</span>
                                        <ArrowRight className="w-5 h-5 group-hover:translate-x-2 transition-transform" />
                                    </>
                                )}
                            </button>
                        </div>
                    ) : (
                        <div className="space-y-8 animate-in slide-in-from-bottom-8 duration-700 pb-4">
                            <div className="bg-white dark:bg-slate-900/60 p-6 md:p-8 rounded-[2rem] border border-slate-100 dark:border-slate-800 relative overflow-hidden shadow-sm">
                                <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none"></div>

                                <div className="flex items-start gap-5 relative z-10">
                                    <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-900/20 text-[#38b6ff] flex items-center justify-center shrink-0 border border-blue-100 dark:border-blue-800/50">
                                        <Sparkles className="w-6 h-6" />
                                    </div>
                                    <div className="space-y-3">
                                        <h3 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em]">
                                            AI Analysis & Recommendation
                                        </h3>
                                        <p className="text-slate-700 dark:text-slate-200 text-base md:text-lg leading-relaxed font-medium">
                                            {recommendations.message}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-5">
                                <div className="flex items-center justify-between px-2">
                                    <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-[0.3em]">Qualified Specialists For You</h4>
                                    <button
                                        onClick={() => setRecommendations(null)}
                                        className="text-[10px] font-black text-blue-500 uppercase tracking-widest hover:underline"
                                    >
                                        Edit Symptoms
                                    </button>
                                </div>

                                <div className="grid gap-5">
                                    {recommendations.recommendedDoctors.map((doc) => (
                                        <div
                                            key={doc.id || doc._id}
                                            className="bg-white dark:bg-slate-800/40 p-6 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group"
                                        >
                                            <div className="flex flex-col md:flex-row gap-8">
                                                <div className="w-24 h-24 rounded-[2rem] bg-slate-100 dark:bg-slate-900 overflow-hidden flex-shrink-0 border-4 border-white dark:border-slate-700 shadow-lg group-hover:scale-110 transition-transform duration-500">
                                                    <img
                                                        src={doc.profileImage ? (doc.profileImage.startsWith('http') ? doc.profileImage : `${(import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, "")}/${doc.profileImage.replace(/\\/g, '/').replace(/^\//, '')}`) : `https://api.dicebear.com/7.x/avataaars/svg?seed=${doc.name}`}
                                                        alt={doc.name}
                                                        className="w-full h-full object-cover"
                                                    />
                                                </div>
                                                <div className="flex-1">
                                                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
                                                        <div>
                                                            <h5 className="text-xl font-black text-slate-900 dark:text-slate-100 uppercase tracking-tight group-hover:text-[#38b6ff] transition-colors leading-tight mb-1">Dr. {doc.name}</h5>
                                                            <div className="flex items-center gap-2">
                                                                <span className="px-2 py-0.5 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 text-[9px] font-black uppercase rounded-md border border-blue-100 dark:border-blue-800 tracking-tighter">{doc.specialization}</span>
                                                                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">• {doc.experience} Yrs Exp</span>
                                                            </div>
                                                        </div>
                                                        <div className="bg-slate-50 dark:bg-slate-900 px-4 py-2 rounded-2xl border border-slate-100 dark:border-slate-800 flex flex-col items-center">
                                                            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Fee</p>
                                                            <p className="text-sm font-black text-slate-900 dark:text-slate-100">PKR {doc.consultationFee}</p>
                                                        </div>
                                                    </div>

                                                    <div className="bg-slate-50 dark:bg-slate-900/40 p-5 rounded-[1.5rem] border border-slate-100 dark:border-slate-800 mb-6">
                                                        <p className="text-xs text-slate-600 dark:text-slate-400 font-bold leading-relaxed flex gap-3 italic">
                                                            <Sparkles className="w-4 h-4 text-[#38b6ff] flex-shrink-0" />
                                                            {doc.reason}
                                                        </p>
                                                    </div>

                                                    <button
                                                        onClick={() => onBookDoctor(doc)}
                                                        className="w-full py-4 bg-gradient-to-r from-[#38b6ff] to-[#0f172a] text-white rounded-[1.25rem] font-black uppercase tracking-[0.2em] text-[10px] transition-all hover:scale-[1.05] shadow-lg shadow-blue-500/10 active:scale-95 flex items-center justify-center gap-3"
                                                    >
                                                        <Calendar className="w-4 h-4" />
                                                        Book Session
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                {recommendations.recommendedDoctors.length === 0 && (
                                    <div className="text-center py-16 bg-white dark:bg-slate-800/50 rounded-[3rem] border-4 border-dashed border-slate-100 dark:border-slate-800">
                                        <div className="w-16 h-16 bg-slate-100 dark:bg-slate-900 rounded-full flex items-center justify-center mx-auto mb-4">
                                            <Activity className="w-8 h-8 text-slate-300" />
                                        </div>
                                        <p className="text-slate-400 font-black uppercase tracking-[0.3em] text-xs">No Direct Matches Found</p>
                                        <button
                                            onClick={() => setRecommendations(null)}
                                            className="mt-6 px-10 py-3 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-200 rounded-2xl font-black uppercase text-[10px] tracking-widest hover:bg-slate-200"
                                        >
                                            Try Different Symptoms
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

// Helper Icon
const ArrowRight = ({ className }) => (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M14 5l7 7m0 0l-7 7m7-7H3" />
    </svg>
);

export default AIRecordModal;
