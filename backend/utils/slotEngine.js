import Doctor from '../Models/Doctor.js';
import Appointment from '../Models/Appointment.js';

const DAY_NAMES = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const WEEK_DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

const defaultDayTiming = () => ({
    start: '', end: '', isAvailable: false, slotLimit: 1
});

export const normalizeTimings = (t) => {
    if (!t) return {};
    if (Array.isArray(t)) {
        const latestValid = [...t].reverse().find(item =>
            item && (typeof item === 'object' || (typeof item === 'string' && item.length > 5))
        );
        t = latestValid || {};
    }

    let parsed = {};
    if (typeof t === 'string' && t.trim().startsWith('{')) {
        try { parsed = JSON.parse(t); } catch { parsed = {}; }
    } else {
        parsed = (t && typeof t === 'object' && !Array.isArray(t)) ? t : {};
    }

    const defaults = Object.fromEntries(WEEK_DAYS.map(d => [d, defaultDayTiming()]));

    WEEK_DAYS.forEach(day => {
        const capitalizedDay = day.charAt(0).toUpperCase() + day.slice(1);
        const dayKey = parsed[day] ? day : (parsed[capitalizedDay] ? capitalizedDay : null);

        if (!dayKey || !parsed[dayKey] || typeof parsed[dayKey] !== 'object') {
            parsed[day] = { ...defaults[day] };
        } else {
            const timing = parsed[dayKey];
            if (timing.start === undefined || timing.start === null) timing.start = '';
            if (timing.end === undefined || timing.end === null) timing.end = '';
            if (timing.isAvailable === undefined || timing.isAvailable === null) timing.isAvailable = false;
            if (timing.slotLimit === undefined || timing.slotLimit === null || timing.slotLimit === '') {
                timing.slotLimit = 1;
            }
            parsed[day] = timing;
            if (dayKey === capitalizedDay) delete parsed[capitalizedDay];
        }
    });
    return parsed;
};

const parseTime = (timeStr, baseDate) => {
    const d = new Date(baseDate);
    let [h, m] = (timeStr || '09:00').split(':');
    if (timeStr?.toLowerCase().includes('pm') || timeStr?.toLowerCase().includes('am')) {
        const match = timeStr.match(/(\d+):(\d+)\s*(am|pm)/i);
        if (match) {
            h = parseInt(match[1]);
            m = parseInt(match[2]);
            if (match[3].toLowerCase() === 'pm' && h < 12) h += 12;
            if (match[3].toLowerCase() === 'am' && h === 12) h = 0;
        }
    }
    d.setHours(parseInt(h) || 0, parseInt(m) || 0, 0, 0);
    return d;
};

export const getDoctorTimingConfigs = (doctor) => {
    const uniqueTimingConfigs = new Map();
    const clinicCandidates = (doctor.clinics || []).filter(c => !c.isDeleted);

    clinicCandidates.forEach(clinic => {
        const ct = normalizeTimings(clinic.timings);
        const isAvailable = Object.values(ct).some(t => t && (t.isAvailable === true || t.isAvailable === 'true' || t.isAvailable === 1));
        if (isAvailable) {
            const fingerprint = JSON.stringify(ct) + (parseInt(clinic.visitDuration) || parseInt(doctor.visitDuration) || 30);
            if (!uniqueTimingConfigs.has(fingerprint)) {
                uniqueTimingConfigs.set(fingerprint, {
                    _id: clinic._id,
                    timings: ct,
                    clinicName: clinic.clinicName || 'Clinic',
                    city: clinic.city || doctor.city || '',
                    visitDuration: parseInt(clinic.visitDuration) || parseInt(doctor.visitDuration) || 30,
                    consultationFee: clinic.consultationFee || doctor.consultationFee || 0
                });
            }
        }
    });

    if (uniqueTimingConfigs.size === 0) {
        const rootTimings = normalizeTimings(doctor.timings);
        const hasRoot = Object.values(rootTimings).some(t => t && (t.isAvailable === true || t.isAvailable === 'true' || t.isAvailable === 1));
        if (hasRoot) {
            uniqueTimingConfigs.set('profile-fallback', {
                timings: rootTimings,
                clinicName: doctor.clinicName || 'Main Clinic',
                city: doctor.city || '',
                visitDuration: parseInt(doctor.visitDuration) || 30,
                consultationFee: doctor.consultationFee || 0
            });
        }
    }

    return Array.from(uniqueTimingConfigs.values());
};

export const getWeeklyScheduleTemplate = (doctor) => {
    const configs = getDoctorTimingConfigs(doctor);
    const primary = configs[0];
    if (!primary) {
        return { clinicName: doctor.clinicName || 'Clinic', visitDuration: doctor.visitDuration || 30, days: [] };
    }

    const days = WEEK_DAYS.map(day => {
        const timing = primary.timings[day] || defaultDayTiming();
        return {
            day,
            label: day.charAt(0).toUpperCase() + day.slice(1),
            start: timing.start || '—',
            end: timing.end || '—',
            slotLimit: parseInt(timing.slotLimit) || 1,
            isAvailable: timing.isAvailable === true || timing.isAvailable === 'true' || timing.isAvailable === 1,
            visitDuration: primary.visitDuration
        };
    });

    return {
        clinicName: primary.clinicName,
        city: primary.city,
        visitDuration: primary.visitDuration,
        consultationFee: primary.consultationFee,
        days
    };
};

export const generateDoctorSlots = async (doctorId, daysAhead = 14) => {
    const doctor = await Doctor.findById(doctorId).select('clinics visitDuration timings clinicName city consultationFee');
    if (!doctor) return null;

    const allTimings = getDoctorTimingConfigs(doctor);
    const today = new Date();
    const startOfToday = new Date(today);
    startOfToday.setHours(0, 0, 0, 0);

    const appointments = await Appointment.find({
        doctorId,
        isDeletedByDoctor: { $ne: true },
        status: { $in: ['pending', 'confirmed', 'completed', 'booked', 'accepted'] },
        $or: [
            { appointmentDate: { $gte: startOfToday } },
            { preferredDate: { $gte: startOfToday } }
        ]
    })
        .select('appointmentDate preferredDate appointmentTime preferredTime duration')
        .lean();

    const appointmentMap = {};
    appointments.forEach(app => {
        const appDate = app.appointmentDate || app.preferredDate;
        if (!appDate) return;
        const dateKey = new Date(appDate).toISOString().split('T')[0];
        if (!appointmentMap[dateKey]) appointmentMap[dateKey] = [];

        const appStart = parseTime(app.appointmentTime || app.preferredTime, appDate);
        const appDuration = parseInt(app.duration) || 30;
        const appEnd = new Date(appStart);
        appEnd.setMinutes(appEnd.getMinutes() + appDuration);

        appointmentMap[dateKey].push({ start: appStart.getTime(), end: appEnd.getTime() });
    });

    const slotsData = [];

    for (let i = 0; i < daysAhead; i++) {
        const currentDate = new Date(today);
        currentDate.setDate(today.getDate() + i);
        const dayName = DAY_NAMES[currentDate.getDay()];
        const dateStr = currentDate.toISOString().split('T')[0];

        const daySlots = { date: dateStr, day: dayName, isAvailable: false, slots: [] };
        const usedTimesForDay = new Set();

        allTimings.forEach(config => {
            const dayTiming = config.timings[dayName] || config.timings[dayName.charAt(0).toUpperCase() + dayName.slice(1)];
            if (dayTiming && (dayTiming.isAvailable === true || dayTiming.isAvailable === 'true')) {
                const startParts = (dayTiming.start || '09:00').split(':');
                const visitDuration = config.visitDuration || 30;
                const totalSlotsToGenerate = parseInt(dayTiming.slotLimit) || 1;
                const slotCapacity = 1;

                let cursor = new Date(currentDate);
                cursor.setHours(parseInt(startParts[0]) || 0, parseInt(startParts[1]) || 0, 0, 0);

                let slotsGeneratedCount = 0;
                while (slotsGeneratedCount < totalSlotsToGenerate) {
                    const time24 = cursor.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
                    const displayTime = cursor.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });

                    const slotStart = new Date(cursor);
                    const slotEnd = new Date(cursor);
                    slotEnd.setMinutes(slotEnd.getMinutes() + visitDuration);

                    const appointmentsForThisDate = appointmentMap[dateStr] || [];
                    const intersecting = appointmentsForThisDate.filter(app =>
                        slotStart.getTime() < app.end && slotEnd.getTime() > app.start
                    );
                    const isBooked = intersecting.length >= slotCapacity;
                    const now = new Date();
                    const isPast = currentDate.toDateString() === now.toDateString() && cursor < now;

                    if (!isPast && !usedTimesForDay.has(time24)) {
                        daySlots.isAvailable = true;
                        daySlots.slots.push({
                            time: time24,
                            displayTime,
                            clinicName: config.clinicName,
                            city: config.city,
                            isBooked,
                            bookedCount: intersecting.length,
                            maxLimit: slotCapacity,
                            duration: visitDuration,
                            consultationFee: config.consultationFee
                        });
                        usedTimesForDay.add(time24);
                    }

                    cursor.setMinutes(cursor.getMinutes() + visitDuration);
                    slotsGeneratedCount++;
                    if (slotsGeneratedCount > 500) break;
                }
            }
        });

        daySlots.slots.sort((a, b) => a.time.localeCompare(b.time));
        daySlots.availableSlotsCount = daySlots.slots.filter(s => !s.isBooked).length;
        daySlots.totalSlotsCount = daySlots.slots.length;
        daySlots.bookedSlotsCount = daySlots.slots.filter(s => s.isBooked).length;
        slotsData.push(daySlots);
    }

    return slotsData;
};

export const findSlotAvailability = async (doctorId, dateStr, timeStr) => {
    const slotsData = await generateDoctorSlots(doctorId);
    if (!slotsData) return { valid: false, message: 'Doctor not found' };

    const day = slotsData.find(d => d.date === dateStr);
    if (!day || !day.isAvailable) {
        return { valid: false, message: 'No fixed slots available on this date' };
    }

    const slot = day.slots.find(s => s.time === timeStr);
    if (!slot) {
        return { valid: false, message: 'This time is not a fixed clinic slot' };
    }
    if (slot.isBooked) {
        return { valid: false, message: 'This slot is already booked' };
    }

    return { valid: true, slot, day };
};
