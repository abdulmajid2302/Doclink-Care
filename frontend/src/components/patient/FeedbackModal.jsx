import React, { useState, useEffect } from 'react';
import { Star, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { useTranslation } from '../../contexts/TranslationContext';

const translations = {
    en: {
        howWasVisit: "How was your visit?",
        withDr: "with Dr.",
        shareExperience: "Share your experience",
        placeholder: "Tell us about your appointment...",
        submit: "Submit Feedback",
        selectRating: "Please select a rating",
        dr: "Dr."
    },
    ur: {
        howWasVisit: "آپ کا معائنہ کیسا رہا؟",
        withDr: "ڈاکٹر کے ساتھ",
        shareExperience: "اپنا تجربہ بیان کریں",
        placeholder: "اپنی اپوائنٹمنٹ کے بارے میں بتائیں...",
        submit: "فیڈ بیک جمع کرائیں",
        selectRating: "براہ کرم ریٹنگ منتخب کریں",
        dr: "ڈاکٹر"
    },
    sd: {
        howWasVisit: "توهان جو معائنو ڪيئن رهيو؟",
        withDr: "ڊاڪٽر سان گڏ",
        shareExperience: "پنهنجو تجربو ٻڌايو",
        placeholder: "پنهنجي اپائنٽمينٽ بابت ٻڌايو...",
        submit: "فيڊ بيڪ جمع ڪريو",
        selectRating: "مهرباني ڪري ريٽنگ چونڊيو",
        dr: "ڊاڪٽر"
    }
};

const FeedbackModal = ({ isOpen, onClose, onSubmit, doctorName }) => {
    const { language: lang } = useTranslation();
    const activeLang = (lang === 'ur' || lang === 'sd') ? lang : 'en';
    const t = translations[activeLang];
    const isRTL = activeLang === 'ur' || activeLang === 'sd';
    const isUrdu = activeLang === 'ur';
    const isLocal = isRTL;

    const [rating, setRating] = useState(0);
    const [comment, setComment] = useState('');
    const [hoveredRating, setHoveredRating] = useState(0);

    useEffect(() => {
        if (!isOpen) {
            setRating(0);
            setComment('');
            setHoveredRating(0);
        }
    }, [isOpen]);

    if (!isOpen) return null;

    const handleSubmit = (e) => {
        e.preventDefault();
        if (rating === 0) {
            toast.error(t.selectRating);
            return;
        }
        onSubmit({ rating, comment });
    };

    return (
        <div className={`fixed inset-0 bg-slate-900/20 backdrop-blur-sm z-[9999] flex items-center justify-center p-4 ${isLocal ? 'local-font' : ''}`} dir={isRTL ? 'rtl' : 'ltr'} onClick={onClose}>
            <style dangerouslySetInnerHTML={{ __html: `.local-font { font-family: 'Jameel Noori Nastaleeq', 'Noto Nastaliq Urdu', 'Noto Sans Sindhi', Tahoma, sans-serif; }` }} />
            <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] shadow-2xl max-w-md w-full overflow-hidden animate-in zoom-in duration-300 border border-transparent dark:border-slate-800" onClick={(e) => e.stopPropagation()}>
                <div className="bg-gradient-to-br from-[#38b6ff] to-[#0084ff] p-8 text-white text-center relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16"></div>
                    <button
                        onClick={onClose}
                        className={`absolute top-4 ${isRTL ? 'left-4' : 'right-4'} text-white hover:bg-white/20 rounded-full p-2 transition-colors z-10`}
                    >
                        <X className="w-5 h-5" />
                    </button>
                    <h2 className="text-2xl font-black mb-1 uppercase tracking-tight">{t.howWasVisit}</h2>
                    <p className="text-blue-50 font-bold text-sm">
                        {isLocal ? `${doctorName.replace(/^(Dr\.|Dr)\s*/i, '').trim()} ${t.dr}` : `${t.dr} ${doctorName.replace(/^(Dr\.|Dr)\s*/i, '').trim()}`}
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="p-8">
                    <div className={`flex justify-center space-x-2 ${isRTL ? 'space-x-reverse' : ''} mb-8`}>
                        {[1, 2, 3, 4, 5].map((star) => (
                            <button
                                key={star}
                                type="button"
                                className="focus:outline-none transition-transform hover:scale-110 active:scale-95 px-1"
                                onMouseEnter={() => setHoveredRating(star)}
                                onMouseLeave={() => setHoveredRating(0)}
                                onClick={() => setRating(star)}
                            >
                                <Star
                                    className={`w-10 h-10 ${star <= (hoveredRating || rating)
                                        ? 'fill-[#7ed957] text-[#7ed957]'
                                        : 'text-gray-200'
                                        }`}
                                />
                            </button>
                        ))}
                    </div>

                    <div className="mb-6">
                        <label className={`block text-xs font-black text-gray-400 uppercase tracking-widest mb-3 ${isRTL ? 'text-right' : 'text-left'}`}>
                            {t.shareExperience}
                        </label>
                        <textarea
                            className={`w-full px-5 py-4 border-2 border-gray-50 dark:border-slate-800 rounded-2xl focus:ring-4 focus:ring-[#38b6ff]/10 focus:border-[#38b6ff] min-h-[120px] resize-none transition-all bg-gray-50/50 dark:bg-slate-800/50 dark:text-slate-200 font-medium placeholder:text-slate-400 ${isRTL ? 'text-right' : 'text-left'}`}
                            placeholder={t.placeholder}
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                        />
                    </div>

                    <button
                        type="submit"
                        className="w-full bg-[#0f172a] text-white font-black py-4 px-6 rounded-2xl hover:bg-[#1e293b] transition-all shadow-2xl shadow-slate-900/20 transform active:scale-95 duration-200 uppercase tracking-widest text-[10px]"
                    >
                        {t.submit}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default FeedbackModal;

