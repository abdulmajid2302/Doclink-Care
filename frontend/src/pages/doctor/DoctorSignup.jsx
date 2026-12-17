import { useRef, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import ProfessionalDetails from '../../components/doctor/ProfessionalDetails';
import ClinicInformation from '../../components/doctor/ClinicInformation';
import ClinicSelection from '../../components/doctor/ClinicSelection';
import MultipleClinicsForm from '../../components/doctor/MultipleClinicsForm';
import TimingsSection, { getEnabledBlocks } from '../../components/doctor/TimingsSection';
import { AlertCircle, CheckCircle, ChevronRight, ChevronLeft, Eye, EyeOff } from 'lucide-react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { getErrorMessage, TOAST } from '../../utils/toastMessages';
import { formatCnicDisplay, parseCnicDigits, isValidCnic } from '../../utils/cnicFormat';
import { isValidConsultationFee } from '../../utils/consultationFee';
import { matchPakistaniCity, isKnownPakistaniCity } from '../../utils/pakistaniCities';
import { stripDoctorPrefix, formatDoctorName, getDoctorNameError } from '../../utils/doctorName';
import TurnstileWidget from '../../components/common/TurnstileWidget';
import { useT } from '../../i18n/useT';



const DoctorSignup = () => {
    const { t } = useT();
  const navigate = useNavigate();
  const formRef = useRef(null);
  const [loading, setLoading] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState('');
  const [addressData, setAddressData] = useState({});
  const [formError, setFormError] = useState('');
  const [validationErrors, setValidationErrors] = useState({});
  const [currentStep, setCurrentStep] = useState(1);
  const [completedSteps, setCompletedSteps] = useState(new Set([1]));
  const [clinicType, setClinicType] = useState('single'); // 'single' or 'multiple'
  const [multipleClinics, setMultipleClinics] = useState([]);
  const supportEmail = import.meta.env.VITE_SUPPORT_EMAIL || "contact@doclink.life";
  const [emailValue, setEmailValue] = useState('');
  const [idType, setIdType] = useState('cnic');
  const [cnicValue, setCnicValue] = useState('');
  const [passcodeValue, setPasscodeValue] = useState('');
  const [doctorName, setDoctorName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [phoneValue, setPhoneValue] = useState('');
  const [licenseFile, setLicenseFile] = useState(null);
  const [singleTimings, setSingleTimings] = useState({});
  const [singleVisitDuration, setSingleVisitDuration] = useState(10);
  const [singleCity, setSingleCity] = useState('');
  const [singleConsultationFee, setSingleConsultationFee] = useState('');
  const [pmdcValidationStatus, setPmdcValidationStatus] = useState(null); // 'checking', 'valid', 'invalid'

  // Handle phone change with strict Pakistani format rules
  const handlePhoneChange = (e) => {
    const value = e.target.value;

    // 1. Block + or +92
    if (value.includes('+')) {
      toast.error(TOAST.phoneUseLocalFormat);
      return;
    }
    // 2. Block 92 at start
    if (value.startsWith('92')) {
      toast.error(TOAST.phoneNoCountryCode);
      return;
    }
    // 3. Only digits allowed
    const numericValue = value.replace(/\D/g, '');
    // 4. Force leading zero
    if (numericValue.length > 0 && numericValue[0] !== '0') {
      toast.error(TOAST.phoneMustStartWithZero);
      // If they type '3' instead of '03', don't set the value
      return;
    }

    setPhoneValue(numericValue);
    setValidationErrors(prev => ({ ...prev, phone: undefined }));
  };
  // Allow free typing (names like Drain/Drake). Strip title only on blur/save.
  const handleNameChange = (e) => {
    setDoctorName(e.target.value);
    setValidationErrors(prev => ({ ...prev, name: undefined }));
  };

  const handleNameBlur = () => {
    const cleaned = stripDoctorPrefix(doctorName);
    if (cleaned !== doctorName.trim()) {
      setDoctorName(cleaned);
    }
  };

  // Real-time PMDC validation on blur
  const handlePmdcBlur = async (pmdcNumber) => {
    if (!pmdcNumber || pmdcNumber.trim().length < 6) {
      setPmdcValidationStatus(null);
      return;
    }

    setPmdcValidationStatus('checking');
    try {
      const data = await api(`/api/doctor/validate?pmdcNumber=${encodeURIComponent(pmdcNumber.trim())}`);
      if (data.success && !data.valid && data.errors?.pmdcNumber) {
        setPmdcValidationStatus('invalid');
        setValidationErrors(prev => ({ ...prev, pmdcNumber: data.errors.pmdcNumber }));
      } else {
        setPmdcValidationStatus('valid');
        setValidationErrors(prev => ({ ...prev, pmdcNumber: undefined }));
      }
    } catch (error) {
      console.error('PMDC validation error:', error);
      setPmdcValidationStatus(null);
    }
  };

  // Handle CNIC — digits only internally, dashed display (XXXXX-XXXXXXX-X)
  const handleCnicChange = (e) => {
    const digits = parseCnicDigits(e.target.value);
    setCnicValue(digits);
    setValidationErrors(prev => ({ ...prev, cnic: undefined }));
  };
  // Handle clinic address selection and auto-fill city
  const handleAddressSelect = (data) => {
    setAddressData(data);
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
      case 1: { // Personal Information
        const name = formData.get('name');
        const email = formData.get('email');
        const phone = formData.get('phone');
        const password = formData.get('password');
        const gender = formData.get('gender');
        const dob = formData.get('dob');

        const nameError = getDoctorNameError(name);
        if (nameError) {
          errors.name = nameError;
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!email || !emailRegex.test(email)) {
          errors.email = t('Please enter a valid email address');
        }

        if (!gender) {
          errors.gender = t('Gender is required');
        }

        if (!dob) {
          errors.dob = t('Date of birth is required');
        } else {
          const birthDate = new Date(dob);
          const today = new Date();
          let age = today.getFullYear() - birthDate.getFullYear();
          const monthDiff = today.getMonth() - birthDate.getMonth();
          if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
            age--;
          }
          if (age < 23 || age > 80) {
            errors.dob = t('Doctor must be between 23 and 80 years old');
          }
        }

        const idTypeField = formData.get('idType') || idType;
        if (idTypeField === 'passcode') {
          const passcode = formData.get('passcode');
          if (!passcode || passcode.trim().length < 6) {
            errors.passcode = t('Passcode must be at least 6 characters');
          }
        } else {
          const cleanedCnic = cnicValue || parseCnicDigits(formData.get('cnic'));
          if (!cleanedCnic) {
            errors.cnic = t('CNIC number is required');
          } else if (!isValidCnic(cleanedCnic)) {
            errors.cnic = t('CNIC must be exactly 13 digits (format: 42201-1234567-1)');
          }
        }
        // Pakistan phone validation - must be 11 digits starting with 0
        const cleanedPhone = phoneValue || (phone ? phone.replace(/\s/g, '') : '');
        const pkLocalRegex = /^0\d{10}$/;
        if (!cleanedPhone) {
          errors.phone = t('Phone number is required');
        } else if (!cleanedPhone.startsWith('0')) {
          errors.phone = t('Phone number must start with 0');
        } else if (cleanedPhone.length !== 11) {
          errors.phone = t('Please enter a complete 11-digit phone number');
        } else if (!pkLocalRegex.test(cleanedPhone)) {
          errors.phone = t('Please enter a valid 11-digit Pakistani phone number');
        }


        if (!password || password.length < 8) {
          errors.password = t('Password must be at least 8 characters');
        } else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(password)) {
          errors.password = t('Password must contain uppercase, lowercase, and numbers');
        }

        const confirmPassword = formData.get('confirmPassword');
        if (password && confirmPassword !== password) {
          errors.confirmPassword = t('Passwords do not match');
        }
        break;
      }

      case 2: { // Professional Details
        const specialization = formData.get('specialization');
        const experience = formData.get('experience');
        const pmdcNumber = formData.get('pmdcNumber');
        const licenseFile = formData.get('license');

        if (!specialization) {
          errors.specialization = t('Specialization is required');
        }

        if (!experience || parseInt(experience) < 0) {
          errors.experience = t('Please enter valid experience in years');
        }

        const pmdcRegex = /^[A-Z0-9-]{6,15}$/;
        const cleanedPmdc = pmdcNumber ? pmdcNumber.trim().toUpperCase() : '';
        const hasLicense = licenseFile && licenseFile.size > 0;

        if (!cleanedPmdc && !hasLicense) {
          errors.pmdcNumber = t('Please provide either a PMDC number OR upload a license certificate.');
          errors.license = t('At least one is required.');
        } else if (cleanedPmdc) {
          if (cleanedPmdc.length < 6 || cleanedPmdc.length > 15) {
            errors.pmdcNumber = t('PMDC number must be 6-15 characters');
          } else if (!pmdcRegex.test(cleanedPmdc)) {
            errors.pmdcNumber = t('PMDC number must be 6-15 alphanumeric characters (hyphens allowed)');
          }
        }

        const bio = formData.get('bio') || '';
        if (!bio || bio.trim().length < 150) {
          errors.bio = t('Doctor bio must be at least 150 characters');
        }
        break;
      }

      case 3: { // Clinic Selection
        const selectedClinicType = formData.get('clinicType');
        if (!selectedClinicType || (selectedClinicType !== 'single' && selectedClinicType !== 'multiple')) {
          errors.clinicType = t('Please select whether you practice at single or multiple clinics');
        }
        break;
      }

      case 4: { // Clinic Information
        const currentClinicType = formData.get('clinicType') || clinicType;

        if (currentClinicType === 'single') {
          const clinicName = formData.get('clinicName');
          const consultationFee = formData.get('consultationFee');
          const city = formData.get('city');
          const address = formData.get('address');

          if (!clinicName || clinicName.trim().length < 2) {
            errors.clinicName = t('Clinic/Hospital name is required');
          }
          if (!consultationFee || !isValidConsultationFee(consultationFee)) {
            errors.consultationFee = t('Enter a valid fee (PKR 100 – 500,000, numbers only)');
          }
          const matchedCity = matchPakistaniCity(city);
          if (!matchedCity || matchedCity.trim().length < 2 || !isKnownPakistaniCity(matchedCity)) {
            errors.city = t('Select a valid Pakistani city from the list');
          }
          const visitDur = parseInt(formData.get('visitDuration') || singleVisitDuration, 10);
          if (!visitDur || visitDur < 5 || visitDur > 120) {
            errors.visitDuration = t('Session duration must be between 5 and 120 minutes');
          }
          if (!address || address.trim().length < 5) {
            errors.address = t('Please select a valid location on the map');
          }
        } else {
          // Multiple clinics validation
          if (!multipleClinics || multipleClinics.length === 0) {
            errors.clinics = t('Please add at least one clinic');
          } else {
            multipleClinics.forEach((clinic, index) => {
              if (!clinic.clinicName || clinic.clinicName.trim().length < 2) {
                errors[`clinic_${index}_name`] = 'Clinic name is required';
              }
              if (!clinic.consultationFee || !isValidConsultationFee(clinic.consultationFee)) {
                errors[`clinic_${index}_fee`] = 'Enter valid fee (PKR 100+, numbers only)';
              }
              const clinicCity = matchPakistaniCity(clinic.city);
              if (!clinicCity || clinicCity.trim().length < 2 || !isKnownPakistaniCity(clinicCity)) {
                errors[`clinic_${index}_city`] = 'Select a valid city from the list';
              }
              const clinicVisitDur = parseInt(clinic.visitDuration, 10);
              if (!clinicVisitDur || clinicVisitDur < 5 || clinicVisitDur > 120) {
                errors[`clinic_${index}_duration`] = 'Session duration must be 5–120 minutes';
              }
              if (!clinic.address || clinic.address.trim().length < 5) {
                errors[`clinic_${index}_address`] = 'Select location on map';
              }
            });

            // Check for timing conflicts if multiple clinics (across morning/evening/night blocks)
            const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
            const toMins = (t) => {
              if (!t) return null;
              const [h, m] = String(t).split(':').map(Number);
              if (Number.isNaN(h) || Number.isNaN(m)) return null;
              return h * 60 + m;
            };
            const windowsOverlap = (a, b) => {
              const aS = toMins(a.start);
              const aE = toMins(a.end);
              const bS = toMins(b.start);
              const bE = toMins(b.end);
              if ([aS, aE, bS, bE].some((n) => n === null)) return false;
              return !(aE <= bS || aS >= bE);
            };

            multipleClinics.forEach((clinic, i) => {
              multipleClinics.forEach((otherClinic, j) => {
                if (i < j) {
                  days.forEach(day => {
                    const blocks1 = getEnabledBlocks(clinic.timings?.[day]);
                    const blocks2 = getEnabledBlocks(otherClinic.timings?.[day]);
                    if (!blocks1.length || !blocks2.length) return;

                    for (const w1 of blocks1) {
                      for (const w2 of blocks2) {
                        if (windowsOverlap(w1, w2)) {
                          errors[`timing_conflict_${i}_${j}`] = `Schedule overlap on ${day} between clinic ${i + 1} and ${j + 1}`;
                          return;
                        }
                      }
                    }
                  });
                }
              });
            });
          }
        }
        break;
      }

      case 5: { // Timings & Terms (only for single clinic)
        const clinicTypeForTimings = formData.get('clinicType') || clinicType;
        if (clinicTypeForTimings === 'single') {
          // Timings validation for single clinic is handled in TimingsSection
        }

        // ONLY validate terms on Step 5
        const termsCheckbox = formRef.current.querySelector('[name="terms"]');
        if (!termsCheckbox || !termsCheckbox.checked) {
          errors.terms = t('You must accept the terms and conditions');
        }
        break;
      }
    }


    return errors;
  };

  // Handle step navigation
  const goToStep = async (step) => {
    const maxSteps = 5;
    if (step < 1 || step > maxSteps || loading) return;

    // Validate current step before moving forward
    if (step > currentStep) {
      const errors = validateStep(currentStep);


      // Perform real-time backend validation for critical fields
      if (currentStep === 1) {
        setLoading(true);
        try {
          const formData = new FormData(formRef.current);
          const email = formData.get('email');
          const phone = formData.get('phone');
          const cnic = formData.get('cnic');
          const passcode = formData.get('passcode');

          const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
          let query = `/api/doctor/validate?email=${encodeURIComponent(email)}&phone=${encodeURIComponent(phone)}`;
          if (idType === 'cnic' && cnicValue) query += `&cnic=${encodeURIComponent(cnicValue)}`;
          if (idType === 'passcode' && passcode) query += `&passcode=${encodeURIComponent(passcode)}`;

          const data = await api(query);

          if (data.success && !data.valid) {
            Object.assign(errors, data.errors);
          }

        } catch (error) {
          console.error('Real-time validation error:', error);
          // Don't block navigation on network error here, but log it
        } finally {
          setLoading(false);
        }
      } else if (currentStep === 2) {
        setLoading(true);
        try {
          const formData = new FormData(formRef.current);
          const pmdcNumber = formData.get('pmdcNumber');
          if (pmdcNumber && pmdcNumber.trim().length >= 6) {
            const data = await api(`/api/doctor/validate?pmdcNumber=${encodeURIComponent(pmdcNumber)}`);
            if (data.success && !data.valid) {
              Object.assign(errors, data.errors);
            }
          }

        } catch (error) {
          console.error('Real-time validation error:', error);
        } finally {
          setLoading(false);
        }
      }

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
    setFormError('');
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

      const finalStep = 5;
      if (currentStep !== finalStep) {
        // If user triggers submit (e.g. pressing Enter) on intermediate step, just move to next
        await goToStep(currentStep + 1);
        setLoading(false);
        return;
      }

      // Perform validation for ALL steps on final submission
      const allErrors = {};

      // Validate all steps from 1 to 5
      const stepErrors1 = validateStep(1);
      const stepErrors2 = validateStep(2);
      const stepErrors3 = validateStep(3);
      const stepErrors4 = validateStep(4);
      const stepErrors5 = validateStep(5);

      if (Object.keys(stepErrors1).length > 0) Object.assign(allErrors, stepErrors1);
      if (Object.keys(stepErrors2).length > 0) Object.assign(allErrors, stepErrors2);
      if (Object.keys(stepErrors3).length > 0) Object.assign(allErrors, stepErrors3);
      if (Object.keys(stepErrors4).length > 0) Object.assign(allErrors, stepErrors4);
      if (Object.keys(stepErrors5).length > 0) Object.assign(allErrors, stepErrors5);

      const hasErrors = Object.keys(allErrors).length > 0;

      if (hasErrors) {
        setValidationErrors(allErrors);

        // Find the earliest step with errors
        let earliestErrorStep = currentStep;
        if (Object.keys(stepErrors1).length > 0) earliestErrorStep = 1;
        else if (Object.keys(stepErrors2).length > 0) earliestErrorStep = 2;
        else if (Object.keys(stepErrors3).length > 0) earliestErrorStep = 3;
        else if (Object.keys(stepErrors4).length > 0) earliestErrorStep = 4;
        else if (Object.keys(stepErrors5).length > 0) earliestErrorStep = 5;


        // Navigate to the step with errors
        if (earliestErrorStep !== currentStep) {
          setCurrentStep(earliestErrorStep);
        }

        window.scrollTo({ top: 0, behavior: 'smooth' });

        // If it's just errors on the current step (like terms), 
        // don't show the big error banner yet, just let the field errors show.
        if (earliestErrorStep === currentStep) {
          setLoading(false);
          return;
        }

        throw new Error(`Please fix the form errors in Step ${earliestErrorStep}`);
      }


      // Create FormData and ensure all values are current
      const formData = new FormData(formRef.current);

      // Override with compressed license file if available
      if (licenseFile) {
        formData.set('license', licenseFile);
      }

      // Get clinic type
      const selectedClinicType = formData.get('clinicType') || clinicType;
      formData.append('clinicType', selectedClinicType);

      // Debug: Log all form values before processing
      console.log('=== Form Submission Debug ===');
      console.log('All form fields:');
      for (let [key, value] of formData.entries()) {
        console.log(`${key}: ${value}`);
      }
      console.log('addressData state:', addressData);
      console.log('===========================');

      formData.set('idType', idType);
      if (idType === 'passcode') {
        formData.set('passcode', passcodeValue);
        formData.delete('cnic');
      } else {
        formData.set('cnic', cnicValue);
        formData.delete('passcode');
      }

      // Phone number cleanup
      const rawPhone = formData.get('phone');
      if (rawPhone) {
        formData.set('phone', rawPhone.trim());
      }

      // Doctor name: strip any Dr prefix user typed, store as "Dr. {name}"
      const rawName = doctorName || formData.get('name');
      const nameError = getDoctorNameError(rawName);
      if (nameError) {
        setValidationErrors(prev => ({ ...prev, name: nameError }));
        setFormError(nameError);
        setLoading(false);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      formData.set('name', formatDoctorName(rawName));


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
        // Ensure city is included - check multiple possible sources
        let cityValue = '';

        // First check the city input field
        const cityField = formRef.current.querySelector('[name="city"]');
        if (cityField && cityField.value) {
          cityValue = String(cityField.value).trim();
        }

        // Also check addressData as fallback
        if (!cityValue && (singleCity || addressData.city)) {
          cityValue = String(singleCity || addressData.city).trim();
        }

        // Also check hidden input as another fallback
        if (!cityValue) {
          const hiddenCityInput = formRef.current.querySelector('[name="addressData_city"]');
          if (hiddenCityInput && hiddenCityInput.value) {
            cityValue = String(hiddenCityInput.value).trim();
          }
        }

        // Set city value - ensure it's properly set
        if (cityValue && cityValue.length >= 2) {
          formData.set('city', matchPakistaniCity(cityValue));
        } else {
          formData.set('city', cityValue || '');
        }

        console.log('City extraction debug:', {
          cityFieldValue: cityField?.value,
          addressDataCity: addressData.city,
          hiddenCityInput: formRef.current.querySelector('[name="addressData_city"]')?.value,
          finalCityValue: cityValue,
          hasAddress: !!addressData.address,
          addressValue: addressData.address
        });

        // Ensure consultation fee is included - check multiple ways
        let consultationFeeValue = '';
        const feeField = formRef.current.querySelector('[name="consultationFee"]');
        if (feeField && feeField.value) {
          consultationFeeValue = feeField.value;
        }

        // Also get from FormData if already there
        if (!consultationFeeValue) {
          const formDataFee = formData.get('consultationFee');
          if (formDataFee) {
            consultationFeeValue = formDataFee;
          }
        }
        if (!consultationFeeValue && singleConsultationFee) {
          consultationFeeValue = singleConsultationFee;
        }

        if (consultationFeeValue) {
          formData.set('consultationFee', consultationFeeValue);
        } else {
          formData.set('consultationFee', '');
        }

        const visitDurationValue = singleVisitDuration
          || parseInt(formRef.current.querySelector('[name="visitDuration"]')?.value, 10)
          || 10;
        formData.set('visitDuration', String(visitDurationValue));

        console.log('Consultation fee debug:', {
          feeFieldValue: feeField?.value,
          finalFeeValue: consultationFeeValue
        });

        // Ensure address is included
        let addressValue = '';
        if (addressData.address) {
          addressValue = String(addressData.address).trim();
        } else {
          const addressHiddenInput = formRef.current.querySelector('[name="address"]');
          if (addressHiddenInput && addressHiddenInput.value) {
            addressValue = String(addressHiddenInput.value).trim();
          }
        }

        if (addressValue) {
          formData.set('address', addressValue);
        } else {
          formData.set('address', '');
        }

        console.log('Address extraction debug:', {
          addressDataAddress: addressData.address,
          hiddenAddressInput: formRef.current.querySelector('[name="address"]')?.value,
          finalAddressValue: addressValue
        });

        // Ensure clinic name is included
        const clinicNameField = formRef.current.querySelector('[name="clinicName"]');
        if (clinicNameField && clinicNameField.value) {
          formData.set('clinicName', clinicNameField.value.trim());
        } else {
          formData.set('clinicName', '');
        }

        // Use state for timings if available, else fall back to DOM
        const timingsValue = (singleTimings && Object.keys(singleTimings).length > 0)
          ? JSON.stringify(singleTimings)
          : (formRef.current.querySelector('input[name="timings"][type="hidden"]')?.value || '{}');

        formData.append('timings', timingsValue);
      } else if (selectedClinicType === 'multiple') {
        // Multiple clinics - USE REACT STATE DIRECTLY (most reliable)
        console.log('=== MULTIPLE CLINICS - Using React State ===');
        console.log('multipleClinics state:', multipleClinics);

        if (!multipleClinics || multipleClinics.length === 0) {
          throw new Error('No clinic data found. Please add at least one clinic.');
        }

        // Build clinics array DIRECTLY from React state - this is the source of truth
        const formattedClinics = multipleClinics.map((clinic, index) => {
          console.log(`\n--- Processing Clinic ${index + 1} (ID: ${clinic.id}) ---`);
          console.log('Clinic state:', clinic);

          // Extract values directly from state - ensure proper formatting
          const clinicName = clinic.clinicName ? String(clinic.clinicName).trim() : '';
          const city = clinic.city ? String(clinic.city).trim() : '';
          const address = clinic.address ? String(clinic.address).trim() : '';
          const consultationFee = clinic.consultationFee ? (parseFloat(clinic.consultationFee) || 0) : 0;
          const coordinates = clinic.coordinates && Array.isArray(clinic.coordinates) && clinic.coordinates.length === 2
            ? clinic.coordinates.map(coord => parseFloat(coord) || 0)
            : [0, 0];
          const timings = clinic.timings || {};

          const formatted = {
            clinicName: clinicName,
            consultationFee: consultationFee,
            visitDuration: parseInt(clinic.visitDuration, 10) || 10,
            city: city,
            address: address,
            coordinates: coordinates,
            timings: timings
          };

          console.log(`✅ Clinic ${index + 1} FINAL DATA:`, formatted);
          console.log(`  - Name: "${clinicName}"`);
          console.log(`  - City: "${city}" (length: ${city.length})`);
          console.log(`  - Address: "${address}" (length: ${address.length})`);
          console.log(`  - Fee: ${consultationFee}`);

          return formatted;
        });

        console.log('=== MULTIPLE CLINICS SUBMISSION ===');
        console.log('Total clinics:', formattedClinics.length);
        formattedClinics.forEach((c, i) => {
          console.log(`Clinic ${i + 1}:`, {
            name: c.clinicName || '(EMPTY)',
            city: c.city || '(EMPTY)',
            address: c.address || '(EMPTY)',
            fee: c.consultationFee || '(EMPTY)'
          });
        });
        console.log('JSON being sent:', JSON.stringify(formattedClinics, null, 2));
        console.log('===================================');

        // Validate before sending
        const hasEmptyFields = formattedClinics.some(c =>
          !c.city || c.city.length < 2 ||
          !c.address || c.address.length === 0 ||
          !c.consultationFee || c.consultationFee <= 0
        );

        if (hasEmptyFields) {
          console.error('❌ VALIDATION FAILED - Some clinics have empty required fields!');
          formattedClinics.forEach((c, i) => {
            if (!c.city || c.city.length < 2) {
              console.error(`  Clinic ${i + 1}: City is empty or too short: "${c.city}"`);
            }
            if (!c.address || c.address.length === 0) {
              console.error(`  Clinic ${i + 1}: Address is empty: "${c.address}"`);
            }
            if (!c.consultationFee || c.consultationFee <= 0) {
              console.error(`  Clinic ${i + 1}: Fee is invalid: ${c.consultationFee}`);
            }
          });
          // Don't throw error here - let backend validate and return proper errors
        }

        formData.append('clinics', JSON.stringify(formattedClinics));

        // Also log what's in FormData
        console.log('FormData clinics value:', formData.get('clinics'));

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

      // Append Turnstile CAPTCHA token
      formData.append('turnstileToken', turnstileToken || 'development-bypass-token');

      // Debug: Log final form data being sent
      console.log('Final form data being sent:');
      for (let [key, value] of formData.entries()) {
        console.log(`${key}: ${value}`);
      }

      // Submit to API using the central utility
      let data;
      try {
        data = await api('/api/doctor/signup', {
          method: 'POST',
          body: formData,
        });
      } catch (err) {
        // The api utility already throws errors with data and status
        data = err.data;
        console.error('Submission failed:', err);

        // Handle specific network errors if any
        if (!data) {
          toast.error(getErrorMessage(err, TOAST.saveFailed));
          setLoading(false);
          return;
        }
      }

      if (data && (data.success || data.id)) {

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
        const errorMessage = data?.message || data?.error || 'Registration failed';

        const fieldError = data?.field;
        const fieldErrors = data?.fieldErrors || {};
        const timingConflicts = data?.timingConflicts || [];

        // Debug logging
        console.log('Backend error response:', {
          message: errorMessage,

          fieldError,
          fieldErrors,
          timingConflicts,
          fullData: data
        });

        // Merge field errors from backend
        // Map backend error keys (e.g., "clinics.0.city") to frontend keys (e.g., "clinic_0_city")
        const newValidationErrors = {};

        Object.entries(fieldErrors).forEach(([key, message]) => {
          // Map backend keys to frontend keys
          if (key.startsWith('clinics.')) {
            // Convert "clinics.0.city" to "clinic_0_city"
            const parts = key.split('.');
            if (parts.length === 3) {
              const clinicIndex = parts[1];
              const fieldName = parts[2];

              // Map field names
              let frontendFieldName = fieldName;
              if (fieldName === 'consultationFee') {
                frontendFieldName = 'fee';
              }

              newValidationErrors[`clinic_${clinicIndex}_${frontendFieldName}`] = message;
            } else {
              // Keep original key if format doesn't match
              newValidationErrors[key] = message;
            }
          } else {
            // Keep non-clinic errors as-is
            newValidationErrors[key] = message;
          }
        });

        // Add timing conflicts to validation errors
        timingConflicts.forEach(conflict => {
          newValidationErrors[`timing_conflict_${conflict.clinic1}_${conflict.clinic2}`] = conflict.message;
        });

        // If there's a specific field error, add it to validation errors and navigate to correct step
        if (fieldError && data.message) {
          let targetStep = currentStep;

          // Navigate to the step containing the error field
          if (fieldError === 'email') {
            targetStep = 1; // Email is in step 1
            newValidationErrors.email = data.message;
          } else if (fieldError === 'pmdcNumber') {
            targetStep = 2; // PMDC is in step 2
            newValidationErrors.pmdcNumber = data.message;
          } else if (fieldError === 'both') {
            // Both email and PMDC exist - show errors on both steps
            newValidationErrors.email = 'This email address is already registered.';
            newValidationErrors.pmdcNumber = 'This PMDC number is already registered.';
            targetStep = 1; // Start with step 1
          }

          // Navigate to the step with the error
          if (targetStep !== currentStep) {
            setCurrentStep(targetStep);
          }
        }

        // Set validation errors
        if (Object.keys(newValidationErrors).length > 0) {
          setValidationErrors(newValidationErrors);

          // Navigate to appropriate step based on errors
          if (newValidationErrors.name || newValidationErrors.email || newValidationErrors.phone || newValidationErrors.password) {
            setCurrentStep(1);
          } else if (newValidationErrors.specialization || newValidationErrors.experience || newValidationErrors.pmdcNumber || newValidationErrors.verification || newValidationErrors.bio) {
            setCurrentStep(2);
          } else if (newValidationErrors.clinicType) {
            setCurrentStep(3);
          } else if (Object.keys(newValidationErrors).some(key => key.startsWith('clinic_') || key.startsWith('consultationFee') || key.startsWith('city') || key.startsWith('address'))) {
            setCurrentStep(4);
          } else if (newValidationErrors.terms || Object.keys(newValidationErrors).some(key => key.startsWith('timing_conflict'))) {
            setCurrentStep(5);
          }

          // Create a more specific error message listing the fields with errors
          const errorFields = Object.keys(newValidationErrors);
          const errorCount = errorFields.length;

          // Build a user-friendly error message
          let specificErrorMessage = `Please fix the following ${errorCount} error${errorCount !== 1 ? 's' : ''}:\n\n`;

          // Group errors by field type for better readability
          const fieldLabels = {
            name: 'Full Name',
            email: 'Email Address',
            phone: 'Phone Number',
            password: 'Password',
            specialization: 'Specialization',
            experience: 'Experience',
            pmdcNumber: 'PMDC Number',
            verification: 'Verification (PMDC or License)',
            clinicType: 'Clinic Type',
            consultationFee: 'Consultation Fee',
            city: 'City',
            address: 'Address',
            terms: 'Terms and Conditions'
          };

          errorFields.forEach((field, index) => {
            let fieldLabel = field;

            // Handle clinic-specific fields
            if (field.startsWith('clinic_')) {
              const parts = field.split('_');
              if (parts.length >= 3) {
                const clinicNum = parseInt(parts[1]) + 1;
                const fieldType = parts[2];
                const clinicFieldLabels = {
                  name: 'Clinic Name',
                  city: 'City',
                  address: 'Address',
                  fee: 'Consultation Fee',
                  consultationFee: 'Consultation Fee'
                };
                fieldLabel = `Clinic ${clinicNum} - ${clinicFieldLabels[fieldType] || fieldType}`;
              }
            } else {
              fieldLabel = fieldLabels[field] || field;
            }

            specificErrorMessage += `${index + 1}. ${fieldLabel}: ${newValidationErrors[field]}\n`;
          });

          // Don't throw error - just set the form error and let field errors display
          setFormError(specificErrorMessage);
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return; // Exit early, don't throw error
        }

        // If no field-specific errors but there's a general error message
        throw new Error(errorMessage);
      }

    } catch (error) {
      // Only set form error if validation errors weren't already set
      if (Object.keys(validationErrors).length === 0) {
        // Set user-friendly error message
        let errorMessage = error.message || 'Registration failed. Please try again.';

        // Provide more specific error messages
        if (errorMessage.includes('network') || errorMessage.includes('fetch') || errorMessage.includes('Unable to connect') || errorMessage.includes('backend server')) {
          errorMessage = 'Network error. Please try again.';
          toast.error(getErrorMessage(errorMessage, TOAST.registrationFailed));
        } else if (errorMessage.includes('already exists')) {
          // Keep the specific error message from backend (it's already detailed)
          // Don't override it with a generic message
        } else if (errorMessage.includes('validation') || errorMessage.includes('required')) {
          // Don't override with generic message - let field errors show instead
          errorMessage = 'Please review the form and fix the highlighted errors below.';
        } else if (errorMessage.includes('city')) {
          // Specific error message for city field
          errorMessage = 'City field is required. Please make sure to select a valid address from the map.';
        }

        setFormError(errorMessage);
      }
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
        if (parsedData.idType) {
          setIdType(parsedData.idType);
        }
        Object.entries(parsedData).forEach(([name, value]) => {
          const element = form.elements[name];
          if (!element) return;

          // ❗ Skip file inputs
          if (element.type === 'file') return;

          element.value = value;

          // Trigger state updates for controlled inputs
          if (name === 'cnic') setCnicValue(value);
          if (name === 'passcode') setPasscodeValue(value);
          if (name === 'email') setEmailValue(value);
          if (name === 'name') setDoctorName(stripDoctorPrefix(value));
          if (name === 'phone') setPhoneValue(value);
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
    { number: 1, title: 'Personal' },
    { number: 2, title: 'Professional' },
    { number: 3, title: 'Clinic Type' },
    { number: 4, title: 'Clinic Details' },
    { number: 5, title: 'Terms' }
  ];

  // Filter errors for current step display
  // Auto-clear validation errors when fields are filled
  useEffect(() => {
    if (currentStep === 4 && clinicType === 'multiple' && Object.keys(validationErrors).length > 0) {
      const updatedErrors = { ...validationErrors };
      let hasChanges = false;

      // Check each clinic error and clear if field has value
      Object.keys(validationErrors).forEach(field => {
        if (field.startsWith('clinic_')) {
          const parts = field.split('_');
          if (parts.length >= 3) {
            const clinicIndex = parseInt(parts[1]);
            const fieldType = parts[2];

            if (multipleClinics && multipleClinics[clinicIndex]) {
              const clinic = multipleClinics[clinicIndex];
              let shouldClear = false;

              if (fieldType === 'city' && clinic.city && clinic.city.trim().length >= 2) {
                shouldClear = true;
              } else if (fieldType === 'address' && clinic.address && clinic.address.trim().length > 0) {
                shouldClear = true;
              } else if (fieldType === 'fee' && clinic.consultationFee && parseFloat(clinic.consultationFee) > 0) {
                shouldClear = true;
              }

              // Also check DOM
              if (!shouldClear && formRef.current) {
                const clinicId = clinic.id;
                if (fieldType === 'city') {
                  const cityInput = formRef.current.querySelector(`input[name="clinic_${clinicId}_city"]`);
                  if (cityInput && cityInput.value && cityInput.value.trim().length >= 2) {
                    shouldClear = true;
                  }
                } else if (fieldType === 'address') {
                  const addressInput = formRef.current.querySelector(`input[name="clinic_${clinicId}_address"][type="hidden"]`);
                  if (addressInput && addressInput.value && addressInput.value.trim().length > 0) {
                    shouldClear = true;
                  }
                } else if (fieldType === 'fee') {
                  const feeInput = formRef.current.querySelector(`input[name="clinic_${clinicId}_fee"]`);
                  if (feeInput && feeInput.value && parseFloat(feeInput.value) > 0) {
                    shouldClear = true;
                  }
                }
              }

              if (shouldClear) {
                delete updatedErrors[field];
                hasChanges = true;
              }
            }
          }
        }
      });

      if (hasChanges) {
        setValidationErrors(updatedErrors);
        // Also clear form error if all clinic errors are cleared
        if (Object.keys(updatedErrors).filter(k => k.startsWith('clinic_')).length === 0) {
          if (formError && formError.includes('Clinic')) {
            setFormError('');
          }
        }
      }
    }
  }, [multipleClinics, currentStep, clinicType]);

  const getCurrentStepErrors = () => {
    const filteredErrors = {};

    Object.entries(validationErrors).forEach(([field, message]) => {
      if (currentStep === 1 && ['name', 'email', 'phone', 'password', 'confirmPassword', 'cnic', 'passcode'].includes(field)) {
        filteredErrors[field] = message;
      } else if (currentStep === 2 && ['specialization', 'experience', 'pmdcNumber', 'verification', 'licenseFile', 'bio'].includes(field)) {
        filteredErrors[field] = message;
      } else if (currentStep === 3 && ['clinicType'].includes(field)) {
        filteredErrors[field] = message;
      } else if (currentStep === 4 && (['consultationFee', 'city', 'address', 'clinics'].includes(field) || field.startsWith('clinic_') || field.startsWith('timing_conflict'))) {
        // Only show error if field is actually empty or it's a timing conflict
        if (field.startsWith('timing_conflict')) {
          filteredErrors[field] = message;
          return;
        }

        const parts = field.split('_');
        if (field.startsWith('clinic_') && parts.length >= 3) {
          const clinicIndex = parseInt(parts[1]);
          const fieldType = parts[2];

          if (multipleClinics && multipleClinics[clinicIndex]) {
            const clinic = multipleClinics[clinicIndex];
            let isEmpty = true;

            if (fieldType === 'city' && clinic.city && clinic.city.trim().length >= 2) {
              isEmpty = false;
            } else if (fieldType === 'address' && clinic.address && clinic.address.trim().length > 0) {
              isEmpty = false;
            } else if (fieldType === 'fee' && clinic.consultationFee && parseFloat(clinic.consultationFee) > 0) {
              isEmpty = false;
            }

            // Also check DOM
            if (isEmpty && formRef.current) {
              const clinicId = clinic.id;
              if (fieldType === 'city') {
                const cityInput = formRef.current.querySelector(`input[name="clinic_${clinicId}_city"]`);
                if (cityInput && cityInput.value && cityInput.value.trim().length >= 2) {
                  isEmpty = false;
                }
              } else if (fieldType === 'address') {
                const addressInput = formRef.current.querySelector(`input[name="clinic_${clinicId}_address"][type="hidden"]`);
                if (addressInput && addressInput.value && addressInput.value.trim().length > 0) {
                  isEmpty = false;
                }
              } else if (fieldType === 'fee') {
                const feeInput = formRef.current.querySelector(`input[name="clinic_${clinicId}_fee"]`);
                if (feeInput && feeInput.value && parseFloat(feeInput.value) > 0) {
                  isEmpty = false;
                }
              }
            }

            if (isEmpty) {
              filteredErrors[field] = message;
            }
            // Don't add error if field has value
            return;
          }
        }
        filteredErrors[field] = message;
      } else if (currentStep === 5 && ['terms'].includes(field)) {
        filteredErrors[field] = message;
      }
    });
    return filteredErrors;
  };
  // eslint-disable-next-line react-hooks/refs
  const currentStepErrors = getCurrentStepErrors();

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-slate-950 flex items-center justify-center p-2 sm:p-4 py-8 sm:py-12 relative overflow-hidden transition-colors duration-300">
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-100 dark:bg-blue-900/20 rounded-full blur-[100px] opacity-50"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-green-100 dark:bg-green-900/20 rounded-full blur-[100px] opacity-50"></div>

      <div className="max-w-4xl w-full z-10 px-0 sm:px-4">
        {/* Header - Improved for mobile */}
        <div className="text-center mb-6 sm:mb-10 px-4">
          <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-[#7ed957] mb-2">
            {t('Doc')}<span className="text-[#38b6ff]">{t('Link')}</span> <span className="text-[#0f172a] dark:text-slate-100">{t('Registration')}</span>
          </h1>
          <p className="text-[#38b6ff] font-black uppercase tracking-[0.2em] text-[8px] sm:text-[10px] drop-shadow-sm">{t('Join our verified medical network')}</p>
        </div>

        {/* Improved Vertical/Horizontal Stepper for Mobile */}
        <div className="mb-6 sm:mb-12 px-2 sm:px-6">
          <div className="flex justify-between relative overflow-x-auto pb-4 sm:pb-0 scrollbar-hide gap-2 sm:gap-0">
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
                  className={`flex flex-col items-center flex-1 min-w-[70px] sm:min-w-0 transition-all duration-500 ${!canClick ? 'opacity-30 cursor-not-allowed' : 'cursor-pointer group'}`}
                >
                  <div className={`
                    w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl flex items-center justify-center mb-2 sm:mb-3 transition-all duration-500
                    ${isCompleted ? 'bg-[#7ed957] text-white shadow-lg shadow-green-500/20' :
                      isActive ? 'bg-[#38b6ff] text-white shadow-xl shadow-blue-500/20 scale-105 sm:scale-110' :
                        'bg-white dark:bg-slate-800 border-2 border-gray-100 dark:border-slate-700 text-gray-400 dark:text-slate-500'}
                  `}>
                    {isCompleted ? (
                      <CheckCircle className="w-5 h-5 sm:w-6 sm:h-6" />
                    ) : (
                      <span className="font-black text-sm sm:text-base">{step.number}</span>
                    )}
                  </div>
                  <span className={`text-[8px] sm:text-[10px] font-black uppercase tracking-widest transition-colors duration-500 text-center
                    ${isActive ? 'text-[#0f172a] dark:text-slate-200' :
                      isCompleted ? 'text-[#7ed957]' :
                        'text-gray-400 dark:text-slate-500'}
                  `}>
                    {t(step.title)}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="relative mt-4">
            <div className="absolute top-0 left-0 h-1 bg-gray-100 dark:bg-slate-800 w-full rounded-full -z-10"></div>
            <div
              className={`absolute top-0 left-0 h-1 transition-all duration-700 rounded-full -z-10 ${currentStep === 5 ? 'bg-[#7ed957]' : 'bg-[#38b6ff]'}`}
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
                  {t('Registration Error')}
                </h3>
                <div className="text-red-700 text-base leading-relaxed whitespace-pre-line">{formError}</div>
                {Object.keys(validationErrors).length > 0 && (
                  <div className="mt-3 pt-3 border-t border-red-200">
                    <p className="text-red-600 text-sm font-medium mb-2">
                      Found {Object.keys(validationErrors).length} validation error{Object.keys(validationErrors).length !== 1 ? 's' : ''} in the form:
                    </p>
                    <ul className="text-red-700 text-sm space-y-1 list-disc list-inside">
                      {Object.entries(validationErrors).slice(0, 5).map(([field, message]) => {
                        // Create user-friendly field names
                        let fieldName = field;
                        if (field.startsWith('clinic_')) {
                          const parts = field.split('_');
                          if (parts.length >= 3) {
                            const clinicNum = parseInt(parts[1]) + 1;
                            const fieldType = parts[2];
                            const fieldLabels = {
                              name: 'Clinic Name',
                              city: 'City',
                              address: 'Address',
                              fee: 'Consultation Fee'
                            };
                            fieldName = `Clinic ${clinicNum} - ${fieldLabels[fieldType] || fieldType}`;
                          }
                        } else {
                          const fieldLabels = {
                            name: 'Full Name',
                            email: 'Email',
                            phone: 'Phone',
                            password: 'Password',
                            city: 'City',
                            address: 'Address',
                            consultationFee: 'Consultation Fee'
                          };
                          fieldName = fieldLabels[field] || field;
                        }
                        return (
                          <li key={field}>
                            <span className="font-medium">{fieldName}:</span> {message}
                          </li>
                        );
                      })}
                      {Object.keys(validationErrors).length > 5 && (
                        <li className="text-red-600 font-medium">
                          ... and {Object.keys(validationErrors).length - 5} more error{Object.keys(validationErrors).length - 5 !== 1 ? 's' : ''}
                        </li>
                      )}
                    </ul>
                  </div>
                )}
                <div className="mt-4 flex items-center text-sm text-red-600">
                  <span className="inline-flex items-center">
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    {t('Please review the form and fix the highlighted errors below')}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setFormError('')}
                className="ml-4 flex-shrink-0 text-red-400 hover:text-red-600 transition-colors"
                aria-label={t('Dismiss error')}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>
        )}

        {/* Step Errors banner removed as per request */}

        <form ref={formRef} onSubmit={handleSubmit} className="space-y-6">
          {/* Step 1: Personal Information - Always render but hide when not active */}
          <div className={currentStep === 1 ? '' : 'hidden'}>
            <div className="bg-white dark:bg-slate-900 rounded-xl shadow-md p-6 border border-transparent dark:border-slate-800">
              <div className="mb-6 pb-4 border-b border-gray-200 dark:border-slate-800">
                <h2 className="text-2xl font-semibold text-gray-800 dark:text-slate-100">{t('Personal Information')}</h2>
                <p className="text-gray-600 dark:text-slate-400 mt-1">{t('Please provide your basic contact details.')}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                    {t('Full Name *')}
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={doctorName}
                    required
                    className={`w-full px-4 py-3 rounded-lg border ${validationErrors.name ? 'border-red-300 focus:border-red-500 focus:ring-red-500 bg-red-50 dark:bg-red-900/10' : 'border-gray-300 dark:border-slate-700 focus:border-[#38b6ff] focus:ring-[#38b6ff] bg-white dark:bg-slate-800'} focus:ring-2 focus:ring-opacity-50 text-[#0f172a] dark:text-slate-200 font-medium placeholder:text-gray-400 dark:placeholder:text-slate-500`}
                    placeholder={t('e.g. Ahmed Khan')}
                    onChange={handleNameChange}
                    onBlur={handleNameBlur}
                  />
                  <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
                    {t('Enter your name without "Dr." — we add it automatically')}
                    {doctorName.trim() ? ` (saved as ${formatDoctorName(doctorName)})` : ''}.
                  </p>
                  {validationErrors.name && (
                    <p className="mt-1 text-sm text-red-600">{validationErrors.name}</p>
                  )}
                </div>
                <div className="relative">
                  <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                    {t('Email Address *')}
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={emailValue}
                    required
                    className={`w-full px-4 py-3 rounded-lg border ${validationErrors.email ? 'border-red-300 focus:border-red-500 focus:ring-red-500 bg-red-50 dark:bg-red-900/10' : 'border-gray-300 dark:border-slate-700 focus:border-[#38b6ff] focus:ring-[#38b6ff] bg-white dark:bg-slate-800'} focus:ring-2 focus:ring-opacity-50 text-[#0f172a] dark:text-slate-200 font-medium placeholder:text-gray-400 dark:placeholder:text-slate-500`}
                    placeholder="doctor@example.com"
                    autoComplete="off"
                    onChange={(e) => {
                      setEmailValue(e.target.value);
                      setValidationErrors(prev => ({ ...prev, email: undefined }));
                    }}
                  />
                  {validationErrors.email && (
                    <p className="mt-1 text-sm text-red-600">{validationErrors.email}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                    {t('Identity Document *')}
                  </label>
                  <div className="flex gap-4 mb-3">
                    <label className="flex items-center cursor-pointer">
                      <input
                        type="radio"
                        name="idType"
                        value="cnic"
                        checked={idType === 'cnic'}
                        onChange={() => setIdType('cnic')}
                        className="w-4 h-4 text-[#38b6ff] focus:ring-[#38b6ff] border-gray-300"
                      />
                      <span className="ml-2 text-sm text-gray-700 dark:text-slate-300">{t('CNIC')}</span>
                    </label>
                    <label className="flex items-center cursor-pointer">
                      <input
                        type="radio"
                        name="idType"
                        value="passcode"
                        checked={idType === 'passcode'}
                        onChange={() => setIdType('passcode')}
                        className="w-4 h-4 text-[#38b6ff] focus:ring-[#38b6ff] border-gray-300"
                      />
                      <span className="ml-2 text-sm text-gray-700 dark:text-slate-300">{t('Passport / Passcode')}</span>
                    </label>
                  </div>
                  {idType === 'cnic' ? (
                    <div>
                      <input
                        type="text"
                        name="cnic"
                        inputMode="numeric"
                        value={formatCnicDisplay(cnicValue)}
                        maxLength={15}
                        className={`w-full px-4 py-3 rounded-lg border ${validationErrors.cnic ? 'border-red-300 focus:border-red-500 focus:ring-red-500 bg-red-50 dark:bg-red-900/10' : 'border-gray-300 dark:border-slate-700 focus:border-[#38b6ff] focus:ring-[#38b6ff] bg-white dark:bg-slate-800'} focus:ring-2 focus:ring-opacity-50 text-[#0f172a] dark:text-slate-200 font-medium placeholder:text-gray-400 dark:placeholder:text-slate-500 tracking-wider`}
                        placeholder="42201-1234567-1"
                        onChange={handleCnicChange}
                      />
                      {validationErrors.cnic && (
                        <p className="mt-1 text-sm text-red-600">{validationErrors.cnic}</p>
                      )}
                      <p className="mt-1 text-xs text-gray-500 dark:text-slate-500">{t('13 digits — dashes added automatically')}</p>
                    </div>
                  ) : (
                    <div>
                      <input
                        type="text"
                        name="passcode"
                        value={passcodeValue}
                        className={`w-full px-4 py-3 rounded-lg border ${validationErrors.passcode ? 'border-red-300 focus:border-red-500 focus:ring-red-500 bg-red-50 dark:bg-red-900/10' : 'border-gray-300 dark:border-slate-700 focus:border-[#38b6ff] focus:ring-[#38b6ff] bg-white dark:bg-slate-800'} focus:ring-2 focus:ring-opacity-50 text-[#0f172a] dark:text-slate-200 font-medium placeholder:text-gray-400 dark:placeholder:text-slate-500`}
                        placeholder={t('Passport or Unique Passcode')}
                        onChange={(e) => {
                          setPasscodeValue(e.target.value);
                          setValidationErrors(prev => ({ ...prev, passcode: undefined }));
                        }}
                      />
                      {validationErrors.passcode && (
                        <p className="mt-1 text-sm text-red-600">{validationErrors.passcode}</p>
                      )}
                      <p className="mt-1 text-xs text-gray-500 dark:text-slate-500">{t('Minimum 6 alphanumeric characters')}</p>
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                    {t('Phone Number *')}
                  </label>
                  <div>
                    <input
                      type="tel"
                      name="phone"
                      value={phoneValue}
                      required
                      maxLength="11"
                      className={`w-full px-4 py-3 rounded-lg border ${validationErrors.phone ? 'border-red-300 focus:border-red-500 focus:ring-red-500 bg-red-50 dark:bg-red-900/10' : 'border-gray-300 dark:border-slate-700 focus:border-[#38b6ff] focus:ring-[#38b6ff] bg-white dark:bg-slate-800'} focus:ring-2 focus:ring-opacity-50 text-[#0f172a] dark:text-slate-200 font-medium placeholder:text-gray-400 dark:placeholder:text-slate-500`}
                      placeholder={t('03XXXXXXXXX')}
                      onChange={handlePhoneChange}
                    />
                  </div>
                  {validationErrors.phone && (
                    <p className="mt-1 text-sm text-red-600">{validationErrors.phone}</p>
                  )}
                  <p className="mt-1 text-xs text-gray-500 dark:text-slate-500">{t('Enter your 11-digit number starting with 0 (e.g., 03001234567)')}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                    {t('Password *')}
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      name="password"
                      required
                      minLength="8"
                      className={`w-full px-4 py-3 rounded-lg border ${validationErrors.password ? 'border-red-300 focus:border-red-500 focus:ring-red-500 bg-red-50 dark:bg-red-900/10' : 'border-gray-300 dark:border-slate-700 focus:border-[#38b6ff] focus:ring-[#38b6ff] bg-white dark:bg-slate-800'} focus:ring-2 focus:ring-opacity-50 text-[#0f172a] dark:text-slate-200 font-medium placeholder:text-gray-400 dark:placeholder:text-slate-500 pr-12`}
                      placeholder={t('Minimum 8 characters')}
                      onChange={() => setValidationErrors(prev => ({ ...prev, password: undefined }))}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-4 flex items-center text-gray-400 hover:text-gray-600 focus:outline-none"
                    >
                      {showPassword ? <Eye size={20} /> : <EyeOff size={20} />}
                    </button>
                  </div>
                  {validationErrors.password && (
                    <p className="mt-1 text-sm text-red-600">{validationErrors.password}</p>
                  )}
                  <p className="mt-1 text-xs text-gray-500 dark:text-slate-500">{t('Must contain uppercase, lowercase, and numbers')}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                    {t('Confirm Password *')}
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      name="confirmPassword"
                      required
                      className={`w-full px-4 py-3 rounded-lg border ${validationErrors.confirmPassword ? 'border-red-300 focus:border-red-500 focus:ring-red-500 bg-red-50 dark:bg-red-900/10' : 'border-gray-300 dark:border-slate-700 focus:border-[#38b6ff] focus:ring-[#38b6ff] bg-white dark:bg-slate-800'} focus:ring-2 focus:ring-opacity-50 text-[#0f172a] dark:text-slate-200 font-medium placeholder:text-gray-400 dark:placeholder:text-slate-500 pr-12`}
                      placeholder={t('Verify your password')}
                      onChange={() => setValidationErrors(prev => ({ ...prev, confirmPassword: undefined }))}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute inset-y-0 right-0 pr-4 flex items-center text-gray-400 hover:text-gray-600 focus:outline-none"
                    >
                      {showConfirmPassword ? <Eye size={20} /> : <EyeOff size={20} />}
                    </button>
                  </div>
                  {validationErrors.confirmPassword && (
                    <p className="mt-1 text-sm text-red-600">{validationErrors.confirmPassword}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                    {t('Gender *')}
                  </label>
                  <select
                    name="gender"
                    required
                    className={`w-full px-4 py-3 rounded-lg border ${validationErrors.gender ? 'border-red-300 focus:border-red-500 focus:ring-red-500 bg-red-50 dark:bg-red-900/10' : 'border-gray-300 dark:border-slate-700 focus:border-[#38b6ff] focus:ring-[#38b6ff] bg-white dark:bg-slate-800'} focus:ring-2 focus:ring-opacity-50 text-[#0f172a] dark:text-slate-200 font-medium`}
                    onChange={() => setValidationErrors(prev => ({ ...prev, gender: undefined }))}
                  >
                    <option value="">{t('Select Gender')}</option>
                    <option value="male">{t('Male')}</option>
                    <option value="female">{t('Female')}</option>
                  </select>
                  {validationErrors.gender && (
                    <p className="mt-1 text-sm text-red-600">{validationErrors.gender}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                    {t('Date of Birth *')}
                  </label>
                  <input
                    type="date"
                    name="dob"
                    required
                    className={`w-full px-4 py-3 rounded-lg border ${validationErrors.dob ? 'border-red-300 focus:border-red-500 focus:ring-red-500 bg-red-50 dark:bg-red-900/10' : 'border-gray-300 dark:border-slate-700 focus:border-[#38b6ff] focus:ring-[#38b6ff] bg-white dark:bg-slate-800'} focus:ring-2 focus:ring-opacity-50 text-[#0f172a] dark:text-slate-200 font-medium`}
                    onChange={() => setValidationErrors(prev => ({ ...prev, dob: undefined }))}
                  />
                  {validationErrors.dob && (
                    <p className="mt-1 text-sm text-red-600">{validationErrors.dob}</p>
                  )}
                  <p className="mt-1 text-xs text-gray-500 dark:text-slate-500">{t('Must be 23-80 years old')}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Step 2: Professional Details - Always render but hide when not active */}
          <div className={currentStep === 2 ? '' : 'hidden'}>
            <ProfessionalDetails
              validationErrors={validationErrors}
              onFileSelect={setLicenseFile}
              onPmdcBlur={handlePmdcBlur}
              pmdcValidationStatus={pmdcValidationStatus}
            />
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
                onAddressSelect={(data) => {
                  handleAddressSelect(data);
                }}
                validationErrors={validationErrors}
                visitDuration={singleVisitDuration}
                onVisitDurationChange={setSingleVisitDuration}
                city={singleCity}
                onCityChange={setSingleCity}
                consultationFee={singleConsultationFee}
                onConsultationFeeChange={setSingleConsultationFee}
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
              <TimingsSection
                initialTimings={singleTimings}
                onTimingsChange={setSingleTimings}
                visitDuration={singleVisitDuration}
              />
            )}

            {/* Terms and Conditions */}
            <div className="bg-white dark:bg-slate-900 rounded-xl shadow-md p-6 border border-transparent dark:border-slate-800 transition-colors duration-300">
              <div className="mb-6 pb-4 border-b border-gray-200 dark:border-slate-800">
                <h2 className="text-2xl font-semibold text-gray-800 dark:text-slate-100">{t('Terms & Conditions')}</h2>
                <p className="text-gray-600 dark:text-slate-400 mt-1">{t('Please review and accept our terms.')}</p>
              </div>

              <div className="bg-gray-50 dark:bg-slate-800 p-6 rounded-lg mb-6">
                <h3 className="font-semibold text-gray-800 dark:text-slate-200 mb-3">{t('Medical Connect Platform Agreement')}</h3>
                <div className="space-y-3 text-sm text-gray-600 dark:text-slate-400 max-h-60 overflow-y-auto pr-2">
                  <p>{t('1. I certify that all information provided is accurate and truthful to the best of my knowledge.')}</p>
                  <p>{t('2. I am a licensed medical professional authorized to practice in my jurisdiction.')}</p>
                  <p>{t('3. I agree to maintain patient confidentiality and adhere to medical ethics.')}</p>
                  <p>{t('4. I understand that my account will be verified by administrators before approval.')}</p>
                  <p>{t('5. I agree to provide timely responses to patient inquiries through the platform.')}</p>
                  <p>{t('6. I acknowledge that I am responsible for the accuracy of my schedule and availability.')}</p>
                  <p>{t('7. I understand that fees displayed on my profile are binding for consultations.')}</p>
                  <p>{t('8. I agree to comply with all applicable laws and regulations.')}</p>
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
                <label htmlFor="terms" className="ml-3 text-sm text-gray-700 dark:text-slate-300">
                  {t('I have read and agree to the Terms of Service and Privacy Policy. I certify that I am a licensed medical professional and all information provided is accurate.')}
                </label>
              </div>
              {validationErrors.terms && (
                <p className="mt-2 text-sm text-red-600">{validationErrors.terms}</p>
              )}
            </div>
          </div>

          {/* Navigation Buttons */}
          <div className="flex flex-col sm:flex-row justify-between gap-4 pt-6 sm:pt-10 border-t border-gray-100 dark:border-slate-800">
            <div className="order-2 sm:order-1">
              {currentStep > 1 && (
                <button
                  type="button"
                  onClick={() => goToStep(currentStep - 1)}
                  className="w-full sm:w-auto group flex items-center justify-center px-6 py-3.5 border border-gray-200 dark:border-slate-800 text-[#0f172a]/60 dark:text-slate-400 rounded-2xl font-bold text-xs uppercase tracking-widest hover:bg-gray-50 dark:hover:bg-slate-800 hover:text-[#0f172a] dark:hover:text-slate-200 hover:border-gray-300 transition-all duration-300 active:scale-95"
                >
                  <ChevronLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" />
                  {t('Previous')}
                </button>
              )}
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-4 order-1 sm:order-2">
              <button
                type="button"
                onClick={() => navigate('/role-selection')}
                className="w-full sm:w-auto px-6 py-2 text-[#0f172a]/40 dark:text-slate-500 font-bold text-[10px] uppercase tracking-widest hover:text-red-500 transition-colors"
              >
                {t('Cancel Registration')}
              </button>

              {currentStep < 5 ? (
                <button
                  type="button"
                  onClick={() => goToStep(currentStep + 1)}
                  className="w-full sm:w-auto relative group overflow-hidden bg-[#0f172a] text-white px-8 sm:px-10 py-3.5 sm:py-4 rounded-2xl font-black uppercase tracking-[0.2em] text-[10px] transition-all active:scale-95 border border-white/10 shadow-xl shadow-blue-500/5 hover:shadow-2xl hover:shadow-blue-500/10"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-[#38b6ff] to-[#2a9bdb] opacity-0 group-hover:opacity-100 transition-opacity duration-700 bg-[length:200%_100%] group-hover:animate-gradient-x"></div>
                  <span className="relative flex items-center justify-center gap-2 group-hover:text-white transition-colors">
                    {t('Next Phase')}
                    <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </span>
                </button>
              ) : (
                <div className="flex flex-col items-center w-full sm:w-auto gap-2">
                  <TurnstileWidget onVerify={setTurnstileToken} />
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full sm:w-auto relative group overflow-hidden bg-[#0f172a] text-white px-8 sm:px-10 py-3.5 sm:py-4 rounded-2xl font-black uppercase tracking-[0.2em] text-[10px] transition-all active:scale-95 border border-white/10 shadow-2xl shadow-blue-500/10 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-[#38b6ff] to-[#2a9bdb] opacity-0 group-hover:opacity-100 transition-opacity duration-700 bg-[length:200%_100%] group-hover:animate-gradient-x"></div>
                    <span className="relative flex items-center justify-center gap-2 group-hover:text-white transition-colors">
                      {loading ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2"></div>
                          {t('Verifying...')}
                        </>
                      ) : (
                        'Finish Registration'
                      )}
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </form>

        {/* Progress Indicator */}
        <div className="mt-8 text-center">
          <div className="inline-flex items-center gap-4 bg-gray-50 dark:bg-slate-900 px-6 py-2 rounded-full border border-gray-100 dark:border-slate-800">
            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{t('Initialization Progress')}</span>
            <div className="flex gap-1.5">
              {[1, 2, 3, 4, 5].map(step => (
                <div
                  key={step}
                  className={`w-2 h-2 rounded-full transition-all duration-500 ${step <= currentStep ? (step === currentStep ? 'w-6 bg-[#38b6ff]' : 'bg-[#7ed957]') : 'bg-gray-200 dark:bg-slate-800'}`}
                />
              ))}
            </div>
            <span className="text-[10px] font-black text-[#0f172a] dark:text-slate-300">{currentStep} / 5</span>
          </div>
        </div>

        {/* Privacy Notice */}
        <div className="mt-8 text-center">
          <p className="text-xs text-gray-500">
            {t('Your information is secured with 256-bit SSL encryption.')}
          </p>
          <p className="text-xs text-gray-400 mt-2">
            {t('Need help? Contact support at')}{' '}
            <a href={`https://mail.google.com/mail/?view=cm&fs=1&to=${supportEmail}`} target="_blank" rel="noopener noreferrer" className="text-[#38b6ff] hover:text-[#2a9bdb]">
              {supportEmail}
            </a>
          </p>
        </div>
      </div>
    </div>
  );
};

export default DoctorSignup;