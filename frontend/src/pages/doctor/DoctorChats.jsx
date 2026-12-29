import { useEffect, useRef, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import DoctorDashboardLayout from '../../components/doctor/DoctorDashboardLayout';
import {
    MessageSquare, Send, X, AlertTriangle, ArrowLeft, Loader2,
    Stethoscope, FileText, Pill, Plus, Trash2, CheckCheck, Clock, UserRound, ImagePlus,
    Mic, Square, ShieldCheck, CalendarPlus
} from 'lucide-react';
import api, { API_URL } from '../../utils/api';
import { socket, ensureSocketConnected } from '../../utils/socket';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../utils/toastMessages';
import { sendReliably } from '../../utils/reliableSend';
import { useVoiceRecorder } from '../../utils/useVoiceRecorder';
import { useTranslation } from '../../contexts/TranslationContext';
import { useT } from '../../i18n/useT';

const EMPTY_MED = { name: '', dosage: '', timing: '', duration: '', notes: '' };

const DoctorChats = () => {
    const { t } = useT();
    const navigate = useNavigate();
    const { language: lang } = useTranslation();
    const activeLang = (lang === 'ur' || lang === 'sd') ? lang : 'en';
    const isRTL = activeLang === 'ur' || activeLang === 'sd';

    const [doctor, setDoctor] = useState(null);
    const [threads, setThreads] = useState([]);
    const [loadingList, setLoadingList] = useState(true);
    const [activeThread, setActiveThread] = useState(null);
    const [messages, setMessages] = useState([]);
    const [patientMask, setPatientMask] = useState(null);
    const [chatClosed, setChatClosed] = useState(false);
    const [loadingThread, setLoadingThread] = useState(false);
    const [text, setText] = useState('');
    const [sending, setSending] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [patientTyping, setPatientTyping] = useState(false);
    const [showMedicalForm, setShowMedicalForm] = useState(false);
    const [medicalForm, setMedicalForm] = useState({ diagnosis: '', advice: '', followUp: '', medications: [] });
    const [sendingAction, setSendingAction] = useState(false);
    const { recording, startRecording, stopRecording } = useVoiceRecorder();
    const bottomRef = useRef(null);
    const fileInputRef = useRef(null);
    const typingActiveRef = useRef(false);
    const lastTypingEmitRef = useRef(0);
    const openThreadRef = useRef(null);
    const typingClearRef = useRef(null);

    const loadThreads = useCallback(async () => {
        try {
            const res = await api('/api/doctor/chats');
            setThreads(res?.data || []);
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setLoadingList(false);
        }
    }, []);

    const loadProfile = useCallback(async () => {
        try {
            const res = await api('/api/doctor/profile');
            setDoctor(res?.data || res?.profile || res?.doctor || null);
        } catch {
            // Layout will fall back to placeholder; endpoint is also polled by other pages.
        }
    }, []);

    useEffect(() => {
        ensureSocketConnected();
        loadProfile();
        loadThreads();
        const pollId = setInterval(loadThreads, 15000);
        return () => clearInterval(pollId);
    }, [loadProfile, loadThreads]);

    useEffect(() => {
        const onNewMessage = (payload) => {
            if (payload?.threadId === activeThread) {
                setMessages((prev) => [...prev, payload.message].filter((m, i, arr) => arr.findIndex((x) => x.id === m.id) === i));
            }
            // Delivery receipt: tell the patient this device received it.
            if (payload?.threadId && payload?.message?.id && payload.message.senderRole === 'patient') {
                socket.emit('chat:delivered', { threadId: payload.threadId, messageIds: [payload.message.id] });
            }
            loadThreads();
        };
        const onDelivered = (payload) => {
            if (payload?.threadId !== activeThread) return;
            const idSet = new Set(payload?.messageIds || []);
            setMessages((prev) => prev.map((m) => (idSet.has(m?.id) ? { ...m, deliveredAt: payload.deliveredAt } : m)));
        };
        // Back online after a drop: pick up anything missed.
        const onReconnect = () => {
            if (activeThread) openThreadRef.current?.(activeThread);
            loadThreads();
        };
        const onThreadUpdated = () => loadThreads();
        const onRead = (payload) => {
            if (payload?.threadId !== activeThread || payload?.readerRole !== 'patient') return;
            const idSet = new Set(payload?.messageIds || []);
            setMessages((prev) => prev.map((m) => (idSet.has(m.id) ? { ...m, readByPatient: true } : m)));
        };
        const onTyping = (payload) => {
            if (payload?.threadId !== activeThread || payload?.peerRole !== 'patient') return;
            setPatientTyping(Boolean(payload.isTyping));
            if (typingClearRef.current) clearTimeout(typingClearRef.current);
            if (payload.isTyping) {
                typingClearRef.current = setTimeout(() => setPatientTyping(false), 3500);
            }
        };
        const onActionUpdated = (payload) => {
            if (payload?.threadId !== activeThread) return;
            setMessages((prev) =>
                prev.map((m) => (m.id === payload.messageId ? { ...m, actionCard: payload.actionCard } : m))
            );
        };
        socket.on('chat:message', onNewMessage);
        socket.on('chat:threadUpdated', onThreadUpdated);
        socket.on('chat:closed', onThreadUpdated);
        socket.on('chat:read', onRead);
        socket.on('chat:typing', onTyping);
        socket.on('chat:delivered', onDelivered);
        socket.on('chat:actionUpdated', onActionUpdated);
        socket.on('connect', onReconnect);
        return () => {
            socket.off('chat:message', onNewMessage);
            socket.off('chat:threadUpdated', onThreadUpdated);
            socket.off('chat:closed', onThreadUpdated);
            socket.off('chat:read', onRead);
            socket.off('chat:typing', onTyping);
            socket.off('chat:delivered', onDelivered);
            socket.off('chat:actionUpdated', onActionUpdated);
            socket.off('connect', onReconnect);
            if (typingClearRef.current) clearTimeout(typingClearRef.current);
        };
    }, [activeThread, loadThreads]);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, activeThread]);

    const openThread = useCallback(async (threadId) => {
        setLoadingThread(true);
        try {
            const res = await api(`/api/doctor/chats/${threadId}`);
            setActiveThread(threadId);
            setMessages(res?.data?.messages || []);
            setPatientMask(res?.data?.patientMask || null);
            setChatClosed(res?.data?.status === 'closed');
            loadThreads();
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setLoadingThread(false);
        }
    }, [loadThreads]);
    // Lets the socket effect (declared above) reopen the thread after a reconnect.
    useEffect(() => {
        openThreadRef.current = openThread;
    }, [openThread]);

    const goBackToList = () => {
        emitTyping(false);
        setActiveThread(null);
        setPatientTyping(false);
        setMessages([]);
        setPatientMask(null);
        setChatClosed(false);
        setText('');
        setShowMedicalForm(false);
        loadThreads();
    };

    const maskLabel = () => {
        const m = patientMask || {};
        const parts = [];
        if (m.age != null) parts.push(`Age ${m.age}`);
        if (m.gender) parts.push(m.gender.charAt(0).toUpperCase() + m.gender.slice(1));
        return parts.length ? parts.join(' • ') : 'Patient';
    };

    const patchMedication = (idx, field, value) => {
        setMedicalForm((prev) => {
            const medications = prev.medications.map((m, i) => (i === idx ? { ...m, [field]: value } : m));
            return { ...prev, medications };
        });
    };

    const addMedication = () => setMedicalForm((p) => ({ ...p, medications: [...p.medications, { ...EMPTY_MED }] }));
    const removeMedication = (idx) => setMedicalForm((p) => ({ ...p, medications: p.medications.filter((_, i) => i !== idx) }));

    const resetComposer = () => {
        setText('');
        setShowMedicalForm(false);
        setMedicalForm({ diagnosis: '', advice: '', followUp: '', medications: [] });
    };

    const emitTyping = (isTyping) => {
        if (!activeThread) return;
        if (typingActiveRef.current === isTyping) {
            if (isTyping) {
                const now = Date.now();
                if (now - lastTypingEmitRef.current < 2500) return;
                lastTypingEmitRef.current = now;
                socket.emit('chat:typing', { threadId: activeThread, role: 'doctor', isTyping: true });
            }
            return;
        }
        typingActiveRef.current = isTyping;
        lastTypingEmitRef.current = Date.now();
        socket.emit('chat:typing', { threadId: activeThread, role: 'doctor', isTyping });
    };

    const onTextChange = (e) => {
        const value = e.target.value;
        setText(value);
        emitTyping(value.trim().length > 0);
    };

    const onFileSelected = async (e) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file || !activeThread) return;
        if (!file.type.startsWith('image/')) {
            toast.error(t('Please choose an image file (JPEG, PNG, GIF, WEBP).'));
            return;
        }
        if (file.size > 5 * 1024 * 1024) {
            toast.error(t('Photo must be under 5MB.'));
            return;
        }
        setUploading(true);
        try {
            const res = await sendReliably(`/api/doctor/chats/${activeThread}/upload`, (clientMessageId) => {
                const fd = new FormData();
                fd.append('clientMessageId', clientMessageId);
                fd.append('image', file);
                return fd;
            }, { onRetrying: () => toast.loading(t('Waiting for connection…'), { id: 'chat-retry' }) });
            toast.dismiss('chat-retry');
            setMessages((prev) => [...prev, res?.data?.message]);
            loadThreads();
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setUploading(false);
        }
    };

    const sendMessage = async (kind = 'text') => {
        const body = { text: text.trim() };
        if (kind === 'medical') {
            const meds = (medicalForm.medications || []).filter((m) => m.name && m.name.trim());
            if (!medicalForm.diagnosis.trim() && meds.length === 0 && !medicalForm.advice.trim()) {
                toast.error(t('Add a diagnosis, at least one medicine, or advice.'));
                return;
            }
            body.medicalReply = {
                diagnosis: medicalForm.diagnosis.trim(),
                medications: meds.map((m) => ({
                    name: m.name.trim(),
                    dosage: m.dosage.trim(),
                    timing: m.timing.trim(),
                    duration: m.duration.trim(),
                    notes: m.notes.trim()
                })),
                advice: medicalForm.advice.trim(),
                followUp: medicalForm.followUp.trim()
            };
        } else if (!body.text) {
            toast.error(t('Type a message first.'));
            return;
        }
        if (sending || !activeThread) return;
        emitTyping(false);
        setSending(true);
        try {
            const res = await sendReliably(
                `/api/doctor/chats/${activeThread}/messages`,
                (clientMessageId) => ({ ...body, clientMessageId }),
                { onRetrying: () => toast.loading(t('Waiting for connection…'), { id: 'chat-retry' }) }
            );
            toast.dismiss('chat-retry');
            setMessages((prev) => [...prev, res?.data?.message]);
            resetComposer();
            loadThreads();
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setSending(false);
        }
    };

    const toggleVoiceRecord = async () => {
        if (!activeThread || uploading) return;
        if (!recording) {
            try {
                await startRecording();
            } catch {
                toast.error(t('Microphone access denied.'));
            }
            return;
        }
        const result = await stopRecording();
        if (!result) return;
        setUploading(true);
        try {
            const res = await sendReliably(`/api/doctor/chats/${activeThread}/voice`, (clientMessageId) => {
                const fd = new FormData();
                fd.append('clientMessageId', clientMessageId);
                fd.append('durationMs', String(result.durationMs));
                fd.append('audio', result.blob, 'voice.webm');
                return fd;
            });
            setMessages((prev) => [...prev, res?.data?.message]);
            loadThreads();
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setUploading(false);
        }
    };

    const sendActionCard = async (type) => {
        if (!activeThread || sendingAction) return;
        setSendingAction(true);
        try {
            const res = await api(`/api/doctor/chats/${activeThread}/action`, {
                method: 'POST',
                body: { type },
            });
            if (res?.data?.message) {
                setMessages((prev) => [...prev, res.data.message]);
                loadThreads();
            }
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setSendingAction(false);
        }
    };

    const closeChat = async () => {
        if (!activeThread) return;
        try {
            await api(`/api/doctor/chats/${activeThread}/close`, { method: 'PUT' });
            toast.success(t('Chat closed.'));
            setChatClosed(true);
            goBackToList();
        } catch (err) {
            toast.error(getErrorMessage(err));
        }
    };

    return (
        <DoctorDashboardLayout
            activePage="chats"
            doctor={doctor || { name: '...' }}
            onNavigate={(page) => {
                if (page === 'dashboard') navigate('/doctor/home');
                else if (page === 'appointments') navigate('/doctor/appointments');
                else if (page === 'patients') navigate('/doctor/patients');
                else if (page === 'clinics') navigate('/doctor/clinics');
                else if (page === 'clinicDesk') navigate('/doctor/clinic-desk');
                else if (page === 'reviews') navigate('/doctor/reviews');
                else if (page === 'chats') navigate('/doctor/chats');
                else if (page === 'emergency') navigate('/doctor/emergency');
                else if (page === 'questions') navigate('/doctor/questions');
                else if (page === 'profile') navigate('/doctor/profile');
                else if (page === 'settings') navigate('/doctor/settings');
            }}
        >
            <div className="flex flex-col lg:flex-row gap-4 lg:gap-6 h-full min-h-[70vh] lg:min-h-[75vh]">
                {/* LIST */}
                <div className={`w-full lg:w-80 xl:w-96 shrink-0 bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-xl overflow-hidden flex flex-col ${activeThread ? 'hidden lg:flex' : ''}`}>
                    <div className="px-5 py-4 border-b border-gray-100 dark:border-slate-800">
                        <div className="flex items-center gap-2">
                            <MessageSquare className="w-5 h-5 text-[#38b6ff]" />
                            <h1 className="text-xl font-black text-gray-900 dark:text-white tracking-tight">{t('Patient Chats')}</h1>
                        </div>
                        <p className="text-[11px] font-bold text-gray-400 dark:text-slate-500 uppercase tracking-widest mt-1">
                            {t('Identity masked — age & gender only')}
                        </p>
                    </div>
                    <div className="flex-1 overflow-y-auto p-3 space-y-2">
                        {loadingList ? (
                            <div className="flex justify-center py-10"><Loader2 className="w-6 h-6 animate-spin text-[#38b6ff]" /></div>
                        ) : threads.length === 0 ? (
                            <div className="text-center py-14 space-y-2 px-4">
                                <Stethoscope className="w-10 h-10 text-slate-300 mx-auto" />
                                <p className="text-sm font-black text-slate-500">{t('No chats yet')}</p>
                                <p className="text-xs text-slate-400">{t('When a patient messages you, the thread will appear here.')}</p>
                            </div>
                        ) : (
                            threads.map((thread) => {
                                const m = thread.patientMask || {};
                                return (
                                    <button
                                        key={thread.threadId}
                                        type="button"
                                        onClick={() => openThread(thread.threadId)}
                                        className={`w-full flex items-center gap-3 p-3 rounded-2xl border transition-all text-left ${activeThread === thread.threadId
                                            ? 'border-[#38b6ff]/50 bg-[#38b6ff]/5 shadow-sm'
                                            : 'border-gray-100 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-[#38b6ff]/30 hover:shadow-sm'}`}
                                    >
                                        <div className={`w-10 h-10 rounded-2xl flex-shrink-0 flex items-center justify-center ${thread.urgent ? 'bg-red-500/10 text-red-500' : 'bg-[#38b6ff]/10 text-[#38b6ff]'}`}>
                                            <UserRound className="w-5 h-5" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center justify-between gap-2">
                                                <p className="text-sm font-black text-gray-800 dark:text-white truncate">
                                                    {m.age != null ? `${m.age} yr` : '?'} • {m.gender || 'other'}
                                                </p>
                                                <span className="text-[10px] text-gray-400 shrink-0">
                                                    {thread.lastMessageAt ? new Date(thread.lastMessageAt).toLocaleDateString([], { month: 'short', day: 'numeric' }) : ''}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-1.5 mt-0.5">
                                                {thread.urgent ? (
                                                    <span className="flex items-center gap-0.5 text-[9px] font-black text-red-500 uppercase tracking-wider shrink-0">
                                                        <AlertTriangle className="w-3 h-3" /> {t('Urgent')}
                                                    </span>
                                                ) : null}
                                                <p className={`text-xs truncate ${thread.unreadCount > 0 ? 'text-gray-800 dark:text-slate-100 font-bold' : 'text-gray-400'}`}>
                                                    {thread.lastMessagePreview || t('No messages yet')}
                                                </p>
                                            </div>
                                        </div>
                                        {thread.unreadCount > 0 && (
                                            <span className="shrink-0 w-5 h-5 rounded-full bg-[#38b6ff] text-white text-[10px] font-black flex items-center justify-center">
                                                {thread.unreadCount}
                                            </span>
                                        )}
                                    </button>
                                );
                            })
                        )}
                    </div>
                </div>

                {/* THREAD */}
                <div className={`flex-1 min-w-0 bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-xl overflow-hidden flex flex-col ${activeThread ? '' : 'hidden lg:flex'}`}>
                    {activeThread ? (
                        <>
                            {/* Thread header */}
                            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-slate-800">
                                <div className="flex items-center gap-3 min-w-0">
                                    <button type="button" onClick={goBackToList} className="lg:hidden p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 mr-1">
                                        <ArrowLeft className={`w-5 h-5 ${isRTL ? 'rotate-180' : ''}`} />
                                    </button>
                                    <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${chatClosed ? 'bg-gray-100 text-gray-400' : 'bg-[#38b6ff]/10 text-[#38b6ff]'}`}>
                                        <UserRound className="w-5 h-5" />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="font-black text-sm text-gray-800 dark:text-white truncate">{maskLabel()}</p>
                                        {patientTyping ? (
                                            <p className="text-[11px] font-bold text-[#38b6ff] animate-pulse flex items-center gap-1">
                                                <Clock className="w-3 h-3" /> {t('typing…')}
                                            </p>
                                        ) : (
                                            <p className="text-[11px] font-semibold text-gray-400 truncate flex items-center gap-1">
                                                <Clock className="w-3 h-3" />
                                                {chatClosed ? 'Chat closed' : 'Identity hidden for privacy'}
                                            </p>
                                        )}
                                    </div>
                                </div>
                                {!chatClosed && (
                                    <button
                                        type="button"
                                        onClick={closeChat}
                                        className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-red-200 dark:border-red-900/50 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 text-[11px] font-black uppercase tracking-wider"
                                    >
                                        <X className="w-3.5 h-3.5" /> {t('Close')}
                                    </button>
                                )}
                            </div>

                            {/* Messages */}
                            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-slate-50 dark:bg-slate-950/40">
                                {loadingThread ? (
                                    <div className="flex justify-center py-10"><Loader2 className="w-6 h-6 animate-spin text-[#38b6ff]" /></div>
                                ) : messages.length === 0 ? (
                                    <div className="text-center py-14 space-y-2">
                                        <MessageSquare className="w-10 h-10 text-slate-300 mx-auto" />
                                        <p className="text-sm font-black text-slate-500">{t('No messages yet')}</p>
                                        <p className="text-xs text-slate-400">{t('Reply to start helping this patient.')}</p>
                                    </div>
                                ) : (
                                    messages.map((msg) => {
                                        const mine = msg.senderRole === 'doctor';
                                        return (
                                            <div key={msg.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                                                <div className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm shadow-sm ${mine
                                                    ? 'bg-[#38b6ff] text-white rounded-br-md'
                                                    : 'bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 border border-gray-100 dark:border-slate-700 rounded-bl-md'}`}>
                                                    {msg.isUrgent && msg.senderRole === 'patient' && (
                                                        <div className="flex items-center gap-1.5 mb-1 text-[10px] font-black uppercase tracking-wider text-red-500">
                                                            <AlertTriangle className="w-3 h-3" /> {t('Urgent — prioritize')}
                                                        </div>
                                                    )}
                                                    {msg.text && <p className="whitespace-pre-wrap break-words leading-relaxed">{msg.text}</p>}

{msg.kind === 'image' && msg.attachment && (
    <a href={msg.attachment.url} target="_blank" rel="noopener noreferrer" className="block mt-1.5">
        <img
            src={msg.attachment.url}
            alt={t('Shared photo')}
            className="max-h-60 w-auto max-w-full rounded-xl object-cover border border-black/10 dark:border-white/10 bg-slate-100"
        />
    </a>
)}

{msg.kind === 'voice' && msg.attachment && (
    <div className="mt-1.5 space-y-1.5">
        <audio
            controls
            src={/^https?:\/\//i.test(msg.attachment.url) ? msg.attachment.url : `${API_URL.replace(/\/$/, '')}${msg.attachment.url}`}
            className="max-w-full h-9"
        />
        {msg.attachment.transcript && (
            <p className={`text-xs italic ${mine ? 'text-white/90' : 'text-slate-500 dark:text-slate-300'}`}>
                “{msg.attachment.transcript}”
            </p>
        )}
    </div>
)}

{msg.kind === 'action' && msg.actionCard && (
    <div className={`mt-1.5 rounded-xl p-2.5 border ${mine ? 'bg-white/15 border-white/25' : 'bg-blue-50 border-blue-200'}`}>
        <p className="text-xs font-black">{msg.actionCard.title}</p>
        {msg.actionCard.subtitle && <p className="text-[11px] opacity-85 mt-0.5">{msg.actionCard.subtitle}</p>}
        <span className="inline-block mt-1.5 px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-black/10">
            {msg.actionCard.status}
        </span>
    </div>
)}

                                                    {msg.kind === 'medical' && msg.medicalReply && (
                                                        <div className={`mt-2 max-w-full w-72 md:w-80 rounded-2xl ${mine ? 'bg-white/10' : 'bg-emerald-50/70 dark:bg-emerald-900/20'} border ${mine ? 'border-white/20' : 'border-emerald-200/50 dark:border-emerald-800/50'} p-3 space-y-2`}>
                                                            <p className={`flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider ${mine ? 'text-white/80' : 'text-emerald-700 dark:text-emerald-400'}`}>
                                                                <FileText className="w-3.5 h-3.5" /> {t('Medical Reply Sent')}
                                                            </p>
                                                            {msg.medicalReply.diagnosis && (
                                                                <div>
                                                                    <p className={`text-[11px] font-black ${mine ? 'text-white/70' : 'text-emerald-600 dark:text-emerald-400'}`}>{t('Diagnosis')}</p>
                                                                    <p className="text-[13px] font-medium whitespace-pre-wrap">{msg.medicalReply.diagnosis}</p>
                                                                </div>
                                                            )}
                                                            {msg.medicalReply.medications?.length > 0 && (
                                                                <div>
                                                                    <p className={`text-[11px] font-black ${mine ? 'text-white/70' : 'text-emerald-600 dark:text-emerald-400'}`}>{t('Prescription')}</p>
                                                                    <ul className="divide-y divide-white/10 dark:divide-emerald-800/50">
                                                                        {msg.medicalReply.medications.map((m, i) => (
                                                                            <li key={i} className="py-1.5 text-[13px]">
                                                                                <p className="font-black">{m.name}</p>
                                                                                {(m.dosage || m.timing || m.duration) && (
                                                                                    <p className="text-[12px] opacity-70">{[m.dosage, m.timing, m.duration].filter(Boolean).join(' • ')}</p>
                                                                                )}
                                                                            </li>
                                                                        ))}
                                                                    </ul>
                                                                </div>
                                                            )}
                                                            {msg.medicalReply.advice && (
                                                                <div>
                                                                    <p className={`text-[11px] font-black ${mine ? 'text-white/70' : 'text-emerald-600 dark:text-emerald-400'}`}>{t('Advice')}</p>
                                                                    <p className="text-[13px] font-medium whitespace-pre-wrap">{msg.medicalReply.advice}</p>
                                                                </div>
                                                            )}
                                                        </div>
                                                    )}

                                                    <div className={`flex items-center gap-1 mt-1 text-[10px] ${mine ? 'text-white/70 justify-end' : 'text-gray-400 justify-start'}`}>
                                                        <span>{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                                        {mine && (
                                                            msg.readByPatient ? (
                                                                <span className="flex items-center gap-0.5 text-[#7ed957]">
                                                                    <CheckCheck className="w-3 h-3" />
                                                                    <span>{t('Seen')}</span>
                                                                </span>
                                                            ) : (
                                                                <CheckCheck className="w-3 h-3 opacity-60" />
                                                            )
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                                <div ref={bottomRef} />
                            </div>

                            {/* Composer */}
                            {chatClosed ? (
                                <div className="border-t border-gray-100 dark:border-slate-800 p-4 text-center text-sm font-bold text-gray-400">
                                    {t('This chat has been closed.')}
                                </div>
                            ) : (
                                <div className="border-t border-gray-100 dark:border-slate-800 p-3 bg-white dark:bg-slate-950 space-y-3">
                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        accept="image/*"
                                        className="hidden"
                                        onChange={onFileSelected}
                                    />
                                    {showMedicalForm && (
                                        <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800/50 bg-emerald-50/60 dark:bg-emerald-950/30 p-3 space-y-3">
                                            <div className="flex items-center justify-between">
                                                <p className="text-[11px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                                                    <FileText className="w-4 h-4" /> {t('Medical Reply / Prescription')}
                                                </p>
                                                <button type="button" onClick={() => setShowMedicalForm(false)} className="p-1 text-gray-400 hover:text-gray-600">
                                                    <X className="w-4 h-4" />
                                                </button>
                                            </div>
                                            <div>
                                                <label className="text-[10px] font-black text-gray-500 uppercase tracking-wider">{t('Diagnosis')}</label>
                                                <textarea
                                                    rows={2}
                                                    value={medicalForm.diagnosis}
                                                    onChange={(e) => setMedicalForm((p) => ({ ...p, diagnosis: e.target.value }))}
                                                    className="mt-1 w-full resize-none rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/40"
                                                    placeholder={t('e.g. Acute viral pharyngitis')}
                                                />
                                            </div>
                                            <div>
                                                <div className="flex items-center justify-between">
                                                    <label className="text-[10px] font-black text-gray-500 uppercase tracking-wider flex items-center gap-1"><Pill className="w-3 h-3" /> {t('Medications')}</label>
                                                    <button type="button" onClick={addMedication} className="text-emerald-600 hover:text-emerald-700 text-[11px] font-black flex items-center gap-1">
                                                        <Plus className="w-3.5 h-3.5" /> {t('Add')}
                                                    </button>
                                                </div>
                                                {medicalForm.medications.length === 0 && (
                                                    <p className="text-[11px] text-gray-400 mt-1">{t('No medications added.')}</p>
                                                )}
                                                {medicalForm.medications.map((m, idx) => (
                                                    <div key={idx} className="mt-2 rounded-xl border border-emerald-200/60 dark:border-emerald-800/40 p-2 space-y-2">
                                                        <input
                                                            value={m.name}
                                                            onChange={(e) => patchMedication(idx, 'name', e.target.value)}
                                                            placeholder={t('Medicine name*')}
                                                            className="w-full rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/40"
                                                        />
                                                        <div className="grid grid-cols-3 gap-2">
                                                            <input value={m.dosage} onChange={(e) => patchMedication(idx, 'dosage', e.target.value)} placeholder={t('Dosage')} className="rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-400/40" />
                                                            <input value={m.timing} onChange={(e) => patchMedication(idx, 'timing', e.target.value)} placeholder={t('Timing')} className="rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-400/40" />
                                                            <input value={m.duration} onChange={(e) => patchMedication(idx, 'duration', e.target.value)} placeholder={t('Duration')} className="rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-400/40" />
                                                        </div>
                                                        <input value={m.notes} onChange={(e) => patchMedication(idx, 'notes', e.target.value)} placeholder={t('Notes (optional)')} className="w-full rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-400/40" />
                                                        <button type="button" onClick={() => removeMedication(idx)} className="flex items-center gap-1 text-[11px] text-red-500 font-bold">
                                                            <Trash2 className="w-3 h-3" /> {t('Remove')}
                                                        </button>
                                                    </div>
                                                ))}
                                            </div>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                                <div>
                                                    <label className="text-[10px] font-black text-gray-500 uppercase tracking-wider">{t('Advice')}</label>
                                                    <textarea rows={2} value={medicalForm.advice} onChange={(e) => setMedicalForm((p) => ({ ...p, advice: e.target.value }))} className="mt-1 w-full resize-none rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/40" />
                                                </div>
                                                <div>
                                                    <label className="text-[10px] font-black text-gray-500 uppercase tracking-wider">{t('Follow-up')}</label>
                                                    <textarea rows={2} value={medicalForm.followUp} onChange={(e) => setMedicalForm((p) => ({ ...p, followUp: e.target.value }))} className="mt-1 w-full resize-none rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/40" />
                                                </div>
                                            </div>
                                            <div className="flex items-center justify-between">
                                                    <button
                                                        type="button"
                                                        onClick={() => fileInputRef.current?.click()}
                                                        disabled={uploading}
                                                        className="flex items-center gap-1.5 text-[11px] font-black text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 transition-all disabled:opacity-40"
                                                    >
                                                        {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin text-[#38b6ff]" /> : <ImagePlus className="w-3.5 h-3.5" />}
                                                        {uploading ? 'Uploading photo…' : 'Attach a photo'}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => sendMessage('medical')}
                                                        disabled={sending}
                                                        className="py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black uppercase tracking-widest flex items-center justify-center gap-1.5 active:scale-[0.98]"
                                                    >
                                                        {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />} Send Prescription
                                                    </button>
                                                </div>
                                        </div>
                                    )}

                                    {!showMedicalForm && (
                                        <div className="flex flex-wrap items-center gap-2 pb-1">
                                            <button
                                                type="button"
                                                disabled={sendingAction}
                                                onClick={() => sendActionCard('passport_request')}
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-[#38b6ff] text-[10px] font-black uppercase tracking-wider hover:bg-blue-100 transition-all"
                                            >
                                                <ShieldCheck className="w-3.5 h-3.5" /> {t('Request Health Passport')}
                                            </button>
                                            <button
                                                type="button"
                                                disabled={sendingAction}
                                                onClick={() => sendActionCard('followup_invite')}
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 text-[10px] font-black uppercase tracking-wider hover:bg-emerald-100 transition-all"
                                            >
                                                <CalendarPlus className="w-3.5 h-3.5" /> {t('Suggest Follow-up')}
                                            </button>
                                        </div>
                                    )}

                                    {!showMedicalForm && (
                                        <div className="flex items-end gap-2">
                                            <button
                                                type="button"
                                                onClick={() => fileInputRef.current?.click()}
                                                disabled={uploading}
                                                className="p-3 rounded-xl border border-gray-200 dark:border-slate-700 text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-slate-900 transition-all disabled:opacity-40"
                                                title={t('Attach a photo')}
                                            >
                                                {uploading ? <Loader2 className="w-5 h-5 animate-spin text-[#38b6ff]" /> : <ImagePlus className="w-5 h-5" />}
                                            </button>
                                            <button
                                                type="button"
                                                onClick={toggleVoiceRecord}
                                                disabled={uploading}
                                                className={`p-3 rounded-xl border transition-all disabled:opacity-40 ${recording ? 'bg-red-500 border-red-500 text-white animate-pulse' : 'border-gray-200 dark:border-slate-700 text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-slate-900'}`}
                                                title={recording ? t('Stop & send voice note') : t('Record voice note')}
                                            >
                                                {recording ? <Square className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                                            </button>
                                            <textarea
                                                value={text}
                                                onChange={onTextChange}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter' && !e.shiftKey) {
                                                        e.preventDefault();
                                                        sendMessage('text');
                                                    }
                                                }}
                                                placeholder={t('Type a reply...')}
                                                rows={2}
                                                className="flex-1 resize-none rounded-xl border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#38b6ff]/40"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowMedicalForm(true)}
                                                className="p-3 rounded-xl border border-emerald-300 dark:border-emerald-700 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-all"
                                                title={t('Send diagnosis & prescription')}
                                            >
                                                <FileText className="w-5 h-5" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => sendMessage('text')}
                                                disabled={sending || !text.trim()}
                                                className="p-3 rounded-xl bg-[#38b6ff] hover:bg-blue-500 disabled:opacity-40 text-white transition-all active:scale-95 flex items-center justify-center"
                                            >
                                                {sending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className={`w-5 h-5 ${isRTL ? 'rotate-180' : ''}`} />}
                                            </button>
                                        </div>
                                    )}
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="hidden lg:flex flex-1 items-center justify-center flex-col gap-3 text-center px-6">
                            <div className="w-16 h-16 rounded-3xl bg-[#38b6ff]/10 flex items-center justify-center">
                                <MessageSquare className="w-8 h-8 text-[#38b6ff]" />
                            </div>
                            <p className="font-black text-gray-500 dark:text-slate-400">{t('Select a conversation')}</p>
                            <p className="text-sm text-gray-400 max-w-xs">{t('Patient identity is masked. You will only see age and gender until you respond.')}</p>
                        </div>
                    )}
                </div>
            </div>
        </DoctorDashboardLayout>
    );
};

export default DoctorChats;