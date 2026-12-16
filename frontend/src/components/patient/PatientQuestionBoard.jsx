import { useEffect, useRef, useState, useCallback } from 'react';
import {
    X, HelpCircle, Send, Clock, AlertTriangle, ArrowLeft, Loader2,
    Star, CheckCheck, MessageSquare, Plus, Stethoscope
} from 'lucide-react';
import api from '../../utils/api';
import { socket } from '../../utils/socket';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../../utils/toastMessages';
import { useTranslation } from '../../contexts/TranslationContext';

const translations = {
    en: {
        title: "Ask All Doctors",
        subtitle: "Post a question — every verified doctor can answer it privately for you",
        myQuestions: "My Questions",
        askNew: "Ask a Question",
        cancelAsk: "Back to My Questions",
        newTitle: "New Question",
        titleLabel: "Question title",
        titlePh: "e.g. Recurring headache for 3 weeks",
        bodyLabel: "Details",
        bodyPh: "Describe your symptoms, age, how long you have had them, and anything you have tried…",
        categoryLabel: "Category (optional)",
        categoryPh: "e.g. Skin, Digestion, Children",
        post: "Post Question",
        posting: "Posting…",
        noQuestions: "No questions yet",
        noQuestionsHint: "Tap 'Ask a Question' to ask all doctors at once.",
        urgentFlag: "URGENT",
        urgentHint: "Flagged urgent for doctors' attention.",
        answers: "answers",
        newAnswerBadge: "new",
        doctorAnswer: "Doctor's Answer",
        helpful: "Helpful",
        helpfulMarked: "Marked helpful",
        notHelpful: "Not helpful",
        closeQ: "Close Question",
        closed: "Closed",
        closedHint: "You closed this question. No more answers can be added.",
        openHint: "Open — doctors can still answer.",
        posted: "Your question is live. Doctors can now answer it.",
        postedUrgent: "Your question is live and was flagged urgent for doctors' attention.",
        markHelpfulDone: "Thank you for your feedback.",
        closedDone: "Question closed.",
        privacyNote: "Your identity is masked — doctors see only your age and gender. For a medical emergency, call 1122 instead of waiting for an answer."
    },
    ur: {
        title: "تمام ڈاکٹروں سے پوچھیں",
        subtitle: "سوال پوسٹ کریں — ہر تصدیق شدہ ڈاکٹر آپ کے لیے نجی طور پر جواب دے سکتا ہے",
        myQuestions: "میرے سوالات",
        askNew: "سوال پوچھیں",
        cancelAsk: "میرے سوالات پر واپس",
        newTitle: "نیا سوال",
        titleLabel: "سوال کا عنوان",
        titlePh: "مثلاً 3 ہفتوں سے بار بار سر درد",
        bodyLabel: "تفصیلات",
        bodyPh: "اپنی علامات، عمر، مدت اور جو کچھ آپ نے آزمایا ہے لکھیں…",
        categoryLabel: "زمرہ (اختیاری)",
        categoryPh: "مثلاً جلد، معدہ، بچے",
        post: "سوال پوسٹ کریں",
        posting: "پوسٹ ہو رہا ہے…",
        noQuestions: "ابھی کوئی سوال نہیں",
        noQuestionsHint: "'سوال پوچھیں' پر کلک کریں اور ایک ساتھ تمام ڈاکٹروں سے پوچھیں۔",
        urgentFlag: "فوری",
        urgentHint: "ڈاکٹروں کی توجہ کے لیے فوری نشان لگایا گیا۔",
        answers: "جوابات",
        newAnswerBadge: "نیا",
        doctorAnswer: "ڈاکٹر کا جواب",
        helpful: "کارآمد",
        helpfulMarked: "کارآمد نشان زد",
        notHelpful: "کارآمد نہیں",
        closeQ: "سوال بند کریں",
        closed: "بند",
        closedHint: "آپ نے سوال بند کر دیا۔ اب مزید جواب نہیں آ سکتے۔",
        openHint: "کھلا — ڈاکٹر اب بھی جواب دے سکتے ہیں۔",
        posted: "آپ کا سوال جاری ہے۔ ڈاکٹر اب جواب دے سکتے ہیں۔",
        postedUrgent: "آپ کا سوال جاری اور ڈاکٹروں کی توجہ کے لیے فوری نشان زد کیا گیا۔",
        markHelpfulDone: "آپ کی رائے کے لیے شکریہ۔",
        closedDone: "سوال بند کر دیا گیا۔",
        privacyNote: "آپ کی شناخت خفیہ ہے — ڈاکٹر صرف آپ کی عمر اور جنس دیکھتے ہیں۔ طبی ایمرجنسی کی صورت میں جواب کا انتظار کرنے کے بجائے فوراً 1122 پر کال کریں۔"
    },
    sd: {
        title: "سڀ ڊاڪٽرن کان پڇو",
        subtitle: "سوال پوسٽ ڪريو — هر تصديق ٿيل ڊاڪٽر توهان لاءِ نجي طور تي جواب ڏئي سگهي ٿو",
        myQuestions: "منهنجا سوال",
        askNew: "سوال پڇو",
        cancelAsk: "منهنجن سوالن ڏانهن واپس",
        newTitle: "نئون سوال",
        titleLabel: "سوال جو عنوان",
        titlePh: "مثال: 3 هفتن کان بار بار مٿي ۾ درد",
        bodyLabel: "تفصيل",
        bodyPh: "پنهنجون علامتون، عمر، مدت ۽ جيڪو ڪجهه تجربو ڪيو آهي لکو…",
        categoryLabel: "زمرو (اختياري)",
        categoryPh: "مثال: چمڙي، معدو، ٻار",
        post: "سوال پوسٽ ڪريو",
        posting: "پوسٽ ٿي رهيو آهي…",
        noQuestions: "اڃا ڪو سوال نه آهي",
        noQuestionsHint: "'سوال پڇو' تي ٽيپ ڪريو ۽ سڀني ڊاڪٽرن کان هڪ ئي ڀيرو پڇو.",
        urgentFlag: "فوري",
        urgentHint: "ڊاڪٽرن جي ڌيان لاءِ فوري نشان ٿيل آهي.",
        answers: "جواب",
        newAnswerBadge: "نئون",
        doctorAnswer: "ڊاڪٽر جو جواب",
        helpful: "ڪارآمد",
        helpfulMarked: "ڪارآمد نشان ٿيل",
        notHelpful: "ڪارآمد نه",
        closeQ: "سوال بند ڪريو",
        closed: "بند",
        closedHint: "توهان سوال بند ڪري ڇڏيو. هاڻي وڌيڪ جواب نه ٿي سگهن ٿا.",
        openHint: "کليل — ڊاڪٽر اڃا به جواب ڏئي سگهن ٿا.",
        posted: "توهان جو سوال جاري آهي. ڊاڪٽر هاڻي جواب ڏئي سگهن ٿا.",
        postedUrgent: "توهان جو سوال جاري ۽ ڊاڪٽرن جي ڌيان لاءِ فوري نشان ٿيل آهي.",
        markHelpfulDone: "توهان جي راءِ لاءِ مهرباني.",
        closedDone: "سوال بند ٿي ويو.",
        privacyNote: "توهان جي سڃاڻپ لڪيل آهي — ڊاڪٽر صرف توهان جي عمر ۽ جنس ڏسندا آهن. طبي ايمرجنسي ۾ جواب جو انتظار ڪرڻ بدران فوري طور 1122 تي ڪال ڪريو."
    }
};

/**
 * Ask All Doctors. As a side drawer (default) or, with `embedded`, as the
 * body of the Ask All Doctors page.
 */
const PatientQuestionBoard = ({ isOpen, onClose, embedded = false }) => {
    const { language: lang } = useTranslation();
    const activeLang = (lang === 'ur' || lang === 'sd') ? lang : 'en';
    const isRTL = activeLang === 'ur' || activeLang === 'sd';
    const t = translations[activeLang];

    const [view, setView] = useState('list'); // list | ask | detail
    const [myQuestions, setMyQuestions] = useState([]);
    const [loadingList, setLoadingList] = useState(false);
    const [activeQuestionId, setActiveQuestionId] = useState(null);
    const [activeQuestion, setActiveQuestion] = useState(null);
    const [answers, setAnswers] = useState([]);
    const [loadingDetail, setLoadingDetail] = useState(false);
    const [title, setTitle] = useState('');
    const [body, setBody] = useState('');
    const [category, setCategory] = useState('');
    const [age, setAge] = useState('');
    const [lastDisease, setLastDisease] = useState('');
    const [posting, setPosting] = useState(false);
    const detailReloadRef = useRef(null);

    const loadMyQuestions = useCallback(async () => {
        setLoadingList(true);
        try {
            const res = await api('/api/patient/questions');
            setMyQuestions(res?.data || []);
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setLoadingList(false);
        }
    }, []);

    const openDetail = useCallback(async (questionId) => {
        setLoadingDetail(true);
        setActiveQuestionId(questionId);
        setView('detail');
        try {
            const res = await api(`/api/patient/questions/${questionId}`);
            setActiveQuestion(res?.data?.question || null);
            setAnswers(res?.data?.answers || []);
            loadMyQuestions();
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setLoadingDetail(false);
        }
    }, [loadMyQuestions]);

    useEffect(() => {
        if (isOpen) {
            setView('list');
            loadMyQuestions();
        }
    }, [isOpen, loadMyQuestions]);

    useEffect(() => {
        if (!isOpen) return;
        const onAnswer = (payload) => {
            if (payload?.questionId === activeQuestionId) {
                detailReloadRef.current = detailReloadRef.current || setTimeout(() => {
                    openDetail(activeQuestionId);
                    detailReloadRef.current = null;
                }, 400);
            } else {
                loadMyQuestions();
            }
        };
        socket.on('board:answer', onAnswer);
        return () => {
            socket.off('board:answer', onAnswer);
            if (detailReloadRef.current) clearTimeout(detailReloadRef.current);
        };
    }, [isOpen, activeQuestionId, loadMyQuestions, openDetail]);

    const goToList = () => {
        setView('list');
        setActiveQuestionId(null);
        setActiveQuestion(null);
        setAnswers([]);
        loadMyQuestions();
    };

    const submitQuestion = async () => {
        const titleTxt = title.trim();
        const bodyTxt = body.trim();
        const ageNum = parseInt(age, 10);
        if (!titleTxt || !bodyTxt) {
            toast.error('Please fill in the title and details.');
            return;
        }
        if (!age || isNaN(ageNum) || ageNum < 0 || ageNum > 120) {
            toast.error('Please provide your age (0-120).');
            return;
        }
        if (posting) return;
        setPosting(true);
        try {
            const res = await api('/api/patient/questions', {
                method: 'POST',
                body: JSON.stringify({
                    title: titleTxt,
                    body: bodyTxt,
                    category: category.trim(),
                    age: ageNum,
                    lastDisease: lastDisease.trim()
                })
            });
            setTitle('');
            setBody('');
            setCategory('');
            setAge('');
            setLastDisease('');
            if (res?.data?.question) {
                openDetail(res.data.question.questionId);
            } else {
                goToList();
            }
            toast.success(res?.data?.question?.isUrgent ? t.postedUrgent : t.posted);
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setPosting(false);
        }
    };

    const markHelpful = async (answerId, helpfulValue) => {
        if (!activeQuestionId) return;
        try {
            const res = await api(`/api/patient/questions/${activeQuestionId}/answers/${answerId}/helpful`, {
                method: 'PUT',
                body: JSON.stringify({ isHelpful: helpfulValue })
            });
            setAnswers((prev) => prev.map((a) => (a.answerId === answerId ? { ...a, isHelpful: res?.data?.isHelpful } : a)));
            toast.success(t.markHelpfulDone);
        } catch (err) {
            toast.error(getErrorMessage(err));
        }
    };

    const closeQuestion = async () => {
        if (!activeQuestionId) return;
        try {
            const res = await api(`/api/patient/questions/${activeQuestionId}/close`, {
                method: 'PUT'
            });
            setActiveQuestion((q) => (q ? { ...q, status: 'resolved' } : q));
            loadMyQuestions();
            toast.success(t.closedDone);
        } catch (err) {
            toast.error(getErrorMessage(err));
        }
    };

    if (!isOpen) return null;

    return (
        <div className={embedded ? 'h-full' : 'fixed inset-0 z-[100] flex justify-end'}>
            {!embedded && <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />}

            <div className={`relative w-full h-full bg-white dark:bg-slate-950 flex flex-col z-10 ${embedded
                ? 'rounded-[2rem] border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden'
                : 'max-w-md shadow-2xl'} ${isRTL ? 'text-right' : 'text-left'}`}>
                {/* Header */}
                <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800 bg-white/80 dark:bg-slate-950/80 backdrop-blur" dir={isRTL ? 'rtl' : 'ltr'}>
                    <div className="flex items-center gap-3 min-w-0">
                        {view === 'detail' && (
                            <button type="button" onClick={goToList} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
                                <ArrowLeft className={`w-5 h-5 ${isRTL ? 'rotate-180' : ''}`} />
                            </button>
                        )}
                        {view === 'ask' && (
                            <button type="button" onClick={goToList} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
                                <ArrowLeft className={`w-5 h-5 ${isRTL ? 'rotate-180' : ''}`} />
                            </button>
                        )}
                        <div className="w-9 h-9 rounded-2xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center">
                            <HelpCircle className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                            <h3 className="font-black text-base text-slate-800 dark:text-white truncate">{t.title}</h3>
                            <p className="text-[10px] font-semibold text-slate-400 truncate">
                                {view === 'detail' ? t.myQuestions : view === 'ask' ? t.newTitle : t.subtitle}
                            </p>
                        </div>
                    </div>
                    <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Body */}
                <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50 dark:bg-slate-900/40" dir={isRTL ? 'rtl' : 'ltr'}>
                    {view === 'detail' && activeQuestionId ? (
                        <>
                            {/* Question */}
                            <div className={`rounded-3xl p-4 shadow-sm border ${activeQuestion?.isUrgent ? 'bg-red-50 dark:bg-red-950/30 border-red-100 dark:border-red-900/40' : 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800'}`}>
                                <div className="flex items-center justify-between mb-2">
                                    <span className={`text-[9px] font-black uppercase tracking-widest flex items-center gap-1 ${activeQuestion?.isUrgent ? 'text-red-500' : 'text-indigo-500'}`}>
                                        {activeQuestion?.isUrgent ? <><AlertTriangle className="w-3 h-3" /> {t.urgentFlag}</> : (activeQuestion?.category || 'Question')}
                                    </span>
                                    <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
                                        <MessageSquare className="w-3 h-3" /> {activeQuestion?.answerCount || 0} {t.answers}
                                    </span>
                                </div>
                                <h2 className="text-base font-black text-slate-900 dark:text-white tracking-tight leading-snug">{activeQuestion?.title}</h2>
                                <div className="flex items-center gap-3 mt-1.5">
                                    <span className="text-[10px] font-bold text-slate-400">Age: {activeQuestion?.patientMask?.age || 'N/A'}</span>
                                    {activeQuestion?.lastDisease && (
                                        <span className="text-[10px] font-bold text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded-full">Last Disease: {activeQuestion.lastDisease}</span>
                                    )}
                                </div>
                                <div className="h-px bg-slate-200 dark:bg-slate-700 my-3" />
                                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">{activeQuestion?.body}</p>
                                {activeQuestion?.status === 'resolved' ? (
                                    <p className="mt-3 text-[10px] font-black uppercase tracking-widest text-slate-400 bg-slate-100 dark:bg-slate-800 rounded-full px-3 py-1.5 inline-flex items-center gap-1">
                                        <CheckCheck className="w-3 h-3" /> {t.closed}
                                    </p>
                                ) : (
                                    <div className="flex flex-wrap items-center gap-2 mt-3">
                                        <p className="text-[10px] font-bold text-slate-400">{t.openHint}</p>
                                        <button
                                            type="button"
                                            onClick={closeQuestion}
                                            className="text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-full border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
                                        >
                                            {t.closeQ}
                                        </button>
                                    </div>
                                )}
                            </div>

                            {/* Answers */}
                            {loadingDetail ? (
                                <div className="flex justify-center py-14"><Loader2 className="w-6 h-6 animate-spin text-indigo-500" /></div>
                            ) : answers.length === 0 ? (
                                <div className="text-center py-14 space-y-2">
                                    <Stethoscope className="w-10 h-10 text-slate-300 mx-auto" />
                                    <p className="text-sm font-bold text-slate-500">{t.noQuestions}</p>
                                    <p className="text-xs text-slate-400">{t.subtitle}</p>
                                </div>
                            ) : (
                                answers.map((a) => (
                                    <div key={a.answerId} className="rounded-3xl p-4 shadow-sm border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900">
                                        <div className="flex items-center justify-between mb-2">
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                <div className="w-9 h-9 rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
                                                    <Stethoscope className="w-4 h-4" />
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="text-sm font-black text-slate-800 dark:text-white truncate">Dr. {a.doctor?.name || 'Doctor'}</p>
                                                    <p className="text-[10px] font-semibold text-slate-400 truncate">{a.doctor?.specialization || 'Specialist'}</p>
                                                </div>
                                            </div>
                                            <span className="text-[10px] text-slate-400 shrink-0">
                                                {a.createdAt ? new Date(a.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' }) : ''}
                                            </span>
                                        </div>
                                        <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">{a.body}</p>
                                        <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                                            <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">{t.doctorAnswer}</span>
                                            <div className="flex items-center gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => markHelpful(a.answerId, true)}
                                                    disabled={a.isHelpful === true}
                                                    className={`flex items-center gap-1 text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-full border transition-all ${a.isHelpful === true
                                                        ? 'bg-emerald-500 text-white border-emerald-500'
                                                        : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 hover:text-emerald-600 hover:border-emerald-300'}`}
                                                >
                                                    <Star className={`w-3 h-3 ${a.isHelpful === true ? 'fill-white' : ''}`} /> {t.helpful}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </>
                    ) : view === 'ask' ? (
                        <div className="space-y-3">
                            <div>
                                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1.5">{t.titleLabel}</label>
                                <input
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    maxLength={300}
                                    placeholder={t.titlePh}
                                    className="w-full px-4 py-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-800 dark:text-slate-200 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-indigo-500/20"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1.5">Age *</label>
                                    <input
                                        type="number"
                                        value={age}
                                        onChange={(e) => setAge(e.target.value)}
                                        min={0}
                                        max={120}
                                        placeholder="Your age"
                                        className="w-full px-4 py-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-800 dark:text-slate-200 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-indigo-500/20"
                                    />
                                </div>
                                <div>
                                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1.5">Last Disease</label>
                                    <input
                                        value={lastDisease}
                                        onChange={(e) => setLastDisease(e.target.value)}
                                        maxLength={500}
                                        placeholder="e.g. Diabetes, Asthma"
                                        className="w-full px-4 py-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-800 dark:text-slate-200 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-indigo-500/20"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1.5">{t.bodyLabel}</label>
                                <textarea
                                    value={body}
                                    onChange={(e) => setBody(e.target.value)}
                                    rows={7}
                                    maxLength={5000}
                                    placeholder={t.bodyPh}
                                    className="w-full px-4 py-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-800 dark:text-slate-200 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-indigo-500/20 resize-none"
                                />
                            </div>
                            <div>
                                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1.5">{t.categoryLabel}</label>
                                <input
                                    value={category}
                                    onChange={(e) => setCategory(e.target.value)}
                                    maxLength={100}
                                    placeholder={t.categoryPh}
                                    className="w-full px-4 py-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-800 dark:text-slate-200 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-indigo-500/20"
                                />
                            </div>
                            {body.trim() && (
                                <div className={`flex items-start gap-2 text-[11px] ${/chest pain|stroke|seizure|not breathing|unconscious|severe bleeding/i.test(`${title} ${body}`)
                                    ? 'text-red-500 font-bold'
                                    : 'text-slate-400'}`}>
                                    <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                                    <p>{/chest pain|stroke|seizure|not breathing|unconscious|severe bleeding/i.test(`${title} ${body}`) ? t.urgentHint : 'This question will be shared with all verified doctors.'}</p>
                                </div>
                            )}
                            <button
                                type="button"
                                onClick={submitQuestion}
                                disabled={posting}
                                className="w-full flex items-center justify-center gap-2 px-5 py-3.5 bg-indigo-500 hover:bg-indigo-600 text-white rounded-2xl text-[11px] font-black uppercase tracking-widest shadow-lg shadow-indigo-500/25 active:scale-95 transition-all disabled:opacity-60"
                            >
                                {posting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                                {posting ? t.posting : t.post}
                            </button>
                        </div>
                    ) : (
                        <>
                            <button
                                type="button"
                                onClick={() => setView('ask')}
                                className="w-full flex items-center justify-center gap-2 p-4 rounded-2xl bg-indigo-500 hover:bg-indigo-600 text-white text-[11px] font-black uppercase tracking-widest shadow-lg shadow-indigo-500/25 active:scale-[0.98] transition-all"
                            >
                                <Plus className="w-4 h-4" /> {t.askNew}
                            </button>

                            {loadingList ? (
                                <div className="flex justify-center py-14"><Loader2 className="w-6 h-6 animate-spin text-indigo-500" /></div>
                            ) : myQuestions.length === 0 ? (
                                <div className="text-center py-14 space-y-2">
                                    <HelpCircle className="w-10 h-10 text-slate-300 mx-auto" />
                                    <p className="text-sm font-bold text-slate-500">{t.noQuestions}</p>
                                    <p className="text-xs text-slate-400">{t.noQuestionsHint}</p>
                                </div>
                            ) : (
                                myQuestions.map((q) => (
                                    <button
                                        key={q.questionId}
                                        type="button"
                                        onClick={() => openDetail(q.questionId)}
                                        className="w-full text-left p-4 rounded-2xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-500/40 hover:shadow-md transition-all"
                                    >
                                        <div className="flex items-center justify-between gap-2 mb-1.5">
                                            <span className={`text-[9px] font-black uppercase tracking-widest flex items-center gap-1 ${q.isUrgent ? 'text-red-500' : 'text-indigo-500'}`}>
                                                {q.isUrgent ? <><AlertTriangle className="w-3 h-3" /> {t.urgentFlag}</> : (q.category || 'Question')}
                                            </span>
                                            <span className="text-[10px] text-slate-400 shrink-0">
                                                {q.createdAt ? new Date(q.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' }) : ''}
                                            </span>
                                        </div>
                                        <p className="text-sm font-black text-slate-800 dark:text-white leading-snug line-clamp-2">{q.title}</p>
                                        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-1 leading-relaxed">{q.body}</p>
                                        <div className="flex items-center justify-between mt-2.5">
                                            <span className={`text-[10px] font-bold text-slate-400 flex items-center gap-1 ${q.status === 'resolved' ? '' : 'text-indigo-500'}`}>
                                                <MessageSquare className="w-3 h-3" /> {q.answerCount || 0} {t.answers}
                                            </span>
                                            {q.unreadAnswerCount > 0 && (
                                                <span className="shrink-0 flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 text-[9px] font-black uppercase tracking-widest">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> {q.unreadAnswerCount} {t.newAnswerBadge}
                                                </span>
                                            )}
                                        </div>
                                    </button>
                                ))
                            )}
                        </>
                    )}
                </div>

                {/* Footer */}
                <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800 flex items-start gap-2 text-[10px] text-slate-400" dir={isRTL ? 'rtl' : 'ltr'}>
                    <Clock className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                    <p>{t.privacyNote}</p>
                </div>
            </div>
        </div>
    );
};

export default PatientQuestionBoard;