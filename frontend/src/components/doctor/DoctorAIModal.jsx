import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Send, Sparkles, Bot, User, Loader2, BookOpen, Stethoscope, ExternalLink, Building2 } from 'lucide-react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { getErrorMessage, TOAST } from '../../utils/toastMessages';
import { useTranslation } from '../../contexts/TranslationContext';

const copy = {
  en: {
    title: 'Doctor AI',
    practice: 'My Practice',
    learn: 'Learning',
    practiceHint: 'Patients, slots, clinics & what needs action',
    learnHint: 'Study topics with PubMed & web sources',
    welcomePractice:
      'I know your DocLink practice — profile, clinics, timings, remaining slots, appointments, and patients. Ask anything about your clinic. Off-topic or admin questions will be declined. For medical study, use Learning mode.',
    welcomeLearn:
      'I am your Learning AI. Ask a medical topic to study — I will summarize and attach trusted source links when available. Off-topic or admin questions will be declined. For your clinic data, use Practice mode.',
    placeholderPractice: 'e.g. How many slots left today? How do I update timings?',
    placeholderLearn: 'Ask a medical topic to study…',
    powered: 'DocLink Doctor AI · For clinical support & learning',
    sources: 'Sources',
    send: 'Send',
    online: 'Online',
    thinking: 'Thinking…',
    fabLabel: 'Doctor AI',
    openClinics: 'Open Clinics & Timings'
  },
  ur: {
    title: 'ڈاکٹر اے آئی',
    practice: 'میری پریکٹس',
    learn: 'سیکھیں',
    practiceHint: 'مریض، سلاٹس، کلینک اور باقی کام',
    learnHint: 'PubMed اور ویب ذرائع سے سیکھیں',
    welcomePractice:
      'میں آپ کی ڈاک لنک پریکٹس جانتا ہوں — پروفائل، کلینکس، ٹائمنگز، باقی سلاٹس، اپائنٹمنٹس۔ کلینک سے متعلق کچھ بھی پوچھیں۔ غیر متعلق یا ایڈمن سوالات مسترد ہوں گے۔ طبی مطالعہ کے لیے لرننگ موڈ استعمال کریں۔',
    welcomeLearn:
      'میں آپ کا لرننگ اے آئی ہوں۔ کوئی طبی موضوع پوچھیں — خلاصہ اور ذرائع کے لنکس دوں گا۔',
    placeholderPractice: 'مثلاً آج کتنے سلاٹس باقی؟ ٹائمنگ کیسے بدلیں؟',
    placeholderLearn: 'کوئی طبی موضوع پوچھیں…',
    powered: 'ڈاک لنک ڈاکٹر اے آئی',
    sources: 'ذرائع',
    send: 'بھیجیں',
    online: 'آن لائن',
    thinking: 'سوچ رہا ہے…',
    fabLabel: 'ڈاکٹر اے آئی',
    openClinics: 'کلینکس اور ٹائمنگز کھولیں'
  },
  sd: {
    title: 'ڊاڪٽر اي آئي',
    practice: 'منهنجي پريڪٽس',
    learn: 'سکيو',
    practiceHint: 'مريض، سلاٽس، ڪلينڪ ۽ باقي ڪم',
    learnHint: 'PubMed ۽ ويب ذريعن سان سکو',
    welcomePractice:
      'مان اوهان جي ڊاڪ لنڪ پريڪٽس ڄاڻان ٿو — پروفائل، ڪلينڪس، ٽائمنگ، باقي سلاٽس، اپائنٽمينٽس. ڪلينڪ بابت ڪجهه به پڇو. غير لاڳاپيل يا ايڊمن سوال رد ٿيندا. طبي مطالعي لاءِ لرننگ موڊ استعمال ڪريو.',
    welcomeLearn:
      'مان اوهان جو لرننگ اي آئي آهيان. ڪو طبي موضوع پڇو — خلاصو ۽ ذريعن جا لنڪ ڏيندس.',
    placeholderPractice: 'مثال: اڄ ڪيترا سلاٽس باقي؟ ٽائمنگ ڪيئن بدلائي؟',
    placeholderLearn: 'ڪو طبي موضوع پڇو…',
    powered: 'ڊاڪ لنڪ ڊاڪٽر اي آئي',
    sources: 'ذريعا',
    send: 'موڪليو',
    online: 'آن لائن',
    thinking: 'سوچي رهيو آهي…',
    fabLabel: 'ڊاڪٽر اي آئي',
    openClinics: 'ڪلينڪس ۽ ٽائمنگ کوليو'
  }
};

const DoctorAIModal = () => {
  const navigate = useNavigate();
  const { language: lang } = useTranslation();
  const activeLang = lang === 'ur' || lang === 'sd' ? lang : 'en';
  const t = copy[activeLang];
  const isRTL = activeLang === 'ur' || activeLang === 'sd';

  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState('practice');
  const [message, setMessage] = useState('');
  const [chatHistory, setChatHistory] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [integrations, setIntegrations] = useState(null);
  const scrollRef = useRef(null);
  const inputRef = useRef(null);

  const welcomeFor = (m) => (m === 'learn' ? t.welcomeLearn : t.welcomePractice);

  useEffect(() => {
    const open = () => setIsOpen(true);
    window.addEventListener('openDoctorAI', open);
    return () => window.removeEventListener('openDoctorAI', open);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setChatHistory([{ role: 'model', parts: [{ text: welcomeFor(mode) }], sources: [] }]);
    api('/api/doctor/ai/status')
      .then((res) => {
        if (res?.success) setIntegrations(res.data);
      })
      .catch(() => {});
    const tmr = setTimeout(() => inputRef.current?.focus(), 200);
    return () => clearTimeout(tmr);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    setChatHistory([{ role: 'model', parts: [{ text: welcomeFor(mode) }], sources: [] }]);
    setMessage('');
  }, [mode, activeLang]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [chatHistory, isLoading]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isOpen]);

  const handleSend = async (e) => {
    e?.preventDefault?.();
    if (!message.trim() || isLoading) return;

    const userMsg = message.trim();
    setMessage('');
    setChatHistory((prev) => [...prev, { role: 'user', parts: [{ text: userMsg }] }]);
    setIsLoading(true);

    try {
      const data = await api('/api/doctor/ai/assistant', {
        method: 'POST',
        body: {
          mode,
          message: userMsg,
          history: chatHistory,
          preferredLanguage: activeLang
        }
      });

      if (data.success) {
        setChatHistory((prev) => [
          ...prev,
          {
            role: 'model',
            parts: [{ text: data.reply }],
            sources: data.sources || [],
            snapshot: data.snapshot
          }
        ]);
        if (data.integrations) {
          setIntegrations((prev) => ({
            ...(prev || {}),
            learning: data.integrations
          }));
        }
      } else {
        toast.error(getErrorMessage(data, TOAST.aiUnavailable));
      }
    } catch (error) {
      toast.error(getErrorMessage(error, TOAST.aiUnavailable));
    } finally {
      setIsLoading(false);
    }
  };

  const quickPrompts =
    mode === 'practice'
      ? [
          activeLang === 'ur' ? 'آج کتنے سلاٹس باقی ہیں؟' : 'How many slots left today?',
          activeLang === 'ur' ? 'پینڈنگ اپائنٹمنٹس بتائیں' : 'Show pending appointments',
          activeLang === 'ur' ? 'ٹائمنگ کیسے اپڈیٹ کروں؟' : 'How do I update my timings?'
        ]
      : [
          activeLang === 'ur' ? 'ذیابیطس کی تازہ گائیڈ لائنز' : 'Diabetes management key points',
          activeLang === 'ur' ? 'ہائی بلڈ پریشر علاج خلاصہ' : 'Hypertension treatment summary',
          'Antibiotic stewardship basics'
        ];

  const goToClinics = () => {
    setIsOpen(false);
    navigate('/doctor/clinics');
  };

  return (
    <>
      {/* Larger FAB — stacked above Voice Guide */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="fixed z-[100000] bottom-[6.5rem] right-3 sm:bottom-28 sm:right-5 flex items-center gap-3 pl-3.5 pr-5 py-3 sm:pl-4 sm:pr-6 sm:py-3.5 rounded-2xl sm:rounded-[1.25rem] bg-gradient-to-r from-[#0f172a] via-[#132337] to-[#1e293b] text-white shadow-[0_12px_40px_rgba(15,23,42,0.35)] border border-white/15 hover:scale-[1.03] active:scale-[0.98] transition-all"
          aria-label={t.title}
          title={t.title}
        >
          <span className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-gradient-to-tr from-[#38b6ff] to-[#7ed957] flex items-center justify-center shadow-lg shadow-[#38b6ff]/25 shrink-0">
            <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
          </span>
          <span className="flex flex-col items-start leading-tight text-left">
            <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-[0.18em] text-[#7ed957]">
              DocLink
            </span>
            <span className="text-sm sm:text-base font-black tracking-tight">{t.fabLabel}</span>
          </span>
        </button>
      )}

      {!isOpen ? null : (
        <div className="fixed inset-0 z-[100001] flex items-end sm:items-center justify-center p-0 sm:p-4 md:p-6 lg:p-8">
          <div
            className="absolute inset-0 bg-slate-950/55 backdrop-blur-md"
            onClick={() => setIsOpen(false)}
            aria-hidden="true"
          />

          <div
            role="dialog"
            aria-modal="true"
            aria-label={t.title}
            className="relative w-full h-[100dvh] sm:h-auto sm:max-h-[min(880px,92vh)] sm:w-full sm:max-w-xl md:max-w-2xl lg:max-w-3xl bg-white dark:bg-slate-900 sm:rounded-[1.75rem] md:rounded-[2rem] shadow-[0_25px_80px_rgba(0,0,0,0.35)] border-0 sm:border border-slate-200/80 dark:border-slate-700 overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-300"
            dir={isRTL ? 'rtl' : 'ltr'}
          >
            {/* Header */}
            <div className="relative px-4 sm:px-6 py-4 sm:py-5 bg-gradient-to-br from-[#0b1220] via-[#0f172a] to-[#16324f] text-white shrink-0 overflow-hidden">
              <div className="absolute -top-10 -right-10 w-40 h-40 bg-[#38b6ff]/20 blur-3xl rounded-full pointer-events-none" />
              <div className="absolute -bottom-12 left-10 w-36 h-36 bg-[#7ed957]/15 blur-3xl rounded-full pointer-events-none" />

              <div className={`relative z-10 flex items-center justify-between gap-3 ${isRTL ? 'flex-row-reverse' : ''}`}>
                <div className={`flex items-center gap-3 sm:gap-4 min-w-0 ${isRTL ? 'flex-row-reverse' : ''}`}>
                  <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-tr from-[#38b6ff] to-[#7ed957] flex items-center justify-center border border-white/25 shadow-xl shrink-0">
                    <Sparkles className="w-6 h-6 sm:w-7 sm:h-7 text-white" />
                  </div>
                  <div className={`min-w-0 ${isRTL ? 'text-right' : 'text-left'}`}>
                    <h3 className="text-base sm:text-xl font-black tracking-tight truncate">{t.title}</h3>
                    <div className={`flex items-center gap-2 mt-0.5 ${isRTL ? 'flex-row-reverse justify-end' : ''}`}>
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_10px_rgba(52,211,153,0.9)]" />
                      <p className="text-[11px] sm:text-xs text-slate-300 font-semibold truncate">
                        {mode === 'practice' ? t.practiceHint : t.learnHint}
                      </p>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="p-2.5 sm:p-3 hover:bg-white/10 rounded-xl text-slate-300 hover:text-white transition-all shrink-0"
                  aria-label="Close"
                >
                  <X className="w-5 h-5 sm:w-6 sm:h-6" />
                </button>
              </div>

              {/* Mode switch */}
              <div className="relative z-10 mt-4 grid grid-cols-2 gap-2 p-1 rounded-2xl bg-white/5 border border-white/10">
                <button
                  type="button"
                  onClick={() => setMode('practice')}
                  className={`flex items-center justify-center gap-2 py-2.5 sm:py-3 rounded-xl text-xs sm:text-sm font-black transition-all ${
                    mode === 'practice'
                      ? 'bg-[#38b6ff] text-white shadow-lg shadow-[#38b6ff]/30'
                      : 'text-slate-300 hover:bg-white/5'
                  }`}
                >
                  <Stethoscope className="w-4 h-4 sm:w-5 sm:h-5" />
                  {t.practice}
                </button>
                <button
                  type="button"
                  onClick={() => setMode('learn')}
                  className={`flex items-center justify-center gap-2 py-2.5 sm:py-3 rounded-xl text-xs sm:text-sm font-black transition-all ${
                    mode === 'learn'
                      ? 'bg-[#7ed957] text-slate-900 shadow-lg shadow-[#7ed957]/25'
                      : 'text-slate-300 hover:bg-white/5'
                  }`}
                >
                  <BookOpen className="w-4 h-4 sm:w-5 sm:h-5" />
                  {t.learn}
                </button>
              </div>
            </div>

            {mode === 'learn' && integrations?.learning && (
              <div className="px-4 sm:px-6 py-2.5 text-[10px] sm:text-[11px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800 flex gap-3 sm:gap-4 flex-wrap bg-slate-50/80 dark:bg-slate-800/40">
                <span className={integrations.learning.openai ? 'text-emerald-600' : 'text-slate-400'}>
                  OpenAI {integrations.learning.openai ? '· ON' : '· OFF'}
                </span>
                <span className={integrations.learning.tavily ? 'text-emerald-600' : 'text-slate-400'}>
                  Tavily {integrations.learning.tavily ? '· ON' : '· OFF'}
                </span>
                <span className={integrations.learning.pubmed ? 'text-emerald-600' : 'text-slate-400'}>
                  PubMed {integrations.learning.pubmed ? '· ON' : '· OFF'}
                </span>
              </div>
            )}

            {/* Messages */}
            <div
              ref={scrollRef}
              className="flex-1 overflow-y-auto overscroll-contain px-4 sm:px-6 py-4 sm:py-5 space-y-4 sm:space-y-5 bg-gradient-to-b from-slate-50 to-white dark:from-slate-950 dark:to-slate-900 min-h-0"
            >
              {chatHistory.map((chat, index) => (
                <div
                  key={index}
                  className={`flex ${chat.role === 'user' ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2 duration-300`}
                >
                  <div
                    className={`flex gap-2.5 sm:gap-3 max-w-[92%] sm:max-w-[85%] ${
                      chat.role === 'user' ? 'flex-row-reverse' : ''
                    }`}
                  >
                    <div
                      className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 shadow-sm ${
                        chat.role === 'user'
                          ? 'bg-[#38b6ff] text-white'
                          : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[#7ed957]'
                      }`}
                    >
                      {chat.role === 'user' ? <User className="w-4 h-4 sm:w-5 sm:h-5" /> : <Bot className="w-4 h-4 sm:w-5 sm:h-5" />}
                    </div>
                    <div
                      dir="auto"
                      className={`rounded-2xl px-3.5 sm:px-4 py-3 sm:py-3.5 text-[13px] sm:text-[15px] font-medium leading-relaxed whitespace-pre-wrap shadow-sm ${
                        chat.role === 'user'
                          ? 'bg-[#38b6ff] text-white rounded-tr-md'
                          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-100 dark:border-slate-700 rounded-tl-md'
                      }`}
                    >
                      {chat.parts?.[0]?.text}
                      {chat.sources?.length > 0 && (
                        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-700 space-y-2">
                          <p className="text-[10px] sm:text-[11px] font-black uppercase tracking-widest text-slate-400">
                            {t.sources}
                          </p>
                          {chat.sources.slice(0, 6).map((s, i) => (
                            <a
                              key={`${s.url}-${i}`}
                              href={s.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-start gap-2 text-xs sm:text-sm font-bold text-[#38b6ff] hover:underline"
                            >
                              <ExternalLink className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                              <span className="line-clamp-2">{s.title || s.url}</span>
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex items-center gap-2 text-slate-400 text-sm font-bold px-1">
                  <Loader2 className="w-4 h-4 animate-spin text-[#38b6ff]" />
                  {t.thinking}
                </div>
              )}
            </div>

            {/* Quick prompts + composer */}
            <div className="shrink-0 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              {mode === 'practice' && (
                <div className="px-4 sm:px-6 pt-3">
                  <button
                    type="button"
                    onClick={goToClinics}
                    className={`w-full flex items-center justify-center gap-2 py-2.5 sm:py-3 rounded-xl text-xs sm:text-sm font-black bg-[#7ed957]/15 text-[#3d8b1f] dark:text-[#7ed957] border border-[#7ed957]/30 hover:bg-[#7ed957]/25 transition-colors ${isRTL ? 'flex-row-reverse' : ''}`}
                  >
                    <Building2 className="w-4 h-4" />
                    {t.openClinics}
                  </button>
                </div>
              )}
              <div className="px-4 sm:px-6 pt-3 flex gap-2 overflow-x-auto no-scrollbar">
                {quickPrompts.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => {
                      setMessage(q);
                      inputRef.current?.focus();
                    }}
                    className="whitespace-nowrap px-3.5 py-2 rounded-full text-[11px] sm:text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-[#38b6ff] hover:text-[#38b6ff] transition-colors"
                  >
                    {q}
                  </button>
                ))}
              </div>

              <form onSubmit={handleSend} className="px-4 sm:px-6 pt-3 pb-2">
                <div className="flex items-end gap-2 sm:gap-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 p-2 sm:p-2.5 focus-within:ring-2 focus-within:ring-[#38b6ff]/25 focus-within:border-[#38b6ff]/40 transition-all">
                  <textarea
                    ref={inputRef}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    rows={2}
                    placeholder={mode === 'practice' ? t.placeholderPractice : t.placeholderLearn}
                    className="flex-1 resize-none bg-transparent px-2 py-2 text-sm sm:text-[15px] outline-none dark:text-white placeholder:text-slate-400 max-h-32"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSend(e);
                      }
                    }}
                  />
                  <button
                    type="submit"
                    disabled={isLoading || !message.trim()}
                    className="shrink-0 h-11 w-11 sm:h-12 sm:w-12 rounded-xl bg-[#38b6ff] text-white disabled:opacity-40 hover:bg-[#2aa3ef] transition-all flex items-center justify-center shadow-lg shadow-[#38b6ff]/25"
                    aria-label={t.send}
                  >
                    {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                  </button>
                </div>
                <p className="mt-2.5 text-[10px] sm:text-[11px] font-bold uppercase tracking-widest text-slate-400 text-center">
                  {t.powered}
                </p>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default DoctorAIModal;
