import { useState } from 'react';
import { Plus, Trash2, Building, DollarSign, MapPin, Clock } from 'lucide-react';
import AddressPicker from './AddressPicker';
import TimingsSection from './TimingsSection';

const MultipleClinicsForm = ({ validationErrors, onClinicsChange }) => {
  const [clinics, setClinics] = useState([
    {
      id: 1,
      clinicName: '',
      consultationFee: '',
      city: '',
      address: '',
      coordinates: null,
      timings: {
        monday: { start: '09:00', end: '17:00', isAvailable: true },
        tuesday: { start: '09:00', end: '17:00', isAvailable: true },
        wednesday: { start: '09:00', end: '17:00', isAvailable: true },
        thursday: { start: '09:00', end: '17:00', isAvailable: true },
        friday: { start: '09:00', end: '17:00', isAvailable: true },
        saturday: { start: '10:00', end: '14:00', isAvailable: true },
        sunday: { start: '', end: '', isAvailable: false }
      }
    }
  ]);

  const addClinic = () => {
    const newClinic = {
      id: Date.now(),
      clinicName: '',
      consultationFee: '',
      city: '',
      address: '',
      coordinates: null,
      timings: {
        monday: { start: '09:00', end: '17:00', isAvailable: true },
        tuesday: { start: '09:00', end: '17:00', isAvailable: true },
        wednesday: { start: '09:00', end: '17:00', isAvailable: true },
        thursday: { start: '09:00', end: '17:00', isAvailable: true },
        friday: { start: '09:00', end: '17:00', isAvailable: true },
        saturday: { start: '10:00', end: '14:00', isAvailable: true },
        sunday: { start: '', end: '', isAvailable: false }
      }
    };
    setClinics([...clinics, newClinic]);
    if (onClinicsChange) {
      onClinicsChange([...clinics, newClinic]);
    }
  };

  const removeClinic = (id) => {
    if (clinics.length > 1) {
      const updated = clinics.filter(clinic => clinic.id !== id);
      setClinics(updated);
      if (onClinicsChange) {
        onClinicsChange(updated);
      }
    }
  };

  const updateClinic = (id, field, value) => {
    const updated = clinics.map(clinic => {
      if (clinic.id === id) {
        return { ...clinic, [field]: value };
      }
      return clinic;
    });
    setClinics(updated);
    if (onClinicsChange) {
      onClinicsChange(updated);
    }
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
  };

  const handleAddressSelect = (id, data) => {
    const updated = clinics.map(clinic => {
      if (clinic.id === id) {
        const updatedClinic = {
          ...clinic,
          address: data.address || '',
          city: data.city || clinic.city, // Keep existing city if new one is null
          coordinates: data.coordinates || null
        };
        
        // Update city input field if it exists
        const cityInput = document.querySelector(`input[name="clinic_${id}_city"]`);
        if (cityInput && data.city) {
          cityInput.value = data.city;
          // Trigger input event to ensure form recognizes the change
          const event = new Event('input', { bubbles: true });
          cityInput.dispatchEvent(event);
        }
        
        return updatedClinic;
      }
      return clinic;
    });
    setClinics(updated);
    if (onClinicsChange) {
      onClinicsChange(updated);
    }
  };

  return (
    <div className="space-y-6">
      {clinics.map((clinic, index) => (
        <div key={clinic.id} className="bg-white rounded-xl p-6 shadow border border-gray-200">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center">
              <div className="w-8 h-8 rounded-full bg-[#38b6ff] flex items-center justify-center mr-3">
                <Building className="w-4 h-4 text-white" />
              </div>
              <h3 className="text-lg font-semibold text-gray-800">
                Clinic {index + 1}
              </h3>
            </div>
            {clinics.length > 1 && (
              <button
                type="button"
                onClick={() => removeClinic(clinic.id)}
                className="text-red-600 hover:text-red-800 flex items-center gap-2 px-3 py-1 rounded-lg hover:bg-red-50 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                Remove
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
                  className="pl-10 w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-[#38b6ff] focus:border-transparent"
                  placeholder="City Hospital"
                  required
                />
              </div>
            </div>

            {/* Consultation Fee */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Consultation Fee (PKR) <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <DollarSign className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="number"
                  name={`clinic_${clinic.id}_fee`}
                  value={clinic.consultationFee}
                  onChange={(e) => updateClinic(clinic.id, 'consultationFee', e.target.value)}
                  className="pl-10 w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-[#38b6ff] focus:border-transparent"
                  placeholder="2000"
                  min="0"
                  required
                />
              </div>
            </div>

            {/* City */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                City <span className="text-red-500">*</span>
                <span className="ml-2 text-xs font-normal text-gray-500">
                  (Auto-filled when location is selected)
                </span>
              </label>
              <input
                type="text"
                name={`clinic_${clinic.id}_city`}
                value={clinic.city}
                onChange={(e) => updateClinic(clinic.id, 'city', e.target.value)}
                className={`w-full px-4 py-3 rounded-lg border ${
                  validationErrors?.[`clinic_${index}_city`] 
                    ? 'border-red-300 focus:border-red-500 focus:ring-red-500' 
                    : 'border-gray-300 focus:ring-[#38b6ff]'
                } focus:ring-2 focus:border-transparent`}
                placeholder="Karachi"
                required
              />
              {validationErrors?.[`clinic_${index}_city`] && (
                <p className="mt-1 text-sm text-red-600">{validationErrors[`clinic_${index}_city`]}</p>
              )}
              {clinic.city && (
                <p className="mt-1 text-xs text-green-600">
                  ✓ City auto-filled: {clinic.city}
                </p>
              )}
            </div>

            {/* Address Section */}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Clinic Location <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none z-10">
                  <MapPin className="h-5 w-5 text-gray-400" />
                </div>
                <div className="pl-10">
                  <AddressPicker
                    onAddressSelect={(data) => handleAddressSelect(clinic.id, data)}
                    initialValue={clinic.address || ''}
                  />
                </div>
              </div>
              {/* Hidden inputs for form submission */}
              <input
                type="hidden"
                name={`clinic_${clinic.id}_address`}
                value={clinic.address || ''}
              />
              <input
                type="hidden"
                name={`clinic_${clinic.id}_coordinates`}
                value={clinic.coordinates ? JSON.stringify(clinic.coordinates) : ''}
              />
            </div>
          </div>

          {/* Timings for this clinic */}
          <div className="mt-6 border-t pt-6">
            <h4 className="text-sm font-medium text-gray-700 mb-4 flex items-center">
              <Clock className="w-4 h-4 mr-2" />
              Weekly Schedule for Clinic {index + 1}
            </h4>
            <div className="bg-gray-50 rounded-lg p-4">
              <TimingsSection
                key={`timings-${clinic.id}`}
                clinicId={clinic.id}
                initialTimings={clinic.timings}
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

      {/* Add Clinic Button */}
      <button
        type="button"
        onClick={addClinic}
        className="w-full py-4 border-2 border-dashed border-[#38b6ff] rounded-lg text-[#38b6ff] hover:bg-blue-50 transition-colors flex items-center justify-center gap-2 font-medium"
      >
        <Plus className="w-5 h-5" />
        Add Another Clinic
      </button>

      {/* Hidden input to store all clinics data */}
      <input
        type="hidden"
        name="clinicsData"
        value={JSON.stringify(clinics)}
      />
    </div>
  );
};

export default MultipleClinicsForm;

