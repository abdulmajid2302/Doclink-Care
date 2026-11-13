import mongoose from 'mongoose';
import Appointment from '../Models/Appointment.js';
import ClinicAssistant from '../Models/ClinicAssistant.js';
import Doctor from '../Models/Doctor.js';
import { emitToUser } from '../config/socket.js';
import { recordAudit } from '../utils/auditLog.js';
import {
  ACTIVE_STATUSES,
  buildQueueSnapshot,
  compareQueueEntries,
  isAppointmentOnDay,
  isValidDay,
  nextToken,
  patientQueueView,
  queueDay
} from '../utils/queueService.js';

/** The doctor whose clinic this request acts on (an assistant acts for their doctor). */
const linkedDoctorId = (req) => (req.userRole === 'assistant' ? req.user.doctorId : req.user._id);

const loadDoctor = (doctorId) =>
  Doctor.findById(doctorId).select('name visitDuration isApproved verificationStatus').lean();

/**
 * Tell everyone watching this queue to refresh: the doctor, the doctor's
 * assistants, and every patient in today's line. Payloads carry no patient
 * details; clients fetch what they are allowed to see.
 */
const broadcastQueueChange = async (doctorId, day, clinicName) => {
  try {
    const payload = { doctorId: String(doctorId), date: day, clinicName: clinicName || null };
    emitToUser(String(doctorId), 'queue:updated', payload);
    const assistants = await ClinicAssistant.find({ doctorId, isDeleted: { $ne: true } }).select('_id').lean();
    for (const a of assistants) emitToUser(String(a._id), 'queue:updated', payload);
    const patients = await Appointment.find({
      doctorId,
      'queue.date': day,
      'queue.status': { $in: ACTIVE_STATUSES }
    }).distinct('patientId');
    for (const p of patients) emitToUser(String(p), 'queue:updated', payload);
  } catch (error) {
    console.error('Queue broadcast failed:', error.message);
  }
};

const findOwnedAppointment = async (req) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) return null;
  return Appointment.findOne({ _id: id, doctorId: linkedDoctorId(req) });
};

/**
 * GET /api/clinic/queue?date=YYYY-MM-DD&clinicName=...
 * The day's live queue for the doctor (or the assistant's doctor).
 */
export const getQueue = async (req, res) => {
  try {
    const doctorId = linkedDoctorId(req);
    const day = isValidDay(req.query.date) ? req.query.date : queueDay();
    const doctor = await loadDoctor(doctorId);
    if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found' });

    const snapshot = await buildQueueSnapshot({
      doctorId: doctor._id,
      day,
      clinicName: req.query.clinicName ? String(req.query.clinicName).slice(0, 120) : null,
      visitDuration: doctor.visitDuration
    });
    return res.json({ success: true, data: snapshot });
  } catch (error) {
    console.error('Get queue error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load the queue' });
  }
};

/**
 * POST /api/clinic/queue/:id/check-in
 * The patient has arrived: give them the next token for today.
 */
export const checkIn = async (req, res) => {
  try {
    const appointment = await findOwnedAppointment(req);
    if (!appointment) return res.status(404).json({ success: false, message: 'Appointment not found' });

    const day = queueDay();
    if (appointment.status !== 'confirmed') {
      return res.status(400).json({
        success: false,
        message: appointment.status === 'pending'
          ? 'Confirm the appointment before checking the patient in.'
          : `A ${appointment.status} appointment cannot be checked in.`
      });
    }
    if (!isAppointmentOnDay(appointment, day)) {
      return res.status(400).json({
        success: false,
        message: 'Only appointments booked for today can be checked in.'
      });
    }
    if (appointment.queue && appointment.queue.date === day && appointment.queue.status) {
      return res.status(409).json({
        success: false,
        message: `Already checked in with token ${appointment.queue.token}.`
      });
    }

    const token = await nextToken(appointment.doctorId, appointment.clinicName, day);
    appointment.queue = {
      date: day,
      token,
      status: 'waiting',
      priority: appointment.isUrgent ? 1 : 0,
      checkedInAt: new Date(),
      calledAt: null,
      startedAt: null,
      endedAt: null
    };
    await appointment.save();

    await recordAudit({
      action: 'queue.check_in',
      actorId: req.user._id,
      actorRole: req.userRole,
      req,
      metadata: { appointmentId: String(appointment._id), token }
    });
    await broadcastQueueChange(appointment.doctorId, day, appointment.clinicName);

    return res.json({
      success: true,
      message: `Checked in. Token ${token}.`,
      data: { appointmentId: String(appointment._id), token }
    });
  } catch (error) {
    console.error('Queue check-in error:', error);
    return res.status(500).json({ success: false, message: 'Failed to check the patient in' });
  }
};

/**
 * POST /api/clinic/queue/call-next   { clinicName? }
 * Calls the next waiting patient (urgent first, then lowest token).
 */
export const callNext = async (req, res) => {
  try {
    const doctorId = linkedDoctorId(req);
    const day = queueDay();
    const filter = { doctorId, 'queue.date': day, 'queue.status': 'waiting' };
    if (req.body?.clinicName) {
      filter.clinicName = new RegExp(
        `^${String(req.body.clinicName).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`,
        'i'
      );
    }
    const waiting = await Appointment.find(filter);
    if (waiting.length === 0) {
      return res.status(404).json({ success: false, message: 'Nobody is waiting in the queue.' });
    }
    const next = waiting.sort(compareQueueEntries)[0];
    next.queue.status = 'called';
    next.queue.calledAt = new Date();
    next.markModified('queue');
    await next.save();

    emitToUser(String(next.patientId), 'queue:called', {
      appointmentId: String(next._id),
      token: next.queue.token
    });
    await broadcastQueueChange(doctorId, day, next.clinicName);

    return res.json({
      success: true,
      message: `Token ${next.queue.token} called.`,
      data: { appointmentId: String(next._id), token: next.queue.token, patientName: next.patientName }
    });
  } catch (error) {
    console.error('Queue call-next error:', error);
    return res.status(500).json({ success: false, message: 'Failed to call the next patient' });
  }
};

/** Allowed moves between queue states. */
const QUEUE_ACTIONS = {
  // Doctor starts seeing the patient.
  start: { from: ['waiting', 'called'], to: 'in_consultation' },
  // Patient did not come when called.
  no_show: { from: ['waiting', 'called'], to: 'no_show' },
  // Skip for now and put back at the end of the line (keeps the token).
  requeue: { from: ['called', 'no_show', 'skipped'], to: 'waiting' },
  // Remove from the line without completing the appointment.
  skip: { from: ['waiting', 'called'], to: 'skipped' },
  // Consultation over; the appointment itself is completed by the doctor's
  // normal "complete" action, which also closes the queue entry.
  finish: { from: ['in_consultation'], to: 'done' }
};

/**
 * PUT /api/clinic/queue/:id   { action }
 * action: start | no_show | requeue | skip | finish | urgent | normal
 */
export const updateQueueEntry = async (req, res) => {
  try {
    const appointment = await findOwnedAppointment(req);
    if (!appointment) return res.status(404).json({ success: false, message: 'Appointment not found' });
    const day = queueDay();
    if (!appointment.queue || appointment.queue.date !== day || !appointment.queue.status) {
      return res.status(400).json({ success: false, message: 'This patient is not in today\'s queue.' });
    }

    const action = String(req.body?.action || '');
    if (action === 'urgent' || action === 'normal') {
      if (appointment.queue.status !== 'waiting') {
        return res.status(400).json({ success: false, message: 'Only waiting patients can be reprioritised.' });
      }
      appointment.queue.priority = action === 'urgent' ? 1 : 0;
    } else {
      const rule = QUEUE_ACTIONS[action];
      if (!rule) return res.status(400).json({ success: false, message: 'Unknown queue action.' });
      if (!rule.from.includes(appointment.queue.status)) {
        return res.status(409).json({
          success: false,
          message: `Cannot ${action.replace('_', ' ')} a patient who is ${appointment.queue.status.replace('_', ' ')}.`
        });
      }
      const now = new Date();
      appointment.queue.status = rule.to;
      if (rule.to === 'in_consultation') {
        appointment.queue.startedAt = now;
        if (!appointment.queue.calledAt) appointment.queue.calledAt = now;
      }
      if (rule.to === 'waiting') {
        appointment.queue.calledAt = null;
        appointment.queue.endedAt = null;
      }
      if (['done', 'no_show', 'skipped'].includes(rule.to)) appointment.queue.endedAt = now;
    }
    appointment.markModified('queue');
    await appointment.save();
    await broadcastQueueChange(appointment.doctorId, day, appointment.clinicName);

    return res.json({ success: true, data: { appointmentId: String(appointment._id), queue: appointment.queue } });
  } catch (error) {
    console.error('Queue update error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update the queue' });
  }
};

/**
 * GET /api/patient/queue/:appointmentId
 * The patient's own live position: token, people ahead and estimated wait.
 */
export const getMyQueueStatus = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    if (!mongoose.isValidObjectId(appointmentId)) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }
    const appointment = await Appointment.findOne({ _id: appointmentId, patientId: req.user._id }).lean();
    if (!appointment) return res.status(404).json({ success: false, message: 'Appointment not found' });

    const doctor = await loadDoctor(appointment.doctorId);
    const view = await patientQueueView({ appointment, visitDuration: doctor?.visitDuration });
    return res.json({ success: true, data: view });
  } catch (error) {
    console.error('Patient queue status error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load your queue status' });
  }
};
