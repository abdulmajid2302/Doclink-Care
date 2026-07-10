import { getOpenAIClient, getAIErrorMessage, OPENAI_MODEL, OPENAI_FAST_MODEL } from '../utils/openaiClient.js';
import { buildDoctorPracticeContext } from '../utils/doctorAiContext.js';
import { gatherLearningSources, getLearningSourceStatus } from '../utils/learningSources.js';

const normalizeHistory = (history = []) => {
  const messages = [];
  for (const item of history.slice(-10)) {
    const text = item?.parts?.[0]?.text || item?.content || item?.text;
    if (!text) continue;
    const role = item.role === 'model' || item.role === 'assistant' ? 'assistant' : 'user';
    messages.push({ role, content: String(text).slice(0, 2000) });
  }
  return messages;
};

const SCOPE_AND_REFUSAL = `
HARD BOUNDARIES (apply to every reply):
- You only help THIS logged-in doctor with THEIR DocLink practice, THEIR patients/appointments/slots/clinics/profile, and DocLink doctor-app how-to.
- NEVER discuss, describe, or hint about: Admin panel, admin login, admin URLs, admin secrets, other doctors' private data, other clinics' private data, internal API routes, database, .env, API keys, server config, or staff credentials.
- NEVER invent admin paths or tell the doctor how to become admin / access admin.
- Do NOT paste raw internal URLs like /api/... or production admin paths. For navigation, use sidebar names only (e.g. "Open Clinics from the left sidebar"). You may mention the doctor path /doctor/clinics only when guiding timing edits.
- If the question is irrelevant / off-topic (jokes, politics, celebrity, coding homework, other apps, hacking, admin access, other doctors' accounts, general chit-chat unrelated to practice or medical learning):
  Reply with a CLEAR short refusal only, for example:
  "I can only help with your DocLink practice (patients, slots, clinics, appointments) or medical learning in Learning mode. Please ask something related to your clinic or studies."
  Do not partially answer off-topic requests.
`.trim();

/**
 * GET /api/doctor/ai/status
 */
export const getDoctorAIStatus = async (_req, res) => {
  try {
    const status = getLearningSourceStatus();
    return res.json({
      success: true,
      data: {
        practice: status.openai,
        learning: {
          openai: status.openai,
          tavily: status.tavily,
          pubmed: status.ncbi
        }
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: getAIErrorMessage(error) });
  }
};

/**
 * POST /api/doctor/ai/assistant
 * body: { mode: 'practice' | 'learn', message, history?, preferredLanguage? }
 */
export const getDoctorAIAssistant = async (req, res) => {
  try {
    const doctorId = req.user?._id;
    if (!doctorId) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    const { message, history = [], preferredLanguage = 'en', mode = 'practice' } = req.body || {};
    if (!message || !String(message).trim()) {
      return res.status(400).json({ success: false, message: 'Message is required' });
    }

    const openai = getOpenAIClient();
    const langHint =
      preferredLanguage === 'ur'
        ? 'Prefer Urdu script if the user writes Urdu script; otherwise match their script (Roman Urdu vs English).'
        : preferredLanguage === 'sd'
          ? 'Prefer Sindhi if appropriate; otherwise match the user script.'
          : 'Match the user language/script (English or Roman Urdu).';

    if (mode === 'learn') {
      const { sources, status, warnings } = await gatherLearningSources(String(message).trim());

      const sourceBlock = sources.length
        ? sources
            .map((s, i) => `${i + 1}. ${s.title}\nURL: ${s.url}\nNote: ${s.snippet || '—'}\nProvider: ${s.provider}`)
            .join('\n\n')
        : 'No live sources returned. Answer carefully from general medical knowledge and say sources were limited.';

      const systemPrompt = `
You are "DocLink Doctor Learning AI" for the logged-in licensed doctor on DocLink Pakistan.
Mode: LEARNING / CME — medical education only. NOT a replacement for clinical judgment.

${SCOPE_AND_REFUSAL}

Allowed topics: medical science, guidelines, diseases, drugs (educational), clinical reasoning, exam-style learning.
If they ask about THEIR clinic slots/patients → tell them to switch to Practice mode.
If off-topic / admin / hacking / unrelated → clear refusal only (see HARD BOUNDARIES).

Rules:
- Use SOURCE LIST when available; cite as [1], [2].
- End with a short Sources section (title + public URL only).
- Disclaimer once: "For learning only — verify with primary guidelines before clinical use."
- Do NOT invent PubMed IDs or fake URLs.
- Structure: Key points → Practical takeaway → Sources.
- ${langHint}
- Integrations: Tavily=${status.tavily ? 'on' : 'off'}, PubMed=${status.ncbi ? 'on' : 'off'}.

SOURCE LIST:
${sourceBlock}
`.trim();

      const messages = [
        { role: 'system', content: systemPrompt },
        ...normalizeHistory(history),
        { role: 'user', content: String(message).trim() }
      ];

      const completion = await openai.chat.completions.create({
        model: OPENAI_FAST_MODEL || OPENAI_MODEL,
        messages,
        temperature: 0.3
      });

      return res.json({
        success: true,
        mode: 'learn',
        reply: completion.choices[0].message.content,
        sources: sources.slice(0, 8),
        integrations: status,
        warnings: warnings.length ? warnings : undefined
      });
    }

    // ── Practice mode ────────────────────────────────────────────────────
    const context = await buildDoctorPracticeContext(doctorId);
    if (!context) {
      return res.status(404).json({ success: false, message: 'Doctor profile not found' });
    }

    const systemPrompt = `
You are "DocLink Practice AI" — the private assistant for Dr. ${context.doctor.name} (${context.doctor.specialization || 'Doctor'}).
You know THIS doctor's DocLink profile, clinics, weekly timings, remaining slots, appointments, patients on their list, reviews summary, and how to use the doctor dashboard.
You are NOT a patient booking bot and NOT an admin assistant.

${SCOPE_AND_REFUSAL}
${langHint}

HELP WITH EVERYTHING IN SCOPE using PRACTICE DATA + doctorSystemGuide:
1) Profile — name, specialty, experience, qualifications, about, verification/approval status (from data)
2) Clinics — names, cities, fees, visit duration, weekly Morning/Evening/Night windows
3) Slots — today = todaySlots (also next7DaysSlots where isToday=true). Use total / booked / remaining + sessions (first–last).
4) Appointments — pending, confirmed, upcoming; what still needs action
5) Patients linked to this doctor via appointments (summarize; don't dump phones unless asked)
6) Reviews summary (count / average if present)
7) How to use DocLink doctor features via sidebar labels in doctorSystemGuide
8) How to UPDATE timings/slots:
   Sidebar → Clinics → Edit clinic → Weekly Schedule / Timings → set Morning/Evening/Night → Save
   You cannot edit timings yourself.

SLOT / TIMING ANSWERS (critical — keep SHORT):
- For "slots left today" → one short line: remaining / total (and booked if useful). Mention firstFree–lastFree only if remaining > 0.
- For "7 days" / timings + available slots → compact list, ONE line per day:
  Date (day): remaining/total left · session hours (e.g. morning 9:00–12:00 @ clinic) · booked X
- Use clinics.weeklySchedule for planned hours; use next7DaysSlots.sessions for actual open windows that day.
- NEVER dump long lists of every 10-minute slot. Do NOT paste 10+ free times.
- Only if they explicitly ask for "exact times" / "list all times": give at most 5 sample times and say how many more remain.
- If remaining is 0 today, say clearly none left for the rest of today (past times are already excluded). Still show upcoming days if asked.
- Never contradict todaySlots with a different day. todaySlots is authoritative for "today".

STRICT:
- NEVER ask "which slot do you want to book?"
- NEVER invent numbers — use PRACTICE DATA only
- Medical literature → tell them to use Learning mode
- Off-topic / admin / other doctors / secrets → clear refusal only
- Keep replies scannable (short bullets). No walls of text.

PRACTICE DATA JSON:
${JSON.stringify(context)}
`.trim();

    const messages = [
      { role: 'system', content: systemPrompt },
      ...normalizeHistory(history),
      { role: 'user', content: String(message).trim() }
    ];

    const completion = await openai.chat.completions.create({
      model: OPENAI_FAST_MODEL || OPENAI_MODEL,
      messages,
      temperature: 0.2
    });

    return res.json({
      success: true,
      mode: 'practice',
      reply: completion.choices[0].message.content,
      snapshot: {
        pendingRequests: context.counts.pendingRequests,
        todayRemaining: context.todaySlots?.remaining ?? null,
        todayTotal: context.todaySlots?.total ?? null,
        clinics: context.clinics.length
      }
    });
  } catch (error) {
    console.error('Doctor AI Error:', error);
    return res.status(500).json({ success: false, message: getAIErrorMessage(error) });
  }
};
