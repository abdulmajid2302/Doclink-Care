import Doctor from '../Models/Doctor.js';
import Appointment from '../Models/Appointment.js';

const DAY_NAMES = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const WEEK_DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

export const SESSION_DURATION_OPTIONS = [5, 10, 15, 20, 30];

const defaultDayTiming = () => ({
    start: '', end: '', isAvailable: false, slotLimit: ''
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
            if (timing.slotLimit === undefined || timing.slotLimit === null) timing.slotLimit = '';
            parsed[day] = timing;
            if (dayKey === capitalizedDay) delete parsed[capitalizedDay];
        }
    });
    return parsed;
};

export const timeToMinutes = (timeStr) => {
    if (!timeStr || typeof timeStr !== 'string') return null;
    const trimmed = timeStr.trim();
    const amPm = trimmed.match(/(\d+):(\d+)\s*(am|pm)/i);
    if (amPm) {
        let h = parseInt(amPm[1], 10);
        const m = parseInt(amPm[2], 10);
        if (amPm[3].toLowerCase() === 'pm' && h < 12) h += 12;
        if (amPm[3].toLowerCase() === 'am' && h === 12) h = 0;
        return h * 60 + m;
    }
    const parts = trimmed.split(':');
    if (parts.length < 2) return null;
    const h = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10);
    if (Number.isNaN(h) || Number.isNaN(m)) return null;
    return h * 60 + m;
};

/** Auto slots from window ÷ session duration; optional daily cap via slotLimit */
export const calculateSlotsForDay = (start, end, visitDuration, dailyCap = '') => {
    const startMins = timeToMinutes(start);
    const endMins = timeToMinutes(end);
    const duration = Math.max(parseInt(visitDuration, 10) || 10, 5);

    if (startMins === null || endMins === null || endMins <= startMins) return 0;

    const autoCount = Math.floor((endMins - startMins) / duration);
    const cap = parseInt(dailyCap, 10);
    if (!Number.isNaN(cap) && cap > 0) {
        return Math.min(autoCount, cap);
    }
    return autoCount;
};

const parseTime = (timeStr, baseDate) => {
    const d = new Date(baseDate);
    let [h, m] = (timeStr || '09:00').split(':');
    if (timeStr?.toLowerCase().includes('pm') || timeStr?.toLowerCase().includes('am')) {
        const match = timeStr.match(/(\d+):(\d+)\s*(am|pm)/i);
        if (match) {
            h = parseInt(match[1], 10);
            m = parseInt(match[2], 10);
            if (match[3].toLowerCase() === 'pm' && h < 12) h += 12;
            if (match[3].toLowerCase() === 'am' && h === 12) h = 0;
        }
    }
    d.setHours(parseInt(h, 10) || 0, parseInt(m, 10) || 0, 0, 0);
    return d;
};

export const getDoctorTimingConfigs = (doctor) => {
    const uniqueTimingConfigs = new Map();
    const clinicCandidates = (doctor.clinics || []).filter(c => !c.isDeleted);

    clinicCandidates.forEach(clinic => {
        const ct = normalizeTimings(clinic.timings);
        const isAvailable = Object.values(ct).some(t =>
            t && (t.isAvailable === true || t.isAvailable === 'true' || t.isAvailable === 1)
        );
        if (isAvailable) {
            const visitDuration = parseInt(clinic.visitDuration, 10) || parseInt(doctor.visitDuration, 10) || 10;
            const fingerprint = JSON.stringify(ct) + visitDuration + (clinic._id?.toString() || clinic.clinicName);
            if (!uniqueTimingConfigs.has(fingerprint)) {
                uniqueTimingConfigs.set(fingerprint, {
                    _id: clinic._id,
                    timings: ct,
                    clinicName: clinic.clinicName || 'Clinic',
                    city: clinic.city || doctor.city || '',
                    visitDuration,
                    consultationFee: clinic.consultationFee || doctor.consultationFee || 0
                });
            }
        }
    });

    if (uniqueTimingConfigs.size === 0) {
        const rootTimings = normalizeTimings(doctor.timings);
        const hasRoot = Object.values(rootTimings).some(t =>
            t && (t.isAvailable === true || t.isAvailable === 'true' || t.isAvailable === 1)
        );
        if (hasRoot) {
            uniqueTimingConfigs.set('profile-fallback', {
                _id: null,
                timings: rootTimings,
                clinicName: doctor.clinicName || 'Main Clinic',
                city: doctor.city || '',
                visitDuration: parseInt(doctor.visitDuration, 10) || 10,
                consultationFee: doctor.consultationFee || 0
            });
        }
    }

    return Array.from(uniqueTimingConfigs.values());
};

const buildScheduleDays = (timings, visitDuration) =>
    WEEK_DAYS.map(day => {
        const timing = timings[day] || defaultDayTiming();
        const isAvailable = timing.isAvailable === true || timing.isAvailable === 'true' || timing.isAvailable === 1;
        const slotsPerDay = isAvailable
            ? calculateSlotsForDay(timing.start, timing.end, visitDuration, timing.slotLimit)
            : 0;
        return {
            day,
            label: day.charAt(0).toUpperCase() + day.slice(1),
            start: timing.start || '—',
            end: timing.end || '—',
            dailyCap: timing.slotLimit !== '' && timing.slotLimit != null ? parseInt(timing.slotLimit, 10) || null : null,
            slotsPerDay,
            isAvailable,
            visitDuration
        };
    });

/** All clinic schedules (multi-clinic support) */
export const getAllWeeklySchedules = (doctor) => {
    const configs = getDoctorTimingConfigs(doctor);
    if (configs.length === 0) {
        return [{
            clinicId: null,
            clinicName: doctor.clinicName || 'Clinic',
            city: doctor.city || '',
            visitDuration: parseInt(doctor.visitDuration, 10) || 10,
            consultationFee: doctor.consultationFee || 0,
            days: buildScheduleDays({}, parseInt(doctor.visitDuration, 10) || 10)
        }];
    }

    return configs.map(config => ({
        clinicId: config._id?.toString() || 'primary',
        clinicName: config.clinicName,
        city: config.city,
        visitDuration: config.visitDuration,
        consultationFee: config.consultationFee,
        days: buildScheduleDays(config.timings, config.visitDuration)
    }));
};

/** Backward-compatible single primary schedule */
export const getWeeklyScheduleTemplate = (doctor) => {
    const all = getAllWeeklySchedules(doctor);
    const primary = all[0];
    return {
        clinicId: primary.clinicId,
        clinicName: primary.clinicName,
        city: primary.city,
        visitDuration: primary.visitDuration,
        consultationFee: primary.consultationFee,
        days: primary.days,
        clinics: all
    };
};

export const generateDoctorSlots = async (doctorId, daysAhead = 14, options = {}) => {
    const { clinicId: filterClinicId } = options;
    const doctor = await Doctor.findById(doctorId).select('clinics visitDuration timings clinicName city consultationFee');
    if (!doctor) return null;

    let allTimings = getDoctorTimingConfigs(doctor);
    if (filterClinicId && filterClinicId !== 'all') {
        allTimings = allTimings.filter(c => (c._id?.toString() || 'primary') === filterClinicId);
    }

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
        .select('appointmentDate preferredDate appointmentTime preferredTime duration clinicName')
        .lean();

    const appointmentMap = {};
    appointments.forEach(app => {
        const appDate = app.appointmentDate || app.preferredDate;
        if (!appDate) return;
        const dateKey = new Date(appDate).toISOString().split('T')[0];
        if (!appointmentMap[dateKey]) appointmentMap[dateKey] = [];

        const appStart = parseTime(app.appointmentTime || app.preferredTime, appDate);
        const appDuration = parseInt(app.duration, 10) || 10;
        const appEnd = new Date(appStart);
        appEnd.setMinutes(appEnd.getMinutes() + appDuration);

        appointmentMap[dateKey].push({
            start: appStart.getTime(),
            end: appEnd.getTime(),
            clinicName: app.clinicName || ''
        });
    });

    const slotsData = [];

    for (let i = 0; i < daysAhead; i++) {
        const currentDate = new Date(today);
        currentDate.setDate(today.getDate() + i);
        const dayName = DAY_NAMES[currentDate.getDay()];
        const dateStr = currentDate.toISOString().split('T')[0];

        const daySlots = {
            date: dateStr,
            day: dayName,
            isAvailable: false,
            slots: []
        };
        const usedTimesForDay = new Set();

        allTimings.forEach(config => {
            const dayTiming = config.timings[dayName] || config.timings[dayName.charAt(0).toUpperCase() + dayName.slice(1)];
            if (!dayTiming || !(dayTiming.isAvailable === true || dayTiming.isAvailable === 'true')) return;

            const startMins = timeToMinutes(dayTiming.start);
            const endMins = timeToMinutes(dayTiming.end);
            if (startMins === null || endMins === null || endMins <= startMins) return;

            const visitDuration = config.visitDuration || 10;
            const maxSlots = calculateSlotsForDay(dayTiming.start, dayTiming.end, visitDuration, dayTiming.slotLimit);
            const slotCapacity = 1;
            const configClinicId = config._id?.toString() || 'primary';

            let cursor = new Date(currentDate);
            cursor.setHours(Math.floor(startMins / 60), startMins % 60, 0, 0);

            const endBoundary = new Date(currentDate);
            endBoundary.setHours(Math.floor(endMins / 60), endMins % 60, 0, 0);

            let slotsGeneratedCount = 0;
            while (
                slotsGeneratedCount < maxSlots &&
                cursor.getTime() + visitDuration * 60000 <= endBoundary.getTime()
            ) {
                const time24 = cursor.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
                const displayTime = cursor.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
                const slotKey = `${configClinicId}-${time24}`;

                const slotStart = new Date(cursor);
                const slotEnd = new Date(cursor);
                slotEnd.setMinutes(slotEnd.getMinutes() + visitDuration);

                const appointmentsForThisDate = appointmentMap[dateStr] || [];
                const intersecting = appointmentsForThisDate.filter(app =>
                    slotStart.getTime() < app.end && slotEnd.getTime() > app.start &&
                    (!app.clinicName || !config.clinicName || app.clinicName === config.clinicName)
                );

                const isBooked = intersecting.length >= slotCapacity;
                const now = new Date();
                const isPast = currentDate.toDateString() === now.toDateString() && cursor < now;

                if (!isPast && !usedTimesForDay.has(slotKey)) {
                    daySlots.isAvailable = true;
                    daySlots.slots.push({
                        time: time24,
                        displayTime,
                        clinicId: configClinicId,
                        clinicName: config.clinicName,
                        city: config.city,
                        isBooked,
                        bookedCount: intersecting.length,
                        maxLimit: slotCapacity,
                        duration: visitDuration,
                        consultationFee: config.consultationFee
                    });
                    usedTimesForDay.add(slotKey);
                }

                cursor.setMinutes(cursor.getMinutes() + visitDuration);
                slotsGeneratedCount++;
                if (slotsGeneratedCount > 500) break;
            }
        });

        daySlots.slots.sort((a, b) => a.time.localeCompare(b.time) || a.clinicName.localeCompare(b.clinicName));
        daySlots.availableSlotsCount = daySlots.slots.filter(s => !s.isBooked).length;
        daySlots.totalSlotsCount = daySlots.slots.length;
        daySlots.bookedSlotsCount = daySlots.slots.filter(s => s.isBooked).length;
        slotsData.push(daySlots);
    }

    return slotsData;
};

export const findSlotAvailability = async (doctorId, dateStr, timeStr, options = {}) => {
    const { clinicId } = options;
    const slotsData = await generateDoctorSlots(doctorId, 14, clinicId ? { clinicId } : {});
    if (!slotsData) return { valid: false, message: 'Doctor not found' };

    const day = slotsData.find(d => d.date === dateStr);
    if (!day || !day.isAvailable) {
        return { valid: false, message: 'No fixed slots available on this date' };
    }

    const slot = day.slots.find(s => {
        if (s.time !== timeStr) return false;
        if (clinicId && clinicId !== 'all') {
            return (s.clinicId || 'primary') === clinicId;
        }
        return true;
    });

    if (!slot) {
        return { valid: false, message: 'This time is not a fixed clinic slot' };
    }
    if (slot.isBooked) {
        return { valid: false, message: 'This slot is already booked' };
    }

    return { valid: true, slot, day };
};
