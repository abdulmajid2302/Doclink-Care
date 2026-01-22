import { useState, useEffect } from 'react';
import { Clock } from 'lucide-react';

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
    <div className={`bg-white rounded-xl p-6 shadow border ${compact ? '' : 'mb-6'}`}>
      {!compact && (
        <div className="flex items-center mb-6">
          <div className="w-8 h-8 rounded-full bg-[#38b6ff] flex items-center justify-center mr-3">
            <Clock className="w-4 h-4 text-white" />
          </div>
          <h2 className="text-xl font-semibold text-gray-800">Weekly Schedule</h2>
        </div>
      )}

      <div className="bg-gray-50 rounded-xl p-6">
        <div className="space-y-4">
          {days.map(({ key, label }) => (
            <div key={key} className="flex items-center justify-between p-4 bg-white rounded-lg border border-gray-200">
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id={key}
                  checked={timings[key]?.isAvailable || false}
                  onChange={() => toggleDayAvailability(key)}
                  className="w-5 h-5 text-[#7ed957] rounded focus:ring-[#38b6ff]"
                />
                <label htmlFor={key} className="ml-3 font-medium text-gray-700">
                  {label}
                </label>
              </div>

              {timings[key]?.isAvailable ? (
                <div className="flex items-center space-x-3">
                  <div className="flex items-center">
                    <Clock className="w-4 h-4 text-gray-400 mr-2" />
                    <input
                      type="time"
                      name={clinicId ? `clinic_${clinicId}_timings.${key}.start` : `timings.${key}.start`}
                      value={timings[key]?.start || ''}
                      onChange={(e) => handleTimingChange(key, 'start', e.target.value)}
                      className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#38b6ff] focus:border-transparent text-gray-900"
                    />
                  </div>
                  <span className="text-gray-400">to</span>
                  <input
                    type="time"
                    name={clinicId ? `clinic_${clinicId}_timings.${key}.end` : `timings.${key}.end`}
                    value={timings[key]?.end || ''}
                    onChange={(e) => handleTimingChange(key, 'end', e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#38b6ff] focus:border-transparent text-gray-900"
                  />
                  <div className="flex items-center ml-4 pl-4 border-l border-gray-200">
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-wider mr-2 text-[10px]">Slots</span>
                    <input
                      type="number"
                      min="1"
                      placeholder="∞"
                      title="Max appointments per slot (Default: 10)"
                      value={timings[key]?.slotLimit || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        handleTimingChange(key, 'slotLimit', val === '' ? '' : parseInt(val));
                      }}
                      className="w-14 px-1 py-1.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#38b6ff] focus:border-transparent text-gray-900 text-center font-black text-sm"
                    />
                  </div>
                </div>
              ) : (
                <span className="text-gray-500 text-sm bg-gray-100 px-3 py-1 rounded-full">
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