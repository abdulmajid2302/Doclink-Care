/**
 * Personal Details Validation Module
 * Validates name, email, phone, password
 */

import { getDoctorNameError } from '../doctorName.js';

export const validatePersonalDetails = (data) => {
  const errors = {};

  // Name validation (title stripped — actual name required)
  const nameError = getDoctorNameError(data.name);
  if (nameError) {
    errors.name = nameError;
  }

  // Email validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!data.email || !emailRegex.test(data.email)) {
    errors.email = 'Please enter a valid email address';
  }

  // Identity validation
  if (data.idType === 'passcode') {
    if (!data.passcode || data.passcode.trim().length < 6) {
      errors.passcode = 'Passcode must be at least 6 characters';
    }
  } else {
    // Default to CNIC validation (Strictly 13 digits)
    const cnic = data.cnic ? data.cnic.toString().replace(/\D/g, '') : '';
    if (!cnic) {
      errors.cnic = 'CNIC number is required';
    } else if (cnic.length !== 13) {
      errors.cnic = 'CNIC must be exactly 13 digits (e.g., 4210112345671)';
    }
  }

  // Phone validation - Pakistan format (Strictly 11 digits starting with 0)
  const phone = data.phone ? data.phone.toString().trim() : '';
  const cleanedPhone = phone.replace(/\D/g, ''); // Remove any non-digits for consistency

  if (!cleanedPhone) {
    errors.phone = 'Phone number is required';
  } else if (cleanedPhone.length !== 11) {
    errors.phone = 'Phone number must be exactly 11 digits (e.g., 03XXXXXXXXX)';
  } else if (!cleanedPhone.startsWith('0')) {
    errors.phone = 'Pakistani phone numbers must start with 0';
  } else if (!/^0\d{10}$/.test(cleanedPhone)) {
    errors.phone = 'Please enter a valid Pakistani phone number';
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
