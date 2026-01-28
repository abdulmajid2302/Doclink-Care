import { useState } from 'react';
import { Building2, MapPin } from 'lucide-react';

const ClinicSelection = ({ onSelectionChange, validationErrors }) => {
  const [clinicType, setClinicType] = useState('single'); // 'single' or 'multiple'

  const handleTypeChange = (type) => {
    setClinicType(type);
    if (onSelectionChange) {
      onSelectionChange(type);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl p-6 shadow border border-transparent dark:border-slate-800 mb-6 transition-colors duration-300">
      <div className="flex items-center mb-8 pb-4 border-b border-gray-50 dark:border-slate-800">
        <div className="w-10 h-10 rounded-2xl bg-[#7ed957] flex items-center justify-center mr-4 shadow-lg shadow-green-500/10">
          <Building2 className="w-5 h-5 text-white" />
        </div>
        <div>
          <h2 className="text-xl font-black text-[#0f172a] dark:text-slate-100 tracking-tight">Clinic Setup</h2>
          <p className="text-[10px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest mt-0.5">Define your practice environment</p>
        </div>
      </div>

      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-3">
          How many clinics do you practice at? <span className="text-red-500">*</span>
        </label>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Single Clinic Option */}
          <div
            onClick={() => handleTypeChange('single')}
            className={`cursor-pointer p-8 rounded-3xl border-2 transition-all duration-500 ${clinicType === 'single'
              ? 'border-[#38b6ff] bg-[#38b6ff]/5 dark:bg-[#38b6ff]/10 shadow-xl shadow-blue-500/10'
              : 'border-gray-50 dark:border-slate-800 hover:border-[#38b6ff]/20 bg-gray-50/30 dark:bg-slate-800/50'
              }`}
          >
            <div className="flex items-center mb-3">
              <input
                type="radio"
                name="clinicType"
                value="single"
                checked={clinicType === 'single'}
                onChange={() => handleTypeChange('single')}
                className="w-5 h-5 text-[#38b6ff] focus:ring-[#38b6ff]"
              />
              <label className="ml-3 text-lg font-black text-[#0f172a] dark:text-slate-200 tracking-tight">
                Single Clinic
              </label>
            </div>
            <p className="text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-widest ml-8">
              Practicing at one dedicated location
            </p>
          </div>

          {/* Multiple Clinics Option */}
          <div
            onClick={() => handleTypeChange('multiple')}
            className={`cursor-pointer p-8 rounded-3xl border-2 transition-all duration-500 ${clinicType === 'multiple'
              ? 'border-[#38b6ff] bg-[#38b6ff]/5 dark:bg-[#38b6ff]/10 shadow-xl shadow-blue-500/10'
              : 'border-gray-50 dark:border-slate-800 hover:border-[#38b6ff]/20 bg-gray-50/30 dark:bg-slate-800/50'
              }`}
          >
            <div className="flex items-center mb-3">
              <input
                type="radio"
                name="clinicType"
                value="multiple"
                checked={clinicType === 'multiple'}
                onChange={() => handleTypeChange('multiple')}
                className="w-5 h-5 text-[#38b6ff] focus:ring-[#38b6ff]"
              />
              <label className="ml-3 text-lg font-black text-[#0f172a] dark:text-slate-200 tracking-tight">
                Multiple Clinics
              </label>
            </div>
            <p className="text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-widest ml-8">
              Practicing at multiple medical centers
            </p>
          </div>
        </div>
      </div>

      {/* Hidden input for form submission */}
      <input
        type="hidden"
        name="clinicType"
        value={clinicType}
      />

      {validationErrors?.clinicType && (
        <p className="mt-2 text-sm text-red-600">{validationErrors.clinicType}</p>
      )}
    </div>
  );
};

export default ClinicSelection;

