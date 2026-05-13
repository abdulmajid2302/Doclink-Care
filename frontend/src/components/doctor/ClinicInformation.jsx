import { useState, useRef, useEffect } from 'react';
import { Building, MapPin, AlertCircle } from 'lucide-react';
import AddressPicker from '../patient/AddressPicker';
import CurrencyIcon from '../common/CurrencyIcon';
import { useTranslation } from '../../contexts/TranslationContext';

const translations = {
  en: {
    title: "Clinic Information",
    clinicNameLabel: "Clinic/Hospital Name",
    clinicNamePlaceholder: "City Hospital",
    feeLabel: "Consultation Fee (PKR)",
    feePlaceholder: "2000",
    cityLabel: "City",
    cityHint: "(Auto-filled when location is selected)",
    cityPlaceholder: "Karachi",
    citySuccess: "✓ City auto-filled from selected location",
    locationLabel: "Clinic Location",
    locationHint: "(Search or click on the map to set location)"
  },
  ur: {
    title: "کلینک کی معلومات",
    clinicNameLabel: "کلینک/ہسپتال کا نام",
    clinicNamePlaceholder: "سٹی ہسپتال",
    feeLabel: "معائنہ فیس (PKR)",
    feePlaceholder: "2000",
    cityLabel: "شہر (City)",
    cityHint: "(مقام منتخب کرنے پر خود بخود بھر جائے گا)",
    cityPlaceholder: "کراچی",
    citySuccess: "✓ شہر منتخب مقام سے خود بخود بھر گیا ہے",
    locationLabel: "کلینک کا مقام (Location)",
    locationHint: "(مقام سیٹ کرنے کے لیے نقشے پر تلاش کریں یا کلک کریں)"
  },
  sd: {
    title: "ڪلينيڪ جي معلومات",
    clinicNameLabel: "ڪلينيڪ/اسپتال جو نالو",
    clinicNamePlaceholder: "سٽي اسپتال",
    feeLabel: "معائني جي فيس (PKR)",
    feePlaceholder: "2000",
    cityLabel: "شهر (City)",
    cityHint: "(جڳهه چونڊڻ تي پاڻمرادو ڀرجي ويندو)",
    cityPlaceholder: "ڪراچي",
    citySuccess: "✓ شهر چونڊيل جڳهه تان پاڻمرادو ڀرجي ويو آهي",
    locationLabel: "ڪلينيڪ جي جڳهه (Location)",
    locationHint: "(جڳهه سيٽ ڪرڻ لاءِ نقشي تي ڳوليو يا ڪلڪ ڪريو)"
  }
};

const ClinicInformation = ({ onAddressSelect, validationErrors }) => {
  const { language } = useTranslation();
  const activeLang = translations[language] ? language : 'en';
  const t = translations[activeLang];

  const [addressData, setAddressData] = useState({});
  const cityInputRef = useRef(null);

  useEffect(() => {
    if (addressData.city && cityInputRef.current) {
      cityInputRef.current.value = addressData.city;
      const changeEvent = new Event('change', { bubbles: true });
      cityInputRef.current.dispatchEvent(changeEvent);
    }
  }, [addressData.city]);

  const handleAddressSelect = (data) => {
    const updatedData = {
      ...data,
      address: data.address || '',
      city: data.city || '',
      coordinates: data.coordinates || null
    };

    setAddressData(updatedData);

    if (updatedData.city && cityInputRef.current) {
      cityInputRef.current.value = updatedData.city;
      const inputEvent = new Event('input', { bubbles: true });
      const changeEvent = new Event('change', { bubbles: true });
      cityInputRef.current.dispatchEvent(inputEvent);
      cityInputRef.current.dispatchEvent(changeEvent);
    }

    if (onAddressSelect) onAddressSelect(updatedData);
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl p-4 sm:p-6 shadow border border-transparent dark:border-slate-800 mb-6 transition-colors duration-300">
      <div className="flex items-center mb-6">
        <div className="w-8 h-8 rounded-full bg-[#38b6ff] flex items-center justify-center mr-3 text-white">
          <Building className="w-4 h-4" />
        </div>
        <h2 className="text-lg sm:text-xl font-semibold text-gray-800 dark:text-slate-100">{t.title}</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Clinic Name */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
            {t.clinicNameLabel}
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Building className="h-5 w-5 text-gray-400" />
            </div>
            <input
              type="text"
              name="clinicName"
              className="pl-10 w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 focus:ring-2 focus:ring-[#38b6ff] focus:border-transparent text-[#0f172a] dark:text-slate-200 font-medium placeholder:text-gray-400 dark:placeholder:text-slate-500"
              placeholder={t.clinicNamePlaceholder}
            />
          </div>
        </div>

        {/* Consultation Fee */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
            {t.feeLabel} <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <CurrencyIcon className="h-5 w-5 text-gray-400" />
            </div>
            <input
              type="number"
              name="consultationFee"
              required
              className={`pl-10 w-full px-4 py-3 rounded-lg border ${validationErrors?.consultationFee
                ? 'border-red-300 focus:border-red-500 focus:ring-red-500 bg-red-50 dark:bg-red-900/10'
                : 'border-gray-300 dark:border-slate-700 focus:ring-[#38b6ff] bg-white dark:bg-slate-800'
                } focus:ring-2 focus:border-transparent text-[#0f172a] dark:text-slate-200 font-medium placeholder:text-gray-400 dark:placeholder:text-slate-500`}
              placeholder={t.feePlaceholder}
              min="0"
            />
          </div>
          {validationErrors?.consultationFee && (
            <p className="mt-1 text-sm text-red-600 flex items-center">
              <AlertCircle className="w-4 h-4 mr-1" />
              {validationErrors.consultationFee}
            </p>
          )}
        </div>

        {/* City */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
            {t.cityLabel} <span className="text-red-500">*</span>
            <span className="ml-2 text-xs font-normal text-gray-500">
              {t.cityHint}
            </span>
          </label>
          <input
            ref={cityInputRef}
            type="text"
            name="city"
            required
            defaultValue={addressData.city || ''}
            onChange={(e) => {
              const updatedData = { ...addressData, city: e.target.value };
              setAddressData(updatedData);
              if (onAddressSelect) onAddressSelect(updatedData);
            }}
            className={`w-full px-4 py-3 rounded-lg border ${validationErrors?.city
              ? 'border-red-300 focus:border-red-500 focus:ring-red-500 bg-red-50 dark:bg-red-900/10'
              : 'border-gray-300 dark:border-slate-700 focus:ring-[#38b6ff] bg-white dark:bg-slate-800'
              } focus:ring-2 focus:border-transparent text-[#0f172a] dark:text-slate-200 font-medium placeholder:text-gray-400 dark:placeholder:text-slate-500`}
            placeholder={t.cityPlaceholder}
          />
          {validationErrors?.city && (
            <p className="mt-1 text-sm text-red-600">{validationErrors.city}</p>
          )}
          {addressData.city && (
            <p className="mt-1 text-xs text-green-600">
              {t.citySuccess}
            </p>
          )}
        </div>

        {/* Address Section */}
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
            {t.locationLabel} <span className="text-red-500">*</span>
            <span className="ml-2 text-xs font-normal text-gray-500">
              {t.locationHint}
            </span>
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none z-10">
              <MapPin className="h-5 w-5 text-gray-400" />
            </div>

            <input type="hidden" name="address" value={addressData.address || ''} readOnly />
            <input type="hidden" name="coordinates" value={addressData.coordinates ? JSON.stringify(addressData.coordinates) : ''} readOnly />
            <input type="hidden" name="addressData_city" value={addressData.city || ''} readOnly />

            <div className="pl-10">
              <AddressPicker
                onAddressSelect={handleAddressSelect}
                initialValue={addressData.address || ''}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ClinicInformation;
