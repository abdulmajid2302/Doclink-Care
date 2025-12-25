import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ProfessionalDetails from '../components/ProfessionalDetails';
import ClinicInformation from '../components/ClinicInformation';
import TimingsSection from '../components/TimingsSection';

const DoctorSignup = () => {
  const navigate = useNavigate();
  const formRef = useRef(null);
  const [loading, setLoading] = useState(false);
  const [addressData, setAddressData] = useState({});
  const [submissionStatus, setSubmissionStatus] = useState(null);
  const [formError, setFormError] = useState('');
  
  // Handle clinic address selection
  const handleAddressSelect = (data) => {
    setAddressData(data);
  };

  // Submit using FormData API (uncontrolled approach)[citation:3][citation:7]
const handleSubmit = async (e) => {
  e.preventDefault();
  setLoading(true);
  setFormError('');
  
  try {
    const formData = new FormData(formRef.current);
    
    // Basic validation for key fields before sending
    const requiredFields = ['name', 'email', 'phone', 'password', 'specialization', 'experience', 'consultationFee', 'city'];
    for (const field of requiredFields) {
      if (!formData.get(field)) {
        throw new Error(`Please fill the ${field} field.`);
      }
    }
    
    // Validate: Either PMDC number OR license file must be provided
    const pmdcNumber = formData.get('pmdcNumber');
    const licenseFile = formData.get('license');
    if (!pmdcNumber && !licenseFile) {
      throw new Error('Please provide either PMDC number or license certificate (at least one is required).');
    }
    
    // REMOVE ALL existing coordinate/address entries
    formData.delete('coordinates');
    formData.delete('latitude');
    formData.delete('longitude');
    formData.delete('address');
    
    // Add address data properly
    if (addressData.address) {
      // Add address as a simple string
      formData.append('address', addressData.address.toString());
      
      // Add coordinates PROPERLY
      if (addressData.coordinates && Array.isArray(addressData.coordinates)) {
        // Ensure coordinates are numbers, not strings
        const cleanCoords = addressData.coordinates.map(coord => 
          parseFloat(coord) || 0
        );
        
        // Send as proper JSON string
        formData.append('coordinates', JSON.stringify(cleanCoords));
        
        console.log('Sending coordinates:', cleanCoords);
        console.log('As JSON string:', JSON.stringify(cleanCoords));
      }
    }
    
    // Debug: Log what we're sending
    console.log('Final FormData entries:');
    for (let [key, value] of formData.entries()) {
      console.log(`${key}: ${value}`);
    }
    
    // Submit to API
    const response = await fetch(`${import.meta.env.VITE_API_URL}/api/doctor/signup`, {
      method: 'POST',
      body: formData,
    });

    const data = await response.json();
    
    if (response.ok) {
      setSubmissionStatus('pending');
      navigate('/doctor/pending', { state: { email: formData.get('email') } });
    } else {
      throw new Error(data.message || 'Registration failed');
    }
  } catch (error) {
    console.error('Registration error:', error);
    setFormError(error.message || 'Registration failed');
  } finally {
    setLoading(false);
  }
};
  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Doctor Registration
          </h1>
          <p className="text-gray-600">
            Register to join our medical network
          </p>
        </div>

        {formError && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
            {formError}
          </div>
        )}

        <form ref={formRef} onSubmit={handleSubmit} className="space-y-8">
          {/* Personal Information */}
<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
  <div>
    <label className="block text-sm font-medium mb-2">
      Full Name *
    </label>
    <input
      type="text"
      name="name"
      required
      className="w-full px-4 py-3 rounded-lg border border-gray-300"
      placeholder="Dr. John Smith"
    />
  </div>
  <div>
    <label className="block text-sm font-medium mb-2">
      Email Address *
    </label>
    <input
      type="email"
      name="email"
      required
      className="w-full px-4 py-3 rounded-lg border border-gray-300"
      placeholder="doctor@example.com"
    />
  </div>
  
  {/* Add these new fields */}
  <div>
    <label className="block text-sm font-medium mb-2">
      Phone Number *
    </label>
    <input
      type="tel"
      name="phone"
      required
      className="w-full px-4 py-3 rounded-lg border border-gray-300"
      placeholder="+92 300 1234567"
    />
  </div>
  <div>
    <label className="block text-sm font-medium mb-2">
      Password *
    </label>
    <input
      type="password"
      name="password"
      required
      minLength="6"
      className="w-full px-4 py-3 rounded-lg border border-gray-300"
      placeholder="Minimum 6 characters"
    />
  </div>
</div>

          {/* Professional Details Component */}
          <ProfessionalDetails />

          {/* Clinic Information with Mapbox Address Picker */}
          <ClinicInformation onAddressSelect={handleAddressSelect} />

          {/* Timings Component */}
          <TimingsSection />

          {/* Submit Section */}
          <div className="flex justify-end space-x-4 pt-6">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="px-6 py-3 border border-gray-300 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-3 bg-[#7ed957] text-white rounded-lg disabled:opacity-50"
            >
              {loading ? 'Processing...' : 'Submit for Verification'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default DoctorSignup;