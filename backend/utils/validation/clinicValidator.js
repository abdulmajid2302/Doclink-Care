/**
 * Clinic Validation Module
 * Validates single and multiple clinic data
 */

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
    
    // Check for timing conflicts with other clinics
    if (clinic.timings && clinics.length > 1) {
      clinics.forEach((otherClinic, otherIndex) => {
        if (index !== otherIndex && otherClinic.timings) {
          const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
          days.forEach(day => {
            const thisTiming = clinic.timings[day];
            const otherTiming = otherClinic.timings[day];
            
            if (thisTiming?.isAvailable && otherTiming?.isAvailable) {
              const thisStart = thisTiming.start ? thisTiming.start.split(':').map(Number) : null;
              const thisEnd = thisTiming.end ? thisTiming.end.split(':').map(Number) : null;
              const otherStart = otherTiming.start ? otherTiming.start.split(':').map(Number) : null;
              const otherEnd = otherTiming.end ? otherTiming.end.split(':').map(Number) : null;
              
              if (thisStart && thisEnd && otherStart && otherEnd) {
                const thisStartMinutes = thisStart[0] * 60 + thisStart[1];
                const thisEndMinutes = thisEnd[0] * 60 + thisEnd[1];
                const otherStartMinutes = otherStart[0] * 60 + otherStart[1];
                const otherEndMinutes = otherEnd[0] * 60 + otherEnd[1];
                
                // Check for overlap
                if (!(thisEndMinutes <= otherStartMinutes || thisStartMinutes >= otherEndMinutes)) {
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
