import { useState, useEffect, useRef, useCallback } from 'react';
import api from '../utils/api';
import {
  getAppointmentId,
  initAppointmentStatusSnapshot,
  detectNewlyConfirmedAppointment,
  findFeedbackCandidate,
  dismissFeedback,
  dismissReceipt,
  markFeedbackReviewed,
} from '../utils/patientPopupState';

/**
 * Manages patient review + receipt popups:
 * - Receipt: only when status moves pending → confirmed/completed
 * - Feedback: completed appointments awaiting review
 * - Each popup stops permanently after the user closes it twice
 */
export function usePatientAppointmentPopups(isLoggedIn) {
  const [feedbackAppointment, setFeedbackAppointment] = useState(null);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [autoReceiptAppointment, setAutoReceiptAppointment] = useState(null);

  const blockPopupsRef = useRef(false);
  const showFeedbackRef = useRef(false);
  const receiptOpenRef = useRef(false);

  useEffect(() => {
    showFeedbackRef.current = showFeedbackModal;
  }, [showFeedbackModal]);

  useEffect(() => {
    receiptOpenRef.current = !!autoReceiptAppointment;
  }, [autoReceiptAppointment]);

  const setPopupBlockers = useCallback((blocked) => {
    blockPopupsRef.current = blocked;
  }, []);

  const handleReceiptClose = useCallback(() => {
    setAutoReceiptAppointment((current) => {
      if (current) dismissReceipt(getAppointmentId(current));
      return null;
    });
  }, []);

  const handleFeedbackDismiss = useCallback(() => {
    setFeedbackAppointment((current) => {
      if (current) dismissFeedback(getAppointmentId(current));
      return null;
    });
    setShowFeedbackModal(false);
  }, []);

  const handleFeedbackSubmit = useCallback(async (data) => {
    if (!feedbackAppointment) return false;

    await api('/api/patient/appointments/review', {
      method: 'POST',
      body: JSON.stringify({
        appointmentId: feedbackAppointment._id,
        rating: data.rating,
        comment: data.comment,
      }),
    });

    markFeedbackReviewed(getAppointmentId(feedbackAppointment));
    setShowFeedbackModal(false);
    setFeedbackAppointment(null);
    return true;
  }, [feedbackAppointment]);

  useEffect(() => {
    if (!isLoggedIn) {
      setShowFeedbackModal(false);
      setFeedbackAppointment(null);
      setAutoReceiptAppointment(null);
      return undefined;
    }

    let cancelled = false;

    const checkPopups = async () => {
      if (cancelled || blockPopupsRef.current) return;
      if (showFeedbackRef.current || receiptOpenRef.current) return;

      try {
        const result = await api('/api/patient/appointments');
        if (!result.success || !Array.isArray(result.data)) return;
        if (cancelled || blockPopupsRef.current) return;
        if (showFeedbackRef.current || receiptOpenRef.current) return;

        const appointments = result.data;
        initAppointmentStatusSnapshot(appointments);

        const newlyConfirmed = detectNewlyConfirmedAppointment(appointments);
        if (newlyConfirmed) {
          receiptOpenRef.current = true;
          setAutoReceiptAppointment(newlyConfirmed);
          return;
        }

        if (cancelled || blockPopupsRef.current || receiptOpenRef.current) return;

        const feedbackCandidate = findFeedbackCandidate(appointments);
        if (feedbackCandidate) {
          showFeedbackRef.current = true;
          setFeedbackAppointment(feedbackCandidate);
          setShowFeedbackModal(true);
        }
      } catch {
        // polling must never break UI
      }
    };

    checkPopups();
    const interval = setInterval(checkPopups, 15000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [isLoggedIn]);

  return {
    feedbackAppointment,
    showFeedbackModal,
    autoReceiptAppointment,
    setPopupBlockers,
    handleFeedbackDismiss,
    handleFeedbackSubmit,
    handleReceiptClose,
  };
}
