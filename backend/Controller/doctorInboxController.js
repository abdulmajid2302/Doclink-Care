import ChatThread from '../Models/ChatThread.js';
import HealthQuestion from '../Models/HealthQuestion.js';
import QuestionAnswer from '../Models/QuestionAnswer.js';
import Appointment from '../Models/Appointment.js';
import DataConsent from '../Models/DataConsent.js';

/**
 * Intelligent Inbox — one triaged feed for the doctor.
 *
 * Aggregates the four things that need a doctor's attention
 * (unread chats, unanswered questions, pending appointment requests,
 * pending record-access requests) into a single prioritized list,
 * so the doctor never has to visit four pages to know what is waiting.
 */

const KIND_BASE_SCORE = {
  chat: 300,
  question: 200,
  appointment: 150,
  access: 100,
};

const minutesSince = (date) => {
  const t = new Date(date || 0).getTime();
  if (Number.isNaN(t)) return 0;
  return Math.max(0, (Date.now() - t) / 60000);
};

export const getDoctorInbox = async (req, res) => {
  try {
    const doctorId = req.user._id;
    const limit = Math.min(Math.max(Number(req.query.limit) || 40, 1), 100);

    const [unreadThreads, openQuestions, pendingAppointments, pendingAccess] = await Promise.all([
      ChatThread.find({ doctorId, status: 'open', unreadDoctor: { $gt: 0 } })
        .sort({ lastMessageAt: -1 })
        .limit(15)
        .populate('patientId', 'name age gender profileImage')
        .lean(),
      // Open questions this doctor has not answered yet (same rule as the question board).
      (async () => {
        const answered = await QuestionAnswer.find({ doctorId }).distinct('questionId');
        return HealthQuestion.find({ status: 'open', _id: { $nin: answered } })
          .sort({ isUrgent: -1, createdAt: -1 })
          .limit(15)
          .lean();
      })(),
      Appointment.find({ doctorId, status: 'pending' })
        .sort({ appointmentDate: 1 })
        .limit(15)
        .populate('patientId', 'name age gender')
        .lean(),
      DataConsent.find({ doctorId, status: 'pending' })
        .sort({ createdAt: -1 })
        .limit(15)
        .populate('patientId', 'name')
        .lean(),
    ]);

    const items = [];

    for (const th of unreadThreads) {
      const p = th.patientId;
      items.push({
        id: `chat:${th._id}`,
        kind: 'chat',
        refId: String(th._id),
        title: p?.name ? `New message from ${p.name}` : 'New patient message',
        detail: th.lastMessagePreview || 'The patient sent a new message.',
        patient: p ? { name: p.name, age: p.age, gender: p.gender } : null,
        at: th.lastMessageAt,
        urgent: !!th.urgent,
        unread: th.unreadDoctor || 0,
        score: KIND_BASE_SCORE.chat + (th.urgent ? 50 : 0) + Math.max(0, 40 - minutesSince(th.lastMessageAt) / 60),
        route: '/doctor/chats',
        action: 'Open chat',
      });
    }

    for (const q of openQuestions) {
      items.push({
        id: `question:${q._id}`,
        kind: 'question',
        refId: String(q._id),
        title: q.title,
        detail: q.body.length > 180 ? `${q.body.slice(0, 180)}…` : q.body,
        patient: null,
        mask: q.patientMask,
        at: q.createdAt,
        urgent: !!q.isUrgent,
        unread: 0,
        score: KIND_BASE_SCORE.question + (q.isUrgent ? 50 : 0) + Math.max(0, 40 - minutesSince(q.createdAt) / 60),
        route: '/doctor/questions',
        action: 'Answer question',
      });
    }

    for (const appt of pendingAppointments) {
      const p = appt.patientId;
      const name = appt.patientName || p?.name || 'Patient';
      items.push({
        id: `appointment:${appt._id}`,
        kind: 'appointment',
        refId: String(appt._id),
        title: `Appointment request from ${name}`,
        detail: appt.prescription?.symptoms || (appt.isUrgent ? 'Urgent visit requested.' : 'Awaiting your confirmation.'),
        patient: p ? { name: p.name, age: p.age, gender: p.gender } : { name },
        at: appt.appointmentDate || appt.createdAt,
        urgent: !!appt.isUrgent,
        unread: 0,
        score: KIND_BASE_SCORE.appointment + (appt.isUrgent ? 50 : 0),
        route: '/doctor/appointments',
        action: 'Review request',
      });
    }

    for (const c of pendingAccess) {
      const p = c.patientId;
      items.push({
        id: `access:${c._id}`,
        kind: 'access',
        refId: String(c._id),
        title: p?.name ? `${p.name} is reviewing your record request` : 'Record access pending',
        detail: c.reason
          ? `Requested: ${Array.isArray(c.scopes) && c.scopes.includes('all') ? 'all records' : (c.scopes || []).join(', ')} — "${c.reason}"`
          : `Requested: ${Array.isArray(c.scopes) && c.scopes.includes('all') ? 'all records' : (c.scopes || []).join(', ')}`,
        patient: p ? { name: p.name } : null,
        at: c.createdAt,
        urgent: false,
        unread: 0,
        score: KIND_BASE_SCORE.access,
        route: '/doctor/inbox',
        action: 'View status',
      });
    }

    items.sort((a, b) => b.score - a.score || new Date(b.at || 0) - new Date(a.at || 0));

    return res.json({
      success: true,
      data: {
        items: items.slice(0, limit),
        counts: {
          chats: unreadThreads.length,
          questions: openQuestions.length,
          appointments: pendingAppointments.length,
          access: pendingAccess.length,
          total: items.length,
        },
      },
    });
  } catch (err) {
    console.error('[DoctorInbox] getDoctorInbox error:', err);
    return res.status(500).json({ success: false, message: 'Could not load your inbox.' });
  }
};
