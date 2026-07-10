import React, { useState, useEffect, useRef } from 'react';
import { X, Send, Sparkles, Bot, User, Loader2, BookOpen, Stethoscope, ExternalLink } from 'lucide-react';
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
      'I am your Practice AI. Ask about today’s patients, remaining slots, pending requests, clinics, or what still needs your attention.',
    welcomeLearn:
      'I am your Learning AI. Ask a medical topic to study — I will summarize and attach trusted source links when available.',
    placeholderPractice: 'e.g. How many slots left today?',
    placeholderLearn: 'e.g. Latest hypertension guidelines summary',
    powered: 'DocLink Doctor AI',
    sources: 'Sources',
    send: 'Send'
  },
  ur: {
    title: 'ڈاکٹر اے آئی',
    practice: 'میری پریکٹس',
    learn: 'سیکھیں',
    practiceHint: 'مریض، سلاٹس، کلینک اور باقی کام',
    learnHint: 'PubMed اور ویب ذرائع سے سیکھیں',
    welcomePractice:
      'میں آپ کا پریکٹس اے آئی ہوں۔ آج کے مریض، باقی سلاٹس، پینڈنگ درخواستیں، کلینکس، یا باقی کام پوچھیں۔',
    welcomeLearn:
      'میں آپ کا لرننگ اے آئی ہوں۔ کوئی طبی موضوع پوچھیں — خلاصہ اور ذرائع کے لنکس دوں گا۔',
    placeholderPractice: 'مثلاً آج کتنے سلاٹس باقی ہیں؟',
    placeholderLearn: 'مثلاً ہائی بلڈ پریشر گائیڈ لائنز',
    powered: 'ڈاک لنک ڈاکٹر اے آئی',
    sources: 'ذرائع',
    send: 'بھیجیں'
  },
  sd: {
    title: 'ڊاڪٽر اي آئي',
    practice: 'منهنجي پريڪٽس',
    learn: 'سکيو',
    practiceHint: 'مريض، سلاٽس، ڪلينڪ ۽ باقي ڪم',
    learnHint: 'PubMed ۽ ويب ذريعن سان سکو',
    welcomePractice:
      'مان اوهان جو پريڪٽس اي آئي آهيان. اڄ جا مريض، باقي سلاٽس، پينڊنگ درخواستون، ڪلينڪس، يا باقي ڪم پڇو.',
    welcomeLearn:
      'مان اوهان جو لرننگ اي آئي آهيان. ڪو طبي موضوع پڇو — خلاصو ۽ ذريعن جا لنڪ ڏيندس.',
    placeholderPractice: 'مثال: اڄ ڪيترا سلاٽس باقي آهن؟',
    placeholderLearn: 'مثال: هاءِ بلڊ پريشر گائيڊ لائنز',
    powered: 'ڊاڪ لنڪ ڊاڪٽر اي آئي',
    sources: 'ذريعا',
    send: 'موڪليو'
  }
};

const DoctorAIModal = () => {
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
          activeLang === 'ur' ? 'آج کے مریض کون ہیں؟' : "Who are today's patients?"
        ]
      : [
          activeLang === 'ur' ? 'ذیابیطس کی تازہ گائیڈ لائنز' : 'Diabetes management key points',
          activeLang === 'ur' ? 'ہائی بلڈ پریشر علاج خلاصہ' : 'Hypertension treatment summary',
          'Antibiotic stewardship basics'
        ];

  return (
    <>
      {/* Float above Voice Guide (right-bottom on doctor pages) so they don't overlap */}
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="fixed z-[100000] bottom-[5.75rem] right-4 sm:bottom-[6.25rem] sm:right-4 flex flex-col items-center gap-0.5 px-1.5 py-1.5 sm:px-2 sm:py-2 min-w-[3.25rem] rounded-xl bg-gradient-to-br from-[#0f172a] to-[#1e293b] text-white shadow-lg border border-white/10 hover:scale-[1.03] active:scale-95 transition-all"
        aria-label={t.title}
        title={t.title}
      >
        <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-gradient-to-tr from-[#38b6ff] to-[#7ed957] flex items-center justify-center">
          <Sparkles className="w-3 h-3 sm:w-[11px] sm:h-[11px]" />
        </span>
        <span className="text-[6px] font-black uppercase tracking-[0.12em] opacity-60 leading-none">AI</span>
        <span className="text-[7px] sm:text-[8px] font-black uppercase tracking-tight whitespace-nowrap leading-none">Doctor</span>
      </button>

      {!isOpen ? null : (
        <div className="fixed inset-0 z-[100001] pointer-events-none">
          <div
            className="absolute inset-0 bg-slate-900/20 backdrop-blur-[2px] pointer-events-auto"
            onClick={() => setIsOpen(false)}
          />

          <div
            className="absolute bottom-0 right-0 sm:bottom-6 sm:right-6 w-full sm:w-[440px] max-h-[100vh] sm:max-h-[740px] h-[100vh] sm:h-auto bg-white dark:bg-slate-900 sm:rounded-[2rem] shadow-[0_20px_60px_rgba(0,0,0,0.25)] border border-slate-100 dark:border-slate-800 overflow-hidden flex flex-col pointer-events-auto"
            dir={isRTL ? 'rtl' : 'ltr'}
          >
            <div className="px-5 py-4 bg-gradient-to-br from-[#0f172a] to-[#1e293b] text-white flex items-center justify-between shrink-0">
              <div className={`flex items-center gap-3 ${isRTL ? 'flex-row-reverse' : ''}`}>
                <div className="w-10 h-10 bg-gradient-to-tr from-[#38b6ff] to-[#7ed957] rounded-xl flex items-center justify-center border border-white/20">
                  <Sparkles size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-black uppercase tracking-wider">{t.title}</h3>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">
                    {mode === 'practice' ? t.practiceHint : t.learnHint}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-2 hover:bg-white/10 rounded-xl text-slate-400 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setMode('practice')}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all ${
                  mode === 'practice'
                    ? 'bg-[#38b6ff] text-white shadow-lg'
                    : 'bg-white dark:bg-slate-900 text-slate-500 border border-slate-200 dark:border-slate-700'
                }`}
              >
                <Stethoscope className="w-3.5 h-3.5" />
                {t.practice}
              </button>
              <button
                type="button"
                onClick={() => setMode('learn')}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all ${
                  mode === 'learn'
                    ? 'bg-[#7ed957] text-slate-900 shadow-lg'
                    : 'bg-white dark:bg-slate-900 text-slate-500 border border-slate-200 dark:border-slate-700'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                {t.learn}
              </button>
            </div>

            {mode === 'learn' && integrations?.learning && (
              <div className="px-4 py-2 text-[9px] font-bold uppercase tracking-widest text-slate-400 border-b border-slate-100 dark:border-slate-800 flex gap-3 flex-wrap">
                <span>OpenAI: {integrations.learning.openai ? 'ON' : 'OFF'}</span>
                <span>Tavily: {integrations.learning.tavily ? 'ON' : 'OFF'}</span>
                <span>PubMed: {integrations.learning.pubmed ? 'ON' : 'OFF'}</span>
              </div>
            )}

            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/40 dark:bg-slate-950/40">
              {chatHistory.map((chat, index) => (
                <div key={index} className={`flex ${chat.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`flex gap-2 max-w-[90%] ${chat.role === 'user' ? 'flex-row-reverse' : ''}`}>
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                        chat.role === 'user'
                          ? 'bg-[#38b6ff] text-white'
                          : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[#7ed957]'
                      }`}
                    >
                      {chat.role === 'user' ? <User size={14} /> : <Bot size={14} />}
                    </div>
                    <div
                      className={`rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                        chat.role === 'user'
                          ? 'bg-[#38b6ff] text-white rounded-tr-md'
                          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-100 dark:border-slate-700 rounded-tl-md'
                      }`}
                    >
                      {chat.parts?.[0]?.text}
                      {chat.sources?.length > 0 && (
                        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-700 space-y-1.5">
                          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{t.sources}</p>
                          {chat.sources.slice(0, 6).map((s, i) => (
                            <a
                              key={`${s.url}-${i}`}
                              href={s.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-start gap-1.5 text-[11px] font-bold text-[#38b6ff] hover:underline"
                            >
                              <ExternalLink className="w-3 h-3 mt-0.5 shrink-0" />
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
                <div className="flex items-center gap-2 text-slate-400 text-xs font-bold">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Thinking…
                </div>
              )}
            </div>

            <div className="px-4 pt-2 flex gap-2 overflow-x-auto shrink-0">
              {quickPrompts.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setMessage(q)}
                  className="whitespace-nowrap px-3 py-1.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-[#38b6ff]"
                >
                  {q}
                </button>
              ))}
            </div>

            <form onSubmit={handleSend} className="p-4 border-t border-slate-100 dark:border-slate-800 shrink-0">
              <div className="flex items-end gap-2">
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={2}
                  placeholder={mode === 'practice' ? t.placeholderPractice : t.placeholderLearn}
                  className="flex-1 resize-none rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#38b6ff]/30 dark:text-white"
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
                  className="p-3 rounded-2xl bg-[#38b6ff] text-white disabled:opacity-40 hover:bg-[#2aa3ef] transition-all"
                  aria-label={t.send}
                >
                  {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                </button>
              </div>
              <p className="mt-2 text-[9px] font-bold uppercase tracking-widest text-slate-400 text-center">{t.powered}</p>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

export default DoctorAIModal;
