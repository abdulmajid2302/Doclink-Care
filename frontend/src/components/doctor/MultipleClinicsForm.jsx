import { useState, useEffect } from 'react';
import { Plus, Trash2, Building, MapPin, Clock, AlertTriangle } from 'lucide-react';
import AddressPicker from '../patient/AddressPicker';
import TimingsSection from '../doctor/TimingsSection';
import CurrencyIcon from '../common/CurrencyIcon';
import CitySelect from '../common/CitySelect';
import { getSuggestedConsultationFee, sanitizeFeeInput } from '../../utils/consultationFee';
import { matchPakistaniCity } from '../../utils/pakistaniCities';

const defaultDayTimings = {
  monday: { start: '09:00', end: '17:00', isAvailable: true, slotLimit: '' },
  tuesday: { start: '09:00', end: '17:00', isAvailable: true, slotLimit: '' },
  wednesday: { start: '09:00', end: '17:00', isAvailable: true, slotLimit: '' },
  thursday: { start: '09:00', end: '17:00', isAvailable: true, slotLimit: '' },
  friday: { start: '09:00', end: '17:00', isAvailable: true, slotLimit: '' },
  saturday: { start: '10:00', end: '14:00', isAvailable: true, slotLimit: '' },
  sunday: { start: '', end: '', isAvailable: false, slotLimit: '' }
};

const createEmptyClinic = (id) => ({
  id,
  clinicName: '',
  consultationFee: '',
  city: '',
  address: '',
  coordinates: null,
  visitDuration: 10,
  feeManuallyEdited: false,
  timings: JSON.parse(JSON.stringify(defaultDayTimings))
});
const MultipleClinicsForm = ({ validationErrors, onClinicsChange }) => {
  const [timingConflicts, setTimingConflicts] = useState([]);
  const [clinics, setClinics] = useState([createEmptyClinic(1)]);

  const removeClinic = (id) => {
    if (clinics.length > 1) {
      const updated = clinics.filter(clinic => clinic.id !== id);
      setClinics(updated);
      onClinicsChange?.(updated);
    }
  };

  const addClinic = () => {
    const newClinic = createEmptyClinic(Date.now());
    const updated = [...clinics, newClinic];
    setClinics(updated);
    onClinicsChange?.(updated);
  };

  const updateClinic = (id, field, value) => {
    console.log(`🔄 updateClinic: clinic ${id}, field ${field}, value:`, value);

    let processedValue = value;
    // Ensure city is trimmed when updated
    if (field === 'city' && value) {
      processedValue = String(value).trim();
    }
    // Ensure consultationFee is a number
    if (field === 'consultationFee' && value) {
      processedValue = parseFloat(value) || 0;
    }
    // Ensure address is trimmed
    if (field === 'address' && value) {
      processedValue = String(value).trim();
    }

    const updated = clinics.map(clinic => {
      if (clinic.id === id) {
        const updatedClinic = { ...clinic, [field]: processedValue };

        // CRITICAL: Directly update ALL related DOM input fields IMMEDIATELY
        // 1. Main input field
        const inputElement = document.querySelector(`input[name="clinic_${id}_${field}"]`);
        if (inputElement) {
          inputElement.value = processedValue;
          inputElement.dispatchEvent(new Event('input', { bubbles: true }));
          inputElement.dispatchEvent(new Event('change', { bubbles: true }));
          console.log(`✅ Updated main input: clinic_${id}_${field} = "${processedValue}"`);
        }

        // 2. Backup text input (if exists) - for FormData capture
        const textInputElement = document.querySelector(`input[name="clinic_${id}_${field}_text"]`);
        if (textInputElement) {
          textInputElement.value = processedValue;
          textInputElement.dispatchEvent(new Event('input', { bubbles: true }));
          console.log(`✅ Updated backup text input: clinic_${id}_${field}_text = "${processedValue}"`);
        }

        return updatedClinic;
      }
      return clinic;
    });

    setClinics(updated);
    if (onClinicsChange) {
      onClinicsChange(updated);
    }

    // Update hidden input immediately
    const hiddenInput = document.querySelector('input[name="clinicsData"]');
    if (hiddenInput) {
      const clinicsData = JSON.stringify(updated.map(clinic => ({
        id: clinic.id,
        clinicName: clinic.clinicName ? String(clinic.clinicName).trim() : '',
        consultationFee: clinic.consultationFee ? (parseFloat(clinic.consultationFee) || 0) : 0,
        visitDuration: parseInt(clinic.visitDuration, 10) || 10,
        city: clinic.city ? String(clinic.city).trim() : '',
        address: clinic.address ? String(clinic.address).trim() : '',
        coordinates: clinic.coordinates || null,
        timings: clinic.timings || {}
      })));
      hiddenInput.value = clinicsData;
    }
  };

  const applySuggestedFee = (clinicId, cityName, force = false) => {
    const clinic = clinics.find((c) => c.id === clinicId);
    if (!clinic || (clinic.feeManuallyEdited && !force)) return;
    const matched = matchPakistaniCity(cityName);
    if (!matched || matched.length < 2) return;
    updateClinic(clinicId, 'consultationFee', String(getSuggestedConsultationFee(matched)));
  };

  const updateClinicTimings = (id, timings) => {
    const updated = clinics.map(clinic => {
      if (clinic.id === id) {
        return { ...clinic, timings };
      }
      return clinic;
    });
    setClinics(updated);
    if (onClinicsChange) {
      onClinicsChange(updated);
    }
    // Check for timing conflicts after update
    checkTimingConflicts(updated);
  };

  // Check for timing conflicts between clinics
  const checkTimingConflicts = (clinicsToCheck) => {
    const conflicts = [];
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

    clinicsToCheck.forEach((clinic, index) => {
      if (!clinic.timings) return;

      clinicsToCheck.forEach((otherClinic, otherIndex) => {
        if (index !== otherIndex && otherClinic.timings) {
          days.forEach(day => {
            const thisTiming = clinic.timings[day];
            const otherTiming = otherClinic.timings[day];

            if (thisTiming?.isAvailable && otherTiming?.isAvailable) {
              const thisStart = thisTiming.start ? thisTiming.start.split(':').map(Number) : null;
              const thisEnd = thisTiming.end ? thisTiming.end.split(':').map(Number) : null;
              const otherStart = otherTiming.start ? otherTiming.start.split(':').map(Number) : null;
              const otherEnd = otherTiming.end ? otherTiming.end.split(':').map(Number) : null;

              if (thisStart && thisEnd && otherStart && otherEnd) {
                const thisStartMinutes = thisStart[0] * 60 + thisStart[1];
                const thisEndMinutes = thisEnd[0] * 60 + thisEnd[1];
                const otherStartMinutes = otherStart[0] * 60 + otherStart[1];
                const otherEndMinutes = otherEnd[0] * 60 + otherEnd[1];

                // Check for overlap
                if (!(thisEndMinutes <= otherStartMinutes || thisStartMinutes >= otherEndMinutes)) {
                  const conflictKey = `${index}_${otherIndex}_${day}`;
                  if (!conflicts.find(c => c.key === conflictKey)) {
                    conflicts.push({
                      key: conflictKey,
                      clinic1: index + 1,
                      clinic2: otherIndex + 1,
                      day: day.charAt(0).toUpperCase() + day.slice(1),
                      message: `Clinic ${index + 1} and Clinic ${otherIndex + 1} have overlapping schedules on ${day.charAt(0).toUpperCase() + day.slice(1)}`
                    });
                  }
                }
              }
            }
          });
        }
      });
    });

    setTimingConflicts(conflicts);
  };

  // Check conflicts when clinics change
  useEffect(() => {
    checkTimingConflicts(clinics);
  }, [clinics]);

  // Update hidden input whenever clinics change
  useEffect(() => {
    const hiddenInput = document.querySelector('input[name="clinicsData"]');
    if (hiddenInput && clinics.length > 0) {
      const clinicsData = JSON.stringify(clinics.map(clinic => ({
        id: clinic.id,
        clinicName: clinic.clinicName ? String(clinic.clinicName).trim() : '',
        consultationFee: clinic.consultationFee ? (parseFloat(clinic.consultationFee) || 0) : 0,
        visitDuration: parseInt(clinic.visitDuration, 10) || 10,
        city: clinic.city ? String(clinic.city).trim() : '',
        address: clinic.address ? String(clinic.address).trim() : '',
        coordinates: clinic.coordinates || null,
        timings: clinic.timings || {}
      })));
      hiddenInput.value = clinicsData;
    }
  }, [clinics]);

  // CRITICAL: Notify parent component immediately when component mounts or clinics change
  useEffect(() => {
    if (onClinicsChange && clinics.length > 0) {
      console.log('🔄 MultipleClinicsForm: Notifying parent of clinics state:', clinics);
      onClinicsChange(clinics);
    }
  }, [clinics, onClinicsChange]);

  const handleAddressSelect = (id, data) => {
    console.log(`📍 Address selected for clinic ${id}:`, data);

    const newCity = matchPakistaniCity(data.city ? String(data.city).trim() : '');
    const newAddress = data.address ? String(data.address).trim() : '';
    const newCoords = data.coordinates || null;

    console.log(`Extracted values: city="${newCity}", address="${newAddress}"`);

    const updated = clinics.map(clinic => {
      if (clinic.id === id) {
        const updatedClinic = {
          ...clinic,
          address: newAddress,
          city: newCity || clinic.city || '', // Use new city or keep existing
          coordinates: newCoords
        };

        console.log(`✅ Updated clinic ${id} state:`, updatedClinic);

        // CRITICAL: Update ALL DOM inputs IMMEDIATELY and SYNCHRONOUSLY
        // This ensures FormData can read the values even if React state is async

        // 1. Update city input (visible)
        const cityInput = document.querySelector(`input[name="clinic_${id}_city"]`);
        if (cityInput) {
          cityInput.value = updatedClinic.city;
          cityInput.dispatchEvent(new Event('input', { bubbles: true }));
          cityInput.dispatchEvent(new Event('change', { bubbles: true }));
          console.log(`✅ Updated city input DOM: "${cityInput.value}"`);
        }

        // 2. Update city text input (hidden backup)
        const cityTextInput = document.querySelector(`input[name="clinic_${id}_city_text"]`);
        if (cityTextInput) {
          cityTextInput.value = updatedClinic.city;
          cityTextInput.dispatchEvent(new Event('input', { bubbles: true }));
        }

        // 3. Update hidden address input
        const addressHiddenInput = document.querySelector(`input[name="clinic_${id}_address"][type="hidden"]`);
        if (addressHiddenInput) {
          addressHiddenInput.value = updatedClinic.address;
          addressHiddenInput.dispatchEvent(new Event('input', { bubbles: true }));
          console.log(`✅ Updated address hidden input DOM: "${addressHiddenInput.value}"`);
        }

        // 4. Update address text input (hidden backup)
        const addressTextInput = document.querySelector(`input[name="clinic_${id}_address_text"]`);
        if (addressTextInput) {
          addressTextInput.value = updatedClinic.address;
          addressTextInput.dispatchEvent(new Event('input', { bubbles: true }));
        }

        // 5. Update coordinates input
        const coordsInput = document.querySelector(`input[name="clinic_${id}_coordinates"]`);
        if (coordsInput) {
          coordsInput.value = JSON.stringify(updatedClinic.coordinates || [0, 0]);
          coordsInput.dispatchEvent(new Event('input', { bubbles: true }));
        }

        return updatedClinic;
      }
      return clinic;
    });

    // Update state AFTER DOM updates
    setClinics(updated);
    if (onClinicsChange) {
      onClinicsChange(updated);
    }
    if (newCity) {
      setTimeout(() => applySuggestedFee(id, newCity, true), 0);
    }
  };

  // Ensure all inputs are properly connected to form
  // This component MUST be inside a <form> element
  return (
    <div className="space-y-6" data-multiple-clinics-form="true">
      {clinics.map((clinic, index) => (
        <div key={clinic.id} className="bg-white dark:bg-slate-900 rounded-xl p-4 sm:p-6 shadow border border-gray-200 dark:border-slate-800 transition-colors duration-300">
          <div className="flex items-center justify-between mb-4 sm:mb-6">
            <div className="flex items-center">
              <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-[#38b6ff] flex items-center justify-center mr-2 sm:mr-3">
                <Building className="w-3 h-3 sm:w-4 sm:h-4 text-white" />
              </div>
              <h3 className="text-base sm:text-lg font-semibold text-gray-800 dark:text-slate-100">
                Clinic {index + 1}
              </h3>
            </div>
            {clinics.length > 1 && (
              <button
                type="button"
                onClick={() => removeClinic(clinic.id)}
                className="text-red-600 hover:text-red-800 flex items-center gap-1 sm:gap-2 px-2 sm:px-3 py-1 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/10 transition-colors text-xs sm:text-sm font-bold"
              >
                <Trash2 className="w-3 h-3 sm:w-4 sm:h-4" />
                <span className="hidden sm:inline">Remove Clinic</span>
                <span className="sm:hidden">Remove</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Clinic Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Clinic/Hospital Name <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Building className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="text"
                  name={`clinic_${clinic.id}_name`}
                  value={clinic.clinicName}
                  onChange={(e) => updateClinic(clinic.id, 'clinicName', e.target.value)}
                  className={`pl-10 w-full px-4 py-3 rounded-lg border ${validationErrors?.[`clinic_${index}_name`]
                    ? 'border-red-300 focus:border-red-500 focus:ring-red-500 bg-red-50 dark:bg-red-900/10'
                    : 'border-gray-300 dark:border-slate-700 focus:ring-[#38b6ff] bg-white dark:bg-slate-800'
                    } focus:ring-2 focus:border-transparent text-[#0f172a] dark:text-slate-200`}
                  placeholder="City Hospital"
                  required
                />
              </div>
              {validationErrors?.[`clinic_${index}_name`] && (
                <p className="mt-1 text-sm text-red-600 flex items-center">
                  <AlertTriangle className="w-4 h-4 mr-1" />
                  {validationErrors[`clinic_${index}_name`]}
                </p>
              )}
            </div>

            {/* Consultation Fee */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Consultation Fee (PKR) <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <CurrencyIcon className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="text"
                  inputMode="numeric"
                  name={`clinic_${clinic.id}_fee`}
                  value={clinic.consultationFee || ''}
                  onChange={(e) => {
                    const value = sanitizeFeeInput(e.target.value);
                    updateClinic(clinic.id, 'consultationFee', value);
                    updateClinic(clinic.id, 'feeManuallyEdited', true);
                    const feeTextInput = document.querySelector(`input[name="clinic_${clinic.id}_fee_text"]`);
                    if (feeTextInput) {
                      feeTextInput.value = value;
                      feeTextInput.dispatchEvent(new Event('input', { bubbles: true }));
                    }
                  }}
                  className={`pl-10 w-full px-4 py-3 rounded-lg border ${validationErrors?.[`clinic_${index}_fee`]
                    ? 'border-red-300 focus:border-red-500 focus:ring-red-500 bg-red-50 dark:bg-red-900/10'
                    : 'border-gray-300 dark:border-slate-700 focus:ring-[#38b6ff] bg-white dark:bg-slate-800'
                    } focus:ring-2 focus:border-transparent text-[#0f172a] dark:text-slate-200`}
                  placeholder="2000"
                  required
                />
              </div>
              <p className="mt-1 text-xs text-gray-500">Numbers only · suggested from city/map (adjustable)</p>
              {validationErrors?.[`clinic_${index}_fee`] && (
                <p className="mt-1 text-sm text-red-600 flex items-center">
                  <AlertTriangle className="w-4 h-4 mr-1" />
                  {validationErrors[`clinic_${index}_fee`]}
                </p>
              )}
            </div>

            {/* City */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                City <span className="text-red-500">*</span>
              </label>
              <CitySelect
                name={`clinic_${clinic.id}_city`}
                value={clinic.city || ''}
                onChange={(value) => {
                  const matched = matchPakistaniCity(value);
                  updateClinic(clinic.id, 'city', matched);
                  applySuggestedFee(clinic.id, matched);
                  const cityTextInput = document.querySelector(`input[name="clinic_${clinic.id}_city_text"]`);
                  if (cityTextInput) {
                    cityTextInput.value = matched;
                    cityTextInput.dispatchEvent(new Event('input', { bubbles: true }));
                  }
                }}
                error={validationErrors?.[`clinic_${index}_city`]}
                placeholder="Type city — e.g. Karachi"
                hint="Type at least 2 letters, then pick from the list"
                required
              />
              {clinic.city && !validationErrors?.[`clinic_${index}_city`] && (
                <p className="mt-1 text-xs text-green-600">✓ City: {clinic.city}</p>
              )}
            </div>

            {/* Session duration */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Session per patient (min) <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="number"
                  min="5"
                  max="120"
                  step="5"
                  value={clinic.visitDuration || 10}
                  onChange={(e) => updateClinic(clinic.id, 'visitDuration', Math.max(5, parseInt(e.target.value, 10) || 10))}
                  className="pl-10 w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 focus:ring-2 focus:ring-[#38b6ff] text-[#0f172a] dark:text-slate-200"
                />
              </div>
              <p className="mt-1 text-xs text-gray-500">Slots auto-calculated from hours ÷ session time</p>
            </div>

            {/* Address Section */}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Clinic Location <span className="text-red-500">*</span>
              </label>
              {validationErrors?.[`clinic_${index}_address`] && (
                <p className="mb-2 text-sm text-red-600 flex items-center">
                  <AlertTriangle className="w-4 h-4 mr-1" />
                  {validationErrors[`clinic_${index}_address`]}
                </p>
              )}
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none z-10">
                  <MapPin className="h-5 w-5 text-gray-400" />
                </div>
                <div className="pl-10">
                  <AddressPicker
                    onAddressSelect={(data) => {
                      handleAddressSelect(clinic.id, data);
                      // Also update hidden input immediately
                      setTimeout(() => {
                        const addressInput = document.querySelector(`input[name="clinic_${clinic.id}_address"]`);
                        const coordsInput = document.querySelector(`input[name="clinic_${clinic.id}_coordinates"]`);
                        if (addressInput) {
                          addressInput.value = data.address || '';
                        }
                        if (coordsInput && data.coordinates) {
                          coordsInput.value = JSON.stringify(data.coordinates);
                        }
                      }, 100);
                    }}
                    initialValue={clinic.address || ''}
                  />
                </div>
              </div>
              {/* Hidden inputs for form submission - CRITICAL: These must be in the form */}
              {/* Use both value (for React) and ensure they're in FormData */}
              <input
                type="hidden"
                name={`clinic_${clinic.id}_address`}
                value={clinic.address || ''}
                key={`address-${clinic.id}-${clinic.address || 'empty'}`}
              />
              <input
                type="hidden"
                name={`clinic_${clinic.id}_coordinates`}
                value={clinic.coordinates ? JSON.stringify(clinic.coordinates) : JSON.stringify([0, 0])}
                key={`coords-${clinic.id}`}
              />
              {/* Timings hidden input */}
              <input
                type="hidden"
                name={`clinic_${clinic.id}_timings`}
                value={JSON.stringify(clinic.timings || {})}
                key={`timings-${clinic.id}`}
              />
              {/* ALSO add visible text inputs (hidden visually) to ensure FormData captures them */}
              <input
                type="text"
                name={`clinic_${clinic.id}_address_text`}
                value={clinic.address || ''}
                readOnly
                style={{ position: 'absolute', left: '-9999px', width: '1px', height: '1px', opacity: 0 }}
                tabIndex={-1}
                aria-hidden="true"
              />
              <input
                type="text"
                name={`clinic_${clinic.id}_city_text`}
                value={clinic.city || ''}
                readOnly
                style={{ position: 'absolute', left: '-9999px', width: '1px', height: '1px', opacity: 0 }}
                tabIndex={-1}
                aria-hidden="true"
              />
              <input
                type="text"
                name={`clinic_${clinic.id}_fee_text`}
                value={clinic.consultationFee || ''}
                readOnly
                style={{ position: 'absolute', left: '-9999px', width: '1px', height: '1px', opacity: 0 }}
                tabIndex={-1}
                aria-hidden="true"
              />
            </div>
          </div>

          {/* Timings for this clinic */}
          <div className="mt-6 border-t pt-6">
            <h4 className="text-sm font-medium text-gray-700 dark:text-slate-300 mb-4 flex items-center">
              <Clock className="w-4 h-4 mr-2" />
              Weekly Schedule for Clinic {index + 1}
            </h4>
            {/* Show timing conflicts for this clinic */}
            {timingConflicts.filter(c => c.clinic1 === index + 1 || c.clinic2 === index + 1).length > 0 && (
              <div className="mb-4 bg-yellow-50 border-l-4 border-yellow-500 p-3 rounded-r">
                <div className="flex items-start">
                  <AlertTriangle className="w-5 h-5 text-yellow-600 mr-2 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-yellow-800 mb-1">Schedule Conflicts Detected:</p>
                    <ul className="text-sm text-yellow-700 space-y-1">
                      {timingConflicts
                        .filter(c => c.clinic1 === index + 1 || c.clinic2 === index + 1)
                        .map((conflict, idx) => (
                          <li key={idx} className="flex items-start">
                            <span className="inline-block w-2 h-2 bg-yellow-600 rounded-full mt-1.5 mr-2"></span>
                            {conflict.message}
                          </li>
                        ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}
            <div className="bg-gray-50 dark:bg-slate-800/50 rounded-lg p-4">
              <TimingsSection
                key={`timings-${clinic.id}-${clinic.visitDuration}`}
                clinicId={clinic.id}
                initialTimings={clinic.timings}
                visitDuration={clinic.visitDuration || 10}
                onTimingsChange={(timings) => {
                  // Deep clone timings to ensure isolation between clinics
                  const isolatedTimings = JSON.parse(JSON.stringify(timings));
                  updateClinicTimings(clinic.id, isolatedTimings);
                }}
                compact={true}
              />
            </div>
          </div>
        </div>
      ))}

      {/* Global Timing Conflicts Warning */}
      {timingConflicts.length > 0 && (
        <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-r-lg mb-4">
          <div className="flex items-start">
            <AlertTriangle className="w-6 h-6 text-red-600 mr-3 mt-0.5" />
            <div className="flex-1">
              <h4 className="text-base font-semibold text-red-800 mb-2">
                Schedule Conflict Warning
              </h4>
              <p className="text-sm text-red-700 mb-2">
                The following clinics have overlapping schedules. Please adjust the timings to avoid conflicts:
              </p>
              <ul className="text-sm text-red-700 space-y-1 list-disc list-inside">
                {timingConflicts.map((conflict, idx) => (
                  <li key={idx}>{conflict.message}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Add Clinic Button */}
      <button
        type="button"
        onClick={addClinic}
        className="w-full py-4 border-2 border-dashed border-[#38b6ff] rounded-lg text-[#38b6ff] hover:bg-blue-50 transition-colors flex items-center justify-center gap-2 font-medium"
      >
        <Plus className="w-5 h-5" />
        Add Another Clinic
      </button>

      {/* Hidden input to store all clinics data - updated via useEffect */}
      <input
        type="hidden"
        name="clinicsData"
        value={JSON.stringify(clinics.map(clinic => ({
          id: clinic.id,
          clinicName: clinic.clinicName ? String(clinic.clinicName).trim() : '',
          consultationFee: clinic.consultationFee ? (parseFloat(clinic.consultationFee) || 0) : 0,
          visitDuration: parseInt(clinic.visitDuration, 10) || 10,
          city: clinic.city ? String(clinic.city).trim() : '',
          address: clinic.address ? String(clinic.address).trim() : '',
          coordinates: clinic.coordinates || null,
          timings: clinic.timings || {}
        })))}
        key={`clinics-data-${clinics.map(c => `${c.id}-${c.city}-${c.address}-${c.consultationFee}`).join('-')}`}
      />
    </div>
  );
};

export default MultipleClinicsForm;

