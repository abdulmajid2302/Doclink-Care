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
  } else if (cleanedPmdc) {
    if (cleanedPmdc.length < 6 || cleanedPmdc.length > 15) {
      errors.pmdcNumber = 'PMDC number must be between 6 and 15 characters';
    } else if (!/^[A-Z0-9-]{6,15}$/.test(cleanedPmdc)) {
      errors.pmdcNumber = 'PMDC number must be 6-15 alphanumeric characters (hyphens allowed)';
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    cleanedPmdc: hasValidPmdc ? cleanedPmdc : ''
  };
};
