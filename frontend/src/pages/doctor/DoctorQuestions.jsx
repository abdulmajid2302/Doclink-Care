import { useEffect, useRef, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import DoctorDashboardLayout from '../../components/doctor/DoctorDashboardLayout';
import {
    HelpCircle, ArrowLeft, AlertTriangle, Loader2, Star, CheckCheck, Clock,
    Send, MessageSquare, UserRound, ShieldCheck, Award
} from 'lucide-react';
import api from '../../utils/api';
import { socket } from '../../utils/socket';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../utils/toastMessages';
import { useTranslation } from '../../contexts/TranslationContext';

const translations = {
    en: {
        title: "Ask All Doctors",
        subtitle: "Patients post questions — every verified doctor answers privately",
        maskHint: "Patient identity hidden — age & gender only",
        openTab: "Open Questions",
        myAnswersTab: "My Answers",
        noOpen: "No open questions",
        noOpenHint: "When a patient posts a new question, it will appear here in real time.",
        noAnswers: "No answers yet",
        noAnswersHint: "Questions you answer will be saved here.",
        urgent: "Urgent",
        answers: "answers",
        closed: "Closed",
        yourAnswer: "Your Answer",
        answeredOn: "Answered",
        writeAnswer: "Write your answer…",
        submit: "Submit Answer",
        answering: "Submitting…",
        backToQuestions: "Back to questions",
        openDetail: "Open",
        view: "View",
        helpful: "Helpful",
        helpfulYes: "Patient marked this helpful",
        notHelpful: "Patient marked this as not helpful",
        noFeedback: "No patient feedback yet",
        read: "Read by patient",
        unread: "Pending review",
        submitted: "Answer submitted. The patient has been notified.",
        errors: {
            notAllowed: "Only approved and verified doctors can answer patient questions."
        }
    },
    ur: {
        title: "تمام ڈاکٹروں سے پوچھیں",
        subtitle: "مریض سوال پوچھتے ہیں — ہر تصدیق شدہ ڈاکٹر نجی طور پر جواب دیتا ہے",
        maskHint: "مریض کی شناخت خفیہ — صرف عمر اور جنس",
        openTab: "کھلے سوالات",
        myAnswersTab: "میرے جوابات",
        noOpen: "کوئی کھلا سوال نہیں",
        noOpenHint: "جب مریض نیا سوال پوسٹ کرے گا، یہ یہاں فوراً ظاہر ہو جائے گا۔",
        noAnswers: "ابھی کوئی جواب نہیں",
        noAnswersHint: "آپ کے دیے گئے جوابات یہاں محفوظ ہوں گے۔",
        urgent: "فوری",
        answers: "جوابات",
        closed: "بند",
        yourAnswer: "آپ کا جواب",
        answeredOn: "جواب دیا گیا",
        writeAnswer: "اپنا جواب لکھیں…",
        submit: "جواب جمع کریں",
        answering: "جمع ہو رہا ہے…",
        backToQuestions: "سوالات پر واپس",
        openDetail: "کھولیں",
        view: "دیکھیں",
        helpful: "کارآمد",
        helpfulYes: "مریض نے اسے کارآمد قرار دیا",
        notHelpful: "مریض نے اسے کارآمد نہیں مانا",
        noFeedback: "ابھی مریض کی رائے نہیں",
        read: "مریض نے پڑھ لیا",
        unread: "کارروائی زیر التوا",
        submitted: "جواب جمع ہو گیا۔ مریض کو اطلاع دے دی گئی۔",
        errors: {
            notAllowed: "صرف منظور شدہ اور تصدیق شدہ ڈاکٹر مریض کے سوالات کا جواب دے سکتے ہیں۔"
        }
    },
    sd: {
        title: "سڀ ڊاڪٽرن کان پڇو",
        subtitle: "مريض سوال پڇن ٿا — هر تصديق ٿيل ڊاڪٽر نجي طور تي جواب ڏئي ٿو",
        maskHint: "مريض جي سڃاڻپ لڪيل — صرف عمر ۽ جنس",
        openTab: "کليل سوال",
        myAnswersTab: "منهنجا جواب",
        noOpen: "ڪو به کليل سوال نه آهي",
        noOpenHint: "جڏهن مريض نئون سوال پوسٽ ڪندو، اهو هتي فوري طور ظاهر ٿيندو.",
        noAnswers: "ابھي ڪو جواب نه آهي",
        noAnswersHint: "جن سوالن جا جواب ڏيندؤ، اهي هتي محفوظ ٿيندا.",
        urgent: "فوري",
        answers: "جواب",
        closed: "بند",
        yourAnswer: "توهان جو جواب",
        answeredOn: "جواب ڏنو ويو",
        writeAnswer: "پنهنجو جواب لکو…",
        submit: "جواب جمع ڪريو",
        answering: "جمع ٿي رهيو آهي…",
        backToQuestions: "سوالن ڏانهن واپس",
        openDetail: "کوليو",
        view: "ڏسو",
        helpful: "ڪارآمد",
        helpfulYes: "مريض هن کي ڪارآمد قرار ڏنو",
        notHelpful: "مريض هن کي ڪارآمد نه ڄاتو",
        noFeedback: "اڃا مريض جي راءِ نه آهي",
        read: "مريض پڙهي ورتو",
        unread: "ڪارروائي زير التوا",
        submitted: "جواب جمع ٿي ويو. مريض کي اطلاع ڏني وئي.",
        errors: {
            notAllowed: "صرف منظور ٿيل ۽ تصديق ٿيل ڊاڪٽر مريض جي سوالن جا جواب ڏئي سگهن ٿا."
        }
    }
};

const DoctorQuestions = () => {
    const navigate = useNavigate();
    const { language: lang } = useTranslation();
    const activeLang = (lang === 'ur' || lang === 'sd') ? lang : 'en';
    const isRTL = activeLang === 'ur' || activeLang === 'sd';
    const t = translations[activeLang];

    const [doctor, setDoctor] = useState(null);
    const [tab, setTab] = useState('open'); // open | answers
    const [openList, setOpenList] = useState([]);
    const [myAnswers, setMyAnswers] = useState([]);
    const [loadingList, setLoadingList] = useState(true);
    const [loadingAnswers, setLoadingAnswers] = useState(false);
    const [activeQuestionId, setActiveQuestionId] = useState(null);
    const [activeQuestion, setActiveQuestion] = useState(null);
    const [myAnswer, setMyAnswer] = useState(null);
    const [loadingThread, setLoadingThread] = useState(false);
    const [answerText, setAnswerText] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [notEligible, setNotEligible] = useState(false);
    const answerRef = useRef(null);

    const loadProfile = useCallback(async () => {
        try {
            const res = await api('/api/doctor/profile');
            setDoctor(res?.data || res?.profile || res?.doctor || null);
        } catch {
            // Layout falls back to placeholder
        }
    }, []);

    const loadOpen = useCallback(async () => {
        try {
            setLoadingList(true);
            const res = await api('/api/doctor/questions');
            setOpenList(res?.data || []);
        } catch (err) {
            if (err?.status === 403) setNotEligible(true);
            else toast.error(getErrorMessage(err));
        } finally {
            setLoadingList(false);
        }
    }, []);

    const loadMyAnswers = useCallback(async () => {
        try {
            setLoadingAnswers(true);
            const res = await api('/api/doctor/questions/my-answers');
            setMyAnswers(res?.data || []);
        } catch (err) {
            if (err?.status === 403) setNotEligible(true);
            else toast.error(getErrorMessage(err));
        } finally {
            setLoadingAnswers(false);
        }
    }, []);

    useEffect(() => {
        loadProfile();
        loadOpen();
        loadMyAnswers();
    }, [loadProfile, loadOpen, loadMyAnswers]);

    useEffect(() => {
        const onOpened = () => loadOpen();
        const onClosed = () => loadOpen();
        socket.on('board:questionOpened', onOpened);
        socket.on('board:questionClosed', onClosed);
        return () => {
            socket.off('board:questionOpened', onOpened);
            socket.off('board:questionClosed', onClosed);
        };
    }, [loadOpen]);

    const openQuestion = useCallback(async (questionId) => {
        setLoadingThread(true);
        try {
            const res = await api(`/api/doctor/questions/${questionId}`);
            setActiveQuestionId(questionId);
            setActiveQuestion(res?.data?.question || null);
            setMyAnswer(res?.data?.myAnswer || null);
            setAnswerText('');
            loadOpen();
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setLoadingThread(false);
        }
    }, [loadOpen]);

    const goBack = () => {
        setActiveQuestionId(null);
        setActiveQuestion(null);
        setMyAnswer(null);
        setAnswerText('');
    };

    const submitAnswer = async () => {
        const body = answerText.trim();
        if (!body || !activeQuestionId) {
            toast.error(t.writeAnswer);
            return;
        }
        if (submitting) return;
        setSubmitting(true);
        try {
            const res = await api(`/api/doctor/questions/${activeQuestionId}/answer`, {
                method: 'POST',
                body: JSON.stringify({ body })
            });
            toast.success(t.submitted);
            setMyAnswer(res?.data?.myAnswer || null);
            setActiveQuestion((q) => (q ? { ...q, answerCount: (q.answerCount || 0) + 1 } : q));
            setAnswerText('');
            loadOpen();
            loadMyAnswers();
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setSubmitting(false);
        }
    };

    const maskLabel = (q) => {
        const m = q?.patientMask || {};
        const parts = [];
        if (m.age != null) parts.push(`Age ${m.age}`);
        if (m.gender) parts.push(m.gender.charAt(0).toUpperCase() + m.gender.slice(1));
        return parts.length ? parts.join(' • ') : 'Patient';
    };

    const formatDate = (d) => {
        if (!d) return '';
        const date = new Date(d);
        if (Number.isNaN(date.getTime())) return '';
        return date.toLocaleDateString(activeLang === 'en' ? 'en-US' : (activeLang === 'ur' ? 'ur-PK' : 'sd-PK'), { month: 'short', day: 'numeric' });
    };

    return (
        <DoctorDashboardLayout
            activePage="questions"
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
            <div className="flex flex-col lg:flex-row gap-4 lg:gap-6 h-full min-h-[72vh]">
                {/* LEFT: list */}
                <div className={`w-full lg:w-96 xl:w-[26rem] shrink-0 bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-xl overflow-hidden flex flex-col ${activeQuestionId ? 'hidden lg:flex' : ''}`}>
                    <div className="px-5 py-4 border-b border-gray-100 dark:border-slate-800">
                        <div className="flex items-center gap-2">
                            <div className="w-9 h-9 rounded-2xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center">
                                <HelpCircle className="w-5 h-5" />
                            </div>
                            <div>
                                <h1 className="text-xl font-black text-gray-900 dark:text-white tracking-tight">{t.title}</h1>
                                <p className="text-[10px] font-bold text-gray-400 dark:text-slate-500 uppercase tracking-widest mt-0.5">{t.maskHint}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800 rounded-2xl p-1 mt-4">
                            <button
                                type="button"
                                onClick={() => { setTab('open'); goBack(); }}
                                className={`flex-1 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${tab === 'open' ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/25' : 'text-slate-500 hover:text-indigo-500'}`}
                            >
                                {t.openTab}
                            </button>
                            <button
                                type="button"
                                onClick={() => { setTab('answers'); goBack(); }}
                                className={`flex-1 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${tab === 'answers' ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/25' : 'text-slate-500 hover:text-indigo-500'}`}
                            >
                                {t.myAnswersTab} {myAnswers.length > 0 ? `(${myAnswers.length})` : ''}
                            </button>
                        </div>
                    </div>

                    <div className="flex-1 overflow-y-auto p-3 space-y-2" dir={isRTL ? 'rtl' : 'ltr'}>
                        {notEligible && (
                            <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/30 border border-red-100 dark:border-red-900/50 text-red-600 text-xs font-bold leading-relaxed">
                                {t.errors.notAllowed}
                            </div>
                        )}

                        {tab === 'open' && (
                            <>
                                {loadingList ? (
                                    <div className="flex justify-center py-10"><Loader2 className="w-6 h-6 animate-spin text-indigo-500" /></div>
                                ) : openList.length === 0 ? (
                                    <div className="text-center py-14 space-y-2 px-4">
                                        <HelpCircle className="w-10 h-10 text-slate-300 mx-auto" />
                                        <p className="text-sm font-black text-slate-500">{t.noOpen}</p>
                                        <p className="text-xs text-slate-400">{t.noOpenHint}</p>
                                    </div>
                                ) : (
                                    openList.map((q) => (
                                        <button
                                            key={q.questionId}
                                            type="button"
                                            onClick={() => openQuestion(q.questionId)}
                                            className={`w-full text-left p-4 rounded-2xl border transition-all ${activeQuestionId === q.questionId
                                                ? 'border-indigo-500/50 bg-indigo-500/5 shadow-sm'
                                                : 'border-gray-100 dark:border-slate-800 hover:border-indigo-500/30 hover:shadow-sm'}`}
                                        >
                                            <div className="flex items-center justify-between gap-2 mb-1.5">
                                                <span className="text-[11px] font-black text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                                                    {q.isUrgent && (
                                                        <AlertTriangle className="w-3.5 h-3.5 text-red-500 animate-pulse" />
                                                    )}
                                                    {maskLabel(q)}
                                                </span>
                                                <span className="text-[10px] text-slate-400 shrink-0">{formatDate(q.createdAt)}</span>
                                            </div>
                                            <p className="text-sm font-black text-gray-800 dark:text-white leading-snug line-clamp-2">{q.title}</p>
                                            <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-1 leading-relaxed">{q.body}</p>
                                            <div className="flex items-center justify-between mt-2.5">
                                                <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded-full flex items-center gap-1 ${q.isUrgent ? 'bg-red-500/10 text-red-500' : 'bg-slate-100 dark:bg-slate-800 text-slate-400'}`}>
                                                    {q.isUrgent ? <><AlertTriangle className="w-3 h-3" /> {t.urgent}</> : (q.category || 'General')}
                                                </span>
                                                <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
                                                    <MessageSquare className="w-3 h-3" /> {q.answerCount || 0} {t.answers}
                                                </span>
                                            </div>
                                        </button>
                                    ))
                                )}
                            </>
                        )}

                        {tab === 'answers' && (
                            <>
                                {loadingAnswers ? (
                                    <div className="flex justify-center py-10"><Loader2 className="w-6 h-6 animate-spin text-indigo-500" /></div>
                                ) : myAnswers.length === 0 ? (
                                    <div className="text-center py-14 space-y-2 px-4">
                                        <Award className="w-10 h-10 text-slate-300 mx-auto" />
                                        <p className="text-sm font-black text-slate-500">{t.noAnswers}</p>
                                        <p className="text-xs text-slate-400">{t.noAnswersHint}</p>
                                    </div>
                                ) : (
                                    myAnswers.map((a) => (
                                        <button
                                            key={a.answerId}
                                            type="button"
                                            onClick={() => a.question && openQuestion(a.question.questionId)}
                                            className={`w-full text-left p-4 rounded-2xl border transition-all ${activeQuestionId === a.question?.questionId
                                                ? 'border-indigo-500/50 bg-indigo-500/5 shadow-sm'
                                                : 'border-gray-100 dark:border-slate-800 hover:border-indigo-500/30 hover:shadow-sm'}`}
                                        >
                                            <div className="flex items-center justify-between gap-2 mb-1.5">
                                                <span className="text-[11px] font-black text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                                                    {a.question?.isUrgent && <AlertTriangle className="w-3.5 h-3.5 text-red-500" />}
                                                    {a.question ? maskLabel(a.question) : '—'}
                                                </span>
                                                <span className="text-[10px] text-slate-400 shrink-0">{formatDate(a.createdAt)}</span>
                                            </div>
                                            <p className="text-sm font-black text-gray-800 dark:text-white leading-snug line-clamp-2">{a.question?.title}</p>
                                            <div className="mt-2 rounded-2xl bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/40 p-3">
                                                <p className="text-[9px] font-black text-indigo-400 uppercase tracking-widest mb-1 flex items-center gap-1">
                                                    <Award className="w-3 h-3" /> {t.yourAnswer}
                                                </p>
                                                <p className="text-xs text-slate-700 dark:text-slate-300 line-clamp-3 leading-relaxed">{a.body}</p>
                                            </div>
                                            <div className="flex items-center justify-between mt-2.5">
                                                <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded-full flex items-center gap-1 ${a.isHelpful === true ? 'bg-emerald-500/10 text-emerald-600' : a.isHelpful === false ? 'bg-red-500/10 text-red-500' : 'bg-slate-100 dark:bg-slate-800 text-slate-400'}`}>
                                                    {a.isHelpful === true ? <><CheckCheck className="w-3 h-3" /> {t.helpfulYes}</> : a.isHelpful === false ? t.notHelpful : t.noFeedback}
                                                </span>
                                                <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
                                                    {a.readByPatient ? <><CheckCheck className="w-3 h-3 text-emerald-500" /> {t.read}</> : <><Clock className="w-3 h-3" /> {t.unread}</>}
                                                </span>
                                            </div>
                                        </button>
                                    ))
                                )}
                            </>
                        )}
                    </div>
                </div>

                {/* RIGHT: detail */}
                <div className={`flex-1 min-w-0 bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-xl overflow-hidden flex flex-col ${activeQuestionId ? '' : 'hidden lg:flex'}`} dir={isRTL ? 'rtl' : 'ltr'}>
                    {activeQuestionId && (
                        <div className="flex flex-col h-full">
                            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-slate-800">
                                <div className="flex items-center gap-3 min-w-0">
                                    <button type="button" onClick={goBack} className="lg:hidden p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 mr-1">
                                        <ArrowLeft className={`w-5 h-5 ${isRTL ? 'rotate-180' : ''}`} />
                                    </button>
                                    <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${activeQuestion?.isUrgent ? 'bg-red-500/10 text-red-500' : 'bg-indigo-500/10 text-indigo-500'}`}>
                                        <HelpCircle className="w-5 h-5" />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="font-black text-sm text-gray-800 dark:text-white truncate">{activeQuestion ? maskLabel(activeQuestion) : ''}</p>
                                        <p className="text-[11px] font-semibold text-gray-400 truncate flex items-center gap-1">
                                            <ShieldCheck className="w-3 h-3 text-emerald-500" /> {t.subtitle}
                                        </p>
                                    </div>
                                </div>
                                {activeQuestion?.status === 'resolved' && (
                                    <span className="text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400">{t.closed}</span>
                                )}
                            </div>

                            <div className="flex-1 overflow-y-auto p-5 space-y-5" ref={answerRef}>
                                {loadingThread ? (
                                    <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-indigo-500" /></div>
                                ) : (
                                    <>
                                        {/* QUESTION */}
                                        <div className={`rounded-3xl p-5 shadow-sm border ${activeQuestion?.isUrgent ? 'bg-red-50 dark:bg-red-950/30 border-red-100 dark:border-red-900/40' : 'bg-slate-50 dark:bg-slate-800/50 border-slate-100 dark:border-slate-800'}`}>
                                            <div className="flex items-center justify-between mb-2">
                                                <span className={`text-[10px] font-black uppercase tracking-widest ${activeQuestion?.isUrgent ? 'text-red-500' : 'text-indigo-500'}`}>
                                                    {activeQuestion?.isUrgent ? t.urgent : (activeQuestion?.category || 'Question')}
                                                </span>
                                                <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
                                                    <MessageSquare className="w-3 h-3" /> {activeQuestion?.answerCount || 0} {t.answers}
                                                </span>
                                            </div>
                                            <h2 className="text-xl font-black text-gray-900 dark:text-white tracking-tight leading-snug">{activeQuestion?.title}</h2>
                                            <div className="flex items-center gap-3 mt-1.5">
                                                <span className="text-[10px] font-bold text-slate-400">Age: {activeQuestion?.patientMask?.age || 'N/A'}</span>
                                                {activeQuestion?.lastDisease && (
                                                    <span className="text-[10px] font-bold text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded-full">Last Disease: {activeQuestion.lastDisease}</span>
                                                )}
                                            </div>
                                            <div className="h-px bg-slate-200 dark:bg-slate-700 my-3" />
                                            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">{activeQuestion?.body}</p>
                                        </div>

                                        {/* MY ANSWER / FORM */}
                                        {myAnswer ? (
                                            <div className="rounded-3xl p-5 shadow-sm border border-indigo-100 dark:border-indigo-900/40 bg-white dark:bg-slate-900">
                                                <div className="flex items-center justify-between mb-3">
                                                    <span className="text-[10px] font-black uppercase tracking-widest text-indigo-500 flex items-center gap-1.5">
                                                        <Award className="w-3.5 h-3.5" /> {t.yourAnswer}
                                                    </span>
                                                    <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
                                                        <Clock className="w-3 h-3" /> {formatDate(myAnswer.createdAt)}
                                                    </span>
                                                </div>
                                                <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">{myAnswer.body}</p>
                                                <div className="flex items-center gap-2 mt-4">
                                                    {myAnswer.isHelpful === true && (
                                                        <span className="text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-full bg-emerald-500/10 text-emerald-600 flex items-center gap-1">
                                                            <Star className="w-3 h-3 fill-emerald-500" /> {t.helpfulYes}
                                                        </span>
                                                    )}
                                                    {myAnswer.isHelpful === false && (
                                                        <span className="text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-full bg-red-500/10 text-red-500 flex items-center gap-1">
                                                            {t.notHelpful}
                                                        </span>
                                                    )}
                                                    {myAnswer.readByPatient ? (
                                                        <span className="text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-full bg-emerald-500/10 text-emerald-600 flex items-center gap-1">
                                                            <CheckCheck className="w-3 h-3" /> {t.read}
                                                        </span>
                                                    ) : (
                                                        <span className="text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 flex items-center gap-1">
                                                            <Clock className="w-3 h-3" /> {t.unread}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        ) : (
                                            activeQuestion?.status === 'open' && (
                                                <div className="rounded-3xl p-5 shadow-sm border border-slate-100 dark:border-slate-800">
                                                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">{t.writeAnswer}</p>
                                                    <textarea
                                                        value={answerText}
                                                        onChange={(e) => setAnswerText(e.target.value)}
                                                        rows={6}
                                                        maxLength={5000}
                                                        placeholder={t.writeAnswer}
                                                        className="w-full p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700 outline-none focus:ring-2 focus:ring-indigo-500/20 text-sm text-slate-800 dark:text-slate-200 placeholder:text-slate-400 resize-none"
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={submitAnswer}
                                                        disabled={submitting}
                                                        className="mt-3 w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 bg-indigo-500 hover:bg-indigo-600 text-white rounded-2xl text-[11px] font-black uppercase tracking-widest shadow-lg shadow-indigo-500/25 active:scale-95 transition-all disabled:opacity-60"
                                                    >
                                                        {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                                                        {submitting ? t.answering : t.submit}
                                                    </button>
                                                </div>
                                            )
                                        )}
                                    </>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </DoctorDashboardLayout>
    );
};

export default DoctorQuestions;