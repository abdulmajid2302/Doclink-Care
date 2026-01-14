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
    <div className="bg-white rounded-xl p-6 shadow border mb-6">
      <div className="flex items-center mb-6">
        <div className="w-8 h-8 rounded-full bg-[#38b6ff] flex items-center justify-center mr-3">
          <Building2 className="w-4 h-4 text-white" />
        </div>
        <h2 className="text-xl font-semibold text-gray-800">Clinic Setup</h2>
      </div>

      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-3">
          How many clinics do you practice at? <span className="text-red-500">*</span>
        </label>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Single Clinic Option */}
          <div
            onClick={() => handleTypeChange('single')}
            className={`cursor-pointer p-6 rounded-lg border-2 transition-all ${
              clinicType === 'single'
                ? 'border-[#38b6ff] bg-blue-50 shadow-md'
                : 'border-gray-300 hover:border-gray-400'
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
              <label className="ml-3 text-lg font-semibold text-gray-800">
                Single Clinic
              </label>
            </div>
            <p className="text-sm text-gray-600 ml-8">
              I practice at one clinic location
            </p>
          </div>

          {/* Multiple Clinics Option */}
          <div
            onClick={() => handleTypeChange('multiple')}
            className={`cursor-pointer p-6 rounded-lg border-2 transition-all ${
              clinicType === 'multiple'
                ? 'border-[#38b6ff] bg-blue-50 shadow-md'
                : 'border-gray-300 hover:border-gray-400'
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
              <label className="ml-3 text-lg font-semibold text-gray-800">
                Multiple Clinics
              </label>
            </div>
            <p className="text-sm text-gray-600 ml-8">
              I practice at multiple clinic locations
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

