import React, { useState, useEffect } from 'react';
import {
  MessageSquare,
  Clock,
  CheckCircle2,
  AlertTriangle,
  FileImage,
  Send,
  User,
  Shield,
  Filter,
  Eye,
  PhoneCall
} from 'lucide-react';
import api from '../../utils/api';
import toast from 'react-hot-toast';

const DoctorQuestionsDesk = () => {
  const [questions, setQuestions] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // 'all', 'pending', 'accepted', 'answered'
  const [selectedQuestion, setSelectedQuestion] = useState(null);
  const [answeringQuestion, setAnsweringQuestion] = useState(null);
  const [answerText, setAnswerText] = useState('');
  const [followUpText, setFollowUpText] = useState('');
  const [isSubmittingAnswer, setIsSubmittingAnswer] = useState(false);
  const [viewingImage, setViewingImage] = useState(null);

  useEffect(() => {
    fetchQuestions();
    fetchAlerts();
  }, []);

  const fetchQuestions = async () => {
    try {
      setLoading(true);
      const res = await api('/api/doctor/questions');
      if (res.success) {
        setQuestions(res.data || []);
      }
    } catch (err) {
      console.error('Failed to fetch doctor questions:', err);
      toast.error('Could not load patient questions.');
    } finally {
      setLoading(false);
    }
  };

  const fetchAlerts = async () => {
    try {
      const res = await api('/api/doctor/questions/emergency-alerts');
      if (res.success) {
        setAlerts(res.data || []);
      }
    } catch (err) {
      console.warn('Failed to fetch emergency alerts:', err);
    }
  };

  const handleAcceptQuestion = async (qId) => {
    try {
      const res = await api(`/api/doctor/questions/${qId}/accept`, {
        method: 'PUT'
      });
      if (res.success) {
        toast.success('Question accepted! You can now write your medical response.');
        fetchQuestions();
      }
    } catch (err) {
      console.error('Accept question error:', err);
      toast.error(err.message || 'Failed to accept question.');
    }
  };

  const handleSendResponse = async () => {
    if (!answerText.trim() || answerText.trim().length < 10) {
      toast.error('Please write a clinical response of at least 10 characters.');
      return;
    }

    try {
      setIsSubmittingAnswer(true);
      const res = await api(`/api/doctor/questions/${answeringQuestion._id}/respond`, {
        method: 'PUT',
        data: {
          answer: answerText.trim(),
          followUpAdvice: followUpText.trim()
        }
      });

      if (res.success) {
        toast.success('Response sent to patient successfully.');
        setAnsweringQuestion(null);
        setAnswerText('');
        setFollowUpText('');
        fetchQuestions();
      }
    } catch (err) {
      console.error('Send response error:', err);
      toast.error(err.message || 'Failed to submit response.');
    } finally {
      setIsSubmittingAnswer(false);
    }
  };

  const filteredQuestions = questions.filter((q) => {
    if (filter === 'pending') return q.status === 'pending';
    if (filter === 'accepted') return q.status === 'accepted';
    if (filter === 'answered') return q.status === 'answered';
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Top Banner & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <MessageSquare className="w-6 h-6 text-[#38b6ff]" />
            Patient Health Questions Desk
          </h2>
          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">
            Anonymous Medical Q&A • 24h Response Commitment
          </p>
        </div>

        {/* Privacy Badge */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-[#38b6ff] text-xs font-bold shrink-0">
          <Shield className="w-4 h-4" />
          <span>Patient Identity Concealed</span>
        </div>
      </div>

      {/* Emergency Alerts Alert Banner (if any) */}
      {alerts.length > 0 && (
        <div className="p-4 sm:p-5 rounded-2xl bg-red-950/40 border-2 border-red-500/50 shadow-lg shadow-red-500/10 space-y-3 animate-fade-in">
          <div className="flex items-center gap-2.5 text-red-400">
            <AlertTriangle className="w-5 h-5 animate-pulse" />
            <h3 className="text-xs sm:text-sm font-black uppercase tracking-wider">
              Emergency Alerts ({alerts.length})
            </h3>
          </div>
          <div className="space-y-2">
            {alerts.slice(0, 3).map((al) => (
              <div
                key={al._id}
                className="p-3 rounded-xl bg-slate-900/80 border border-red-500/20 text-xs text-slate-300 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <span className="font-bold text-red-400 uppercase mr-2">
                    [{al.category.replace('_', ' ')}]
                  </span>
                  <span className="text-slate-200">"{al.messageSnippet}"</span>
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    Keywords detected: {(al.keywordsDetected || []).join(', ')} • Action: {al.patientActionTaken}
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-red-500/20 text-red-300 text-[10px] font-black uppercase tracking-wider shrink-0 self-start sm:self-auto">
                  Escalated to Hospital / 1122
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 w-fit">
        {[
          { key: 'all', label: 'All Questions' },
          { key: 'pending', label: 'Pending Acceptance' },
          { key: 'accepted', label: 'Accepted (In Progress)' },
          { key: 'answered', label: 'Answered' }
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              filter === tab.key
                ? 'bg-white dark:bg-slate-700 text-[#38b6ff] shadow-sm'
                : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Questions Grid */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-400">
          <div className="w-10 h-10 border-4 border-[#38b6ff]/20 border-t-[#38b6ff] rounded-full animate-spin" />
          <p className="text-xs font-bold">Loading questions...</p>
        </div>
      ) : filteredQuestions.length === 0 ? (
        <div className="py-16 text-center p-6 rounded-3xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800 space-y-3">
          <MessageSquare className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto" />
          <h4 className="text-base font-bold text-slate-800 dark:text-slate-200">
            No Questions in this Filter
          </h4>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            When patients ask health questions matching your specialization, they will appear here anonymously.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          {filteredQuestions.map((q) => (
            <div
              key={q._id}
              className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                {/* Demographics & Status row */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      Age: {q.age} • {q.gender?.toUpperCase()}
                    </span>
                  </div>

                  <span
                    className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${
                      q.status === 'answered'
                        ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                        : q.status === 'accepted'
                        ? 'bg-blue-500/10 text-blue-500 border-blue-500/20'
                        : 'bg-amber-500/10 text-amber-500 border-amber-500/20'
                    }`}
                  >
                    {q.status}
                  </span>
                </div>

                {/* Symptoms Tags */}
                <div className="flex flex-wrap gap-1.5">
                  {(q.symptoms || []).map((sym) => (
                    <span
                      key={sym}
                      className="px-2.5 py-1 rounded-lg bg-[#38b6ff]/10 text-[#38b6ff] text-xs font-bold"
                    >
                      {sym}
                    </span>
                  ))}
                </div>

                {/* Patient Question Text */}
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 text-xs sm:text-sm text-slate-800 dark:text-slate-200 font-semibold leading-relaxed">
                  "{q.question}"
                </div>

                {/* Attachments preview */}
                {q.attachments?.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                      <FileImage className="w-3 h-3" /> Attached Images ({q.attachments.length})
                    </span>
                    <div className="flex gap-2 overflow-x-auto py-1">
                      {q.attachments.map((att, idx) => (
                        <div
                          key={idx}
                          onClick={() => setViewingImage(att.url)}
                          className="w-16 h-16 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 shrink-0 cursor-pointer hover:opacity-80 transition-opacity"
                        >
                          <img
                            src={att.url}
                            alt="attachment"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Already Answered View */}
                {q.status === 'answered' && q.doctorResponse && (
                  <div className="p-3.5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/40 text-xs space-y-1.5">
                    <span className="font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Your Medical Advice:
                    </span>
                    <p className="text-slate-800 dark:text-slate-200 font-medium">
                      {q.doctorResponse.answer}
                    </p>
                    {q.doctorResponse.followUpAdvice && (
                      <p className="text-[11px] text-emerald-700 dark:text-emerald-300">
                        <strong>Follow-up:</strong> {q.doctorResponse.followUpAdvice}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {new Date(q.createdAt).toLocaleDateString()}
                </span>

                {q.status === 'pending' && (
                  <button
                    onClick={() => handleAcceptQuestion(q._id)}
                    className="px-4 py-2 rounded-xl bg-[#38b6ff] hover:bg-[#2fa0e4] text-white text-xs font-black uppercase tracking-wider shadow-md shadow-[#38b6ff]/20 transition-all active:scale-95"
                  >
                    Accept Question
                  </button>
                )}

                {q.status === 'accepted' && (
                  <button
                    onClick={() => {
                      setAnsweringQuestion(q);
                      setAnswerText('');
                      setFollowUpText('');
                    }}
                    className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white text-xs font-black uppercase tracking-wider shadow-md shadow-emerald-500/20 transition-all active:scale-95 flex items-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" /> Respond
                  </button>
                )}

                {q.status === 'answered' && (
                  <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Completed
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Answer Modal Dialog */}
      {answeringQuestion && (
        <div className="fixed inset-0 z-[100002] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
          <div className="relative w-full max-w-xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5">
            <div>
              <h3 className="text-lg font-black text-slate-900 dark:text-white">
                Respond to Health Question
              </h3>
              <p className="text-xs text-slate-400">
                Patient: Age {answeringQuestion.age}, {answeringQuestion.gender} • Symptoms:{' '}
                {answeringQuestion.symptoms?.join(', ')}
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200">
              "{answeringQuestion.question}"
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
                  Doctor's Clinical Assessment & Advice <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={answerText}
                  onChange={(e) => setAnswerText(e.target.value)}
                  placeholder="Provide clinical explanation, differential diagnosis possibilities, and initial home care advice..."
                  rows={5}
                  className="w-full p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#38b6ff]/40 resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
                  Follow-up Advice / When to see a doctor in clinic
                </label>
                <input
                  type="text"
                  value={followUpText}
                  onChange={(e) => setFollowUpText(e.target.value)}
                  placeholder="e.g. If headache persists beyond 48 hours or is accompanied by vomiting, visit clinic immediately."
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#38b6ff]/40"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setAnsweringQuestion(null)}
                className="px-4 py-2.5 rounded-xl text-slate-400 text-xs font-bold hover:text-slate-600 dark:hover:text-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmittingAnswer}
                onClick={handleSendResponse}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 text-white text-xs font-black uppercase tracking-wider shadow-md shadow-emerald-500/20 disabled:opacity-50 flex items-center gap-2"
              >
                {isSubmittingAnswer ? 'Sending...' : 'Send Response'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Image Preview Modal */}
      {viewingImage && (
        <div
          onClick={() => setViewingImage(null)}
          className="fixed inset-0 z-[100003] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md cursor-pointer animate-fade-in"
        >
          <img
            src={viewingImage}
            alt="attachment-full"
            className="max-w-full max-h-[85vh] rounded-2xl object-contain shadow-2xl"
          />
        </div>
      )}
    </div>
  );
};

export default DoctorQuestionsDesk;
