import React, { useState, useEffect } from 'react';
import {
  X,
  Clock,
  CheckCircle2,
  HelpCircle,
  Stethoscope,
  ChevronRight,
  MessageSquare,
  AlertCircle,
  FileImage
} from 'lucide-react';
import api from '../../utils/api';

const PatientQuestionsListModal = ({ isOpen, onClose, onAskNewQuestion }) => {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeQuestion, setActiveQuestion] = useState(null);

  useEffect(() => {
    if (isOpen) {
      fetchQuestions();
    }
  }, [isOpen]);

  const fetchQuestions = async () => {
    try {
      setLoading(true);
      const res = await api('/api/patient/questions');
      if (res.success) {
        setQuestions(res.data || []);
      }
    } catch (err) {
      console.error('Failed to fetch patient questions:', err);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100001] flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#38b6ff]/10 text-[#38b6ff] flex items-center justify-center">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight">
                My Health Questions
              </h3>
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">
                Direct Specialist Inquiries
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-3 text-slate-400">
              <div className="w-8 h-8 border-3 border-[#38b6ff]/20 border-t-[#38b6ff] rounded-full animate-spin" />
              <p className="text-xs font-bold">Loading your questions...</p>
            </div>
          ) : questions.length === 0 ? (
            <div className="text-center py-12 px-4 space-y-4">
              <div className="w-14 h-14 rounded-3xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
                <HelpCircle className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <h4 className="text-base font-bold text-slate-800 dark:text-slate-200">
                  No Questions Submitted Yet
                </h4>
                <p className="text-xs text-slate-400 max-w-sm mx-auto">
                  Have a health concern? Ask our verified doctors confidentially with your symptoms.
                </p>
              </div>
              <button
                onClick={() => {
                  onClose();
                  onAskNewQuestion?.();
                }}
                className="px-6 py-2.5 rounded-xl bg-[#38b6ff] hover:bg-[#2fa0e4] text-white font-black text-xs uppercase tracking-wider shadow-md shadow-[#38b6ff]/20 transition-all active:scale-95"
              >
                Ask a Doctor Now
              </button>
            </div>
          ) : (
            questions.map((q) => (
              <div
                key={q._id}
                className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 space-y-3 transition-all hover:border-[#38b6ff]/40"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      {new Date(q.createdAt).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </span>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                      "{q.question}"
                    </h4>
                  </div>

                  <span
                    className={`shrink-0 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${
                      q.status === 'answered'
                        ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                        : q.status === 'accepted'
                        ? 'bg-blue-500/10 text-blue-500 border-blue-500/20'
                        : 'bg-amber-500/10 text-amber-500 border-amber-500/20'
                    }`}
                  >
                    {q.status === 'answered'
                      ? 'Answered'
                      : q.status === 'accepted'
                      ? 'In Review'
                      : 'Pending'}
                  </span>
                </div>

                {/* Symptoms chips */}
                <div className="flex flex-wrap gap-1.5">
                  {(q.symptoms || []).map((sym) => (
                    <span
                      key={sym}
                      className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-[10px] font-bold border border-slate-200 dark:border-slate-600"
                    >
                      {sym}
                    </span>
                  ))}
                </div>

                {/* Attachments preview indicator */}
                {q.attachments?.length > 0 && (
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-medium">
                    <FileImage className="w-3.5 h-3.5" />
                    <span>{q.attachments.length} attachment(s)</span>
                  </div>
                )}

                {/* Doctor response section */}
                {q.status === 'answered' && q.doctorResponse?.answer ? (
                  <div className="mt-3 p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/40 space-y-2">
                    <div className="flex items-center gap-2">
                      <Stethoscope className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      <span className="text-xs font-black text-emerald-800 dark:text-emerald-300">
                        {q.doctorResponse.doctorName || 'Doctor Response'} (
                        {q.doctorResponse.doctorSpecialization || 'Specialist'})
                      </span>
                    </div>
                    <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed font-medium">
                      {q.doctorResponse.answer}
                    </p>
                    {q.doctorResponse.followUpAdvice && (
                      <div className="pt-1 text-[11px] text-emerald-700 dark:text-emerald-300/90">
                        <strong>Follow-up Advice:</strong> {q.doctorResponse.followUpAdvice}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center justify-between pt-2 text-xs text-slate-400 border-t border-slate-200/60 dark:border-slate-700">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#38b6ff]" /> Doctor response expected within 24h
                    </span>
                    <span className="text-[11px] font-bold text-slate-500">
                      Target: {q.targetSpecialization}
                    </span>
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/50">
          <button
            onClick={() => {
              onClose();
              onAskNewQuestion?.();
            }}
            className="px-5 py-2.5 rounded-xl bg-[#38b6ff] hover:bg-[#2fa0e4] text-white text-xs font-black uppercase tracking-wider shadow-md shadow-[#38b6ff]/20 transition-all active:scale-95 flex items-center gap-2"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Ask Another Question</span>
          </button>

          <button
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl text-slate-400 text-xs font-bold hover:text-slate-600 dark:hover:text-slate-200"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default PatientQuestionsListModal;
