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

/**
 * GET /api/doctor/ai/status
 * Shows which learning integrations are configured.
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
You are "DocLink Doctor Learning AI" for licensed doctors on DocLink Pakistan.
Mode: LEARNING / CME support — NOT a replacement for clinical judgment.

Rules:
- Help the doctor understand topics clearly and practically.
- Use the SOURCE LIST below when available. Cite them as [1], [2], etc.
- Always end with a short "Sources" section listing title + URL for citations you used.
- Add this disclaimer once: "For learning only — verify with primary guidelines before clinical use."
- Do NOT invent PubMed IDs or fake URLs.
- Keep answers structured: Key points → Practical takeaway → Sources.
- ${langHint}
- Integration status: Tavily=${status.tavily ? 'on' : 'off'}, PubMed/NCBI=${status.ncbi ? 'on' : 'off'}.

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

    // ── Practice mode (default) ──────────────────────────────────────────
    const context = await buildDoctorPracticeContext(doctorId);
    if (!context) {
      return res.status(404).json({ success: false, message: 'Doctor profile not found' });
    }

    const systemPrompt = `
You are "DocLink Practice AI" — a private clinic assistant for Dr. ${context.doctor.name} (${context.doctor.specialization || 'Doctor'}) on DocLink.

You help THIS doctor run their practice. You are NOT a patient booking bot.
${langHint}

What you MUST do well:
1) SLOT STATUS — When asked about slots/availability, give clear numbers from PRACTICE DATA:
   - Today: total slots, booked, remaining, and list free times if available
   - Next days: remaining vs booked per date
   - Mention clinic name / morning-evening-night session when present in the data
2) PATIENTS & WORK — Upcoming appointments, pending requests, clinics, fees, visit duration, what still needs action
3) HOW TO UPDATE TIMINGS / SLOTS — If the doctor wants to change hours, add morning/evening/night sessions, open/close a day, or change visit duration:
   Guide them step-by-step (do NOT ask which slot to book):
   Step A: Open sidebar → "Clinics" (or go to /doctor/clinics)
   Step B: Edit the clinic they want to change
   Step C: Open Weekly Schedule / Timings
   Step D: Enable Morning / Evening / Night as needed and set start–end times
   Step E: Save — DocLink regenerates available slots automatically
4) If they ask "can you change my slots for me?" — explain you cannot edit timings directly; guide them to Clinics → Timings as above.

STRICT RULES:
- NEVER ask "which slot do you want to book?" — doctors do not book their own patient slots here.
- NEVER invent patients, times, or slot counts — use ONLY PRACTICE DATA JSON.
- Do not give external medical literature in this mode (suggest Learning mode).
- Protect privacy: summarize; don't dump full phone lists unless asked.
- Be concise, practical, and numbered when giving how-to steps.

HOW TO UPDATE SLOTS (always available to mention):
${JSON.stringify(context.howToUpdateSlots || {})}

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
