import { useState, useEffect, useMemo } from 'react';
import { Clock, Users, Sparkles } from 'lucide-react';

const defaultTimings = {
  monday: { start: '09:00', end: '17:00', isAvailable: true, slotLimit: '' },
  tuesday: { start: '09:00', end: '17:00', isAvailable: true, slotLimit: '' },
  wednesday: { start: '09:00', end: '17:00', isAvailable: true, slotLimit: '' },
  thursday: { start: '09:00', end: '17:00', isAvailable: true, slotLimit: '' },
  friday: { start: '09:00', end: '17:00', isAvailable: true, slotLimit: '' },
  saturday: { start: '10:00', end: '14:00', isAvailable: true, slotLimit: '' },
  sunday: { start: '', end: '', isAvailable: false, slotLimit: '' }
};

const timeToMinutes = (timeStr) => {
  if (!timeStr) return null;
  const parts = timeStr.split(':');
  if (parts.length < 2) return null;
  const h = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
};

export const calculateSlotsForDay = (start, end, visitDuration, dailyCap = '') => {
  const startMins = timeToMinutes(start);
  const endMins = timeToMinutes(end);
  const duration = Math.max(parseInt(visitDuration, 10) || 10, 5);
  if (startMins === null || endMins === null || endMins <= startMins) return 0;
  const autoCount = Math.floor((endMins - startMins) / duration);
  const cap = parseInt(dailyCap, 10);
  if (!Number.isNaN(cap) && cap > 0) return Math.min(autoCount, cap);
  return autoCount;
};

const TimingsSection = ({ clinicId, initialTimings, onTimingsChange, visitDuration = 10, compact = false }) => {
  const sessionDuration = Math.max(parseInt(visitDuration, 10) || 10, 5);

  const [timings, setTimings] = useState(() => {
    const base = { ...defaultTimings };
    if (initialTimings && Object.keys(initialTimings).length > 0) {
      const merged = { ...base };
      Object.keys(initialTimings).forEach(day => {
        if (initialTimings[day]) {
          merged[day] = {
            ...base[day],
            ...initialTimings[day],
            slotLimit: initialTimings[day].slotLimit !== undefined && initialTimings[day].slotLimit !== null
              ? initialTimings[day].slotLimit
              : ''
          };
        }
      });
      return merged;
    }
    return base;
  });

  useEffect(() => {
    if (initialTimings && Object.keys(initialTimings).length > 0) {
      const merged = { ...defaultTimings };
      Object.keys(initialTimings).forEach(day => {
        if (initialTimings[day]) {
          merged[day] = {
            ...defaultTimings[day],
            ...initialTimings[day],
            slotLimit: initialTimings[day].slotLimit !== undefined && initialTimings[day].slotLimit !== null
              ? initialTimings[day].slotLimit
              : ''
          };
        }
      });
      setTimings(merged);
    }
  }, [initialTimings]);

  useEffect(() => {
    setTimings((prev) => {
      let changed = false;
      const updated = { ...prev };
      Object.keys(updated).forEach((day) => {
        const dayData = updated[day];
        if (dayData?.isAvailable && dayData.start && dayData.end) {
          const autoSlots = calculateSlotsForDay(dayData.start, dayData.end, sessionDuration, '');
          const nextLimit = autoSlots > 0 ? autoSlots : '';
          if (dayData.slotLimit !== nextLimit) {
            updated[day] = { ...dayData, slotLimit: nextLimit };
            changed = true;
          }
        }
      });
      if (changed) {
        onTimingsChange?.(updated);
        return updated;
      }
      return prev;
    });
  }, [sessionDuration]);

  const weeklyTotal = useMemo(() =>
    Object.entries(timings).reduce((sum, [, t]) => {
      if (!t?.isAvailable) return sum;
      return sum + calculateSlotsForDay(t.start, t.end, sessionDuration, t.slotLimit);
    }, 0),
    [timings, sessionDuration]
  );

  const days = [
    { key: 'monday', label: 'Monday' },
    { key: 'tuesday', label: 'Tuesday' },
    { key: 'wednesday', label: 'Wednesday' },
    { key: 'thursday', label: 'Thursday' },
    { key: 'friday', label: 'Friday' },
    { key: 'saturday', label: 'Saturday' },
    { key: 'sunday', label: 'Sunday' }
  ];

  const handleTimingChange = (day, field, value) => {
    const updated = {
      ...timings,
      [day]: { ...timings[day], [field]: value }
    };

    if ((field === 'start' || field === 'end') && updated[day]?.isAvailable) {
      const dayData = updated[day];
      if (dayData.start && dayData.end) {
        const autoSlots = calculateSlotsForDay(dayData.start, dayData.end, sessionDuration, '');
        updated[day] = {
          ...dayData,
          slotLimit: autoSlots > 0 ? autoSlots : ''
        };
      }
    }

    setTimings(updated);
    onTimingsChange?.(updated);
  };

  const toggleDayAvailability = (day) => {
    const willBeAvailable = !timings[day].isAvailable;
    const start = willBeAvailable ? (timings[day].start || '09:00') : '';
    const end = willBeAvailable ? (timings[day].end || '17:00') : '';
    const autoSlots = willBeAvailable && start && end
      ? calculateSlotsForDay(start, end, sessionDuration, '')
      : '';

    const updated = {
      ...timings,
      [day]: {
        ...timings[day],
        isAvailable: willBeAvailable,
        start,
        end,
        slotLimit: autoSlots > 0 ? autoSlots : ''
      }
    };
    setTimings(updated);
    onTimingsChange?.(updated);
  };

  return (
    <div className={`bg-white dark:bg-slate-900 rounded-xl p-6 shadow border border-transparent dark:border-slate-800 transition-colors duration-300 ${compact ? '' : 'mb-6'}`}>
      {!compact && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
          <div className="flex items-center">
            <div className="w-8 h-8 rounded-full bg-[#38b6ff] flex items-center justify-center mr-3">
              <Clock className="w-4 h-4 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-gray-800 dark:text-slate-100">Weekly Schedule</h2>
              <p className="text-xs text-gray-400 mt-0.5">
                Slots auto-calculated: hours ÷ {sessionDuration} min per patient
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 px-3 py-2 bg-[#7ed957]/10 border border-[#7ed957]/30 rounded-xl">
            <Sparkles className="w-4 h-4 text-[#7ed957]" />
            <span className="text-xs font-black text-[#7ed957] uppercase tracking-wider">
              ~{weeklyTotal} slots/week
            </span>
          </div>
        </div>
      )}

      <div className="bg-gray-50 dark:bg-slate-800/50 rounded-xl p-6">
        <div className="space-y-4">
          {days.map(({ key, label }) => {
            const dayTiming = timings[key] || defaultTimings[key];
            const slotsCount = dayTiming?.isAvailable
              ? calculateSlotsForDay(dayTiming.start, dayTiming.end, sessionDuration, dayTiming.slotLimit)
              : 0;

            return (
              <div key={key} className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-3 sm:p-4 bg-white dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700 gap-3 sm:gap-4">
                <div className="flex items-center min-w-[100px]">
                  <input
                    type="checkbox"
                    id={key}
                    checked={dayTiming?.isAvailable || false}
                    onChange={() => toggleDayAvailability(key)}
                    className="w-4 h-4 sm:w-5 sm:h-5 text-[#7ed957] rounded focus:ring-[#38b6ff]"
                  />
                  <label htmlFor={key} className="ml-2 sm:ml-3 text-sm sm:text-base font-medium text-gray-700 dark:text-slate-300">
                    {label}
                  </label>
                </div>

                {dayTiming?.isAvailable ? (
                  <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full sm:w-auto">
                    <div className="flex items-center group/time flex-1 sm:flex-none">
                      <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-400 group-focus-within/time:text-[#38b6ff] transition-colors mr-1 sm:mr-2" />
                      <input
                        type="time"
                        name={clinicId ? `clinic_${clinicId}_timings.${key}.start` : `timings.${key}.start`}
                        value={dayTiming?.start || ''}
                        onChange={(e) => handleTimingChange(key, 'start', e.target.value)}
                        className="flex-1 sm:flex-none px-2 sm:px-3 py-1.5 sm:py-2 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-[#38b6ff]/20 focus:border-[#38b6ff] text-gray-900 dark:text-slate-100 bg-white dark:bg-slate-800 transition-all text-xs sm:text-sm font-medium shadow-sm"
                      />
                      <span className="mx-1 sm:mx-2 text-gray-400 dark:text-slate-600 font-medium">–</span>
                      <input
                        type="time"
                        name={clinicId ? `clinic_${clinicId}_timings.${key}.end` : `timings.${key}.end`}
                        value={dayTiming?.end || ''}
                        onChange={(e) => handleTimingChange(key, 'end', e.target.value)}
                        className="flex-1 sm:flex-none px-2 sm:px-3 py-1.5 sm:py-2 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-[#38b6ff]/20 focus:border-[#38b6ff] text-gray-900 dark:text-slate-100 bg-white dark:bg-slate-800 transition-all text-xs sm:text-sm font-medium shadow-sm"
                      />

                      <div className="ml-2 hidden md:flex items-center px-2 py-1 bg-[#7ed957]/10 rounded-lg border border-[#7ed957]/30">
                        <span className="text-[10px] font-black text-[#7ed957] uppercase tracking-tighter whitespace-nowrap">
                          {slotsCount} slots · {sessionDuration}m
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl px-2 sm:px-3 group/slots focus-within:ring-2 focus-within:ring-[#38b6ff]/20 focus-within:border-[#38b6ff] transition-all shadow-sm" title="Optional daily cap (leave empty for auto)">
                      <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-400 group-focus-within/slots:text-[#38b6ff] transition-colors" />
                      <input
                        type="number"
                        min="1"
                        placeholder="Auto"
                        value={dayTiming?.slotLimit === '' || dayTiming?.slotLimit == null ? '' : dayTiming.slotLimit}
                        onChange={(e) => {
                          const val = e.target.value;
                          handleTimingChange(key, 'slotLimit', val === '' ? '' : parseInt(val, 10));
                        }}
                        className="w-12 sm:w-14 py-1.5 sm:py-2 px-1 sm:px-2 bg-transparent border-none outline-none focus:ring-0 text-xs sm:text-sm font-bold text-gray-900 dark:text-slate-100 text-center placeholder:text-gray-400"
                      />
                      <div className="flex flex-col border-l border-gray-100 dark:border-slate-700 pl-1.5 sm:pl-2 py-0.5 sm:py-1 items-start leading-none">
                        <span className="text-[7px] sm:text-[8px] uppercase font-black text-gray-400 dark:text-slate-500 tracking-tighter">Daily</span>
                        <span className="text-[7px] sm:text-[8px] uppercase font-black text-gray-400 dark:text-slate-500 tracking-tighter">Cap</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <span className="text-gray-500 dark:text-slate-400 text-sm bg-gray-100 dark:bg-slate-700 px-3 py-1 rounded-full">
                    Closed
                  </span>
                )}
              </div>
            );
          })}
        </div>

        <input
          type="hidden"
          name={clinicId ? `clinic_${clinicId}_timings` : 'timings'}
          value={JSON.stringify(timings)}
          readOnly
        />
      </div>
    </div>
  );
};

export default TimingsSection;
