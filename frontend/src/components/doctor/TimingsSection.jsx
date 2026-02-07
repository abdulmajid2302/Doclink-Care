import { useState, useEffect } from 'react';
import { Clock, Users } from 'lucide-react';

const TimingsSection = ({ clinicId, initialTimings, onTimingsChange, compact = false }) => {
  const defaultTimings = {
    monday: { start: '09:00', end: '17:00', isAvailable: true },
    tuesday: { start: '09:00', end: '17:00', isAvailable: true },
    wednesday: { start: '09:00', end: '17:00', isAvailable: true },
    thursday: { start: '09:00', end: '17:00', isAvailable: true },
    friday: { start: '09:00', end: '17:00', isAvailable: true },
    saturday: { start: '10:00', end: '14:00', isAvailable: true },
    sunday: { start: '', end: '', isAvailable: false }
  };

  const [timings, setTimings] = useState(() => {
    const base = { ...defaultTimings };
    if (initialTimings) {
      return { ...base, ...initialTimings };
    }
    return base;
  });

  useEffect(() => {
    if (initialTimings) {
      setTimings(prev => ({ ...defaultTimings, ...initialTimings }));
    }
  }, [initialTimings]);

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
      [day]: {
        ...timings[day],
        [field]: value
      }
    };
    setTimings(updated);
    if (onTimingsChange) {
      onTimingsChange(updated);
    }
  };

  const toggleDayAvailability = (day) => {
    const updated = {
      ...timings,
      [day]: {
        ...timings[day],
        isAvailable: !timings[day].isAvailable,
        start: !timings[day].isAvailable ? '09:00' : '',
        end: !timings[day].isAvailable ? '17:00' : ''
      }
    };
    setTimings(updated);
    if (onTimingsChange) {
      onTimingsChange(updated);
    }
  };

  return (
    <div className={`bg-white dark:bg-slate-900 rounded-xl p-6 shadow border border-transparent dark:border-slate-800 transition-colors duration-300 ${compact ? '' : 'mb-6'}`}>
      {!compact && (
        <div className="flex items-center mb-6">
          <div className="w-8 h-8 rounded-full bg-[#38b6ff] flex items-center justify-center mr-3">
            <Clock className="w-4 h-4 text-white" />
          </div>
          <h2 className="text-xl font-semibold text-gray-800 dark:text-slate-100">Weekly Schedule</h2>
        </div>
      )}

      <div className="bg-gray-50 dark:bg-slate-800/50 rounded-xl p-6">
        <div className="space-y-4">
          {days.map(({ key, label }) => (
            <div key={key} className="flex flex-col md:flex-row items-start md:items-center justify-between p-4 bg-white dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700 gap-4">
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id={key}
                  checked={timings[key]?.isAvailable || false}
                  onChange={() => toggleDayAvailability(key)}
                  className="w-5 h-5 text-[#7ed957] rounded focus:ring-[#38b6ff]"
                />
                <label htmlFor={key} className="ml-3 font-medium text-gray-700 dark:text-slate-300">
                  {label}
                </label>
              </div>

              {timings[key]?.isAvailable ? (
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center group/time">
                    <Clock className="w-4 h-4 text-gray-400 group-focus-within/time:text-[#38b6ff] transition-colors mr-2" />
                    <input
                      type="time"
                      name={clinicId ? `clinic_${clinicId}_timings.${key}.start` : `timings.${key}.start`}
                      value={timings[key]?.start || ''}
                      onChange={(e) => handleTimingChange(key, 'start', e.target.value)}
                      className="px-3 py-2 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-[#38b6ff]/20 focus:border-[#38b6ff] text-gray-900 dark:text-slate-100 bg-white dark:bg-slate-800 transition-all text-sm font-medium shadow-sm hover:border-gray-300 dark:hover:border-slate-600"
                    />
                    <span className="mx-2 text-gray-400 dark:text-slate-600 font-medium">–</span>
                    <input
                      type="time"
                      name={clinicId ? `clinic_${clinicId}_timings.${key}.end` : `timings.${key}.end`}
                      value={timings[key]?.end || ''}
                      onChange={(e) => handleTimingChange(key, 'end', e.target.value)}
                      className="px-3 py-2 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-[#38b6ff]/20 focus:border-[#38b6ff] text-gray-900 dark:text-slate-100 bg-white dark:bg-slate-800 transition-all text-sm font-medium shadow-sm hover:border-gray-300 dark:hover:border-slate-600"
                    />
                  </div>

                  {/* Improved Slot Input */}
                  <div className="flex items-center bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl px-3 group/slots focus-within:ring-2 focus-within:ring-[#38b6ff]/20 focus-within:border-[#38b6ff] transition-all shadow-sm" title="Maximum appointments per slot">
                    <Users className="w-4 h-4 text-gray-400 group-focus-within/slots:text-[#38b6ff] transition-colors" />
                    <input
                      type="number"
                      min="1"
                      placeholder="∞"
                      value={timings[key]?.slotLimit || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        handleTimingChange(key, 'slotLimit', val === '' ? '' : parseInt(val));
                      }}
                      className="w-14 py-2 px-2 bg-transparent border-none outline-none focus:ring-0 text-sm font-bold text-gray-900 dark:text-slate-100 text-center placeholder:text-gray-400"
                    />
                    <div className="flex flex-col border-l border-gray-100 dark:border-slate-700 pl-2 py-1 items-start leading-none">
                      <span className="text-[8px] uppercase font-black text-gray-400 dark:text-slate-500 tracking-tighter">Slots</span>
                      <span className="text-[8px] uppercase font-black text-gray-400 dark:text-slate-500 tracking-tighter">Limit</span>
                    </div>
                  </div>
                </div>
              ) : (
                <span className="text-gray-500 dark:text-slate-400 text-sm bg-gray-100 dark:bg-slate-700 px-3 py-1 rounded-full">
                  Not available
                </span>
              )}
            </div>
          ))}
        </div>

        {/* Hidden input for form submission */}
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