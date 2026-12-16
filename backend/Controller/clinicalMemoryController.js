import mongoose from 'mongoose';
import Appointment from '../Models/Appointment.js';
import ChatThread from '../Models/ChatThread.js';
import ChatMessage from '../Models/ChatMessage.js';
import QuestionAnswer from '../Models/QuestionAnswer.js';

/**
 * Clinical Memory — natural-language search over the doctor's own case
 * history: past consultation notes & prescriptions, chat medical replies
 * and question-board answers.
 *
 * Query handling is deliberately dependency-free (no AI round-trip):
 * the query is reduced to meaningful terms (stopwords dropped, quoted
 * phrases kept intact, common medical acronyms preserved) and each term
 * is scored against weighted fields of the doctor's corpus.
 */

const STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'was', 'were', 'his', 'her', 'has', 'had',
  'who', 'when', 'what', 'why', 'how', 'are', 'been', 'but', 'not', 'you',
  'your', 'from', 'that', 'this', 'these', 'those', 'into', 'than', 'then',
  'they', 'them', 'their', 'about', 'after', 'before', 'during', 'while',
  'patient', 'patients', 'case', 'cases', 'doctor', 'dr', 'see', 'seen',
  'tell', 'give', 'took', 'take', 'any', 'all', 'can', 'could', 'would',
  'should', 'did', 'does', 'doing', 'get', 'got', 'also', 'just', 'over',
  'some', 'more', 'most', 'very', 'much', 'many', 'like', 'still', 'again',
  'having', 'there', 'here', 'been', 'once', 'only', 'other', 'each',
  'age', 'years', 'year', 'old', 'male', 'female', 'yearold', 'yrs',
]);

// Short-but-real clinical tokens worth keeping even under 3 characters.
const KEEP_SHORT = new Set([
  'tb', 'hiv', 'bp', 'ckd', 'copd', 'mi', 'ecg', 'cbc', 'inr', 'lft',
  'rft', 'crp', 'esr', 'apt', 'uti', 'sti', 'std', 'pcr', 'ct', 'mri',
  'xray', 'flu', 'uti', 'pt', 'mx', 'rx', 'dn', 'dka', 'ah', 'chf',
]);

const escapeRx = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const tokenize = (q) => {
  const raw = String(q || '').trim();
  if (!raw) return [];

  const phrases = [...raw.matchAll(/"([^"]{2,})/g)].map((m) => m[1].trim().toLowerCase()).filter(Boolean);
  const withoutQuotes = raw.replace(/"/g, ' ');
  const words = withoutQuotes
    .toLowerCase()
    .split(/[^a-z0-9\u0600-\u06ff]+/)
    .filter((w) => w && (w.length >= 3 || KEEP_SHORT.has(w)) && !STOPWORDS.has(w));

  return [...new Set([...phrases, ...words])].slice(0, 12);
};

const snippetFrom = (text, terms) => {
  if (!text) return '';
  const lower = text.toLowerCase();
  let idx = -1;
  for (const term of terms) {
    const i = lower.indexOf(term);
    if (i !== -1 && (idx === -1 || i < idx)) idx = i;
  }
  if (idx === -1) idx = 0;
  const start = Math.max(0, idx - 70);
  const end = Math.min(text.length, idx + 130);
  return `${start > 0 ? '…' : ''}${text.slice(start, end).trim()}${end < text.length ? '…' : ''}`;
};

const scoreFields = (fields, terms) => {
  // fields: [{ text, weight }]
  let score = 0;
  const matched = [];
  for (const term of terms) {
    let best = 0;
    for (const f of fields) {
      if (f.text && f.text.toLowerCase().includes(term)) {
        if (f.weight > best) best = f.weight;
      }
    }
    if (best > 0) {
      score += best;
      matched.push(term);
    }
  }
  return { score, matched };
};

export const searchCaseHistory = async (req, res) => {
  try {
    const doctorId = req.user._id;
    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 50);
    const terms = tokenize(req.query.q);

    // No meaningful query → show the most recent case history instead.
    if (terms.length === 0) {
      const recent = await Appointment.find({
        doctorId,
        'prescription.diagnosis': { $exists: true, $ne: '' },
      })
        .sort({ appointmentDate: -1 })
        .limit(12)
        .lean();

      return res.json({
        success: true,
        data: {
          results: recent.map((a) => ({
            kind: 'encounter',
            refId: String(a._id),
            title: a.prescription.diagnosis,
            patientName: a.patientName || '',
            date: a.appointmentDate || a.createdAt,
            status: a.status,
            snippet: snippetFrom(
              [a.prescription.symptoms, a.prescription.additionalNotes, a.notes].filter(Boolean).join(' — '),
              []
            ),
            matchedTerms: [],
            score: 0,
          })),
          terms: [],
          counts: { encounters: recent.length, chats: 0, answers: 0 },
          mode: 'recent',
        },
      });
    }

    const rx = new RegExp(terms.map(escapeRx).join('|'), 'i');
    const orOn = (fields) => fields.map((f) => ({ [f]: rx }));

    /* ── Encounters: prescriptions + consultation notes ── */
    const appointments = await Appointment.find({
      doctorId,
      $or: orOn([
        'prescription.diagnosis',
        'prescription.symptoms',
        'prescription.medicines.name',
        'prescription.additionalNotes',
        'notes',
        'patientName',
      ]),
    })
      .sort({ appointmentDate: -1 })
      .limit(60)
      .lean();

    /* ── Chat medical replies (doctor's own threads) ── */
    const threadIds = await ChatThread.find({ doctorId }).distinct('_id');
    const messages = await ChatMessage.find({
      threadId: { $in: threadIds },
      $or: orOn([
        'medicalReply.diagnosis',
        'medicalReply.medications.name',
        'medicalReply.advice',
        'text',
      ]),
    })
      .sort({ createdAt: -1 })
      .limit(60)
      .lean();

    /* ── Question-board answers written by this doctor ── */
    const answers = await QuestionAnswer.find({ doctorId, $or: orOn(['body']) })
      .sort({ createdAt: -1 })
      .limit(40)
      .lean();

    const results = [];

    for (const a of appointments) {
      const p = a.prescription || {};
      const fields = [
        { text: p.diagnosis, weight: 4 },
        { text: p.symptoms, weight: 3 },
        { text: (p.medicines || []).map((m) => m.name).join(', '), weight: 3 },
        { text: p.additionalNotes, weight: 2 },
        { text: a.notes, weight: 2 },
        { text: a.patientName, weight: 1 },
      ];
      const { score, matched } = scoreFields(fields, terms);
      if (!matched.length) continue;

      const bestField =
        fields.find((f) => f.text && f.text.toLowerCase().includes(matched[0])) || fields[0];
      results.push({
        kind: 'encounter',
        refId: String(a._id),
        title: p.diagnosis || 'Consultation',
        patientName: a.patientName || '',
        date: a.appointmentDate || a.createdAt,
        status: a.status,
        snippet: snippetFrom(bestField.text, matched),
        matchedTerms: matched,
        score,
      });
    }

    for (const m of messages) {
      const r = m.medicalReply || {};
      const fields = [
        { text: r.diagnosis, weight: 4 },
        { text: (r.medications || []).map((x) => x.name).join(', '), weight: 3 },
        { text: r.advice, weight: 2 },
        { text: m.text, weight: 2 },
      ];
      const { score, matched } = scoreFields(fields, terms);
      if (!matched.length) continue;

      const bestField =
        fields.find((f) => f.text && f.text.toLowerCase().includes(matched[0])) || fields[0];
      results.push({
        kind: 'chat',
        refId: String(m.threadId),
        title: r.diagnosis || 'Chat consultation',
        patientName: '',
        date: m.createdAt,
        snippet: snippetFrom(bestField.text, matched),
        matchedTerms: matched,
        score,
      });
    }

    for (const ans of answers) {
      const fields = [{ text: ans.body, weight: 2 }];
      const { score, matched } = scoreFields(fields, terms);
      if (!matched.length) continue;
      results.push({
        kind: 'answer',
        refId: String(ans.questionId),
        title: 'Question board answer',
        patientName: '',
        date: ans.createdAt,
        snippet: snippetFrom(ans.body, matched),
        matchedTerms: matched,
        score,
      });
    }

    // Attach patient names for chat results (threads -> patients).
    const chatRefIds = results.filter((r) => r.kind === 'chat').map((r) => new mongoose.Types.ObjectId(r.refId));
    if (chatRefIds.length) {
      const threads = await ChatThread.find({ _id: { $in: chatRefIds } })
        .select('patientId')
        .populate('patientId', 'name')
        .lean();
      const nameById = new Map(threads.map((th) => [String(th._id), th.patientId?.name || '']));
      results.forEach((r) => {
        if (r.kind === 'chat') r.patientName = nameById.get(r.refId) || '';
      });
    }

    results.sort((a, b) => b.score - a.score || new Date(b.date || 0) - new Date(a.date || 0));

    return res.json({
      success: true,
      data: {
        results: results.slice(0, limit),
        terms,
        counts: {
          encounters: results.filter((r) => r.kind === 'encounter').length,
          chats: results.filter((r) => r.kind === 'chat').length,
          answers: results.filter((r) => r.kind === 'answer').length,
        },
        mode: 'search',
      },
    });
  } catch (err) {
    console.error('[ClinicalMemory] searchCaseHistory error:', err);
    return res.status(500).json({ success: false, message: 'Could not search your case history.' });
  }
};
