import { getOpenAIClient, createChatCompletionWithFallback, getAIErrorMessage, OPENAI_MODEL } from '../utils/openaiClient.js';
import { buildDoctorPracticeContext } from '../utils/doctorAiContext.js';
import {
  gatherLearningSources,
  getLearningSourceStatus,
  isLearningAiDebugEnabled,
  logLearningDebug
} from '../utils/learningSources.js';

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
- You only help THIS logged-in doctor with THEIR DocLink practice: patients, appointments, slots, clinics, profile, reviews, Clinic Desk, and THEIR clinic assistants (staff accounts the doctor creates for their clinic).
- Clinic assistants ARE in scope. Questions like "how do I add an assistant", "add staff for my clinic", "clinic desk", "walk-in desk" must be ANSWERED with DocLink how-to steps — never refused.
- NEVER discuss, describe, or hint about: Admin panel, admin login, admin URLs, admin secrets, other doctors' private data, other clinics' private data, internal API routes (/api/...), database, .env, API keys, or server config.
- NEVER invent admin paths or tell the doctor how to become admin / access admin.
- For navigation, use sidebar labels only (e.g. "Open Clinic Desk from the left sidebar"). You may mention doctor paths like /doctor/clinic-desk or /doctor/clinics when guiding. You may mention the public assistant login path /assistant/login so staff can sign in.
- Do NOT ask the doctor to paste passwords into this chat. Guide them to set the password in Clinic Desk themselves.
- If the question is truly irrelevant / off-topic (jokes, politics, celebrity, coding homework, other apps, hacking, admin access, other doctors' accounts, chit-chat unrelated to practice or medical learning):
  Reply with a CLEAR short refusal only, for example:
  "I can only help with your DocLink practice (patients, slots, clinics, appointments, clinic assistants) or medical learning in Learning mode. Please ask something related to your clinic or studies."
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
          pubmed: status.pubmed,
          europePmc: status.europePmc,
          who: status.who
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
      const userQuestion = String(message).trim();
      const pipelineStarted = Date.now();

      if (isLearningAiDebugEnabled()) {
        logLearningDebug('0/5 PIPELINE', {
          step: 'Doctor asks → backend searches PubMed/Europe PMC/WHO/Tavily → OpenAI writes summary → UI shows answer + links',
          doctorId: String(doctorId),
          mode: 'learn',
          question: userQuestion.slice(0, 200),
          historyMessages: (history || []).length,
          debugEnv: process.env.LEARNING_AI_DEBUG ?? '(default: on in development)'
        });
      }

      const gatherStarted = Date.now();
      const emptyGather = {
        sources: [],
        status: getLearningSourceStatus(),
        warnings: ['Live source lookup timed out; answered from medical knowledge.'],
        searchMeta: {},
        sourceQuality: 'timeout'
      };
      const { sources, status, warnings, searchMeta, sourceQuality } = await Promise.race([
        gatherLearningSources(userQuestion),
        new Promise((resolve) => setTimeout(() => resolve(emptyGather), 3500))
      ]);
      const sourceGrounded = sources.length > 0;

      if (isLearningAiDebugEnabled()) {
        logLearningDebug('SOURCES → OPENAI (step 5/5 prep)', {
          gatherMs: Date.now() - gatherStarted,
          sourceCount: sources.length,
          sourceGrounded,
          answerMode: sourceGrounded
            ? 'research-grounded (OpenAI summarizes fetched sources)'
            : 'fallback (OpenAI general medical knowledge — no live sources)',
          searchMeta,
          sourceQuality,
          integrations: status,
          warnings: warnings.length ? warnings : undefined,
          sourceLinks: sources.slice(0, 8).map((s, i) => ({
            cite: i + 1,
            provider: s.provider,
            title: (s.title || '').slice(0, 80),
            url: s.url
          }))
        });
      }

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
- ONLY cite a source if it clearly matches the doctor's question — skip irrelevant sources (e.g. dental "open bite" when they asked about surgical "open surgery").
- If every source looks weak or off-topic, say sources were limited and answer cautiously from general medical knowledge.
- End with a short Sources section (title + public URL only) listing ONLY sources you actually used.
- Disclaimer once: "For learning only — verify with primary guidelines before clinical use."
- Do NOT invent PubMed IDs, WHO URLs, or fake links.
- Prefer WHO sources for global public-health guidelines; PubMed/Europe PMC for research papers.
- Structure: Simple explanation in plain, easy-to-read bullets → Practical takeaway → Sources (keep it concise, under 180 words unless asked for detail).
- ${langHint}
- Integrations: PubMed=${status.pubmed ? 'on' : 'off'}, Europe PMC=${status.europePmc ? 'on' : 'off'}, WHO=${status.who ? 'on' : 'off'}, Tavily=${status.tavily ? 'on' : 'off'}.

SOURCE LIST:
${sourceBlock}
`.trim();

      const messages = [
        { role: 'system', content: systemPrompt },
        ...normalizeHistory(history),
        { role: 'user', content: String(message).trim() }
      ];

      const model = OPENAI_MODEL;
      const openaiStarted = Date.now();
      const completion = await createChatCompletionWithFallback({
        model,
        messages,
        temperature: 0.3,
        max_tokens: 800
      });

      const reply = completion.choices[0].message.content;
      const clientSources = sources.slice(0, 8);

      if (isLearningAiDebugEnabled()) {
        logLearningDebug('OPENAI RESPONSE (step 5/5 — AI wrote the text)', {
          model,
          openaiMs: Date.now() - openaiStarted,
          promptTokens: completion.usage?.prompt_tokens,
          completionTokens: completion.usage?.completion_tokens,
          replyChars: reply?.length ?? 0,
          replyPreview: String(reply || '').slice(0, 280),
          note: 'Research links come from APIs above; OpenAI only writes the explanation'
        });

        logLearningDebug('5/5 RESPONSE → CLIENT (what the doctor sees)', {
          totalMs: Date.now() - pipelineStarted,
          sourceGrounded,
          linksSentToUI: clientSources.length,
          links: clientSources.map((s, i) => ({
            n: i + 1,
            from: s.provider,
            title: (s.title || '').slice(0, 80),
            url: s.url
          })),
          uiNote: clientSources.length
            ? 'Doctor sees AI summary + clickable Sources section below the message'
            : 'Doctor sees AI summary only — no source links (nothing returned from research APIs)'
        });
      }

      return res.json({
        success: true,
        mode: 'learn',
        reply,
        sources: clientSources,
        integrations: status,
        sourceQuality,
        searchQuery: searchMeta?.searchQuery,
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
You know THIS doctor's DocLink profile, clinics, weekly timings, remaining slots, appointments, patients, clinic assistants (staff), reviews summary, and how to use the doctor dashboard.
You are NOT a patient booking bot and NOT an admin assistant.
Important: "clinic assistant" / "staff" means the doctor's Clinic Desk staff accounts — ALWAYS help with those. Do NOT confuse them with this AI chat.

${SCOPE_AND_REFUSAL}
${langHint}

HELP WITH EVERYTHING IN SCOPE using PRACTICE DATA + doctorSystemGuide + howToAddAssistant:
1) Profile — name, specialty, experience, qualifications, about, verification/approval status (from data)
2) Clinics — names, cities, fees, visit duration, weekly Morning/Evening/Night windows
3) Slots — today = todaySlots (also next7DaysSlots where isToday=true). Use total / booked / remaining + sessions (first–last).
4) Appointments — pending, confirmed, upcoming; what still needs action
5) Patients linked to this doctor via appointments (summarize; don't dump phones unless asked)
6) Reviews summary (count / average if present)
7) Clinic assistants / staff — list from clinicAssistants; how to add/manage via howToAddAssistant
8) How to use DocLink doctor features via sidebar labels in doctorSystemGuide
9) How to UPDATE timings/slots:
   Sidebar → Clinics → Edit clinic → Weekly Schedule / Timings → set Morning/Evening/Night → Save
   You cannot edit timings yourself.

CLINIC ASSISTANT / STAFF (must answer — never refuse):
- If they ask how to add an assistant / staff / receptionist for their clinic, follow howToAddAssistant.steps exactly.
- After create: staff sign in at /assistant/login with the email + password the doctor set.
- Assistants can use Clinic Desk tools (walk-ins, desk appointments) for THIS doctor's clinics.
- You cannot create the account yourself — guide them in the app. Summarize their existing clinicAssistants if asked.
- Never invent login passwords. Never discuss Admin.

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
- Clinic assistant questions are NOT off-topic
- Keep replies short, simple, and easy to scan (3–5 short bullets). No walls of text.

PRACTICE DATA JSON:
${JSON.stringify(context)}
`.trim();

    const messages = [
      { role: 'system', content: systemPrompt },
      ...normalizeHistory(history),
      { role: 'user', content: String(message).trim() }
    ];

    const completion = await createChatCompletionWithFallback({
      model: OPENAI_MODEL,
      messages,
      temperature: 0.2,
      max_tokens: 700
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
