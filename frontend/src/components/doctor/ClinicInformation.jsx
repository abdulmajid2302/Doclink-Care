import { useState, useEffect, useRef } from 'react';
import { Building, MapPin, AlertCircle, Clock } from 'lucide-react';
import AddressPicker from '../patient/AddressPicker';
import CurrencyIcon from '../common/CurrencyIcon';
import CitySelect from '../common/CitySelect';
import { useTranslation } from '../../contexts/TranslationContext';
import { getSuggestedConsultationFee, sanitizeFeeInput, isValidConsultationFee } from '../../utils/consultationFee';
import { matchPakistaniCity } from '../../utils/pakistaniCities';

const translations = {
  en: {
    title: "Clinic Information",
    clinicNameLabel: "Clinic/Hospital Name",
    clinicNamePlaceholder: "City Hospital",
    feeLabel: "Consultation Fee (PKR)",
    feePlaceholder: "2000",
    feeHint: "Numbers only · auto-suggested from city/location (you can adjust)",
    cityLabel: "City",
    cityHint: "Type at least 2 letters, then select from the list",
    cityPlaceholder: "Start typing — e.g. Lahore",
    citySuccess: "✓ City selected",
    locationLabel: "Clinic Location",
    locationHint: "(Search or click on the map to set location)",
    sessionLabel: "Session per patient (minutes)",
    sessionHint: "Used to auto-calculate daily appointment slots"
  },
  ur: {
    title: "کلینک کی معلومات",
    clinicNameLabel: "کلینک/ہسپتال کا نام",
    clinicNamePlaceholder: "سٹی ہسپتال",
    feeLabel: "معائنہ فیس (PKR)",
    feePlaceholder: "2000",
    feeHint: "صرف نمبر · شہر/مقام سے خود تجویز (آپ تبدیل کر سکتے ہیں)",
    cityLabel: "شہر (City)",
    cityHint: "کم از کم 2 حروف لکھیں، پھر فہرست سے منتخب کریں",
    cityPlaceholder: "تلاش کریں — مثلاً لاہور",
    citySuccess: "✓ شہر منتخب ہو گیا",
    locationLabel: "کلینک کا مقام (Location)",
    locationHint: "(مقام سیٹ کرنے کے لیے نقشے پر تلاش کریں یا کلک کریں)",
    sessionLabel: "ہر مریض کے لیے سیشن (منٹ)",
    sessionHint: "روزانہ سلاٹس خود شمار کرنے کے لیے"
  },
  sd: {
    title: "ڪلينيڪ جي معلومات",
    clinicNameLabel: "ڪلينيڪ/اسپتال جو نالو",
    clinicNamePlaceholder: "سٽي اسپتال",
    feeLabel: "معائني جي فيس (PKR)",
    feePlaceholder: "2000",
    feeHint: "صرف انگ · شهر/جڳهه تان خود تجويز",
    cityLabel: "شهر (City)",
    cityHint: "گهٽ ۾ گهٽ 2 اکر لکو، پوءِ فهرست مان چونڊيو",
    cityPlaceholder: "ڳوليو — مثال ڪراچي",
    citySuccess: "✓ شهر چونڊجي ويو",
    locationLabel: "ڪلينيڪ جي جڳهه (Location)",
    locationHint: "(جڳهه سيٽ ڪرڻ لاءِ نقشي تي ڳوليو يا ڪلڪ ڪريو)",
    sessionLabel: "هر مريض لاءِ سيشن (منٽ)",
    sessionHint: "روزاني سلاٽس خود ڳڻڻ لاءِ"
  }
};

const ClinicInformation = ({
  onAddressSelect,
  validationErrors,
  visitDuration = 10,
  onVisitDurationChange,
  consultationFee: controlledFee,
  onConsultationFeeChange,
  city: controlledCity,
  onCityChange,
}) => {
  const { language } = useTranslation();
  const activeLang = translations[language] ? language : 'en';
  const t = translations[activeLang];

  const [addressData, setAddressData] = useState({});
  const [city, setCity] = useState(controlledCity || '');
  const [consultationFee, setConsultationFee] = useState(controlledFee || '');
  const [feeManuallyEdited, setFeeManuallyEdited] = useState(false);
  const feeRef = useRef(null);

  useEffect(() => {
    if (controlledCity !== undefined) setCity(controlledCity);
  }, [controlledCity]);

  useEffect(() => {
    if (controlledFee !== undefined) setConsultationFee(controlledFee);
  }, [controlledFee]);

  const applySuggestedFee = (cityName, force = false) => {
    if (feeManuallyEdited && !force) return;
    const matched = matchPakistaniCity(cityName);
    if (!matched || matched.length < 2) return;
    const suggested = String(getSuggestedConsultationFee(matched));
    setConsultationFee(suggested);
    onConsultationFeeChange?.(suggested);
    if (feeRef.current) feeRef.current.value = suggested;
  };

  const handleCityChange = (nextCity) => {
    const matched = matchPakistaniCity(nextCity);
    setCity(matched);
    onCityChange?.(matched);
    applySuggestedFee(matched);
    const updatedData = { ...addressData, city: matched };
    setAddressData(updatedData);
    onAddressSelect?.(updatedData);
  };

  const handleAddressSelect = (data) => {
    const matchedCity = matchPakistaniCity(data.city);
    const updatedData = {
      ...data,
      address: data.address || '',
      city: matchedCity || data.city || '',
      coordinates: data.coordinates || null
    };

    setAddressData(updatedData);
    if (updatedData.city) {
      setCity(updatedData.city);
      onCityChange?.(updatedData.city);
      applySuggestedFee(updatedData.city, true);
    }
    onAddressSelect?.(updatedData);
  };

  const handleFeeChange = (e) => {
    const sanitized = sanitizeFeeInput(e.target.value);
    setConsultationFee(sanitized);
    setFeeManuallyEdited(true);
    onConsultationFeeChange?.(sanitized);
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
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
            {t.clinicNameLabel} <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Building className="h-5 w-5 text-gray-400" />
            </div>
            <input
              type="text"
              name="clinicName"
              required
              className="pl-10 w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 focus:ring-2 focus:ring-[#38b6ff] focus:border-transparent text-[#0f172a] dark:text-slate-200 font-medium placeholder:text-gray-400 dark:placeholder:text-slate-500"
              placeholder={t.clinicNamePlaceholder}
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
            {t.feeLabel} <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <CurrencyIcon className="h-5 w-5 text-gray-400" />
            </div>
            <input
              ref={feeRef}
              type="text"
              inputMode="numeric"
              name="consultationFee"
              required
              value={consultationFee}
              onChange={handleFeeChange}
              className={`pl-10 w-full px-4 py-3 rounded-lg border ${validationErrors?.consultationFee
                ? 'border-red-300 focus:border-red-500 focus:ring-red-500 bg-red-50 dark:bg-red-900/10'
                : 'border-gray-300 dark:border-slate-700 focus:ring-[#38b6ff] bg-white dark:bg-slate-800'
                } focus:ring-2 focus:border-transparent text-[#0f172a] dark:text-slate-200 font-medium placeholder:text-gray-400 dark:placeholder:text-slate-500`}
              placeholder={t.feePlaceholder}
            />
          </div>
          <p className="mt-1 text-xs text-gray-500 dark:text-slate-500">{t.feeHint}</p>
          {validationErrors?.consultationFee && (
            <p className="mt-1 text-sm text-red-600 flex items-center">
              <AlertCircle className="w-4 h-4 mr-1" />
              {validationErrors.consultationFee}
            </p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
            {t.cityLabel} <span className="text-red-500">*</span>
          </label>
          <CitySelect
            name="city"
            value={city}
            onChange={handleCityChange}
            error={validationErrors?.city}
            placeholder={t.cityPlaceholder}
            hint={t.cityHint}
            required
          />
          {city && !validationErrors?.city && (
            <p className="mt-1 text-xs text-green-600">{t.citySuccess}: {city}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
            {t.sessionLabel} <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Clock className="h-5 w-5 text-gray-400" />
            </div>
            <input
              type="number"
              name="visitDuration"
              min="5"
              max="120"
              step="5"
              required
              value={visitDuration}
              onChange={(e) => {
                const val = Math.max(5, parseInt(e.target.value, 10) || 10);
                onVisitDurationChange?.(val);
              }}
              className="pl-10 w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 focus:ring-2 focus:ring-[#38b6ff] focus:border-transparent text-[#0f172a] dark:text-slate-200 font-medium"
            />
          </div>
          <p className="mt-1 text-xs text-gray-500 dark:text-slate-500">{t.sessionHint}</p>
        </div>

        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
            {t.locationLabel} <span className="text-red-500">*</span>
            <span className="ml-2 text-xs font-normal text-gray-500">{t.locationHint}</span>
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none z-10">
              <MapPin className="h-5 w-5 text-gray-400" />
            </div>
            <input type="hidden" name="address" value={addressData.address || ''} readOnly />
            <input type="hidden" name="coordinates" value={addressData.coordinates ? JSON.stringify(addressData.coordinates) : ''} readOnly />
            <input type="hidden" name="addressData_city" value={city || ''} readOnly />
            <div className="pl-10">
              <AddressPicker onAddressSelect={handleAddressSelect} initialValue={addressData.address || ''} />
            </div>
          </div>
          {validationErrors?.address && (
            <p className="mt-1 text-sm text-red-600">{validationErrors.address}</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default ClinicInformation;
