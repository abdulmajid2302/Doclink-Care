import { useState } from 'react';
import { Building2 } from 'lucide-react';
import { useTranslation } from '../../contexts/TranslationContext';

const translations = {
  en: {
    title: "Clinic Setup",
    subtitle: "Define your practice environment",
    question: "How many clinics do you practice at?",
    singleLabel: "Single Clinic",
    singleSubtitle: "Practicing at one dedicated location",
    multipleLabel: "Multiple Clinics",
    multipleSubtitle: "Practicing at multiple medical centers"
  },
  ur: {
    title: "کلینک سیٹ اپ",
    subtitle: "اپنی پریکٹس کے ماحول کی وضاحت کریں",
    question: "آپ کتنے کلینکس میں پریکٹس کرتے ہیں؟",
    singleLabel: "ایک کلینک",
    singleSubtitle: "ایک مخصوص جگہ پر پریکٹس کرنا",
    multipleLabel: "متعدد کلینکس",
    multipleSubtitle: "مختلف میڈیکل سینٹرز میں پریکٹس کرنا"
  },
  sd: {
    title: "ڪلينيڪ سيٽ اپ",
    subtitle: "پنهنجي پريڪٽس جي ماحول جي وضاحت ڪريو",
    question: "توهان ڪيتري ڪلينيڪن ۾ پريڪٽس ڪندا آهيو؟",
    singleLabel: "هڪ ڪلينيڪ",
    singleSubtitle: "هڪ مخصوص جڳهه تي پريڪٽس ڪرڻ",
    multipleLabel: "گهڻيون ڪلينيڪون",
    multipleSubtitle: "مختلف ميڊيڪل سينٽرن ۾ پريڪٽس ڪرڻ"
  }
};

const ClinicSelection = ({ onSelectionChange, validationErrors }) => {
  const { language } = useTranslation();
  const activeLang = translations[language] ? language : 'en';
  const t = translations[activeLang];

  const [clinicType, setClinicType] = useState('single');

  const handleTypeChange = (type) => {
    setClinicType(type);
    if (onSelectionChange) onSelectionChange(type);
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl p-4 sm:p-6 shadow border border-transparent dark:border-slate-800 mb-6 transition-colors duration-300">
      <div className="flex items-center mb-6 sm:mb-8 pb-4 border-b border-gray-50 dark:border-slate-800">
        <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-[#7ed957] flex items-center justify-center mr-3 sm:mr-4 shadow-lg shadow-green-500/10 text-white">
          <Building2 className="w-4 h-4 sm:w-5 sm:h-5" />
        </div>
        <div>
          <h2 className="text-lg sm:text-xl font-black text-[#0f172a] dark:text-slate-100 tracking-tight">{t.title}</h2>
          <p className="text-[9px] sm:text-[10px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest mt-0.5">{t.subtitle}</p>
        </div>
      </div>

      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-3">
          {t.question} <span className="text-red-500">*</span>
        </label>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Single Clinic Option */}
          <div
            onClick={() => handleTypeChange('single')}
            className={`cursor-pointer p-4 sm:p-8 rounded-2xl sm:rounded-3xl border-2 transition-all duration-500 ${clinicType === 'single'
              ? 'border-[#38b6ff] bg-[#38b6ff]/5 dark:bg-[#38b6ff]/10 shadow-xl shadow-blue-500/10'
              : 'border-gray-50 dark:border-slate-800 hover:border-[#38b6ff]/20 bg-gray-50/30 dark:bg-slate-800/50'
              }`}
          >
            <div className="flex items-center mb-2 sm:mb-3">
              <input
                type="radio"
                name="clinicType"
                value="single"
                checked={clinicType === 'single'}
                onChange={() => handleTypeChange('single')}
                className="w-4 h-4 sm:w-5 sm:h-5 text-[#38b6ff] focus:ring-[#38b6ff]"
              />
              <label className="ml-2 sm:ml-3 text-base sm:text-lg font-black text-[#0f172a] dark:text-slate-200 tracking-tight">
                {t.singleLabel}
              </label>
            </div>
            <p className="text-[10px] sm:text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-widest ml-6 sm:ml-8">
              {t.singleSubtitle}
            </p>
          </div>

          {/* Multiple Clinics Option */}
          <div
            onClick={() => handleTypeChange('multiple')}
            className={`cursor-pointer p-4 sm:p-8 rounded-2xl sm:rounded-3xl border-2 transition-all duration-500 ${clinicType === 'multiple'
              ? 'border-[#38b6ff] bg-[#38b6ff]/5 dark:bg-[#38b6ff]/10 shadow-xl shadow-blue-500/10'
              : 'border-gray-50 dark:border-slate-800 hover:border-[#38b6ff]/20 bg-gray-50/30 dark:bg-slate-800/50'
              }`}
          >
            <div className="flex items-center mb-2 sm:mb-3">
              <input
                type="radio"
                name="clinicType"
                value="multiple"
                checked={clinicType === 'multiple'}
                onChange={() => handleTypeChange('multiple')}
                className="w-4 h-4 sm:w-5 sm:h-5 text-[#38b6ff] focus:ring-[#38b6ff]"
              />
              <label className="ml-2 sm:ml-3 text-base sm:text-lg font-black text-[#0f172a] dark:text-slate-200 tracking-tight">
                {t.multipleLabel}
              </label>
            </div>
            <p className="text-[10px] sm:text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-widest ml-6 sm:ml-8">
              {t.multipleSubtitle}
            </p>
          </div>
        </div>
      </div>

      <input type="hidden" name="clinicType" value={clinicType} />

      {validationErrors?.clinicType && (
        <p className="mt-2 text-sm text-red-600">{validationErrors.clinicType}</p>
      )}
    </div>
  );
};

export default ClinicSelection;
