/**
 * Professional Details Validation Module
 * Validates specialization, experience, PMDC, license
 */

export const validateProfessionalDetails = (data, hasLicenseFile) => {
  const errors = {};
  
  // Specialization validation
  if (!data.specialization || typeof data.specialization !== 'string' || data.specialization.trim().length === 0) {
    errors.specialization = 'Specialization is required';
  }
  
  // Experience validation
  const experience = parseInt(data.experience);
  if (isNaN(experience) || experience < 0) {
    errors.experience = 'Please enter valid experience in years';
  } else if (experience > 50) {
    errors.experience = 'Experience cannot exceed 50 years';
  }
  
  // PMDC or License validation
  const cleanedPmdc = data.pmdcNumber ? data.pmdcNumber.trim().toUpperCase() : '';
  const hasValidPmdc = cleanedPmdc && cleanedPmdc.length >= 6;
  const hasLicense = hasLicenseFile;
  
  if (!hasValidPmdc && !hasLicense) {
    errors.verification = 'Please provide either a PMDC number (minimum 6 characters) OR upload a license certificate. At least one is required.';
  } else if (cleanedPmdc && cleanedPmdc.length > 0 && cleanedPmdc.length < 6) {
    errors.pmdcNumber = 'PMDC number must be at least 6 characters long';
  }
  
  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    cleanedPmdc: hasValidPmdc ? cleanedPmdc : ''
  };
};
