import { useState, useEffect, useMemo } from 'react';
import { Clock, Users, Sparkles, Sun, Sunset, Moon } from 'lucide-react';

export const BLOCK_KEYS = ['morning', 'evening', 'night'];

export const BLOCK_META = {
  morning: { label: 'Morning', icon: Sun, defaultStart: '09:00', defaultEnd: '12:00' },
  evening: { label: 'Evening', icon: Sunset, defaultStart: '17:00', defaultEnd: '21:00' },
  night: { label: 'Night', icon: Moon, defaultStart: '21:00', defaultEnd: '23:30' }
};

const emptyBlock = (key, enabled = false) => ({
  enabled,
  start: enabled ? BLOCK_META[key].defaultStart : '',
  end: enabled ? BLOCK_META[key].defaultEnd : '',
  slotLimit: ''
});

const defaultBlocks = (withMorning = true) => ({
  morning: emptyBlock('morning', withMorning),
  evening: emptyBlock('evening', false),
  night: emptyBlock('night', false)
});

const defaultDay = (available = true) => {
  const blocks = defaultBlocks(available);
  return {
    isAvailable: available,
    start: available ? blocks.morning.start : '',
    end: available ? blocks.morning.end : '',
    slotLimit: '',
    blocks
  };
};

const defaultTimings = {
  monday: defaultDay(true),
  tuesday: defaultDay(true),
  wednesday: defaultDay(true),
  thursday: defaultDay(true),
  friday: defaultDay(true),
  saturday: {
    ...defaultDay(true),
    blocks: {
      morning: { enabled: true, start: '10:00', end: '14:00', slotLimit: '' },
      evening: emptyBlock('evening', false),
      night: emptyBlock('night', false)
    },
    start: '10:00',
    end: '14:00'
  },
  sunday: defaultDay(false)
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

/** Enabled time windows for a day (supports new blocks + legacy start/end) */
export const getEnabledBlocks = (dayTiming) => {
  if (!dayTiming) return [];
  const isAvailable = dayTiming.isAvailable === true || dayTiming.isAvailable === 'true' || dayTiming.isAvailable === 1;
  if (!isAvailable) return [];

  const blocks = dayTiming.blocks;
  if (blocks && typeof blocks === 'object') {
    const enabled = BLOCK_KEYS
      .map((key) => {
        const b = blocks[key];
        if (!b || !(b.enabled === true || b.enabled === 'true')) return null;
        if (!b.start || !b.end) return null;
        const startMins = timeToMinutes(b.start);
        const endMins = timeToMinutes(b.end);
        if (startMins === null || endMins === null || endMins <= startMins) return null;
        return {
          key,
          start: b.start,
          end: b.end,
          slotLimit: b.slotLimit ?? ''
        };
      })
      .filter(Boolean);
    if (enabled.length) return enabled;
  }

  // Legacy single window
  if (dayTiming.start && dayTiming.end) {
    const startMins = timeToMinutes(dayTiming.start);
    const endMins = timeToMinutes(dayTiming.end);
    if (startMins !== null && endMins !== null && endMins > startMins) {
      return [{ key: 'full', start: dayTiming.start, end: dayTiming.end, slotLimit: dayTiming.slotLimit ?? '' }];
    }
  }
  return [];
};

export const calculateSlotsForDayTiming = (dayTiming, visitDuration) => {
  const blocks = getEnabledBlocks(dayTiming);
  return blocks.reduce(
    (sum, b) => sum + calculateSlotsForDay(b.start, b.end, visitDuration, b.slotLimit),
    0
  );
};

/** Sync legacy start/end from enabled blocks for older code paths */
const syncLegacyWindow = (dayData) => {
  const blocks = getEnabledBlocks(dayData);
  if (!blocks.length) {
    return { ...dayData, start: '', end: '', slotLimit: '', isAvailable: false };
  }
  const starts = blocks.map((b) => timeToMinutes(b.start)).filter((n) => n !== null);
  const ends = blocks.map((b) => timeToMinutes(b.end)).filter((n) => n !== null);
  const minStart = Math.min(...starts);
  const maxEnd = Math.max(...ends);
  const toTime = (mins) =>
    `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
  return {
    ...dayData,
    isAvailable: true,
    start: toTime(minStart),
    end: toTime(maxEnd),
    slotLimit: dayData.slotLimit ?? ''
  };
};

const normalizeIncomingDay = (incoming, fallback) => {
  const base = { ...fallback, ...(incoming || {}) };
  const hasBlocks = base.blocks && typeof base.blocks === 'object';

  if (!hasBlocks) {
    // Migrate legacy single window → morning block (preserves doctor's hours)
    const available = base.isAvailable === true || base.isAvailable === 'true';
    const blocks = defaultBlocks(false);
    if (available && base.start && base.end) {
      blocks.morning = {
        enabled: true,
        start: base.start,
        end: base.end,
        slotLimit: base.slotLimit !== undefined && base.slotLimit !== null ? base.slotLimit : ''
      };
    }
    return syncLegacyWindow({
      ...base,
      isAvailable: available && Boolean(base.start && base.end),
      blocks,
      slotLimit: base.slotLimit !== undefined && base.slotLimit !== null ? base.slotLimit : ''
    });
  }

  const blocks = {};
  BLOCK_KEYS.forEach((key) => {
    const b = base.blocks[key] || {};
    blocks[key] = {
      enabled: b.enabled === true || b.enabled === 'true',
      start: b.start || '',
      end: b.end || '',
      slotLimit: b.slotLimit !== undefined && b.slotLimit !== null ? b.slotLimit : ''
    };
  });

  return syncLegacyWindow({
    ...base,
    blocks,
    slotLimit: base.slotLimit !== undefined && base.slotLimit !== null ? base.slotLimit : ''
  });
};

const TimingsSection = ({ clinicId, initialTimings, onTimingsChange, visitDuration = 10, compact = false }) => {
  const sessionDuration = Math.max(parseInt(visitDuration, 10) || 10, 5);

  const [timings, setTimings] = useState(() => {
    const merged = { ...defaultTimings };
    if (initialTimings && Object.keys(initialTimings).length > 0) {
      Object.keys(defaultTimings).forEach((day) => {
        merged[day] = normalizeIncomingDay(initialTimings[day], defaultTimings[day]);
      });
    }
    return merged;
  });

  useEffect(() => {
    if (initialTimings && Object.keys(initialTimings).length > 0) {
      const merged = { ...defaultTimings };
      Object.keys(defaultTimings).forEach((day) => {
        merged[day] = normalizeIncomingDay(initialTimings[day], defaultTimings[day]);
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
        if (!dayData?.blocks) return;
        const nextBlocks = { ...dayData.blocks };
        BLOCK_KEYS.forEach((key) => {
          const b = nextBlocks[key];
          if (!b?.enabled || !b.start || !b.end) return;
          const autoSlots = calculateSlotsForDay(b.start, b.end, sessionDuration, '');
          const nextLimit = autoSlots > 0 ? autoSlots : '';
          if (b.slotLimit !== nextLimit) {
            nextBlocks[key] = { ...b, slotLimit: nextLimit };
            changed = true;
          }
        });
        if (changed) {
          updated[day] = syncLegacyWindow({ ...dayData, blocks: nextBlocks });
        }
      });
      if (changed) {
        onTimingsChange?.(updated);
        return updated;
      }
      return prev;
    });
  }, [sessionDuration]);

  const weeklyTotal = useMemo(
    () =>
      Object.values(timings).reduce(
        (sum, t) => sum + calculateSlotsForDayTiming(t, sessionDuration),
        0
      ),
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

  const commit = (updated) => {
    setTimings(updated);
    onTimingsChange?.(updated);
  };

  const toggleDayAvailability = (day) => {
    const willBeAvailable = !timings[day].isAvailable;
    if (!willBeAvailable) {
      commit({
        ...timings,
        [day]: syncLegacyWindow({
          ...timings[day],
          isAvailable: false,
          blocks: defaultBlocks(false)
        })
      });
      return;
    }

    const blocks = defaultBlocks(true);
    const morningSlots = calculateSlotsForDay(blocks.morning.start, blocks.morning.end, sessionDuration, '');
    blocks.morning.slotLimit = morningSlots > 0 ? morningSlots : '';
    commit({
      ...timings,
      [day]: syncLegacyWindow({
        ...timings[day],
        isAvailable: true,
        blocks
      })
    });
  };

  const toggleBlock = (day, blockKey) => {
    const dayData = timings[day];
    const block = dayData.blocks[blockKey];
    const willEnable = !block.enabled;
    const meta = BLOCK_META[blockKey];
    const nextBlock = willEnable
      ? {
          enabled: true,
          start: block.start || meta.defaultStart,
          end: block.end || meta.defaultEnd,
          slotLimit: ''
        }
      : { enabled: false, start: '', end: '', slotLimit: '' };

    if (willEnable && nextBlock.start && nextBlock.end) {
      const auto = calculateSlotsForDay(nextBlock.start, nextBlock.end, sessionDuration, '');
      nextBlock.slotLimit = auto > 0 ? auto : '';
    }

    const nextDay = syncLegacyWindow({
      ...dayData,
      isAvailable: true,
      blocks: { ...dayData.blocks, [blockKey]: nextBlock }
    });

    // If all blocks off, mark day closed
    const anyOn = BLOCK_KEYS.some((k) => nextDay.blocks[k]?.enabled);
    if (!anyOn) {
      nextDay.isAvailable = false;
      nextDay.start = '';
      nextDay.end = '';
    }

    commit({ ...timings, [day]: nextDay });
  };

  const updateBlockField = (day, blockKey, field, value) => {
    const dayData = timings[day];
    let nextBlock = { ...dayData.blocks[blockKey], [field]: value };

    if ((field === 'start' || field === 'end') && nextBlock.enabled && nextBlock.start && nextBlock.end) {
      const auto = calculateSlotsForDay(nextBlock.start, nextBlock.end, sessionDuration, '');
      nextBlock = { ...nextBlock, slotLimit: auto > 0 ? auto : '' };
    }

    const nextDay = syncLegacyWindow({
      ...dayData,
      blocks: { ...dayData.blocks, [blockKey]: nextBlock }
    });

    commit({ ...timings, [day]: nextDay });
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
                Set Morning, Evening, and/or Night hours per day — each optional · {sessionDuration} min/patient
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

      <div className="bg-gray-50 dark:bg-slate-800/50 rounded-xl p-4 sm:p-6">
        <div className="space-y-4">
          {days.map(({ key, label }) => {
            const dayTiming = timings[key] || defaultTimings[key];
            const slotsCount = calculateSlotsForDayTiming(dayTiming, sessionDuration);

            return (
              <div
                key={key}
                className="p-3 sm:p-4 bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 space-y-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center min-w-0">
                    <input
                      type="checkbox"
                      id={`${clinicId || 'main'}-${key}`}
                      checked={dayTiming?.isAvailable || false}
                      onChange={() => toggleDayAvailability(key)}
                      className="w-4 h-4 sm:w-5 sm:h-5 text-[#7ed957] rounded focus:ring-[#38b6ff]"
                    />
                    <label
                      htmlFor={`${clinicId || 'main'}-${key}`}
                      className="ml-2 sm:ml-3 text-sm sm:text-base font-medium text-gray-700 dark:text-slate-300"
                    >
                      {label}
                    </label>
                  </div>
                  {dayTiming?.isAvailable ? (
                    <span className="text-[10px] font-black uppercase tracking-wider text-[#7ed957] bg-[#7ed957]/10 border border-[#7ed957]/30 px-2 py-1 rounded-lg whitespace-nowrap">
                      {slotsCount} slots
                    </span>
                  ) : (
                    <span className="text-gray-500 dark:text-slate-400 text-xs bg-gray-100 dark:bg-slate-700 px-3 py-1 rounded-full">
                      Closed
                    </span>
                  )}
                </div>

                {dayTiming?.isAvailable && (
                  <div className="space-y-2 pl-0 sm:pl-7">
                    {BLOCK_KEYS.map((blockKey) => {
                      const meta = BLOCK_META[blockKey];
                      const Icon = meta.icon;
                      const block = dayTiming.blocks?.[blockKey] || emptyBlock(blockKey, false);
                      const blockSlots = block.enabled
                        ? calculateSlotsForDay(block.start, block.end, sessionDuration, block.slotLimit)
                        : 0;

                      return (
                        <div
                          key={blockKey}
                          className={`rounded-xl border p-2.5 sm:p-3 transition-colors ${
                            block.enabled
                              ? 'border-[#38b6ff]/30 bg-[#38b6ff]/5 dark:bg-[#38b6ff]/10'
                              : 'border-gray-100 dark:border-slate-700 bg-gray-50/80 dark:bg-slate-900/40'
                          }`}
                        >
                          <div className="flex flex-col gap-2">
                            <div className="flex items-center justify-between gap-2">
                              <label className="flex items-center gap-2 cursor-pointer min-w-0">
                                <input
                                  type="checkbox"
                                  checked={Boolean(block.enabled)}
                                  onChange={() => toggleBlock(key, blockKey)}
                                  className="w-4 h-4 text-[#38b6ff] rounded focus:ring-[#38b6ff]"
                                />
                                <Icon className={`w-4 h-4 shrink-0 ${block.enabled ? 'text-[#38b6ff]' : 'text-gray-400'}`} />
                                <span className={`text-sm font-bold ${block.enabled ? 'text-slate-800 dark:text-slate-100' : 'text-gray-400'}`}>
                                  {meta.label}
                                </span>
                              </label>
                              {block.enabled && (
                                <span className="text-[9px] font-black uppercase tracking-wider text-[#38b6ff] whitespace-nowrap">
                                  {blockSlots} · {sessionDuration}m
                                </span>
                              )}
                            </div>

                            {block.enabled && (
                              <div className="flex flex-wrap items-center gap-2">
                                <div className="flex items-center flex-1 min-w-[180px]">
                                  <Clock className="w-3.5 h-3.5 text-gray-400 mr-1.5 shrink-0" />
                                  <input
                                    type="time"
                                    value={block.start || ''}
                                    onChange={(e) => updateBlockField(key, blockKey, 'start', e.target.value)}
                                    className="flex-1 px-2 py-1.5 border border-gray-200 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-[#38b6ff]/20 focus:border-[#38b6ff] text-gray-900 dark:text-slate-100 bg-white dark:bg-slate-800 text-xs sm:text-sm font-medium"
                                  />
                                  <span className="mx-1.5 text-gray-400 font-medium">–</span>
                                  <input
                                    type="time"
                                    value={block.end || ''}
                                    onChange={(e) => updateBlockField(key, blockKey, 'end', e.target.value)}
                                    className="flex-1 px-2 py-1.5 border border-gray-200 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-[#38b6ff]/20 focus:border-[#38b6ff] text-gray-900 dark:text-slate-100 bg-white dark:bg-slate-800 text-xs sm:text-sm font-medium"
                                  />
                                </div>

                                <div
                                  className="flex items-center bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg px-2"
                                  title="Optional cap for this session"
                                >
                                  <Users className="w-3.5 h-3.5 text-gray-400" />
                                  <input
                                    type="number"
                                    min="1"
                                    placeholder="Auto"
                                    value={block.slotLimit === '' || block.slotLimit == null ? '' : block.slotLimit}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      updateBlockField(key, blockKey, 'slotLimit', val === '' ? '' : parseInt(val, 10));
                                    }}
                                    className="w-12 py-1.5 px-1 bg-transparent border-none outline-none focus:ring-0 text-xs font-bold text-gray-900 dark:text-slate-100 text-center placeholder:text-gray-400"
                                  />
                                  <span className="text-[8px] uppercase font-black text-gray-400 tracking-tighter pl-1 border-l border-gray-100 dark:border-slate-700">
                                    Cap
                                  </span>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                    <p className="text-[10px] text-gray-400 dark:text-slate-500 px-1">
                      Enable only the sessions you sit — Morning, Evening, Night, or any mix.
                    </p>
                  </div>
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
