import Doctor from '../Models/Doctor.js';
import Appointment from '../Models/Appointment.js';

const DAY_NAMES = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const WEEK_DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const BLOCK_KEYS = ['morning', 'evening', 'night'];

export const SESSION_DURATION_OPTIONS = [5, 10, 15, 20, 30];

const defaultDayTiming = () => ({
    start: '', end: '', isAvailable: false, slotLimit: '',
    blocks: {
        morning: { enabled: false, start: '', end: '', slotLimit: '' },
        evening: { enabled: false, start: '', end: '', slotLimit: '' },
        night: { enabled: false, start: '', end: '', slotLimit: '' }
    }
});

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

/** Enabled windows for a day — supports blocks + legacy start/end */
export const getEnabledBlocks = (dayTiming) => {
    if (!dayTiming) return [];
    const isAvailable = dayTiming.isAvailable === true || dayTiming.isAvailable === 'true' || dayTiming.isAvailable === 1;
    if (!isAvailable) return [];

    const blocks = dayTiming.blocks;
    if (blocks && typeof blocks === 'object') {
        const enabled = BLOCK_KEYS.map((key) => {
            const b = blocks[key];
            if (!b || !(b.enabled === true || b.enabled === 'true')) return null;
            if (!b.start || !b.end) return null;
            const startMins = timeToMinutes(b.start);
            const endMins = timeToMinutes(b.end);
            if (startMins === null || endMins === null || endMins <= startMins) return null;
            return { key, start: b.start, end: b.end, slotLimit: b.slotLimit ?? '' };
        }).filter(Boolean);
        if (enabled.length) return enabled;
    }

    if (dayTiming.start && dayTiming.end) {
        const startMins = timeToMinutes(dayTiming.start);
        const endMins = timeToMinutes(dayTiming.end);
        if (startMins !== null && endMins !== null && endMins > startMins) {
            return [{ key: 'full', start: dayTiming.start, end: dayTiming.end, slotLimit: dayTiming.slotLimit ?? '' }];
        }
    }
    return [];
};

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
            const timing = { ...parsed[dayKey] };
            if (timing.start === undefined || timing.start === null) timing.start = '';
            if (timing.end === undefined || timing.end === null) timing.end = '';
            if (timing.isAvailable === undefined || timing.isAvailable === null) timing.isAvailable = false;
            if (timing.slotLimit === undefined || timing.slotLimit === null) timing.slotLimit = '';

            // Normalize / migrate blocks
            if (!timing.blocks || typeof timing.blocks !== 'object') {
                timing.blocks = {
                    morning: {
                        enabled: Boolean(timing.isAvailable && timing.start && timing.end),
                        start: timing.start || '',
                        end: timing.end || '',
                        slotLimit: timing.slotLimit ?? ''
                    },
                    evening: { enabled: false, start: '', end: '', slotLimit: '' },
                    night: { enabled: false, start: '', end: '', slotLimit: '' }
                };
            } else {
                BLOCK_KEYS.forEach((key) => {
                    const b = timing.blocks[key] || {};
                    timing.blocks[key] = {
                        enabled: b.enabled === true || b.enabled === 'true',
                        start: b.start || '',
                        end: b.end || '',
                        slotLimit: b.slotLimit !== undefined && b.slotLimit !== null ? b.slotLimit : ''
                    };
                });
            }

            parsed[day] = timing;
            if (dayKey === capitalizedDay) delete parsed[capitalizedDay];
        }
    });
    return parsed;
};

/** Time-based slot count (visit duration divides the window). */
export const calculateAutoSlotCount = (start, end, visitDuration) => {
    const startMins = timeToMinutes(start);
    const endMins = timeToMinutes(end);
    const duration = Math.max(parseInt(visitDuration, 10) || 10, 5);
    if (startMins === null || endMins === null || endMins <= startMins) return 0;
    return Math.floor((endMins - startMins) / duration);
};

/**
 * Hybrid session slots: custom patient count (slotLimit) wins when set;
 * otherwise auto from time ÷ visit duration.
 * Returns effective max patients and per-slot spacing for booking generation.
 */
export const resolveSessionSlots = (start, end, visitDuration, customCap = '') => {
    const startMins = timeToMinutes(start);
    const endMins = timeToMinutes(end);
    const duration = Math.max(parseInt(visitDuration, 10) || 10, 5);
    if (startMins === null || endMins === null || endMins <= startMins) {
        return { maxSlots: 0, slotDuration: duration, mode: 'auto', autoCount: 0 };
    }

    const windowMins = endMins - startMins;
    const autoCount = Math.floor(windowMins / duration);
    const cap = parseInt(customCap, 10);

    if (!Number.isNaN(cap) && cap > 0) {
        const slotDuration = Math.max(5, Math.floor(windowMins / cap));
        return { maxSlots: cap, slotDuration, mode: 'custom', autoCount };
    }

    return { maxSlots: autoCount, slotDuration: duration, mode: 'auto', autoCount };
};

/** Effective patient capacity for a session window (hybrid). */
export const calculateSlotsForDay = (start, end, visitDuration, dailyCap = '') =>
    resolveSessionSlots(start, end, visitDuration, dailyCap).maxSlots;

export const calculateSlotsForDayTiming = (dayTiming, visitDuration) => {
    return getEnabledBlocks(dayTiming).reduce(
        (sum, b) => sum + calculateSlotsForDay(b.start, b.end, visitDuration, b.slotLimit),
        0
    );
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
        const blocks = getEnabledBlocks(timing);
        const isAvailable = blocks.length > 0;
        const slotsPerDay = isAvailable
            ? calculateSlotsForDayTiming(timing, visitDuration)
            : 0;
        return {
            day,
            label: day.charAt(0).toUpperCase() + day.slice(1),
            start: blocks[0]?.start || timing.start || '—',
            end: blocks[blocks.length - 1]?.end || timing.end || '—',
            blocks: blocks.map(b => ({ key: b.key, start: b.start, end: b.end, slotLimit: b.slotLimit })),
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
    const toLocalDateKey = (value) => {
        const d = value instanceof Date ? value : new Date(value);
        if (Number.isNaN(d.getTime())) return '';
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    };

    appointments.forEach(app => {
        const appDate = app.appointmentDate || app.preferredDate;
        if (!appDate) return;
        const dateKey = toLocalDateKey(appDate);
        if (!dateKey) return;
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
        const dateStr = toLocalDateKey(currentDate);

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

            const visitDuration = config.visitDuration || 10;
            const slotCapacity = 1;
            const configClinicId = config._id?.toString() || 'primary';
            const blocks = getEnabledBlocks(dayTiming);
            if (!blocks.length) return;

            blocks.forEach((block) => {
                const startMins = timeToMinutes(block.start);
                const endMins = timeToMinutes(block.end);
                if (startMins === null || endMins === null || endMins <= startMins) return;

                const { maxSlots, slotDuration } = resolveSessionSlots(
                    block.start,
                    block.end,
                    visitDuration,
                    block.slotLimit
                );
                if (maxSlots <= 0) return;

                let cursor = new Date(currentDate);
                cursor.setHours(Math.floor(startMins / 60), startMins % 60, 0, 0);

                const endBoundary = new Date(currentDate);
                endBoundary.setHours(Math.floor(endMins / 60), endMins % 60, 0, 0);

                let slotsGeneratedCount = 0;
                while (
                    slotsGeneratedCount < maxSlots &&
                    cursor.getTime() + slotDuration * 60000 <= endBoundary.getTime()
                ) {
                    const time24 = cursor.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
                    const displayTime = cursor.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
                    const slotKey = `${configClinicId}-${time24}`;

                    const slotStart = new Date(cursor);
                    const slotEnd = new Date(cursor);
                    slotEnd.setMinutes(slotEnd.getMinutes() + slotDuration);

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
                            session: block.key,
                            isBooked,
                            bookedCount: intersecting.length,
                            maxLimit: slotCapacity,
                            duration: slotDuration,
                            consultationFee: config.consultationFee
                        });
                        usedTimesForDay.add(slotKey);
                    }

                    cursor.setMinutes(cursor.getMinutes() + slotDuration);
                    slotsGeneratedCount++;
                    if (slotsGeneratedCount > 500) break;
                }
            });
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
