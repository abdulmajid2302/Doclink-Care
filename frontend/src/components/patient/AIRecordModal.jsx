import React, { useState, useEffect, useRef } from 'react';
import {
    X, Bot, Sparkles, User, MapPin, Navigation,
    ArrowRight, Mic, ImagePlus, Loader2, Trash2,
    ShieldCheck, Calendar, Globe, Info
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import api from '../../utils/api';

const DoctorCard = ({ doctor, reason, t, isRTL }) => {
    return (
        <div className="group bg-white dark:bg-slate-900 p-4 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm hover:shadow-xl transition-all">
            <div className={`flex items-center gap-4 ${isRTL ? 'flex-row-reverse' : ''}`}>
                <div className="w-16 h-16 rounded-2xl overflow-hidden bg-slate-50 border border-slate-100">
                    {doctor.profileImage ? (
                        <img src={doctor.profileImage} alt={doctor.name} className="w-full h-full object-cover" />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-300"><User className="w-8 h-8" /></div>
                    )}
                </div>
                <div className={`flex-1 min-w-0 ${isRTL ? 'text-right' : ''}`}>
                    <h4 className="text-sm font-black text-slate-900 dark:text-white truncate uppercase">{doctor.name}</h4>
                    <p className="text-[10px] font-bold text-[#38b6ff] uppercase">{doctor.specialization}</p>
                    <p className="text-[10px] text-slate-400 font-bold uppercase">{doctor.city} • {doctor.experience} Exp</p>
                </div>
            </div>
            {reason && (
                <div className="mt-4 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-400 font-bold italic italic leading-relaxed">
                    "{reason}"
                </div>
            )}
        </div>
    );
};

const TypingMessage = ({ message }) => {
    const [displayedText, setDisplayedText] = useState('');
    useEffect(() => {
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

const AIRecordModal = ({ isOpen, onClose, t = {}, isRTL, userCity, locationStatus, confirmLocation, onBookDoctor }) => {
    const [description, setDescription] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [chatHistory, setChatHistory] = useState([
        { role: 'assistant', content: t?.aiInitial || 'Assalam-o-Alaikum! How can I help you today?' }
    ]);
    const [uploadedImage, setUploadedImage] = useState(null);
    const [imagePreviewOpen, setImagePreviewOpen] = useState(false);
    const [showLocationModal, setShowLocationModal] = useState(false);
    const [activeFilter, setActiveFilter] = useState('all');
    const [recommendations, setRecommendations] = useState(null);
    const [showConfirmReset, setShowConfirmReset] = useState(false);
    const [isRecording, setIsRecording] = useState(false);
    const [isTranscribing, setIsTranscribing] = useState(false);
    const [hasConfirmedLocation, setHasConfirmedLocation] = useState(false);

    const chatEndRef = useRef(null);
    const fileInputRef = useRef(null);

    useEffect(() => {
        if (chatEndRef.current) {
            chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [chatHistory, isLoading]);

    const handleImageSelect = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
        if (!allowedTypes.includes(file.type)) {
            toast.error('Invalid image type');
            return;
        }

        try {
            const compressedBase64 = await new Promise((resolve) => {
                const reader = new FileReader();
                reader.readAsDataURL(file);
                reader.onload = (event) => {
                    const img = new Image();
                    img.src = event.target.result;
                    img.onload = () => {
                        const canvas = document.createElement('canvas');
                        let { width, height } = img;
                        const maxSide = 1024;
                        if (width > height && width > maxSide) { height *= maxSide / width; width = maxSide; }
                        else if (height > maxSide) { width *= maxSide / height; height = maxSide; }
                        canvas.width = width; canvas.height = height;
                        const ctx = canvas.getContext('2d');
                        ctx.drawImage(img, 0, 0, width, height);
                        resolve(canvas.toDataURL('image/jpeg', 0.6).split(',')[1]);
                    };
                };
            });
            setUploadedImage({ file, preview: URL.createObjectURL(file), base64: compressedBase64, mimeType: 'image/jpeg' });
        } catch {
            toast.error('Image upload failed');
        }
    };

    const removeImage = () => {
        if (uploadedImage?.preview) URL.revokeObjectURL(uploadedImage.preview);
        setUploadedImage(null);
    };

    const handleFindDoctor = async (filterOverride) => {
        if (isLoading || (!description.trim() && !uploadedImage)) return;

        const filter = filterOverride || activeFilter;
        setIsLoading(true);
        setActiveFilter(filter);

        const currentDesc = description;
        const newHistory = [...chatHistory, { role: 'user', content: currentDesc, image: uploadedImage?.preview }];
        setChatHistory(newHistory);
        setDescription('');

        try {
            const res = await api('/api/patient/ai-recommend', {
                method: 'POST',
                body: JSON.stringify({
                    description: currentDesc,
                    filterType: (filter === 'nearest' || filter === 'city') ? 'nearby' : 'all',
                    userCity: (filter === 'nearest' || filter === 'city') ? userCity : null,
                    imageBase64: uploadedImage?.base64 || null,
                    imageMimeType: uploadedImage?.mimeType || null,
                    history: newHistory
                })
            });

            if (res.success) {
                if (res.data.isClarificationNeeded) {
                    setChatHistory(prev => [...prev, { role: 'assistant', content: res.data.followUpQuestion }]);
                    setRecommendations(null);
                } else {
                    const aiResponse = {
                        role: 'assistant',
                        content: res.data.message || res.data.explanation,
                        analysis: res.data
                    };
                    setChatHistory(prev => [...prev, aiResponse]);
                    setRecommendations(res.data);
                }
                setUploadedImage(null);
            } else {
                toast.error(res.message || 'AI service unavailable');
            }
        } catch (error) {
            toast.error('Failed to connect to AI');
        } finally {
            setIsLoading(false);
        }
    };

    const resetChat = () => {
        setChatHistory([{ role: 'assistant', content: t?.aiInitial || 'Ready for a new session.' }]);
        setRecommendations(null);
        setDescription('');
        setUploadedImage(null);
        setShowConfirmReset(false);
    };

    const toggleRecording = () => {
        toast.error('Voice input arriving soon!');
    };

    if (!isOpen) return null;

    const canSubmit = description.trim() || uploadedImage;
    const canFilterNearby = locationStatus === 'found' && userCity;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden p-4">
            <style dangerouslySetInnerHTML={{ __html: `.urdu-font { font-family: 'Jameel Noori Nastaleeq', 'Noto Nastaliq Urdu', Tahoma, sans-serif; }` }} />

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
                <div className="absolute top-20 left-1/2 -translate-x-1/2 z-[250] w-[92%] animate-in slide-in-from-top-4 duration-500">
                    <div className={`bg-slate-900 dark:bg-white p-3 rounded-2xl shadow-2xl border border-white/10 dark:border-slate-200 flex items-center gap-3 ${isRTL ? 'flex-row-reverse' : ''}`}>
                        <div className="w-10 h-10 rounded-xl bg-[#38b6ff] flex items-center justify-center shrink-0"><MapPin className="w-5 h-5 text-white" /></div>
                        <div className={`flex-1 min-w-0 ${isRTL ? 'text-right' : 'text-left'}`}>
                            <p className="text-[10px] font-black text-white dark:text-slate-900 uppercase tracking-tight truncate">{t?.detectIn || 'Detected in'} <span className="text-[#38b6ff]">{userCity || '...'}</span>?</p>
                        </div>
                        <div className={`flex gap-1.5 ${isRTL ? 'flex-row-reverse' : ''}`}>
                            <button onClick={() => confirmLocation(userCity)} className="px-3 py-1.5 bg-[#38b6ff] text-white text-[9px] font-black uppercase rounded-lg active:scale-95">OK</button>
                            <button onClick={() => setShowLocationModal(false)} className="p-1.5 bg-white/10 dark:bg-slate-100 text-white dark:text-slate-500 rounded-lg"><X className="w-4 h-4" /></button>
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
                                {locationStatus === 'detecting' ? (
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
                        {chatHistory.map((msg, index) => (
                            <div key={index} className={`flex ${msg.role === 'user' ? (isRTL ? 'justify-start' : 'justify-end') : (isRTL ? 'justify-end' : 'justify-start')} animate-in fade-in slide-in-from-bottom-2`}>
                                <div className={`max-w-[95%] sm:max-w-[85%] rounded-3xl ${msg.role === 'user' ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 p-4 sm:px-6 rounded-br-sm' : msg.analysis ? 'w-full' : 'bg-white dark:bg-slate-900 p-4 sm:px-6 shadow-xl border border-slate-100 dark:border-slate-800 rounded-bl-sm'}`}>

                                    {msg.role === 'assistant' && !msg.analysis && (
                                        <div className="flex items-center gap-2 mb-2"><Sparkles className="w-4 h-4 text-[#38b6ff]" /><span className="text-[10px] font-black uppercase text-[#38b6ff]">{t?.aiAssistant || 'AI Health Assistant'}</span></div>
                                    )}

                                    {msg.image && <img src={msg.image} className="w-48 h-48 object-cover rounded-2xl mb-4 shadow-md" alt="Symptom" />}

                                    {msg.analysis ? (
                                        <div className="bg-white dark:bg-slate-900 rounded-[2rem] p-6 sm:p-10 shadow-2xl border border-slate-100 dark:border-slate-800 relative overflow-hidden group/box text-left">
                                            <div className="space-y-6 relative z-10">
                                                <div className={`flex items-center gap-2 mb-4 ${isRTL ? 'flex-row-reverse text-right' : ''}`}>
                                                    <ShieldCheck className="w-4 h-4 text-[#38b6ff]" />
                                                    <span className="text-[10px] font-black uppercase text-[#38b6ff]">{t?.assistantAdvisor || 'Expert Analysis'}</span>
                                                    <div className="ml-auto flex items-center gap-1.5 px-2.5 py-1 bg-slate-50 dark:bg-slate-800 rounded-lg">
                                                        <span className={`w-1.5 h-1.5 rounded-full ${msg.analysis.riskLevel?.toLowerCase() === 'high' ? 'bg-red-500' : 'bg-emerald-500'}`} />
                                                        <span className="text-[9px] text-slate-500 font-bold uppercase">{msg.analysis.riskLevel || 'Normal'} {t?.risk || 'Risk'}</span>
                                                    </div>
                                                </div>

                                                {msg.analysis.message && <p className="text-sm font-bold text-[#38b6ff] mb-2">{msg.analysis.message}</p>}
                                                <p className="text-base sm:text-lg font-bold text-slate-800 dark:text-slate-100 leading-relaxed">{msg.analysis.explanation}</p>

                                                <div className="bg-emerald-50/50 p-5 rounded-2xl border border-emerald-100">
                                                    <span className="text-[9px] font-black uppercase text-emerald-600 mb-2 block">{t?.healthGuidance || 'Health Tip'}</span>
                                                    <p className="text-sm sm:text-base font-bold italic text-emerald-800 leading-relaxed">"{msg.analysis.recommendedAction}"</p>
                                                </div>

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
                        ))}
                        {isLoading && (
                            <div className="flex justify-start"><div className="bg-white p-4 rounded-2xl border border-slate-100 flex items-center gap-3 shadow-lg"><Loader2 className="w-4 h-4 animate-spin text-[#38b6ff]" /><span className="text-xs font-black uppercase text-[#38b6ff]">{t?.analyzingHealth || 'Analyzing...'}</span></div></div>
                        )}
                        <div ref={chatEndRef} />
                    </div>
                </div>

                {/* Footer Input Area */}
                <div className="p-5 sm:p-8 pt-6 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-950 sticky bottom-0 z-30">
                    <div className={`relative flex items-end gap-3 bg-slate-50 dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 focus-within:border-[#38b6ff] rounded-[1.8rem] p-2.5 transition-all shadow-inner ${isRTL ? 'flex-row-reverse' : ''}`}>
                        {!uploadedImage && (
                            <label htmlFor="symptom-image-input" className="p-3.5 text-slate-500 hover:text-[#38b6ff] transition-colors cursor-pointer"><ImagePlus className="w-6 h-6" /><input id="symptom-image-input" ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageSelect} /></label>
                        )}
                        {uploadedImage && (
                            <div className="relative shrink-0"><div className="w-12 h-12 rounded-2xl overflow-hidden border-2 border-[#38b6ff] cursor-pointer" onClick={() => setImagePreviewOpen(true)}><img src={uploadedImage.preview} className="w-full h-full object-cover" /></div><button onClick={removeImage} className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center shadow-lg hover:scale-110 transition-transform"><X className="w-3 h-3" /></button></div>
                        )}
                        <div className="flex-1"><textarea className={`w-full max-h-[140px] min-h-[48px] py-3.5 px-3 bg-transparent text-slate-800 dark:text-slate-100 text-sm font-bold placeholder:text-slate-500 focus:outline-none resize-none ${isRTL ? 'text-right' : ''}`} placeholder={recommendations ? (t?.askMore || 'Ask more...') : (t?.howFeeling || 'How are you feeling?')} value={description} onChange={(e) => setDescription(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleFindDoctor(); } }} style={{ height: '48px' }} /></div>
                        <div className="flex gap-2">
                            <button onClick={toggleRecording} className="p-3.5 rounded-2xl text-slate-500 hover:text-[#38b6ff] transition-all"><Mic className="w-6 h-6" /></button>
                            <button onClick={() => handleFindDoctor()} disabled={isLoading || (!description.trim() && !uploadedImage)} className={`p-3.5 rounded-2xl transition-all ${description.trim() || uploadedImage || isLoading ? 'bg-[#38b6ff] text-white shadow-xl hover:bg-blue-500' : 'bg-slate-200 text-slate-500 cursor-not-allowed'}`}>{isLoading ? <Loader2 className="w-6 h-6 animate-spin" /> : <ArrowRight className={`w-6 h-6 ${isRTL ? 'rotate-180' : ''}`} />}</button>
                        </div>
                    </div>
                    {!recommendations && (
                        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3 animate-in fade-in duration-500">
                            <button onClick={() => handleFindDoctor('nearest')} disabled={isLoading || !canSubmit} className={`py-4 rounded-[1.5rem] font-black uppercase tracking-[0.1em] text-[10px] shadow-sm transition-all flex items-center justify-center gap-3 sm:col-span-2 ${canSubmit && !isLoading ? 'bg-blue-50 dark:bg-blue-900/20 text-[#38b6ff] border border-blue-100 dark:border-blue-800 hover:bg-blue-100 transition-colors' : 'bg-slate-50 dark:bg-slate-900 text-slate-400 pointer-events-none border border-slate-100 dark:border-slate-800'} ${isRTL ? 'flex-row-reverse' : ''}`}>
                                <Navigation className="w-4 h-4" /> {t?.findNearby || 'Find Nearby Doctors'}
                            </button>
                            {canFilterNearby && (
                                <button onClick={() => handleFindDoctor('city')} disabled={isLoading || !canSubmit} className={`py-4 rounded-[1.5rem] font-black uppercase tracking-[0.1em] text-[10px] shadow-sm transition-all flex items-center justify-center gap-3 ${canSubmit && !isLoading ? 'bg-white dark:bg-slate-800 text-[#38b6ff] border border-[#38b6ff]/30 shadow-md hover:shadow-lg' : 'bg-slate-50 dark:bg-slate-900 text-slate-400 pointer-events-none'}`}>
                                    <MapPin className="w-4 h-4" /> {t?.specialistsIn || 'Specialists in'} {userCity}
                                </button>
                            )}
                            <button onClick={() => handleFindDoctor('all')} disabled={isLoading || !canSubmit} className={`py-4 rounded-[1.5rem] font-black uppercase tracking-[0.1em] text-[10px] shadow-sm transition-all flex items-center justify-center gap-3 ${canSubmit && !isLoading ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:brightness-110 shadow-lg' : 'bg-slate-50 dark:bg-slate-900 text-slate-400 pointer-events-none'} ${!canFilterNearby ? 'sm:col-span-2' : ''}`}>
                                <Globe className="w-4 h-4" /> {t?.wholePakistan || 'Whole Pakistan'}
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
