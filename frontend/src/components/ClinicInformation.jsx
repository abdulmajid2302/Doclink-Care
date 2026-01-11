import { useState, useRef } from 'react';
import { Building, DollarSign, MapPin } from 'lucide-react';
import AddressPicker from './AddressPicker';

const ClinicInformation = ({ onAddressSelect, validationErrors }) => {
  const [addressData, setAddressData] = useState({});
  const cityInputRef = useRef(null);

  const handleAddressSelect = (data) => {
    setAddressData(data);
    
    // Auto-fill city field if city is available
    if (data.city && cityInputRef.current) {
      cityInputRef.current.value = data.city;
      // Trigger input event to ensure form recognizes the change
      const event = new Event('input', { bubbles: true });
      cityInputRef.current.dispatchEvent(event);
    }
    
    if (onAddressSelect) onAddressSelect(data);
  };

  return (
    <div className="bg-white rounded-xl p-6 shadow border mb-6">
      <div className="flex items-center mb-6">
        <div className="w-8 h-8 rounded-full bg-[#38b6ff] flex items-center justify-center mr-3">
          <Building className="w-4 h-4 text-white" />
        </div>
        <h2 className="text-xl font-semibold text-gray-800">Clinic Information</h2>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Clinic Name */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Clinic/Hospital Name
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Building className="h-5 w-5 text-gray-400" />
            </div>
            <input
              type="text"
              name="clinicName"
              className="pl-10 w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-[#38b6ff] focus:border-transparent"
              placeholder="City Hospital"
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
              name="consultationFee"
              required
              className="pl-10 w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-[#38b6ff] focus:border-transparent"
              placeholder="2000"
              min="0"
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
            ref={cityInputRef}
            type="text"
            name="city"
            required
            className={`w-full px-4 py-3 rounded-lg border ${
              validationErrors?.city 
                ? 'border-red-300 focus:border-red-500 focus:ring-red-500' 
                : 'border-gray-300 focus:ring-[#38b6ff]'
            } focus:ring-2 focus:border-transparent`}
            placeholder="Karachi"
          />
          {validationErrors?.city && (
            <p className="mt-1 text-sm text-red-600">{validationErrors.city}</p>
          )}
          {addressData.city && (
            <p className="mt-1 text-xs text-green-600">
              ✓ City auto-filled from selected location
            </p>
          )}
        </div>

        {/* Address Section */}
<div className="md:col-span-2">
  <label className="block text-sm font-medium text-gray-700 mb-2">
    Clinic Location <span className="text-red-500">*</span>
    <span className="ml-2 text-xs font-normal text-gray-500">
      (Search or click on the map to set location)
    </span>
  </label>
  <div className="relative">
    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none z-10">
      <MapPin className="h-5 w-5 text-gray-400" />
    </div>
    
    {/* Hidden input for form submission */}
    <input
      type="hidden"
      name="address"
      value={addressData.address || ''}
      readOnly
    />
    <input
      type="hidden"
      name="coordinates"
      value={addressData.coordinates ? JSON.stringify(addressData.coordinates) : ''}
      readOnly
    />
    {/* Mapbox Address Picker */}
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