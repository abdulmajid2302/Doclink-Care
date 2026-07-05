/** Session + persistent state for patient review/receipt popups */

const MAX_DISMISSALS = 2;

const STORAGE = {
  reviewed: 'reviewedAppointments',
  feedbackDismissed: 'ignoredAppointments',
  receiptDismissed: 'dismissedReceiptPopups',
  legacyReceiptShown: 'shownReceiptPopups',
  feedbackDismissCounts: 'doclink_feedback_dismiss_counts',
  receiptDismissCounts: 'doclink_receipt_dismiss_counts',
  statusSnapshot: 'doclink_apt_status_snapshot',
  snapshotInit: 'doclink_apt_snapshot_initialized',
};

const readJson = (storage, key, fallback) => {
  try {
    const raw = storage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const writeJson = (storage, key, value) => {
  storage.setItem(key, JSON.stringify(value));
};

const addId = (storage, key, id) => {
  const normalized = String(id);
  const list = readJson(storage, key, []);
  if (!list.includes(normalized)) {
    list.push(normalized);
    writeJson(storage, key, list);
  }
};

const getDismissCount = (countsKey, id) => {
  const counts = readJson(localStorage, countsKey, {});
  return counts[String(id)] || 0;
};

const incrementDismissCount = (countsKey, permanentKey, id) => {
  const normalized = String(id);
  const counts = readJson(localStorage, countsKey, {});
  counts[normalized] = (counts[normalized] || 0) + 1;
  writeJson(localStorage, countsKey, counts);

  if (counts[normalized] >= MAX_DISMISSALS) {
    addId(localStorage, permanentKey, normalized);
  }

  return counts[normalized];
};

export const getAppointmentId = (apt) => String(apt?._id || apt?.id || '');

export const clearPatientPopupSession = () => {
  [
    STORAGE.statusSnapshot,
    STORAGE.snapshotInit,
  ].forEach((key) => sessionStorage.removeItem(key));
};

export const initAppointmentStatusSnapshot = (appointments) => {
  if (sessionStorage.getItem(STORAGE.snapshotInit) === '1') return;

  const snapshot = {};
  (appointments || []).forEach((apt) => {
    const id = getAppointmentId(apt);
    if (id) snapshot[id] = apt.status;
  });
  writeJson(sessionStorage, STORAGE.statusSnapshot, snapshot);
  sessionStorage.setItem(STORAGE.snapshotInit, '1');
};

const updateStatusSnapshot = (appointments) => {
  const snapshot = readJson(sessionStorage, STORAGE.statusSnapshot, {});
  (appointments || []).forEach((apt) => {
    const id = getAppointmentId(apt);
    if (id) snapshot[id] = apt.status;
  });
  writeJson(sessionStorage, STORAGE.statusSnapshot, snapshot);
};

export const isFeedbackBlocked = (id) => {
  const normalized = String(id);
  if (!normalized) return true;

  const reviewed = readJson(localStorage, STORAGE.reviewed, []);
  const permanentlyDismissed = readJson(localStorage, STORAGE.feedbackDismissed, []);

  if (reviewed.includes(normalized) || permanentlyDismissed.includes(normalized)) {
    return true;
  }

  return getDismissCount(STORAGE.feedbackDismissCounts, normalized) >= MAX_DISMISSALS;
};

export const isReceiptBlocked = (id) => {
  const normalized = String(id);
  if (!normalized) return true;

  const permanentlyDismissed = readJson(localStorage, STORAGE.receiptDismissed, []);
  const legacy = readJson(localStorage, STORAGE.legacyReceiptShown, []);

  if (permanentlyDismissed.includes(normalized) || legacy.includes(normalized)) {
    return true;
  }

  return getDismissCount(STORAGE.receiptDismissCounts, normalized) >= MAX_DISMISSALS;
};

export const findFeedbackCandidate = (appointments) => {
  return (appointments || []).find((apt) => {
    const id = getAppointmentId(apt);
    if (!id) return false;
    if (apt.status !== 'completed' || apt.isReviewed) return false;
    return !isFeedbackBlocked(id);
  }) || null;
};

export const detectNewlyConfirmedAppointment = (appointments) => {
  if (sessionStorage.getItem(STORAGE.snapshotInit) !== '1') {
    initAppointmentStatusSnapshot(appointments);
    return null;
  }

  const snapshot = readJson(sessionStorage, STORAGE.statusSnapshot, {});
  const pendingLike = new Set(['pending', 'requested', 'waiting']);
  const confirmedLike = new Set(['confirmed', 'completed']);

  let found = null;
  for (const apt of appointments || []) {
    const id = getAppointmentId(apt);
    if (!id || isReceiptBlocked(id)) continue;
    if (!confirmedLike.has(apt.status)) continue;

    const previous = snapshot[id];
    if (previous && pendingLike.has(previous)) {
      found = apt;
      break;
    }
  }

  updateStatusSnapshot(appointments);
  return found;
};

/** User closed feedback modal — after 2 closes, never show again for this appointment */
export const dismissFeedback = (id) => {
  incrementDismissCount(
    STORAGE.feedbackDismissCounts,
    STORAGE.feedbackDismissed,
    id
  );
};

export const markFeedbackReviewed = (id) => {
  const normalized = String(id);
  addId(localStorage, STORAGE.reviewed, normalized);
  addId(localStorage, STORAGE.feedbackDismissed, normalized);

  const counts = readJson(localStorage, STORAGE.feedbackDismissCounts, {});
  counts[normalized] = MAX_DISMISSALS;
  writeJson(localStorage, STORAGE.feedbackDismissCounts, counts);
};

/** User closed receipt modal — after 2 closes, never show again for this appointment */
export const dismissReceipt = (id) => {
  incrementDismissCount(
    STORAGE.receiptDismissCounts,
    STORAGE.receiptDismissed,
    id
  );
  addId(localStorage, STORAGE.legacyReceiptShown, String(id));
};

export const getRemainingPopupAttempts = (type, id) => {
  const countsKey = type === 'feedback'
    ? STORAGE.feedbackDismissCounts
    : STORAGE.receiptDismissCounts;
  const blocked = type === 'feedback'
    ? isFeedbackBlocked(id)
    : isReceiptBlocked(id);

  if (blocked) return 0;
  return Math.max(0, MAX_DISMISSALS - getDismissCount(countsKey, id));
};
