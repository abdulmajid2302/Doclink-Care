/**
 * Clinic Data Processing Module
 * Processes and formats clinic data for database
 */

export const processSingleClinic = (data, addressData, parsedCoordinates, parsedTimings) => {
  const city = data.city ? String(data.city).trim() : '';
  const address = addressData?.address ? String(addressData.address).trim() : (data.address ? String(data.address).trim() : '');

  return {
    clinicName: data.clinicName ? String(data.clinicName).trim() : '',
    consultationFee: parseFloat(data.consultationFee) || 0,
    city: city,
    address: address || 'Address not provided',
    coordinates: {
      type: 'Point',
      coordinates: parsedCoordinates || [0, 0]
    },
    timings: parsedTimings || {},
    visitDuration: parseInt(data.visitDuration) || 20 // Default 20 mins
  };
};

export const processMultipleClinics = (clinicsData) => {
  // Parse if string
  let clinics = typeof clinicsData === 'string'
    ? JSON.parse(clinicsData)
    : clinicsData;

  if (!Array.isArray(clinics)) {
    throw new Error('Clinics data must be an array');
  }

  // Process each clinic
  return clinics.map((clinic) => {
    // Extract coordinates
    let coordinates = [0, 0];
    if (clinic.coordinates) {
      if (Array.isArray(clinic.coordinates) && clinic.coordinates.length === 2) {
        coordinates = [
          parseFloat(clinic.coordinates[0]) || 0,
          parseFloat(clinic.coordinates[1]) || 0
        ];
      }
    }

    return {
      clinicName: clinic.clinicName ? String(clinic.clinicName).trim() : '',
      consultationFee: typeof clinic.consultationFee === 'number'
        ? clinic.consultationFee
        : (parseFloat(clinic.consultationFee) || 0),
      city: clinic.city ? String(clinic.city).trim() : '',
      address: clinic.address ? String(clinic.address).trim() : '',
      coordinates: {
        type: 'Point',
        coordinates: coordinates
      },
      timings: clinic.timings || {},
      visitDuration: parseInt(clinic.visitDuration) || 20 // Default 20 mins
    };
  });
};
