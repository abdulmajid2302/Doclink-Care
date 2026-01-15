/**
 * Personal Details Validation Module
 * Validates name, email, phone, password
 */

export const validatePersonalDetails = (data) => {
  const errors = {};
  
  // Name validation
  if (!data.name || typeof data.name !== 'string' || data.name.trim().length < 2) {
    errors.name = 'Full name must be at least 2 characters';
  }
  
  // Email validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!data.email || !emailRegex.test(data.email)) {
    errors.email = 'Please enter a valid email address';
  }
  
  // Phone validation - Pakistan format
  // Accepts either:
  //  - 11 digits starting with 0 (e.g. 03XXXXXXXXX)
  //  - +92 followed by 11 digits starting with 0 (e.g. +9203XXXXXXXXX)
  const cleanedPhone = data.phone ? data.phone.replace(/\s/g, '') : '';
  const pkLocalRegex = /^0\d{10}$/;
  const pkIntlRegex = /^\+920\d{10}$/;
  if (!cleanedPhone || (!pkLocalRegex.test(cleanedPhone) && !pkIntlRegex.test(cleanedPhone))) {
    errors.phone = 'Please enter a valid Pakistani phone number (e.g. 03001234567 or +9203001234567)';
  }
  
  // Password validation
  if (!data.password || data.password.length < 8) {
    errors.password = 'Password must be at least 8 characters';
  } else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(data.password)) {
    errors.password = 'Password must contain uppercase, lowercase, and numbers';
  }
  
  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
};
