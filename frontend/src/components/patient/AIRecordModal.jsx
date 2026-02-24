import React, { useState, useEffect, useRef } from 'react';
import { X, Mic, Send, Loader2, Sparkles, User, Calendar, MapPin, Activity, ShieldCheck, ClipboardList, Info, Trash2, ArrowRight } from 'lucide-react';
import api from '../../utils/api';
import toast from 'react-hot-toast';

const TypingMessage = ({ message }) => {
    const [displayedText, setDisplayedText] = useState('');

    useEffect(() => {
        let i = 0;
        const timer = setInterval(() => {
            setDisplayedText(message.slice(0, i));
            i++;
            if (i > message.length) clearInterval(timer);
        }, 15);
        return () => clearInterval(timer);
    }, [message]);

    return <span>{displayedText}</span>;
};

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
                toast.error('Voice capture failed. Please check microphone permissions.');
            };
        }
    }, []);

    const toggleRecording = () => {
        if (isRecording) {
            recognitionRef.current?.stop();
        } else {
            if (!recognitionRef.current) {
                toast.error('Voice input is not supported by your mobile browser.');
                return;
            }
            setIsRecording(true);
            recognitionRef.current.start();
        }
    };

    const handleFindDoctor = async () => {
        if (!description.trim()) {
            toast.error('Please tell us how you are feeling.');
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
            } else {
                toast.error(res.message || "Symptom analysis failed.");
            }
        } catch (error) {
            toast.error('Network error. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100]  flex items-end sm:items-center justify-center overflow-hidden">
            {/* Professional Backdrop */}
            <div
                className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
                onClick={onClose}
            ></div>

            <div className="relative bg-white dark:bg-slate-950 w-full max-w-2xl h-[95vh] sm:h-auto sm:max-h-[85vh] rounded-t-[2.5rem] sm:rounded-[2.5rem] shadow-2xl border-t sm:border border-slate-200 dark:border-slate-800 flex flex-col transition-all duration-300 animate-in slide-in-from-bottom-full sm:zoom-in-95 overflow-hidden">

                {/* Visual indicator for mobile drag/swipe */}
                <div className="w-12 h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full mx-auto my-3 sm:hidden"></div>

                {/* Clinical Header - Using Professional System Blue (#38b6ff) */}
                <div className="px-6 py-4 sm:px-8 sm:py-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-white dark:bg-slate-950 sticky top-0 z-20">
                    <div className="flex items-center gap-3 sm:gap-4">
                        <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-[#38b6ff] text-white flex items-center justify-center shadow-lg shadow-blue-400/20 shrink-0">
                            <ShieldCheck className="w-5 h-5 sm:w-6 sm:h-6" />
                        </div>
                        <div className="min-w-0">
                            <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white leading-tight truncate tracking-tight">
                                Medical Assistant AI
                            </h2>
                            <p className="text-[10px] sm:text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em] flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                                Secure Assessment
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 text-slate-400 hover:text-[#38b6ff] hover:bg-blue-50 dark:hover:bg-blue-900/10 rounded-full transition-colors"
                    >
                        <X className="w-5 h-5 sm:w-6 sm:h-6" />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-5 sm:p-8 no-scrollbar pb-10 sm:pb-8">
                    {!recommendations ? (
                        <div className="space-y-5 sm:space-y-6">
                            {/* Instruction Card */}
                            <div className="flex gap-3 p-4 bg-blue-50 dark:bg-blue-950/30 rounded-2xl border border-blue-100 dark:border-blue-900/20">
                                <div className="shrink-0 pt-0.5">
                                    <Info className="w-4 h-4 text-[#38b6ff]" />
                                </div>
                                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed font-semibold">
                                    Describe your symptoms in detail. Our medical AI will help you find the right specialist.
                                </p>
                            </div>

                            {/* Input Container */}
                            <div className="relative border-2 border-slate-100 dark:border-slate-800 rounded-3xl overflow-hidden focus-within:border-[#38b6ff] transition-all bg-slate-50 dark:bg-slate-900/50">
                                <textarea
                                    className="w-full min-h-[160px] sm:min-h-[220px] p-5 sm:p-7 bg-transparent text-slate-800 dark:text-slate-100 text-sm sm:text-lg font-bold placeholder:text-slate-300 dark:placeholder:text-slate-600 focus:outline-none resize-none leading-relaxed"
                                    placeholder="I have a slight fever and a persistent headache..."
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    readOnly={isRecording}
                                />

                                <div className="px-5 py-4 flex justify-between items-center bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800">
                                    <div className="flex gap-1">
                                        {description && (
                                            <button
                                                onClick={() => setDescription('')}
                                                className="p-2 text-slate-300 hover:text-red-500 transition-colors"
                                            >
                                                <Trash2 className="w-4 h-4 sm:w-5 sm:h-5" />
                                            </button>
                                        )}
                                    </div>
                                    <button
                                        onClick={toggleRecording}
                                        className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl font-black text-[10px] sm:text-xs uppercase tracking-widest transition-all ${isRecording
                                            ? 'bg-red-500 text-white shadow-lg shadow-red-500/20'
                                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-95'
                                            }`}
                                    >
                                        <Mic className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${isRecording ? 'animate-bounce' : ''}`} />
                                        {isRecording ? 'Listening' : 'Voice Input'}
                                    </button>
                                </div>
                            </div>

                            <button
                                onClick={handleFindDoctor}
                                disabled={isLoading || !description.trim()}
                                className="w-full py-4 sm:py-5 bg-[#38b6ff] text-white rounded-2xl sm:rounded-3xl font-black uppercase tracking-[0.2em] text-[10px] sm:text-xs shadow-xl shadow-blue-400/20 hover:brightness-105 active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-3 sticky bottom-0"
                            >
                                {isLoading ? (
                                    <>
                                        <Loader2 className="w-4.5 h-4.5 sm:w-5 sm:h-5 animate-spin" />
                                        <span>Analyzing Data...</span>
                                    </>
                                ) : (
                                    <>
                                        <span>Consult System AI</span>
                                        <ArrowRight className="w-4 h-4" />
                                    </>
                                )}
                            </button>
                        </div>
                    ) : (
                        <div className="space-y-6 animate-in slide-in-from-bottom-5 duration-500">
                            {/* Medical Summary Card */}
                            <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-blue-50 dark:border-blue-900/20 shadow-sm relative overflow-hidden">
                                <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50 dark:bg-blue-900/10 rounded-full -mr-16 -mt-16 blur-3xl"></div>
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

                            {/* Recommendations Grid */}
                            <div className="space-y-4">
                                <div className="flex items-center justify-between px-1">
                                    <h5 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Top Matches</h5>
                                    <button
                                        onClick={() => setRecommendations(null)}
                                        className="text-[10px] font-black text-[#38b6ff] uppercase tracking-widest hover:underline"
                                    >
                                        Edit Details
                                    </button>
                                </div>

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
                                                                <span className="text-[9px] sm:text-[10px] text-slate-400 font-bold uppercase tracking-tight">• {doc.experience} Years</span>
                                                            </div>
                                                        </div>
                                                        <div className="text-right shrink-0">
                                                            <p className="text-[8px] font-black text-slate-300 uppercase">Consult Fee</p>
                                                            <p className="text-xs sm:text-sm font-black text-emerald-600 dark:text-emerald-400">{doc.consultationFee}</p>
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

                                {recommendations.recommendedDoctors.length === 0 && (
                                    <div className="text-center py-12 bg-white dark:bg-slate-900 rounded-[2.5rem] border-2 border-dashed border-slate-100 dark:border-slate-800">
                                        <Activity className="w-10 h-10 text-slate-200 mx-auto mb-4" />
                                        <h6 className="text-slate-900 dark:text-white font-black uppercase tracking-widest text-sm mb-2">No Specialists Found</h6>
                                        <p className="text-slate-400 text-xs px-10 font-bold">Please broaden your symptom description or check again later.</p>
                                        <button
                                            onClick={() => setRecommendations(null)}
                                            className="mt-6 px-8 py-3 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-2xl font-black uppercase text-[10px] tracking-widest border border-slate-100 dark:border-slate-700 transition-all hover:bg-[#38b6ff] hover:text-white"
                                        >
                                            Try Again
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

export default AIRecordModal;
