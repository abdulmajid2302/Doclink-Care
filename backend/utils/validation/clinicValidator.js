/**
 * Clinic Validation Module
 * Validates single and multiple clinic data
 */

const BLOCK_KEYS = ['morning', 'evening', 'night'];

const timeToMinutes = (timeStr) => {
  if (!timeStr || typeof timeStr !== 'string') return null;
  const parts = timeStr.trim().split(':');
  if (parts.length < 2) return null;
  const h = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
};

/** Collect enabled time windows for a day (blocks or legacy start/end) */
export const getDayWindows = (dayTiming) => {
  if (!dayTiming) return [];
  const isAvailable = dayTiming.isAvailable === true || dayTiming.isAvailable === 'true' || dayTiming.isAvailable === 1;
  if (!isAvailable) return [];

  if (dayTiming.blocks && typeof dayTiming.blocks === 'object') {
    const windows = BLOCK_KEYS.map((key) => {
      const b = dayTiming.blocks[key];
      if (!b || !(b.enabled === true || b.enabled === 'true')) return null;
      const start = timeToMinutes(b.start);
      const end = timeToMinutes(b.end);
      if (start === null || end === null || end <= start) return null;
      return { key, start, end };
    }).filter(Boolean);
    if (windows.length) return windows;
  }

  const start = timeToMinutes(dayTiming.start);
  const end = timeToMinutes(dayTiming.end);
  if (start !== null && end !== null && end > start) {
    return [{ key: 'full', start, end }];
  }
  return [];
};

const windowsOverlap = (a, b) => !(a.end <= b.start || a.start >= b.end);

export const validateSingleClinic = (clinic) => {
  const errors = {};
  
  // Clinic name
  if (!clinic.clinicName || typeof clinic.clinicName !== 'string' || clinic.clinicName.trim().length === 0) {
    errors.clinicName = 'Clinic name is required';
  }
  
  // City validation
  const city = clinic.city ? String(clinic.city).trim() : '';
  if (!city || city.length < 2) {
    errors.city = 'City is required and must be at least 2 characters';
  }
  
  // Address validation
  const address = clinic.address ? String(clinic.address).trim() : '';
  if (!address || address.length === 0 || address === 'Address not provided') {
    errors.address = 'Address is required. Please select a location from the map.';
  }
  
  // Consultation fee validation
  const fee = parseFloat(clinic.consultationFee);
  if (isNaN(fee) || fee <= 0) {
    errors.consultationFee = 'Consultation fee is required and must be greater than 0';
  }
  
  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
};

export const validateMultipleClinics = (clinics) => {
  const errors = {};
  const timingConflicts = [];
  
  if (!Array.isArray(clinics) || clinics.length === 0) {
    return {
      isValid: false,
      errors: { clinics: 'At least one clinic is required' },
      timingConflicts: []
    };
  }
  
  // Validate each clinic
  clinics.forEach((clinic, index) => {
    // Clinic name
    if (!clinic.clinicName || typeof clinic.clinicName !== 'string' || clinic.clinicName.trim().length === 0) {
      errors[`clinics.${index}.clinicName`] = `Clinic ${index + 1} - Name: Clinic name is required`;
    }
    
    // City validation
    const city = clinic.city ? String(clinic.city).trim() : '';
    if (!city || city.length < 2) {
      errors[`clinics.${index}.city`] = `Clinic ${index + 1} - City: City is required and must be at least 2 characters`;
    }
    
    // Address validation
    const address = clinic.address ? String(clinic.address).trim() : '';
    if (!address || address.length === 0 || address === 'Address not provided') {
      errors[`clinics.${index}.address`] = `Clinic ${index + 1} - Address: Address is required. Please select a location from the map.`;
    }
    
    // Consultation fee validation
    const fee = typeof clinic.consultationFee === 'number' 
      ? clinic.consultationFee 
      : parseFloat(clinic.consultationFee) || 0;
    if (isNaN(fee) || fee <= 0) {
      errors[`clinics.${index}.consultationFee`] = `Clinic ${index + 1} - Consultation Fee: Consultation fee is required and must be greater than 0`;
    }
    
    // Check for timing conflicts with other clinics (across all enabled blocks)
    if (clinic.timings && clinics.length > 1) {
      clinics.forEach((otherClinic, otherIndex) => {
        if (index !== otherIndex && otherClinic.timings) {
          const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
          days.forEach(day => {
            const thisWindows = getDayWindows(clinic.timings[day]);
            const otherWindows = getDayWindows(otherClinic.timings[day]);
            if (!thisWindows.length || !otherWindows.length) return;

            for (const w1 of thisWindows) {
              for (const w2 of otherWindows) {
                if (windowsOverlap(w1, w2)) {
                  const conflictKey = `clinic_${index}_${otherIndex}_${day}`;
                  if (!timingConflicts.find(c => c.key === conflictKey)) {
                    timingConflicts.push({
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
    }
  });
  
  return {
    isValid: Object.keys(errors).length === 0 && timingConflicts.length === 0,
    errors,
    timingConflicts
  };
};
