import { useRef, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import ProfessionalDetails from '../components/ProfessionalDetails';
import ClinicInformation from '../components/ClinicInformation';
import ClinicSelection from '../components/ClinicSelection';
import MultipleClinicsForm from '../components/MultipleClinicsForm';
import TimingsSection from '../components/TimingsSection';
import { AlertCircle, CheckCircle, ChevronRight, ChevronLeft } from 'lucide-react';

const DoctorSignup = () => {
  const navigate = useNavigate();
  const formRef = useRef(null);
  const [loading, setLoading] = useState(false);
  const [addressData, setAddressData] = useState({});
  const [formError, setFormError] = useState('');
  const [validationErrors, setValidationErrors] = useState({});
  const [currentStep, setCurrentStep] = useState(1);
  const [completedSteps, setCompletedSteps] = useState(new Set([1]));
  const [clinicType, setClinicType] = useState('single'); // 'single' or 'multiple'
  const [multipleClinics, setMultipleClinics] = useState([]);

  // Handle clinic address selection and auto-fill city
  const handleAddressSelect = (data) => {
    setAddressData(data);
    
    // Auto-fill city field if city is available in address data
    if (data.city && formRef.current) {
      const cityField = formRef.current.querySelector('[name="city"]');
      if (cityField) {
        cityField.value = data.city;
        // Clear any validation errors for city
        setValidationErrors(prev => ({ ...prev, city: undefined }));
      }
    }
  };

  // Validate specific step
  const validateStep = (step) => {
    const errors = {};
    
    // Check if form ref exists
    if (!formRef.current) {
      return errors;
    }
    
    const formData = new FormData(formRef.current);

    switch (step) {
      case 1: // Personal Information
        const name = formData.get('name');
        const email = formData.get('email');
        const phone = formData.get('phone');
        const password = formData.get('password');

        if (!name || name.trim().length < 2) {
          errors.name = 'Full name must be at least 2 characters';
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!email || !emailRegex.test(email)) {
          errors.email = 'Please enter a valid email address';
        }

        const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
        if (!phone || !phoneRegex.test(phone.replace(/\s/g, ''))) {
          errors.phone = 'Please enter a valid phone number';
        }

        if (!password || password.length < 8) {
          errors.password = 'Password must be at least 8 characters';
        } else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(password)) {
          errors.password = 'Password must contain uppercase, lowercase, and numbers';
        }
        break;

      case 2: // Professional Details
        const specialization = formData.get('specialization');
        const experience = formData.get('experience');
        const pmdcNumber = formData.get('pmdcNumber');
        const licenseFile = formData.get('license');

        if (!specialization) {
          errors.specialization = 'Specialization is required';
        }

        if (!experience || parseInt(experience) < 0) {
          errors.experience = 'Please enter valid experience in years';
        }

        // Either PMDC or License required
        const cleanedPmdc = pmdcNumber ? pmdcNumber.trim().toUpperCase() : '';
        const hasValidPmdc = cleanedPmdc && cleanedPmdc.length >= 6;
        const hasLicense = licenseFile && licenseFile.size > 0;

        if (!hasValidPmdc && !hasLicense) {
          errors.verification = 'Please provide either a PMDC number (minimum 6 characters) OR upload a license certificate. At least one is required.';
        } else if (cleanedPmdc && cleanedPmdc.length > 0 && cleanedPmdc.length < 6) {
          errors.pmdcNumber = 'PMDC number must be at least 6 characters long';
        }
        break;

      case 3: // Clinic Selection
        const selectedClinicType = formData.get('clinicType');
        if (!selectedClinicType || (selectedClinicType !== 'single' && selectedClinicType !== 'multiple')) {
          errors.clinicType = 'Please select whether you practice at single or multiple clinics';
        }
        break;

      case 4: // Clinic Information
        const selectedType = formData.get('clinicType') || clinicType;
        
        if (selectedType === 'single') {
          const consultationFee = formData.get('consultationFee');
          const city = formData.get('city');

          if (!consultationFee || parseFloat(consultationFee) <= 0) {
            errors.consultationFee = 'Please enter a valid consultation fee';
          }

          if (!city || city.trim().length < 2) {
            errors.city = 'City is required';
          }

          if (!addressData.address) {
            errors.address = 'Please select a clinic address from the map';
          }
        } else if (selectedType === 'multiple') {
          const clinicsData = formData.get('clinicsData');
          if (!clinicsData) {
            errors.clinics = 'Please add at least one clinic';
          } else {
            try {
              const clinics = JSON.parse(clinicsData);
              if (!Array.isArray(clinics) || clinics.length === 0) {
                errors.clinics = 'Please add at least one clinic';
              } else {
                clinics.forEach((clinic, index) => {
                  if (!clinic.clinicName || clinic.clinicName.trim().length === 0) {
                    errors[`clinic_${index}_name`] = `Clinic ${index + 1}: Name is required`;
                  }
                  if (!clinic.consultationFee || parseFloat(clinic.consultationFee) <= 0) {
                    errors[`clinic_${index}_fee`] = `Clinic ${index + 1}: Consultation fee is required`;
                  }
                  if (!clinic.city || clinic.city.trim().length < 2) {
                    errors[`clinic_${index}_city`] = `Clinic ${index + 1}: City is required`;
                  }
                  if (!clinic.address || clinic.address.trim().length === 0) {
                    errors[`clinic_${index}_address`] = `Clinic ${index + 1}: Address is required`;
                  }
                });
              }
            } catch (e) {
              errors.clinics = 'Invalid clinic data format';
            }
          }
        }
        break;

      case 5: // Timings & Terms (only for single clinic)
        const clinicTypeForTimings = formData.get('clinicType') || clinicType;
        if (clinicTypeForTimings === 'single') {
          // Timings validation for single clinic is handled in TimingsSection
        }
        const termsCheckbox = formRef.current.querySelector('[name="terms"]');
        if (!termsCheckbox || !termsCheckbox.checked) {
          errors.terms = 'You must accept the terms and conditions';
        }
        break;
    }

    return errors;
  };

  // Handle step navigation
  const goToStep = (step) => {
    const maxSteps = clinicType === 'multiple' ? 5 : 5; // Both have 5 steps, but step 4 differs
    if (step < 1 || step > maxSteps) return;
    
    // Validate current step before moving forward
    if (step > currentStep) {
      const errors = validateStep(currentStep);
      if (Object.keys(errors).length > 0) {
        setValidationErrors(errors);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      
      // Mark current step as completed
      setCompletedSteps(prev => new Set([...prev, currentStep, step]));
    }
    
    setCurrentStep(step);
    setValidationErrors({});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Handle form submission - UPDATED VERSION
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setFormError('');
    setValidationErrors({});

    try {
      // Debug: Log all form fields before validation
      const debugFormData = new FormData(formRef.current);
      console.log('Form data before submission:');
      for (let [key, value] of debugFormData.entries()) {
        console.log(`${key}: ${value}`);
      }

      // Ensure user is on final step before allowing submission
      const finalStep = 5;
      if (currentStep !== finalStep) {
        // Navigate to final step if not already there
        setCurrentStep(finalStep);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        throw new Error('Please complete all steps before submitting. You are being taken to the final step.');
      }

      // Validate all steps - all fields are now in DOM (hidden but accessible)
      const allErrors = {};
      let hasErrors = false;
      
      // Validate each step
      for (let step = 1; step <= finalStep; step++) {
        const stepErrors = validateStep(step);
        if (Object.keys(stepErrors).length > 0) {
          Object.assign(allErrors, stepErrors);
          hasErrors = true;
        }
      }

      if (hasErrors) {
        setValidationErrors(allErrors);
        
        // Find the earliest step with errors
        let earliestErrorStep = 1;
        if (allErrors.name || allErrors.email || allErrors.phone || allErrors.password) {
          earliestErrorStep = 1;
        } else if (allErrors.specialization || allErrors.experience || allErrors.verification) {
          earliestErrorStep = 2;
        } else if (allErrors.clinicType) {
          earliestErrorStep = 3;
        } else if (allErrors.consultationFee || allErrors.city || allErrors.address || allErrors.clinics) {
          earliestErrorStep = 4;
        } else if (allErrors.terms) {
          earliestErrorStep = 5;
        }
        
        // Navigate to the step with errors
        if (earliestErrorStep !== currentStep) {
          setCurrentStep(earliestErrorStep);
        }
        
        window.scrollTo({ top: 0, behavior: 'smooth' });
        throw new Error(`Please fix the form errors in Step ${earliestErrorStep}`);
      }

      const formData = new FormData(formRef.current);
      
      // Get clinic type
      const selectedClinicType = formData.get('clinicType') || clinicType;
      formData.append('clinicType', selectedClinicType);
      
      // Clean PMDC number
      const pmdcNumber = formData.get('pmdcNumber');
      if (pmdcNumber) {
        formData.set('pmdcNumber', pmdcNumber.trim().toUpperCase());
      }

      // Handle clinic data based on type
      if (selectedClinicType === 'single') {
        // Single clinic - use existing logic
        if (addressData.address) {
          formData.delete('address');
          formData.delete('coordinates');
          formData.append('address', addressData.address.toString());
          
          if (addressData.coordinates && Array.isArray(addressData.coordinates)) {
            const cleanCoords = addressData.coordinates.map(coord => parseFloat(coord) || 0);
            formData.append('coordinates', JSON.stringify(cleanCoords));
          }
        }

        // FIX: Ensure all single clinic fields are included
        // Ensure city is included
        const cityField = formRef.current.querySelector('[name="city"]');
        if (cityField && cityField.value) {
          formData.set('city', cityField.value.trim());
        } else {
          // If city field not found or empty, set empty string
          formData.set('city', '');
        }

        // Ensure consultation fee is included
        const feeField = formRef.current.querySelector('[name="consultationFee"]');
        if (feeField && feeField.value) {
          formData.set('consultationFee', feeField.value);
        }

        // Ensure clinic name is included
        const clinicNameField = formRef.current.querySelector('[name="clinicName"]');
        if (clinicNameField && clinicNameField.value) {
          formData.set('clinicName', clinicNameField.value.trim());
        } else {
          formData.set('clinicName', '');
        }

        // Add timings data for single clinic
        const hiddenTimingsInput = formRef.current.querySelector('input[name="timings"][type="hidden"]');
        let timingsValue;
        
        if (hiddenTimingsInput && hiddenTimingsInput.value) {
          timingsValue = hiddenTimingsInput.value;
        } else {
          const timingsData = {};
          const timingsInputs = formRef.current.querySelectorAll('input[name^="timings."]');
          timingsInputs.forEach(input => {
            const nameParts = input.name.split('.');
            if (nameParts.length === 3) {
              const [_, day, field] = nameParts;
              if (!timingsData[day]) timingsData[day] = { start: '', end: '', isAvailable: false };
              timingsData[day][field] = input.value;
              if (field === 'start' || field === 'end') {
                timingsData[day].isAvailable = !!(timingsData[day].start && timingsData[day].end);
              }
            }
          });
          timingsValue = JSON.stringify(timingsData);
        }
        
        formData.append('timings', timingsValue);
      } else if (selectedClinicType === 'multiple') {
        // Multiple clinics - extract from clinicsData
        const clinicsDataInput = formRef.current.querySelector('input[name="clinicsData"][type="hidden"]');
        if (clinicsDataInput && clinicsDataInput.value) {
          try {
            const clinics = JSON.parse(clinicsDataInput.value);
            // Format clinics for backend
            const formattedClinics = clinics.map(clinic => ({
              clinicName: clinic.clinicName || '',
              consultationFee: parseFloat(clinic.consultationFee) || 0,
              city: clinic.city || '',
              address: clinic.address || '',
              coordinates: clinic.coordinates || [0, 0],
              timings: clinic.timings || {}
            }));
            formData.append('clinics', JSON.stringify(formattedClinics));
          } catch (e) {
            throw new Error('Invalid clinic data format');
          }
        } else {
          throw new Error('No clinic data found. Please add at least one clinic.');
        }
        
        // For multiple clinics, ensure single clinic fields are not sent or sent as empty
        formData.set('city', '');
        formData.set('address', '');
        formData.set('coordinates', '');
        formData.set('consultationFee', '');
        formData.set('clinicName', '');
      }

      // Handle terms checkbox - ensure it's sent correctly to backend
      const termsCheckbox = formRef.current.querySelector('[name="terms"]');
      if (!termsCheckbox) {
        throw new Error('Terms checkbox not found. Please refresh the page and try again.');
      }
      
      // Remove any existing terms value and set it explicitly based on checkbox state
      formData.delete('terms');
      if (termsCheckbox.checked) {
        formData.append('terms', 'true');
      }

      // Debug: Log final form data being sent
      console.log('Final form data being sent:');
      for (let [key, value] of formData.entries()) {
        console.log(`${key}: ${value}`);
      }

      // Get API URL with fallback
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

      // Submit to API
      let response;
      try {
        response = await fetch(`${API_URL}/api/doctor/signup`, {
          method: 'POST',
          credentials: 'include',
          body: formData,
        });
      } catch (networkError) {
        // Handle network errors (connection failed, CORS, etc.)
        const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
        throw new Error(
          `Unable to connect to the backend server at ${API_URL}. ` +
          `Please ensure the backend server is running. ` +
          `Start it by running 'npm start' in the backend directory.`
        );
      }

      // Check if response is ok before parsing JSON
      let data;
      try {
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          data = await response.json();
        } else {
          // If response is not JSON, get text
          const text = await response.text();
          throw new Error(text || `Server returned an error (${response.status})`);
        }
      } catch (parseError) {
        if (response.status === 0) {
          throw new Error('Unable to connect to the server. Please ensure the backend is running.');
        }
        throw new Error(`Server error: ${response.status} ${response.statusText || 'Unknown error'}`);
      }

      if (response.ok) {
        // Clear local storage
        localStorage.removeItem('doctorSignupDraft');
        
        // Navigate to pending page
        navigate('/doctor/pending', { 
          state: { 
            email: formData.get('email'),
            timestamp: new Date().toISOString()
          },
          replace: true 
        });
      } else {
        // Handle different error types from backend
        const errorMessage = data?.message || data?.error || `Registration failed (${response.status})`;
        const fieldError = data?.field;
        
        // If there's a specific field error, add it to validation errors and navigate to correct step
        if (fieldError && data.message) {
          let targetStep = currentStep;
          
          // Navigate to the step containing the error field
          if (fieldError === 'email') {
            targetStep = 1; // Email is in step 1
            setValidationErrors(prev => ({ ...prev, email: data.message }));
          } else if (fieldError === 'pmdcNumber') {
            targetStep = 2; // PMDC is in step 2
            setValidationErrors(prev => ({ ...prev, pmdcNumber: data.message }));
          } else if (fieldError === 'both') {
            // Both email and PMDC exist - show errors on both steps
            setValidationErrors(prev => ({ 
              ...prev, 
              email: 'This email address is already registered.',
              pmdcNumber: 'This PMDC number is already registered.'
            }));
            targetStep = 1; // Start with step 1
          }
          
          // Navigate to the step with the error
          if (targetStep !== currentStep) {
            setCurrentStep(targetStep);
          }
        }
        
        throw new Error(errorMessage);
      }

    } catch (error) {
      // Set user-friendly error message
      let errorMessage = error.message || 'Registration failed. Please try again.';
      
      // Provide more specific error messages
      if (errorMessage.includes('Unable to connect') || errorMessage.includes('backend server')) {
        // Keep the detailed message about starting the backend
        errorMessage = error.message;
      } else if (errorMessage.includes('network') || errorMessage.includes('fetch')) {
        const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
        errorMessage = `Network error: Unable to connect to the backend server at ${API_URL}. Please ensure the backend server is running. Start it by running 'npm start' in the backend directory.`;
      } else if (errorMessage.includes('already exists')) {
        // Keep the specific error message from backend (it's already detailed)
        // Don't override it with a generic message
      } else if (errorMessage.includes('validation') || errorMessage.includes('required')) {
        errorMessage = 'Please fill in all required fields correctly.';
      } else if (errorMessage.includes('city')) {
        // Specific error message for city field
        errorMessage = 'City field is required. Please make sure to select a valid address from the map.';
      }
      
      setFormError(errorMessage);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setLoading(false);
    }
  };

  // Auto-save form data
  useEffect(() => {
    const saveFormData = () => {
      const formElements = formRef.current?.elements;
      if (!formElements) return;
      
      const data = {};
      Array.from(formElements).forEach(element => {
        if (element.name && !element.name.includes('password')) {
          data[element.name] = element.value;
        }
      });
      
      localStorage.setItem('doctorSignupDraft', JSON.stringify(data));
    };

    const form = formRef.current;
    if (form) {
      form.addEventListener('change', saveFormData);
      form.addEventListener('input', saveFormData);
      
      // Load saved data
      const savedData = localStorage.getItem('doctorSignupDraft');
      if (savedData) {
        const parsedData = JSON.parse(savedData);
        Object.entries(parsedData).forEach(([name, value]) => {
          const element = form.elements[name];
          if (element) element.value = value;
        });
      }
      
      return () => {
        form.removeEventListener('change', saveFormData);
        form.removeEventListener('input', saveFormData);
      };
    }
  }, []);

  // Clear saved data on page unload
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (!loading) {
        localStorage.removeItem('doctorSignupDraft');
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [loading]);

  // Progress steps
  const steps = [
    { number: 1, title: 'Personal', icon: '👤' },
    { number: 2, title: 'Professional', icon: '🎓' },
    { number: 3, title: 'Clinic Type', icon: '🏥' },
    { number: 4, title: 'Clinic Details', icon: '📍' },
    { number: 5, title: 'Terms', icon: '✅' }
  ];

  // Filter errors for current step display
  const getCurrentStepErrors = () => {
    const filteredErrors = {};
    
    Object.entries(validationErrors).forEach(([field, message]) => {
      if (currentStep === 1 && ['name', 'email', 'phone', 'password'].includes(field)) {
        filteredErrors[field] = message;
      } else if (currentStep === 2 && ['specialization', 'experience', 'pmdcNumber', 'verification', 'licenseFile'].includes(field)) {
        filteredErrors[field] = message;
      } else if (currentStep === 3 && ['clinicType'].includes(field)) {
        filteredErrors[field] = message;
      } else if (currentStep === 4 && ['consultationFee', 'city', 'address', 'clinics'].includes(field) || field.startsWith('clinic_')) {
        filteredErrors[field] = message;
      } else if (currentStep === 5 && ['terms'].includes(field)) {
        filteredErrors[field] = message;
      }
    });
    return filteredErrors;
  };
  const currentStepErrors = getCurrentStepErrors();

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">
            Doctor Registration
          </h1>
          <p className="text-gray-600">
            Complete all steps to join our medical network
          </p>
        </div>

        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            {steps.map((step, index) => {
              const isActive = currentStep === step.number;
              const isCompleted = completedSteps.has(step.number);
              const canClick = completedSteps.has(step.number) || step.number <= currentStep;
              
              return (
                <button
                  key={step.number}
                  type="button"
                  onClick={() => canClick && goToStep(step.number)}
                  disabled={!canClick}
                  className={`flex flex-col items-center flex-1 ${!canClick ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                >
                  <div className={`
                    w-10 h-10 rounded-full flex items-center justify-center mb-2
                    ${isCompleted ? 'bg-[#7ed957] text-white' : 
                      isActive ? 'bg-[#38b6ff] text-white' : 
                      'bg-gray-200 text-gray-500'}
                    transition-all duration-300
                  `}>
                    {isCompleted ? (
                      <CheckCircle className="w-5 h-5" />
                    ) : (
                      <span>{step.icon}</span>
                    )}
                  </div>
                  <span className={`text-sm font-medium
                    ${isActive ? 'text-[#38b6ff]' : 
                      isCompleted ? 'text-[#7ed957]' : 
                      'text-gray-500'}
                  `}>
                    {step.title}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="relative">
            <div className="absolute top-0 left-0 h-1 bg-gray-200 w-full -z-10"></div>
            <div 
              className="absolute top-0 left-0 h-1 bg-[#38b6ff] transition-all duration-300 -z-10"
              style={{ width: `${((currentStep - 1) / 4) * 100}%` }}
            ></div>
          </div>
        </div>

        {/* Main Error - Improved UI */}
        {formError && (
          <div className="mb-6 bg-gradient-to-r from-red-50 to-red-100 border-2 border-red-300 rounded-lg shadow-md p-5 transition-all duration-300">
            <div className="flex items-start">
              <div className="flex-shrink-0">
                <AlertCircle className="h-6 w-6 text-red-600" />
              </div>
              <div className="ml-4 flex-1">
                <h3 className="text-lg font-semibold text-red-800 mb-2">
                  Registration Error
                </h3>
                <p className="text-red-700 text-base leading-relaxed">{formError}</p>
                {Object.keys(validationErrors).length > 0 && (
                  <div className="mt-3 pt-3 border-t border-red-200">
                    <p className="text-red-600 text-sm font-medium">
                      Found {Object.keys(validationErrors).length} validation error{Object.keys(validationErrors).length !== 1 ? 's' : ''} in the form. Please fix them to continue.
                    </p>
                  </div>
                )}
                <div className="mt-4 flex items-center text-sm text-red-600">
                  <span className="inline-flex items-center">
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Please review the form and try again
                  </span>
                </div>
              </div>
              <button
                onClick={() => setFormError('')}
                className="ml-4 flex-shrink-0 text-red-400 hover:text-red-600 transition-colors"
                aria-label="Dismiss error"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>
        )}

        {/* Step Errors - Show only errors for current step */}
        {Object.keys(currentStepErrors).length > 0 && (
          <div className="mb-6 bg-yellow-50 border-l-4 border-yellow-500 p-4 rounded-r">
            <div className="flex items-start">
              <AlertCircle className="h-5 w-5 text-yellow-600 mr-3 mt-0.5" />
              <div>
                <h3 className="text-sm font-medium text-yellow-800 mb-2">
                  Please fix the following errors in this step:
                </h3>
                <ul className="text-sm text-yellow-700 space-y-1">
                  {Object.entries(currentStepErrors).map(([field, message]) => (
                    <li key={field} className="flex items-start">
                      <span className="inline-block w-2 h-2 bg-yellow-600 rounded-full mt-1.5 mr-2"></span>
                      <span>{message}</span>
                    </li>
                  ))}
                </ul>
                
                {/* Show hint for errors in other steps */}
                {Object.keys(validationErrors).length > Object.keys(currentStepErrors).length && (
                  <p className="text-yellow-600 text-xs mt-3">
                    Note: There are {Object.keys(validationErrors).length - Object.keys(currentStepErrors).length} more error{Object.keys(validationErrors).length - Object.keys(currentStepErrors).length !== 1 ? 's' : ''} in other steps. Please check all steps before submitting.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        <form ref={formRef} onSubmit={handleSubmit} className="space-y-6">
          {/* Step 1: Personal Information - Always render but hide when not active */}
          <div className={currentStep === 1 ? '' : 'hidden'}>
            <div className="bg-white rounded-xl shadow-md p-6">
              <div className="mb-6 pb-4 border-b border-gray-200">
                <h2 className="text-2xl font-semibold text-gray-800">Personal Information</h2>
                <p className="text-gray-600 mt-1">Please provide your basic contact details.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    name="name"
                    required
                    className={`w-full px-4 py-3 rounded-lg border ${validationErrors.name ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : 'border-gray-300 focus:border-[#38b6ff] focus:ring-[#38b6ff]'} focus:ring-2 focus:ring-opacity-50`}
                    placeholder="Dr. John Smith"
                    onChange={() => setValidationErrors(prev => ({ ...prev, name: undefined }))}
                  />
                  {validationErrors.name && (
                    <p className="mt-1 text-sm text-red-600">{validationErrors.name}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    name="email"
                    required
                    className={`w-full px-4 py-3 rounded-lg border ${validationErrors.email ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : 'border-gray-300 focus:border-[#38b6ff] focus:ring-[#38b6ff]'} focus:ring-2 focus:ring-opacity-50`}
                    placeholder="doctor@example.com"
                    onChange={() => setValidationErrors(prev => ({ ...prev, email: undefined }))}
                  />
                  {validationErrors.email && (
                    <p className="mt-1 text-sm text-red-600">{validationErrors.email}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    required
                    className={`w-full px-4 py-3 rounded-lg border ${validationErrors.phone ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : 'border-gray-300 focus:border-[#38b6ff] focus:ring-[#38b6ff]'} focus:ring-2 focus:ring-opacity-50`}
                    placeholder="+92 300 1234567"
                    onChange={() => setValidationErrors(prev => ({ ...prev, phone: undefined }))}
                  />
                  {validationErrors.phone && (
                    <p className="mt-1 text-sm text-red-600">{validationErrors.phone}</p>
                  )}
                  <p className="mt-1 text-xs text-gray-500">Include country code (e.g., +92 for Pakistan)</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Password *
                  </label>
                  <input
                    type="password"
                    name="password"
                    required
                    minLength="8"
                    className={`w-full px-4 py-3 rounded-lg border ${validationErrors.password ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : 'border-gray-300 focus:border-[#38b6ff] focus:ring-[#38b6ff]'} focus:ring-2 focus:ring-opacity-50`}
                    placeholder="Minimum 8 characters"
                    onChange={() => setValidationErrors(prev => ({ ...prev, password: undefined }))}
                  />
                  {validationErrors.password && (
                    <p className="mt-1 text-sm text-red-600">{validationErrors.password}</p>
                  )}
                  <p className="mt-1 text-xs text-gray-500">Must contain uppercase, lowercase, and numbers</p>
                </div>
              </div>
            </div>
          </div>

          {/* Step 2: Professional Details - Always render but hide when not active */}
          <div className={currentStep === 2 ? '' : 'hidden'}>
            <ProfessionalDetails validationErrors={validationErrors} />
          </div>

          {/* Step 3: Clinic Selection - Always render but hide when not active */}
          <div className={currentStep === 3 ? '' : 'hidden'}>
            <ClinicSelection 
              onSelectionChange={(type) => {
                setClinicType(type);
                // Clear multiple clinics when switching to single
                if (type === 'single') {
                  setMultipleClinics([]);
                }
              }}
              validationErrors={validationErrors}
            />
          </div>

          {/* Step 4: Clinic Information - Always render but hide when not active */}
          <div className={currentStep === 4 ? '' : 'hidden'}>
            {clinicType === 'single' ? (
              <ClinicInformation 
                onAddressSelect={handleAddressSelect} 
                validationErrors={validationErrors}
              />
            ) : (
              <MultipleClinicsForm
                validationErrors={validationErrors}
                onClinicsChange={setMultipleClinics}
              />
            )}
          </div>

          {/* Step 5: Timings (single only) & Terms - Always render but hide when not active */}
          <div className={currentStep === 5 ? '' : 'hidden'}>
            {clinicType === 'single' && (
              <TimingsSection />
            )}
              
            {/* Terms and Conditions */}
            <div className="bg-white rounded-xl shadow-md p-6">
              <div className="mb-6 pb-4 border-b border-gray-200">
                <h2 className="text-2xl font-semibold text-gray-800">Terms & Conditions</h2>
                <p className="text-gray-600 mt-1">Please review and accept our terms.</p>
              </div>
              
              <div className="bg-gray-50 p-6 rounded-lg mb-6">
                <h3 className="font-semibold text-gray-800 mb-3">Medical Connect Platform Agreement</h3>
                <div className="space-y-3 text-sm text-gray-600 max-h-60 overflow-y-auto pr-2">
                  <p>1. I certify that all information provided is accurate and truthful to the best of my knowledge.</p>
                  <p>2. I am a licensed medical professional authorized to practice in my jurisdiction.</p>
                  <p>3. I agree to maintain patient confidentiality and adhere to medical ethics.</p>
                  <p>4. I understand that my account will be verified by administrators before approval.</p>
                  <p>5. I agree to provide timely responses to patient inquiries through the platform.</p>
                  <p>6. I acknowledge that I am responsible for the accuracy of my schedule and availability.</p>
                  <p>7. I understand that fees displayed on my profile are binding for consultations.</p>
                  <p>8. I agree to comply with all applicable laws and regulations.</p>
                </div>
              </div>
              
              <div className="flex items-start">
                <input
                  type="checkbox"
                  id="terms"
                  name="terms"
                  value="true"
                  className={`mt-1 h-4 w-4 text-[#7ed957] rounded focus:ring-[#38b6ff] ${validationErrors.terms ? 'border-red-300' : 'border-gray-300'}`}
                  onChange={() => setValidationErrors(prev => ({ ...prev, terms: undefined }))}
                />
                <label htmlFor="terms" className="ml-3 text-sm text-gray-700">
                  I have read and agree to the Terms of Service and Privacy Policy. I certify that I am a licensed medical professional and all information provided is accurate.
                </label>
              </div>
              {validationErrors.terms && (
                <p className="mt-2 text-sm text-red-600">{validationErrors.terms}</p>
              )}
            </div>
          </div>

          {/* Navigation Buttons */}
          <div className="flex justify-between pt-6">
            <div>
              {currentStep > 1 && (
                <button
                  type="button"
                  onClick={() => goToStep(currentStep - 1)}
                  className="flex items-center px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition duration-200"
                >
                  <ChevronLeft className="w-4 h-4 mr-2" />
                  Back
                </button>
              )}
            </div>
            
            <div className="space-x-4">
              <button
                type="button"
                onClick={() => navigate('/')}
                className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition duration-200"
              >
                Cancel
              </button>
              
              {currentStep < 4 ? (
                <button
                  type="button"
                  onClick={() => goToStep(currentStep + 1)}
                  className="flex items-center px-6 py-3 bg-[#38b6ff] text-white rounded-lg hover:bg-[#2a9bdb] transition duration-200"
                >
                  Next Step
                  <ChevronRight className="w-4 h-4 ml-2" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-3 bg-[#7ed957] text-white rounded-lg hover:bg-[#6bc946] disabled:opacity-50 disabled:cursor-not-allowed transition duration-200 flex items-center"
                >
                  {loading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                      Processing...
                    </>
                  ) : (
                    'Submit for Verification'
                  )}
                </button>
              )}
            </div>
          </div>
        </form>

        {/* Progress Indicator */}
        <div className="mt-8 text-center text-sm text-gray-500">
          Step {currentStep} of 4 • Fields marked with * are required
        </div>

        {/* Privacy Notice */}
        <div className="mt-8 text-center">
          <p className="text-xs text-gray-500">
            Your information is secured with 256-bit SSL encryption.
          </p>
          <p className="text-xs text-gray-400 mt-2">
            Need help? Contact support at{' '}
            <a href="mailto:support@medicalnetwork.com" className="text-[#38b6ff] hover:text-[#2a9bdb]">
              support@medicalnetwork.com
            </a>
          </p>
        </div>
      </div>
    </div>
  );
};

export default DoctorSignup;