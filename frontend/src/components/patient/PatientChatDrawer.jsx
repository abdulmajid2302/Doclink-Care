import { useEffect, useRef, useState, useCallback } from 'react';
import { X, MessageSquare, Send, Clock, AlertTriangle, FileText, Stethoscope, ArrowLeft, Loader2, CheckCheck, ImagePlus, Mic, Square, ShieldCheck, CalendarPlus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api, { API_URL } from '../../utils/api';
import { socket, ensureSocketConnected } from '../../utils/socket';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../utils/toastMessages';
import { useTranslation } from '../../contexts/TranslationContext';
import DoctorAvatar from '../doctor/DoctorAvatar';
import { sendReliably } from '../../utils/reliableSend';
import { downloadPrescription } from '../../utils/prescriptionPDF';
import { useVoiceRecorder } from '../../utils/useVoiceRecorder';

/**
 * Patient ↔ doctor chat. As a side drawer (default) or, with `embedded`, as
 * the conversation pane of the Chat with a Doctor page, where `onClose` takes
 * the patient back to the doctor list.
 */
const PatientChatDrawer = ({ isOpen, onClose, doctorId, initialThreadId, embedded = false }) => {
    const navigate = useNavigate();
    const { language: lang } = useTranslation();
    const activeLang = (lang === 'ur' || lang === 'sd') ? lang : 'en';
    const isRTL = activeLang === 'ur' || activeLang === 'sd';
    const { recording, startRecording, stopRecording } = useVoiceRecorder();
    const [busyActionId, setBusyActionId] = useState(null);

    const [threads, setThreads] = useState([]);
    const [loadingList, setLoadingList] = useState(false);
    const [activeThread, setActiveThread] = useState(null);
    const [messages, setMessages] = useState([]);
    const [doctorSummary, setDoctorSummary] = useState(null);
    const [loadingThread, setLoadingThread] = useState(false);
    const [text, setText] = useState('');
    const [sending, setSending] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [doctorTyping, setDoctorTyping] = useState(false);
    const bottomRef = useRef(null);
    const fileInputRef = useRef(null);
    const typingActiveRef = useRef(false);
    const lastTypingEmitRef = useRef(0);
    const typingClearRef = useRef(null);
    const initialThreadHandledRef = useRef(false);

    const loadThreads = useCallback(async () => {
        setLoadingList(true);
        try {
            const res = await api('/api/patient/chats');
            setThreads(res?.data || []);
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setLoadingList(false);
        }
    }, []);

    const openThread = useCallback(async (threadId) => {
        if (!threadId) return;
        setLoadingThread(true);
        try {
            const res = await api(`/api/patient/chats/${threadId}`);
            setActiveThread(threadId);
            setMessages(res?.data?.messages || []);
            setDoctorSummary(res?.data?.doctor || null);
            await loadThreads();
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setLoadingThread(false);
        }
    }, [loadThreads]);

    const startThreadWithDoctor = useCallback(async (id) => {
        if (!id) return;
        setLoadingThread(true);
        try {
            const res = await api('/api/patient/chats', { method: 'POST', body: { doctorId: id } });
            setActiveThread(res?.data?.threadId);
            setMessages(res?.data?.messages || []);
            setDoctorSummary(res?.data?.doctor || null);
            await loadThreads();
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setLoadingThread(false);
        }
    }, [loadThreads]);

    useEffect(() => {
        if (isOpen) {
            ensureSocketConnected();
            loadThreads();
            if (doctorId) {
                startThreadWithDoctor(doctorId);
            } else if (initialThreadId) {
                openThread(initialThreadId);
            }
        }
    }, [isOpen, doctorId, initialThreadId, loadThreads, openThread, startThreadWithDoctor]);

    useEffect(() => {
        if (!isOpen) return;
        const onNewMessage = (payload) => {
            if (payload?.threadId && payload?.threadId === activeThread) {
                setMessages((prev) => [...prev, payload.message].filter((m, i, arr) => arr.findIndex((x) => x.id === m.id) === i));
            }
            // Delivery receipt: tell the doctor this device received it.
            if (payload?.threadId && payload?.message?.id && payload.message.senderRole !== 'patient') {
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
            if (activeThread) openThread(activeThread);
            loadThreads();
        };
        const onThreadUpdated = () => loadThreads();
        const onRead = (payload) => {
            if (payload?.threadId !== activeThread || payload?.readerRole !== 'doctor') return;
            const idSet = new Set(payload?.messageIds || []);
            setMessages((prev) => prev.map((m) => (idSet.has(m.id) ? { ...m, readByDoctor: true } : m)));
        };
        const onTyping = (payload) => {
            if (payload?.threadId !== activeThread || payload?.peerRole !== 'doctor') return;
            setDoctorTyping(Boolean(payload.isTyping));
            if (typingClearRef.current) clearTimeout(typingClearRef.current);
            if (payload.isTyping) {
                typingClearRef.current = setTimeout(() => setDoctorTyping(false), 3500);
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
    }, [isOpen, activeThread, loadThreads, openThread]);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, activeThread]);

    const emitTyping = (isTyping) => {
        if (!activeThread) return;
        if (typingActiveRef.current === isTyping) {
            if (isTyping) {
                const now = Date.now();
                if (now - lastTypingEmitRef.current < 2500) return;
                lastTypingEmitRef.current = now;
                socket.emit('chat:typing', { threadId: activeThread, role: 'patient', isTyping: true });
            }
            return;
        }
        typingActiveRef.current = isTyping;
        lastTypingEmitRef.current = Date.now();
        socket.emit('chat:typing', { threadId: activeThread, role: 'patient', isTyping });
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
            toast.error('Please choose an image file (JPEG, PNG, GIF, WEBP).');
            return;
        }
        if (file.size > 5 * 1024 * 1024) {
            toast.error('Photo must be under 5MB.');
            return;
        }
        setUploading(true);
        try {
            const res = await sendReliably(`/api/patient/chats/${activeThread}/upload`, (clientMessageId) => {
                const fd = new FormData();
                fd.append('clientMessageId', clientMessageId);
                fd.append('image', file);
                return fd;
            }, { onRetrying: () => toast.loading('Waiting for connection…', { id: 'chat-retry' }) });
            toast.dismiss('chat-retry');
            setMessages((prev) => [...prev, res?.data?.message]);
            loadThreads();
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setUploading(false);
        }
    };

    const sendMessage = async () => {
        const trimmed = text.trim();
        if (!trimmed || sending || !activeThread) return;
        emitTyping(false);
        setSending(true);
        try {
            const res = await sendReliably(
                `/api/patient/chats/${activeThread}/messages`,
                (clientMessageId) => ({ text: trimmed, clientMessageId }),
                { onRetrying: () => toast.loading('Waiting for connection…', { id: 'chat-retry' }) }
            );
            toast.dismiss('chat-retry');
            setMessages((prev) => [...prev, res?.data?.message]);
            setText('');
            if (res?.data?.scan?.isUrgent) {
                toast('This message was flagged as URGENT. Please call emergency services if the situation is life-threatening.', {
                    icon: <AlertTriangle className="w-5 h-5 text-red-500" />,
                    duration: 6000,
                });
            }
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
                toast.error('Microphone access denied.');
            }
            return;
        }
        const result = await stopRecording();
        if (!result) return;
        setUploading(true);
        try {
            const res = await sendReliably(`/api/patient/chats/${activeThread}/voice`, (clientMessageId) => {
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

    const respondToAction = async (msg, decision) => {
        if (!activeThread || !msg?.id || busyActionId) return;
        setBusyActionId(msg.id);
        try {
            const res = await api(`/api/patient/chats/${activeThread}/messages/${msg.id}/action`, {
                method: 'PUT',
                body: { decision },
            });
            if (res?.data) {
                setMessages((prev) => prev.map((m) => (m.id === msg.id ? res.data : m)));
            }
            toast.success(decision === 'accepted' ? 'Confirmed!' : 'Declined.');
            if (decision === 'accepted' && msg.actionCard?.type === 'followup_invite' && doctorSummary?.id) {
                navigate(`/patient#doctors`);
            }
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setBusyActionId(null);
        }
    };

    const handleDownload = (msg) => {
        if (!msg?.medicalReply) return;
        try {
            downloadPrescription(
                doctorSummary || {},
                { name: 'DocLink Patient (Masked Identity)' },
                {
                    medications: (msg.medicalReply.medications || []).map((m) => ({
                        name: m.name,
                        dosage: m.dosage,
                        timing: m.timing,
                        duration: m.duration
                    }))
                }
            );
        } catch (err) {
            toast.error('Could not download prescription.');
        }
    };

    const goToPolicy = () => {
        emitTyping(false);
        if (embedded) {
            onClose?.();
            return;
        }
        setActiveThread(null);
        setDoctorTyping(false);
        setDoctorSummary(null);
        setMessages([]);
        loadThreads();
    };

    if (!isOpen) return null;

    return (
        <div className={embedded ? 'h-full' : 'fixed inset-0 z-[100] flex justify-end'}>
            {!embedded && <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />}

            <div className={`relative w-full h-full bg-white dark:bg-slate-950 flex flex-col z-10 ${embedded
                ? 'rounded-[2rem] border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden'
                : 'max-w-md shadow-2xl'} ${isRTL ? 'text-right' : 'text-left'}`}>
                {/* Header */}
                <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800 bg-white/80 dark:bg-slate-950/80 backdrop-blur">
                    {activeThread ? (
                        <div className="flex items-center gap-3 min-w-0">
                            <button type="button" onClick={goToPolicy} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
                                <ArrowLeft className={`w-5 h-5 ${isRTL ? 'rotate-180' : ''}`} />
                            </button>
                            {doctorSummary && (
                                <div className="flex items-center gap-3 min-w-0">
                                    <DoctorAvatar doctor={doctorSummary} size="md" />
                                    <div className="min-w-0">
                                        <p className="font-black text-sm text-slate-800 dark:text-white truncate">Dr. {doctorSummary.name || 'Doctor'}</p>
                                        {doctorTyping ? (
                                            <p className="text-[11px] font-bold text-[#38b6ff] animate-pulse">typing…</p>
                                        ) : (
                                            <p className="text-[11px] font-semibold text-slate-400 truncate">{doctorSummary.specialization || 'Specialist'}</p>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="flex items-center gap-2">
                            <MessageSquare className="w-5 h-5 text-[#38b6ff]" />
                            <h3 className="font-black text-base text-slate-800 dark:text-white">My Doctor Chats</h3>
                        </div>
                    )}
                    <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Body */}
                {activeThread ? (
                    <div className="flex-1 flex flex-col min-h-0">
                        {/* Messages */}
                        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-slate-50 dark:bg-slate-900/40">
                            {loadingThread ? (
                                <div className="flex justify-center py-10"><Loader2 className="w-6 h-6 animate-spin text-[#38b6ff]" /></div>
                            ) : messages.length === 0 ? (
                                <div className="text-center py-12 space-y-2">
                                    <Stethoscope className="w-10 h-10 text-slate-300 mx-auto" />
                                    <p className="text-sm font-bold text-slate-400">Start the conversation</p>
                                    <p className="text-xs text-slate-400">Describe your symptoms. The doctor sees only your age and gender.</p>
                                </div>
                            ) : (
                                messages.map((msg) => {
                                    const mine = msg.senderRole === 'patient';
                                    return (
                                        <div key={msg.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                                            <div className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm shadow-sm ${mine
                                                ? 'bg-[#38b6ff] text-white rounded-br-md'
                                                : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-100 dark:border-slate-700 rounded-bl-md'}`}>
                                                {msg.isUrgent && msg.senderRole === 'patient' && (
                                                    <div className="flex items-center gap-1.5 mb-1 text-[10px] font-black uppercase tracking-wider text-amber-400">
                                                        <AlertTriangle className="w-3 h-3" /> Urgent
                                                    </div>
                                                )}
                                                {msg.text && <p className="whitespace-pre-wrap break-words leading-relaxed">{msg.text}</p>}

{msg.kind === 'image' && msg.attachment && (
    <a href={msg.attachment.url} target="_blank" rel="noopener noreferrer" className="block mt-1.5">
        <img
            src={msg.attachment.url}
            alt="Shared photo"
            className="max-h-60 w-auto max-w-full rounded-xl object-cover border border-black/10 dark:border-white/10 bg-slate-100"
        />
    </a>
)}

                                                {msg.kind === 'medical' && msg.medicalReply && (
                                                    <div className="mt-2 space-y-2 rounded-xl border border-emerald-300/40 bg-emerald-50/60 dark:bg-emerald-900/20 p-3">
                                                        <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 text-[10px] font-black uppercase tracking-wider">
                                                            <FileText className="w-3.5 h-3.5" /> Medical Reply
                                                        </div>
                                                        {msg.medicalReply.diagnosis && (
                                                            <div>
                                                                <p className="text-[11px] font-black text-slate-500 dark:text-slate-300">Diagnosis</p>
                                                                <p className="text-[13px] font-medium whitespace-pre-wrap">{msg.medicalReply.diagnosis}</p>
                                                            </div>
                                                        )}
                                                        {msg.medicalReply.medications?.length > 0 && (
                                                            <div>
                                                                <p className="text-[11px] font-black text-slate-500 dark:text-slate-300">Prescription</p>
                                                                <ul className="divide-y divide-emerald-200/50 dark:divide-emerald-800/50">
                                                                    {msg.medicalReply.medications.map((m, i) => (
                                                                        <li key={i} className="py-1.5 text-[13px]">
                                                                            <p className="font-black">{m.name}</p>
                                                                            {(m.dosage || m.timing || m.duration) && (
                                                                                <p className="text-[12px] text-slate-500 dark:text-slate-400">
                                                                                    {[m.dosage, m.timing, m.duration].filter(Boolean).join(' • ')}
                                                                                </p>
                                                                            )}
                                                                            {m.notes && <p className="text-[11px] text-slate-400 italic">{m.notes}</p>}
                                                                        </li>
                                                                    ))}
                                                                </ul>
                                                            </div>
                                                        )}
                                                        {msg.medicalReply.advice && (
                                                            <div>
                                                                <p className="text-[11px] font-black text-slate-500 dark:text-slate-300">Advice</p>
                                                                <p className="text-[13px] font-medium whitespace-pre-wrap">{msg.medicalReply.advice}</p>
                                                            </div>
                                                        )}
                                                        {msg.medicalReply.followUp && (
                                                            <div>
                                                                <p className="text-[11px] font-black text-slate-500 dark:text-slate-300">Follow-up</p>
                                                                <p className="text-[13px] font-medium whitespace-pre-wrap">{msg.medicalReply.followUp}</p>
                                                            </div>
                                                        )}
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDownload(msg)}
                                                            className="w-full mt-1 px-3 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 active:scale-[0.98]"
                                                        >
                                                            <FileText className="w-3.5 h-3.5" /> Download PDF
                                                        </button>
                                                    </div>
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
                                                    <div className="mt-1.5 rounded-xl p-3 bg-blue-50/80 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800/50 space-y-2 text-slate-800 dark:text-slate-100">
                                                        <div className="flex items-center gap-1.5 text-xs font-black text-[#38b6ff]">
                                                            {msg.actionCard.type === 'passport_request' ? <ShieldCheck className="w-4 h-4" /> : <CalendarPlus className="w-4 h-4" />}
                                                            <span>{msg.actionCard.title}</span>
                                                        </div>
                                                        {msg.actionCard.subtitle && <p className="text-xs text-slate-600 dark:text-slate-300">{msg.actionCard.subtitle}</p>}
                                                        {msg.actionCard.status === 'pending' ? (
                                                            <div className="flex gap-2 pt-1">
                                                                <button
                                                                    type="button"
                                                                    disabled={busyActionId === msg.id}
                                                                    onClick={() => respondToAction(msg, 'accepted')}
                                                                    className="px-3 py-1.5 rounded-lg bg-[#7ed957] text-[#0f172a] text-[10px] font-black uppercase tracking-wider hover:bg-[#6ec947]"
                                                                >
                                                                    {msg.actionCard.type === 'passport_request' ? 'Approve & Share' : 'Book Visit'}
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    disabled={busyActionId === msg.id}
                                                                    onClick={() => respondToAction(msg, 'declined')}
                                                                    className="px-3 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-200 text-[10px] font-black uppercase tracking-wider"
                                                                >
                                                                    Decline
                                                                </button>
                                                            </div>
                                                        ) : (
                                                            <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-700">
                                                                {msg.actionCard.status}
                                                            </span>
                                                        )}
                                                    </div>
                                                )}

                                                <div className={`flex items-center gap-1 mt-1 text-[10px] ${mine ? 'text-white/70 justify-end' : 'text-slate-400 justify-start'}`}>
                                                <span>{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                                {mine && (
                                                    msg.readByDoctor ? (
                                                        <span className="flex items-center gap-0.5 text-[#7ed957]">
                                                            <CheckCheck className="w-3 h-3" />
                                                            <span>Seen</span>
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
                        <div className="border-t border-slate-100 dark:border-slate-800 p-3 bg-white dark:bg-slate-950 flex items-end gap-2">
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={onFileSelected}
                            />
                            <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                disabled={uploading}
                                className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-900 transition-all disabled:opacity-40"
                                title="Attach a photo"
                            >
                                {uploading ? <Loader2 className="w-5 h-5 animate-spin text-[#38b6ff]" /> : <ImagePlus className="w-5 h-5" />}
                            </button>
                            <button
                                type="button"
                                onClick={toggleVoiceRecord}
                                disabled={uploading}
                                className={`p-3 rounded-xl border transition-all disabled:opacity-40 ${recording ? 'bg-red-500 border-red-500 text-white animate-pulse' : 'border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-900'}`}
                                title={recording ? 'Stop & send voice note' : 'Record voice note'}
                            >
                                {recording ? <Square className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                            </button>
                            <textarea
                                value={text}
                                onChange={onTextChange}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' && !e.shiftKey) {
                                        e.preventDefault();
                                        sendMessage();
                                    }
                                }}
                                placeholder="Describe your symptoms, age, and how long you have had them..."
                                rows={2}
                                className="flex-1 resize-none rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#38b6ff]/40"
                            />
                            <button
                                type="button"
                                onClick={sendMessage}
                                disabled={sending || !text.trim()}
                                className="p-3 rounded-xl bg-[#38b6ff] hover:bg-blue-500 disabled:opacity-40 text-white transition-all active:scale-95 flex items-center justify-center"
                            >
                                {sending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className={`w-5 h-5 ${isRTL ? 'rotate-180' : ''}`} />}
                            </button>
                        </div>
                    </div>
                ) : (
                    /* Thread list */
                    <div className="flex-1 overflow-y-auto p-3 space-y-2">
                        {loadingList ? (
                            <div className="flex justify-center py-10"><Loader2 className="w-6 h-6 animate-spin text-[#38b6ff]" /></div>
                        ) : threads.length === 0 ? (
                            <div className="text-center py-14 space-y-2">
                                <MessageSquare className="w-10 h-10 text-slate-300 mx-auto" />
                                <p className="text-sm font-bold text-slate-500">No chats yet</p>
                                <p className="text-xs text-slate-400">Open a doctor's profile and tap "Chat with Doctor" to start.</p>
                            </div>
                        ) : (
                            threads.map((t) => (
                                <button
                                    key={t.threadId}
                                    type="button"
                                    onClick={() => openThread(t.threadId)}
                                    className="w-full flex items-center gap-3 p-3 rounded-2xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-[#38b6ff]/40 hover:shadow-md transition-all text-left group"
                                >
                                    <DoctorAvatar doctor={t.doctor} size="md" />
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between gap-2">
                                            <p className="text-sm font-black text-slate-800 dark:text-white truncate">Dr. {t.doctor?.name}</p>
                                            <span className="text-[10px] text-slate-400 shrink-0">
                                                {t.lastMessageAt ? new Date(t.lastMessageAt).toLocaleDateString([], { month: 'short', day: 'numeric' }) : ''}
                                            </span>
                                        </div>
                                        <p className="text-[11px] font-semibold text-slate-400 truncate">{t.doctor?.specialization || 'Specialist'}</p>
                                        <div className="flex items-center gap-1.5 mt-0.5">
                                            {t.urgent && (
                                                <span className="flex items-center gap-0.5 text-[9px] font-black text-amber-500 uppercase tracking-wider">
                                                    <AlertTriangle className="w-3 h-3" /> Urgent
                                                </span>
                                            )}
                                            <p className={`text-xs truncate ${t.unreadCount > 0 ? 'text-slate-700 dark:text-slate-200 font-bold' : 'text-slate-400'}`}>
                                                {t.lastMessagePreview || 'No messages yet'}
                                            </p>
                                        </div>
                                    </div>
                                    {t.unreadCount > 0 && (
                                        <span className="shrink-0 w-5 h-5 rounded-full bg-[#38b6ff] text-white text-[10px] font-black flex items-center justify-center">
                                            {t.unreadCount}
                                        </span>
                                    )}
                                </button>
                            ))
                        )}
                    </div>
                )}

                {/* Footer */}
                <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800 flex items-start gap-2 text-[10px] text-slate-400">
                    <Clock className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                    <p>
                        Your identity stays private — doctors see only your age and gender. For emergencies, call 1122 immediately instead of waiting for a reply.
                    </p>
                </div>
            </div>
        </div>
    );
};

export default PatientChatDrawer;