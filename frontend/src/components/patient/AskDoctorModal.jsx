import React, { useState, useRef } from 'react';
import {
  X,
  ChevronRight,
  ChevronLeft,
  Send,
  Upload,
  Shield,
  ShieldCheck,
  Clock,
  AlertCircle,
  Sparkles,
  CheckCircle2,
  Lock,
  FileImage,
  Trash2,
  Plus
} from 'lucide-react';
import api from '../../utils/api';
import toast from 'react-hot-toast';

const COMMON_SYMPTOMS = [
  'Headache',
  'Sensitivity to light',
  'Nausea',
  'Fever',
  'Cough',
  'Sore throat',
  'Chest tightness',
  'Abdominal pain',
  'Skin rash',
  'Fatigue',
  'Dizziness',
  'Joint pain',
  'Ear pain',
  'Back pain',
  'Shortness of breath',
  'Loss of appetite'
];

const AskDoctorModal = ({
  isOpen,
  onClose,
  onEmergencyDetected,
  onQuestionSubmitted
}) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [question, setQuestion] = useState('');
  const [selectedSymptoms, setSelectedSymptoms] = useState([]);
  const [customSymptom, setCustomSymptom] = useState('');
  const [medicalHistory, setMedicalHistory] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmittedSuccess, setIsSubmittedSuccess] = useState(false);
  const [submittedData, setSubmittedData] = useState(null);

  const fileInputRef = useRef(null);

  if (!isOpen) return null;

  // Toggle symptom chip
  const toggleSymptom = (symptom) => {
    if (selectedSymptoms.includes(symptom)) {
      setSelectedSymptoms(selectedSymptoms.filter((s) => s !== symptom));
    } else {
      setSelectedSymptoms([...selectedSymptoms, symptom]);
    }
  };

  // Add custom symptom
  const handleAddCustomSymptom = (e) => {
    e?.preventDefault();
    const trimmed = customSymptom.trim();
    if (trimmed && !selectedSymptoms.includes(trimmed)) {
      setSelectedSymptoms([...selectedSymptoms, trimmed]);
      setCustomSymptom('');
    }
  };

  // Handle image upload
  const handleImageUpload = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    if (attachments.length + files.length > 5) {
      toast.error('You can upload a maximum of 5 images.');
      return;
    }

    setUploadingImage(true);
    const newAttachments = [];

    let processedCount = 0;
    files.forEach((file) => {
      if (!file.type.startsWith('image/')) {
        toast.error(`${file.name} is not an image.`);
        processedCount++;
        if (processedCount === files.length) setUploadingImage(false);
        return;
      }

      const reader = new FileReader();
      reader.onload = (loadEvent) => {
        newAttachments.push({
          url: loadEvent.target.result,
          fileName: file.name,
          fileType: file.type,
          size: file.size
        });
        processedCount++;
        if (processedCount === files.length) {
          setAttachments((prev) => [...prev, ...newAttachments]);
          setUploadingImage(false);
          toast.success('Images attached successfully.');
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const removeAttachment = (index) => {
    setAttachments(attachments.filter((_, i) => i !== index));
  };

  // Step 1 Validation
  const canProceedStep1 = question.trim().length >= 10 && selectedSymptoms.length > 0;

  // Fast pre-flight check when advancing
  const handleNextStep = async () => {
    if (currentStep === 1) {
      if (question.trim().length < 10) {
        toast.error('Please describe your question in at least 10 characters.');
        return;
      }
      if (selectedSymptoms.length === 0) {
        toast.error('Please select at least one symptom.');
        return;
      }

      // Quick pre-flight safety check
      try {
        const safetyCheck = await api('/api/patient/questions/check-safety', {
          method: 'POST',
          data: {
            question,
            symptoms: selectedSymptoms,
            medicalHistory
          }
        });

        if (safetyCheck.isEmergency) {
          onClose();
          onEmergencyDetected?.(safetyCheck.guidance, safetyCheck.incidentId);
          return;
        }
      } catch (err) {
        // Continue if offline or network glitch; main submit will enforce safety
        console.warn('Preflight safety check note:', err);
      }

      setCurrentStep(2);
    } else if (currentStep === 2) {
      setCurrentStep(3);
    }
  };

  // Final Submission
  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const response = await api('/api/patient/questions', {
        method: 'POST',
        data: {
          question: question.trim(),
          symptoms: selectedSymptoms,
          medicalHistory: medicalHistory.trim(),
          attachments
        }
      });

      if (response.success) {
        setSubmittedData(response.data);
        setIsSubmittedSuccess(true);
        toast.success('Question sent successfully!');
        onQuestionSubmitted?.(response.data);
      }
    } catch (error) {
      // Check if backend intercepted as emergency
      if (error?.data?.isEmergency || error?.response?.data?.isEmergency) {
        const emergencyData = error.data?.emergency || error.response?.data?.emergency;
        const incidentId = error.data?.incidentId || error.response?.data?.incidentId;
        onClose();
        onEmergencyDetected?.(emergencyData, incidentId);
        return;
      }

      console.error('Submit question error:', error);
      toast.error(error.message || 'Failed to submit question. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleModalClose = () => {
    setCurrentStep(1);
    setQuestion('');
    setSelectedSymptoms([]);
    setMedicalHistory('');
    setAttachments([]);
    setIsSubmittedSuccess(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[100001] flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto animate-fade-in">
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Top Header */}
        <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#38b6ff] to-blue-600 text-white flex items-center justify-center shadow-md shadow-[#38b6ff]/20">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight">
                Ask a Doctor
              </h3>
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">
                Confidential • Verified Specialists
              </p>
            </div>
          </div>

          <button
            onClick={handleModalClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Progress Bar Header (Only when not in success view) */}
        {!isSubmittedSuccess && (
          <div className="px-6 py-3 bg-slate-100/60 dark:bg-slate-800/40 border-b border-slate-200/60 dark:border-slate-800">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-black uppercase tracking-wider text-[#38b6ff]">
                Step {currentStep} of 3
              </span>
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                {currentStep === 1 && 'Question & Symptoms'}
                {currentStep === 2 && 'Medical History & Attachments'}
                {currentStep === 3 && 'Review & Privacy'}
              </span>
            </div>
            <div className="h-2 w-full bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#38b6ff] to-[#7ed957] transition-all duration-300 rounded-full"
                style={{ width: `${(currentStep / 3) * 100}%` }}
              />
            </div>
          </div>
        )}

        {/* Main Content Area */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {/* SUCCESS SCREEN */}
          {isSubmittedSuccess ? (
            <div className="text-center py-8 px-4 space-y-5">
              <div className="w-16 h-16 rounded-3xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto shadow-inner border border-emerald-500/20 animate-bounce">
                <CheckCircle2 className="w-10 h-10" />
              </div>

              <div className="space-y-2">
                <h4 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                  Question Sent Successfully!
                </h4>
                <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
                  Your question has been assigned to an available specialist. A verified doctor will review your symptoms and respond within 24 hours.
                </p>
              </div>

              {/* Status Box */}
              <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 max-w-md mx-auto text-left space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-700">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Status
                  </span>
                  <span className="px-3 py-1 rounded-full bg-amber-500/10 text-amber-500 font-black text-[11px] uppercase tracking-wider border border-amber-500/20">
                    Pending
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-400">Response Window:</span>
                  <span className="font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#38b6ff]" /> Within 24 hours
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-400">Target Specialty:</span>
                  <span className="font-bold text-slate-700 dark:text-slate-200">
                    {submittedData?.targetSpecialization || 'General Physician'}
                  </span>
                </div>
              </div>

              <div className="pt-2">
                <button
                  onClick={handleModalClose}
                  className="px-8 py-3 rounded-2xl bg-[#38b6ff] hover:bg-[#2fa0e4] text-white font-black text-xs uppercase tracking-wider shadow-lg shadow-[#38b6ff]/30 transition-all active:scale-95"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* STEP 1: QUESTION & SYMPTOMS */}
              {currentStep === 1 && (
                <div className="space-y-5 animate-fade-in">
                  {/* Question input */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300">
                        Your Health Question <span className="text-red-500">*</span>
                      </label>
                      <span
                        className={`text-[11px] font-bold ${
                          question.trim().length >= 10
                            ? 'text-emerald-500'
                            : 'text-slate-400'
                        }`}
                      >
                        {question.trim().length}/10 min chars
                      </span>
                    </div>
                    <textarea
                      value={question}
                      onChange={(e) => setQuestion(e.target.value)}
                      placeholder="e.g. I have persistent headache for 3 days and feel sensitive to bright lights..."
                      rows={4}
                      className="w-full p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#38b6ff]/40 resize-none transition-all placeholder:text-slate-400"
                    />
                  </div>

                  {/* Symptoms Selector */}
                  <div>
                    <label className="block text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-2">
                      Select Symptoms <span className="text-red-500">*</span> (At least one)
                    </label>
                    <div className="flex flex-wrap gap-2 max-h-44 overflow-y-auto p-1">
                      {COMMON_SYMPTOMS.map((symptom) => {
                        const isSelected = selectedSymptoms.includes(symptom);
                        return (
                          <button
                            key={symptom}
                            type="button"
                            onClick={() => toggleSymptom(symptom)}
                            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                              isSelected
                                ? 'bg-[#38b6ff] text-white shadow-md shadow-[#38b6ff]/30 scale-[1.02]'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                            }`}
                          >
                            {isSelected ? '✓ ' : ''}
                            {symptom}
                          </button>
                        );
                      })}
                    </div>

                    {/* Custom Symptom Adder */}
                    <div className="mt-3 flex gap-2">
                      <input
                        type="text"
                        value={customSymptom}
                        onChange={(e) => setCustomSymptom(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleAddCustomSymptom(e)}
                        placeholder="Add other symptom..."
                        className="flex-1 px-4 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#38b6ff]/40"
                      />
                      <button
                        type="button"
                        onClick={handleAddCustomSymptom}
                        className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1 transition-all"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add
                      </button>
                    </div>
                  </div>

                  {/* Emergency notice badge */}
                  <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-start gap-3 text-amber-600 dark:text-amber-400 text-xs">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <p className="leading-tight">
                      <strong>Life-Threatening Emergency?</strong> If you have severe chest pain, shortness of breath, or bleeding, please call <strong>1122</strong> immediately instead of submitting an online question.
                    </p>
                  </div>
                </div>
              )}

              {/* STEP 2: MEDICAL HISTORY & ATTACHMENTS */}
              {currentStep === 2 && (
                <div className="space-y-5 animate-fade-in">
                  {/* Medical History */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                        Medical History <span className="text-slate-400 text-[10px] font-medium">(Optional)</span>
                      </label>
                      <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                        <Lock className="w-3 h-3" /> End-to-End Encrypted
                      </span>
                    </div>
                    <textarea
                      value={medicalHistory}
                      onChange={(e) => setMedicalHistory(e.target.value)}
                      placeholder="e.g. I have hypertension, take lisinopril 10mg daily, allergic to penicillin..."
                      rows={3}
                      className="w-full p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#38b6ff]/40 resize-none transition-all placeholder:text-slate-400"
                    />
                  </div>

                  {/* Attachments */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300">
                        Upload Images / Reports <span className="text-slate-400 text-[10px] font-medium">(Optional, max 5)</span>
                      </label>
                      <span className="text-[10px] font-bold text-slate-400">
                        {attachments.length}/5 files
                      </span>
                    </div>

                    <div
                      onClick={() => fileInputRef.current?.click()}
                      className="border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-[#38b6ff] dark:hover:border-[#38b6ff] rounded-2xl p-6 text-center cursor-pointer transition-colors bg-slate-50/50 dark:bg-slate-800/30 group"
                    >
                      <input
                        ref={fileInputRef}
                        type="file"
                        multiple
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                      <Upload className="w-8 h-8 text-slate-400 group-hover:text-[#38b6ff] mx-auto mb-2 transition-colors" />
                      <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        {uploadingImage ? 'Attaching images...' : 'Click to attach photos, reports, or prescription bottles'}
                      </p>
                      <p className="text-[10px] text-slate-400 mt-1">
                        Encrypted storage • Auto-deleted after 1 year
                      </p>
                    </div>

                    {/* Thumbnail previews */}
                    {attachments.length > 0 && (
                      <div className="mt-3 grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                        {attachments.map((file, idx) => (
                          <div
                            key={idx}
                            className="relative group rounded-xl overflow-hidden aspect-square border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800"
                          >
                            <img
                              src={file.url}
                              alt={`attachment-${idx}`}
                              className="w-full h-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                removeAttachment(idx);
                              }}
                              className="absolute top-1 right-1 p-1 rounded-lg bg-red-600/90 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* STEP 3: REVIEW & PRIVACY GUARANTEE */}
              {currentStep === 3 && (
                <div className="space-y-5 animate-fade-in">
                  {/* Privacy Guarantee Card */}
                  <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-blue-900/20 to-teal-900/20 border border-blue-500/30 space-y-3">
                    <div className="flex items-center gap-2 text-[#38b6ff]">
                      <ShieldCheck className="w-5 h-5" />
                      <h4 className="text-xs font-black uppercase tracking-wider">
                        Doctor Privacy Guarantee
                      </h4>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="p-3 rounded-xl bg-white/50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                        <span className="block font-black text-emerald-600 dark:text-emerald-400 text-[10px] uppercase tracking-wider mb-1">
                          ✓ What Doctor Sees:
                        </span>
                        <p className="text-slate-700 dark:text-slate-300 font-medium">
                          Only Age, Gender, Selected Symptoms, Question, and Images.
                        </p>
                      </div>

                      <div className="p-3 rounded-xl bg-white/50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                        <span className="block font-black text-red-500 text-[10px] uppercase tracking-wider mb-1">
                          ✕ What Doctor NEVER Sees:
                        </span>
                        <p className="text-slate-700 dark:text-slate-300 font-medium">
                          Your Name, Email, Phone number, or Patient Profile ID.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Summary of Question */}
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3 text-xs">
                    <div>
                      <span className="font-bold text-slate-400 uppercase tracking-wider text-[10px]">
                        Question:
                      </span>
                      <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                        "{question}"
                      </p>
                    </div>

                    <div>
                      <span className="font-bold text-slate-400 uppercase tracking-wider text-[10px]">
                        Symptoms Selected:
                      </span>
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        {selectedSymptoms.map((s) => (
                          <span
                            key={s}
                            className="px-2 py-0.5 rounded-md bg-[#38b6ff]/10 text-[#38b6ff] font-bold text-[11px]"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>

                    {attachments.length > 0 && (
                      <div>
                        <span className="font-bold text-slate-400 uppercase tracking-wider text-[10px]">
                          Attachments:
                        </span>
                        <p className="font-medium text-slate-700 dark:text-slate-300 mt-0.5">
                          {attachments.length} image{attachments.length > 1 ? 's' : ''} attached
                        </p>
                      </div>
                    )}

                    <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between">
                      <span className="font-bold text-slate-400 text-[10px] uppercase tracking-wider">
                        Response Time:
                      </span>
                      <span className="font-bold text-[#38b6ff] flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" /> Doctor will respond within 24 hours
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Modal Action Footer (Only when not in success view) */}
        {!isSubmittedSuccess && (
          <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/50">
            {currentStep > 1 ? (
              <button
                type="button"
                onClick={() => setCurrentStep(currentStep - 1)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" /> Back
              </button>
            ) : (
              <button
                type="button"
                onClick={handleModalClose}
                className="px-4 py-2.5 rounded-xl text-slate-400 text-xs font-bold hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
              >
                Cancel
              </button>
            )}

            {currentStep < 3 ? (
              <button
                type="button"
                disabled={!canProceedStep1}
                onClick={handleNextStep}
                className="px-6 py-2.5 rounded-xl bg-[#38b6ff] hover:bg-[#2fa0e4] text-white text-xs font-black uppercase tracking-wider shadow-md shadow-[#38b6ff]/20 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5 transition-all active:scale-95"
              >
                Next <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleSubmit}
                className="px-7 py-2.5 rounded-xl bg-gradient-to-r from-[#38b6ff] to-blue-600 hover:from-[#2fa0e4] hover:to-blue-500 text-white text-xs font-black uppercase tracking-wider shadow-lg shadow-[#38b6ff]/30 disabled:opacity-50 flex items-center gap-2 transition-all active:scale-95"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Analyzing Safety...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    <span>Send Question</span>
                  </>
                )}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default AskDoctorModal;
