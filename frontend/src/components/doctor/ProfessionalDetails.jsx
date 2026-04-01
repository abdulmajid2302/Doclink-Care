import { useState } from 'react';
import { compressImage } from '../../utils/imageCompression';
import {
  Award,
  Stethoscope,
  FileText,
  Upload,
  AlertCircle,
  CheckCircle,
  Loader2
} from 'lucide-react';

const ProfessionalDetails = ({ validationErrors = {}, onFileSelect, onPmdcBlur, pmdcValidationStatus }) => {
  const [licenseFile, setLicenseFile] = useState(null);
  const [licensePreview, setLicensePreview] = useState(null);
  const [pmdcValue, setPmdcValue] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('doctorSignupDraft');
      if (saved) {
        try { return JSON.parse(saved).pmdcNumber || ''; } catch (e) { }
      }
    }
    return '';
  });
  const [errors, setErrors] = useState({});

  // Merge validation errors from parent
  const allErrors = { ...errors, ...validationErrors };

  const specializations = [
    'Cardiology',
    'Dermatology',
    'Endocrinology',
    'Gastroenterology',
    'Neurology',
    'Oncology',
    'Orthopedics',
    'Pediatrics',
    'Psychiatry',
    'Radiology',
    'General Physician',
    'Dentist',
    'Eye Specialist',
    'ENT Specialist',
    'Gynecologist',
    'Surgeon',
    'Urologist',
    'Nephrologist'
  ];

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (file) {
      const validTypes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
      if (!validTypes.includes(file.type)) {
        setErrors(prev => ({ ...prev, licenseFile: 'Please upload JPG, PNG, or PDF file' }));
        return;
      }

      // If it's an image, apply WhatsApp-style compression (max 1024px, 0.7 quality)
      let finalFile = file;
      if (file.type.startsWith('image/')) {
        try {
          finalFile = await compressImage(file, {
            maxWidth: 1024,
            maxHeight: 1024,
            quality: 0.7
          });
        } catch (error) {
          console.error('Compression error:', error);
          // Fall back to original file if compression fails
          finalFile = file;
        }
      }

      if (finalFile.size > 5 * 1024 * 1024) {
        setErrors(prev => ({ ...prev, licenseFile: 'File size should be less than 5MB' }));
        return;
      }

      setLicenseFile(finalFile);
      if (onFileSelect) onFileSelect(finalFile);

      if (finalFile.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onloadend = () => {
          setLicensePreview(reader.result);
        };
        reader.readAsDataURL(finalFile);
      } else {
        setLicensePreview(null);
      }

      setErrors(prev => ({ ...prev, licenseFile: '' }));
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl p-4 sm:p-6 shadow border border-transparent dark:border-slate-800 mb-6 transition-colors duration-300">
      <div className="flex items-center mb-6 sm:mb-8 pb-4 border-b border-gray-50 dark:border-slate-800">
        <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-[#38b6ff] flex items-center justify-center mr-3 sm:mr-4 shadow-lg shadow-blue-500/10 text-white">
          <Award className="w-4 h-4 sm:w-5 sm:h-5" />
        </div>
        <div>
          <h2 className="text-lg sm:text-xl font-black text-[#0f172a] dark:text-slate-100 tracking-tight">Professional Details</h2>
          <p className="text-[9px] sm:text-[10px] font-black text-gray-400 dark:text-slate-500 uppercase tracking-widest mt-0.5">Medical Credentials & Expertise</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Specialization */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
            Specialization <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Stethoscope className="h-5 w-5 text-gray-400" />
            </div>
            <select
              name="specialization"
              required
              className="pl-10 w-full px-4 py-4 bg-gray-50/50 dark:bg-slate-800/50 border border-gray-100 dark:border-slate-700 rounded-2xl focus:ring-4 focus:ring-[#38b6ff]/5 dark:focus:ring-[#38b6ff]/10 focus:border-[#38b6ff] outline-none transition-all appearance-none text-[#0f172a] dark:text-slate-200 font-medium"
            >
              <option value="" className="dark:bg-slate-900">Select Specialization</option>
              {specializations.map(spec => (
                <option key={spec} value={spec} className="dark:bg-slate-900">{spec}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Experience */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
            Experience (Years) <span className="text-red-500">*</span>
          </label>
          <input
            type="number"
            name="experience"
            required
            min="0"
            max="50"
            className="w-full px-4 py-4 bg-gray-50/50 dark:bg-slate-800/50 border border-gray-100 dark:border-slate-700 rounded-2xl focus:ring-4 focus:ring-[#38b6ff]/5 dark:focus:ring-[#38b6ff]/10 focus:border-[#38b6ff] outline-none transition-all text-[#0f172a] dark:text-slate-200 font-medium placeholder:text-gray-400 dark:placeholder:text-slate-500"
            placeholder="5"
          />
        </div>

        {/* PMDC Number */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
            PMDC Number <span className="text-orange-500 text-xs">(Required if no license)</span>
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <FileText className="h-5 w-5 text-gray-400" />
            </div>
            <input
              type="text"
              name="pmdcNumber"
              value={pmdcValue}
              onChange={(e) => setPmdcValue(e.target.value.toUpperCase())}
              onBlur={() => onPmdcBlur && onPmdcBlur(pmdcValue)}
              className={`pl-10 pr-10 w-full px-4 py-3 sm:py-4 bg-gray-50/50 dark:bg-slate-800/50 border rounded-2xl focus:ring-4 outline-none transition-all text-[#0f172a] dark:text-slate-200 font-medium placeholder:text-gray-400 dark:placeholder:text-slate-500 ${allErrors.pmdcNumber || allErrors.verification
                ? 'border-red-400 focus:ring-red-500/10 focus:border-red-400'
                : pmdcValidationStatus === 'valid'
                  ? 'border-green-400 focus:ring-green-500/10 focus:border-green-400'
                  : 'border-gray-100 dark:border-slate-700 focus:ring-[#38b6ff]/5 dark:focus:ring-[#38b6ff]/10 focus:border-[#38b6ff]'
                }`}
              placeholder="e.g. 12345-P"
              maxLength="15"
            />
            {/* Validation Icon Overlay */}
            <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
              {pmdcValidationStatus === 'checking' && (
                <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />
              )}
              {pmdcValidationStatus === 'valid' && !allErrors.pmdcNumber && (
                <CheckCircle className="w-5 h-5 text-green-500" />
              )}
            </div>
          </div>
          {allErrors.pmdcNumber && (
            <p className="mt-1 text-xs sm:text-sm text-red-600 flex items-center">
              <AlertCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-1" />{allErrors.pmdcNumber}
            </p>
          )}
          {allErrors.verification && (
            <p className="mt-1 text-sm text-red-600 flex items-center">
              <AlertCircle className="w-4 h-4 mr-1" />{allErrors.verification}
            </p>
          )}
          <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
            Provide PMDC number (min 6 chars) OR license certificate - at least one is required
          </p>
        </div>

        {/* Bio */}
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
            Professional Bio
          </label>
          <textarea
            name="bio"
            rows="3"
            defaultValue={(() => {
              if (typeof window !== 'undefined') {
                const saved = localStorage.getItem('doctorSignupDraft');
                try { return JSON.parse(saved).bio || ''; } catch (e) { }
              }
              return '';
            })()}
            className={`w-full px-4 py-3 rounded-lg border ${allErrors.bio ? 'border-red-300 focus:ring-red-500 bg-red-50 dark:bg-red-900/10' : 'border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 focus:ring-2 focus:ring-[#38b6ff] focus:border-transparent'} text-[#0f172a] dark:text-slate-200 placeholder:text-gray-400 dark:placeholder:text-slate-500`}
            placeholder="Brief introduction about your medical practice, qualifications, and experience... (Minimum 150 characters)"
            onChange={(e) => {
              const val = e.target.value;
              if (allErrors.bio) {
                setErrors(prev => ({ ...prev, bio: undefined }));
              }
              // Force update to show current length
              e.target.parentElement.querySelector('.char-counter').textContent = `${val.length} / 150 (min) / 500 (max)`;
            }}
          />
          <div className="flex justify-between items-center mt-1">
            <span className="char-counter text-[10px] sm:text-xs text-gray-500 font-medium">
              0 / 150 (min) / 500 (max)
            </span>
            {allErrors.bio && (
              <p className="text-xs sm:text-sm text-red-600 flex items-center">
                <AlertCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-1" />{allErrors.bio}
              </p>
            )}
          </div>
        </div>

        {/* Emergency Service */}
        <div className="md:col-span-2">
          <div className="flex items-center justify-between p-4 sm:p-5 bg-orange-50/50 dark:bg-orange-950/10 border border-orange-100 dark:border-orange-900/30 rounded-2xl transition-all hover:bg-orange-50 dark:hover:bg-orange-950/20">
            <div className="flex items-center gap-3 sm:gap-4">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center text-orange-600 dark:text-orange-400 shrink-0 shadow-sm border border-orange-200 dark:border-orange-800">
                <AlertCircle className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-black text-[#0f172a] dark:text-slate-100 tracking-tight">Emergency Services</h3>
                <p className="text-[10px] sm:text-xs font-bold text-gray-500 dark:text-slate-500">Do you provide emergency medical services in your field?</p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" name="emergencyService" value="true" className="sr-only peer" />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-orange-300 dark:peer-focus:ring-orange-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-orange-500"></div>
            </label>
          </div>
        </div>

        {/* License Upload */}
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
            Medical License Certificate <span className="text-orange-500 text-xs">(Required if no PMDC)</span>
          </label>

          <div className={`border-2 border-dashed rounded-2xl p-4 sm:p-8 text-center transition-all duration-300 ${allErrors.licenseFile || allErrors.verification ? 'border-red-300 bg-red-50 dark:bg-red-900/10' : 'border-gray-100 dark:border-slate-700 hover:border-[#38b6ff] hover:bg-[#38b6ff]/5 dark:hover:bg-[#38b6ff]/10'}`}>
            <input
              type="file"
              id="license-upload"
              name="license"
              onChange={handleFileChange}
              accept=".jpg,.jpeg,.png,.pdf"
              className="hidden"
            />

            {licensePreview ? (
              <div className="flex flex-col items-center">
                <img
                  src={licensePreview}
                  alt="License preview"
                  className="h-32 sm:h-40 rounded-lg mb-4 border border-gray-300"
                />
                <button
                  type="button"
                  onClick={() => document.getElementById('license-upload').click()}
                  className="text-[#38b6ff] hover:text-[#7ed957] text-xs sm:text-base font-medium"
                >
                  Change File
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center">
                <Upload className="w-8 h-8 sm:w-12 sm:h-12 mx-auto text-gray-400 mb-2 sm:mb-3" />
                <label htmlFor="license-upload" className="cursor-pointer text-xs sm:text-base">
                  <span className="text-[#38b6ff] hover:text-[#7ed957] font-medium">
                    Click to upload
                  </span>
                  <span className="text-gray-500 dark:text-slate-400 ml-1">or drag and drop</span>
                </label>
                <p className="text-[10px] sm:text-sm text-gray-500 dark:text-slate-400 mt-1 sm:mt-2">
                  JPG, PNG or PDF (Max 5MB)
                </p>
              </div>
            )}
          </div>

          {allErrors.licenseFile && (
            <p className="mt-1 text-sm text-red-600 flex items-center">
              <AlertCircle className="w-4 h-4 mr-1" />{allErrors.licenseFile}
            </p>
          )}
          {allErrors.verification && !allErrors.pmdcNumber && (
            <p className="mt-1 text-sm text-red-600 flex items-center">
              <AlertCircle className="w-4 h-4 mr-1" />{allErrors.verification}
            </p>
          )}

          {licenseFile && (
            <div className="mt-3 flex items-center justify-between bg-green-50 dark:bg-green-900/20 p-3 rounded-lg border border-green-100 dark:border-green-800/30">
              <div className="flex items-center">
                <FileText className="w-5 h-5 text-[#7ed957] mr-2" />
                <span className="text-sm text-gray-700 dark:text-slate-300">{licenseFile.name}</span>
              </div>
              <span className="text-xs text-gray-500 dark:text-slate-500">
                {(licenseFile.size / 1024 / 1024).toFixed(2)} MB
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProfessionalDetails;