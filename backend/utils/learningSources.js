/**
 * External learning sources for Doctor Learning AI.
 * PubMed (NCBI) · Europe PMC · WHO Health Topics · Tavily (web)
 */

const EUROPE_PMC_SEARCH = 'https://www.ebi.ac.uk/europepmc/webservices/rest/search';
const WHO_HEALTH_TOPICS = 'https://www.who.int/api/whoreference/healthtopics';
const WHO_BASE = 'https://www.who.int/health-topics';

const LOG_PREFIX = '[DoctorAI-Learn]';

/** Set LEARNING_AI_DEBUG=0 in production to silence; on by default in development. */
const shouldLogLearning = () => {
  const flag = (process.env.LEARNING_AI_DEBUG || '').trim().toLowerCase();
  if (flag === '0' || flag === 'false' || flag === 'off') return false;
  if (flag === '1' || flag === 'true' || flag === 'on') return true;
  return process.env.NODE_ENV !== 'production';
};

const logLearning = (step, payload = {}) => {
  if (!shouldLogLearning()) return;
  console.log(LOG_PREFIX, step, typeof payload === 'string' ? payload : JSON.stringify(payload, null, 0));
};

const summarizeSourceResults = (results = []) =>
  results.map((r, i) => ({
    n: i + 1,
    provider: r.provider,
    title: (r.title || '').slice(0, 80),
    url: r.url
  }));

const logProviderResult = (provider, query, result, extra = {}) => {
  if (!shouldLogLearning()) return;
  console.log(LOG_PREFIX, `source:${provider}`, JSON.stringify({
    query: String(query).slice(0, 120),
    ok: result.ok,
    count: result.results?.length ?? 0,
    error: result.error || null,
    ...extra,
    hits: summarizeSourceResults(result.results || [])
  }));
};

const getTavilyKey = () =>
  (process.env.TAVILY_API_KEY || process.env.TAVILY_KEY || '').trim();

const getNcbiKey = () =>
  (process.env.NCBI_API_KEY || process.env.PUBMED_API_KEY || process.env.NCBI_KEY || '').trim();

const escapeOData = (value) => String(value || '').replace(/'/g, "''").slice(0, 120);

const QUERY_STOP_WORDS = new Set([
  'want', 'know', 'about', 'process', 'will', 'done', 'how', 'tell', 'explain',
  'what', 'when', 'where', 'please', 'pealse', 'pls', 'like', 'this', 'that', 'would', 'could',
  'should', 'into', 'through', 'been', 'being', 'have', 'has', 'had', 'does',
  'the', 'and', 'for', 'with', 'from', 'your', 'mine', 'they', 'them', 'then',
  'than', 'very', 'just', 'also', 'only', 'some', 'such', 'more', 'most',
  'can', 'may', 'might', 'need', 'help', 'give', 'show', 'describe', 'understand',
  'type', 'make', 'made', 'happen', 'happens', 'happened', 'happening',
  'i', 'a', 'an', 'to', 'of', 'in', 'on', 'at', 'is', 'it', 'be', 'are', 'was',
  'me', 'my', 'we', 'you', 'do', 'did', 'get', 'got', 'going', 'work', 'works',
  'kya', 'hai', 'ho', 'ka', 'ki', 'ke', 'ko', 'se', 'mein', 'main', 'batao', 'bata', 'btao', 'btana'
]);

const MEDICAL_TYPO_MAP = {
  surger: 'surgery',
  sirgernry: 'surgery',
  sirgery: 'surgery',
  surjery: 'surgery',
  surgerry: 'surgery',
  surgury: 'surgery',
  sergery: 'surgery',
  opration: 'surgery',
  operaton: 'surgery',
  diabeties: 'diabetes',
  diabete: 'diabetes',
  diabets: 'diabetes',
  hypertention: 'hypertension',
  pneumonie: 'pneumonia',
  laproscopic: 'laparoscopic',
  laproscopy: 'laparoscopy',
  ureterscopy: 'ureteroscopy',
  appendicitus: 'appendicitis',
  pealse: 'please',
  asthama: 'asthma',
  tuberclosis: 'tuberculosis',
  hepatits: 'hepatitis',
  cholecystitis: 'cholecystitis',
  cholelithiasis: 'cholelithiasis'
};

/** Roman Urdu / common local terms → English medical search terms */
const ROMAN_URDU_MEDICAL = {
  shugar: 'diabetes',
  sugar: 'diabetes',
  diabet: 'diabetes',
  bp: 'blood pressure',
  dil: 'heart',
  dila: 'heart',
  gurda: 'kidney',
  gurday: 'kidney',
  pait: 'abdomen',
  pet: 'abdomen',
  operation: 'surgery',
  ilaj: 'treatment',
  dawai: 'medicine',
  dawa: 'medicine',
  bukhar: 'fever',
  dama: 'asthma',
  zukaam: 'pneumonia',
  tezabiat: 'hypertension',
  pathri: 'kidney stone',
  stones: 'kidney stones'
};

const MEDICAL_SYNONYMS = {
  'open surgery': ['laparotomy', 'open surgical procedure'],
  surgery: ['surgical procedure', 'operative management'],
  ureteroscopy: ['kidney stone endoscopy', 'URS'],
  diabetes: ['diabetes mellitus', 'glycemic control'],
  hypertension: ['high blood pressure', 'antihypertensive'],
  pneumonia: ['lower respiratory infection', 'chest infection'],
  appendicitis: ['acute appendicitis', 'appendectomy'],
  'kidney stone': ['nephrolithiasis', 'urolithiasis'],
  asthma: ['bronchial asthma', 'inhaled corticosteroid'],
  tuberculosis: ['TB', 'mycobacterium tuberculosis']
};

const TRUSTED_MEDICAL_DOMAINS = [
  'nih.gov', 'ncbi.nlm.nih.gov', 'pubmed', 'who.int', 'cdc.gov', 'nhs.uk',
  'mayoclinic.org', 'clevelandclinic.org', 'medscape.com', 'uptodate.com',
  'cochrane.org', 'bmj.com', 'nejm.org', 'thelancet.com', 'europepmc.org',
  'acog.org', 'heart.org', 'diabetes.org', 'kidney.org'
];

/** Multi-word medical phrases kept together for better PubMed/Tavily search */
const MEDICAL_PHRASES = [
  'open surgery',
  'laparoscopic surgery',
  'minimally invasive surgery',
  'heart surgery',
  'brain surgery',
  'kidney stone',
  'kidney stones',
  'blood pressure',
  'heart failure',
  'urinary tract infection',
  'chronic kidney disease',
  'myocardial infarction',
  'diabetes mellitus',
  'caesarean section',
  'c section',
  'general anesthesia',
  'spinal anesthesia',
  'acute appendicitis',
  'coronary artery bypass',
  'deep vein thrombosis',
  'pulmonary embolism',
  'rheumatoid arthritis',
  'chronic obstructive pulmonary disease'
];

const WHO_GENERIC_TERMS = new Set([
  'open', 'close', 'happen', 'surgery', 'procedure', 'treatment', 'clinical',
  'management', 'general', 'patient', 'patients', 'doctor', 'doctors'
]);

const MEDICAL_ABBREVS = {
  urs: 'ureteroscopy',
  uti: 'urinary tract infection',
  copd: 'copd',
  ckd: 'chronic kidney disease',
  mi: 'myocardial infarction',
  hf: 'heart failure',
  dm: 'diabetes mellitus',
  htn: 'hypertension'
};

const WHO_TOPIC_PRIORITY = [
  'kidney', 'diabetes', 'hypertension', 'cancer', 'tuberculosis', 'malaria', 'hepatitis',
  'stroke', 'obesity', 'asthma', 'depression', 'pneumonia', 'hiv', 'influenza', 'covid'
];

const normalizeToken = (word) => {
  const w = String(word || '').toLowerCase();
  if (MEDICAL_TYPO_MAP[w]) return MEDICAL_TYPO_MAP[w];
  if (/^s[iu]r[g]?[eaynr]{2,}$/.test(w) && w.length >= 5 && w.length <= 12) return 'surgery';
  if (w === 'renal') return 'kidney';
  return w;
};

const translateRomanUrdu = (text) => {
  let t = String(text || '').toLowerCase();
  for (const [local, english] of Object.entries(ROMAN_URDU_MEDICAL)) {
    t = t.replace(new RegExp(`\\b${local}\\b`, 'gi'), english);
  }
  return t;
};

const expandKeywordsWithSynonyms = (keywords) => {
  const extra = [];
  for (const kw of keywords) {
    const syns = MEDICAL_SYNONYMS[kw] || MEDICAL_SYNONYMS[kw.split(/\s+/)[0]];
    if (syns) extra.push(...syns.slice(0, 2));
  }
  return [...new Set([...keywords, ...extra])];
};

const fixMedicalTyposInText = (text) => {
  let t = translateRomanUrdu(text);
  t = t.replace(/\bopen\s+(?:sirgernry|sirgery|surger|surjery|surgury|surgery)\b/gi, 'open surgery');
  for (const [typo, fix] of Object.entries(MEDICAL_TYPO_MAP)) {
    if (typo === 'pealse') continue;
    t = t.replace(new RegExp(`\\b${typo}\\b`, 'gi'), fix);
  }
  return t;
};

const extractMedicalPhrases = (text) => {
  const found = [];
  let remaining = ` ${text} `;
  for (const phrase of MEDICAL_PHRASES) {
    const re = new RegExp(`\\b${phrase.replace(/\s+/g, '\\s+')}\\b`, 'i');
    if (re.test(remaining)) {
      found.push(phrase);
      remaining = remaining.replace(re, ' ');
    }
  }
  return found;
};

const pickWhoTerm = (keywords) => {
  const synonymTerms = new Set([
    ...Object.values(MEDICAL_SYNONYMS).flat(),
    'laparotomy', 'laparoscopic', 'endoscopy', 'operative', 'surgical', 'procedure'
  ]);

  for (const k of keywords) {
    const head = k.split(/\s+/)[0];
    if (WHO_TOPIC_PRIORITY.includes(head)) return head;
  }
  for (const k of keywords) {
    const head = k.split(/\s+/)[0];
    if (synonymTerms.has(k) || synonymTerms.has(head)) continue;
    if (
      head.length >= 4
      && !WHO_GENERIC_TERMS.has(head)
      && !['surgery', 'procedure', 'treatment', 'management', 'clinical'].includes(head)
    ) {
      return head;
    }
  }
  return '';
};

/**
 * Turn conversational doctor questions into search keywords.
 * Handles typos, filler words, abbreviations, and multi-word medical phrases.
 */
export const extractMedicalSearchQuery = (query) => {
  const original = String(query || '').trim();
  const normalizedText = fixMedicalTyposInText(
    original.replace(/[^a-z0-9\s-]/gi, ' ')
  );

  const phrases = extractMedicalPhrases(normalizedText);
  const phraseWords = new Set(phrases.flatMap((p) => p.split(/\s+/)));

  const words = normalizedText.split(/\s+/).filter(Boolean);
  const expanded = [...phrases];

  for (const w of words) {
    if (phraseWords.has(w)) continue;
    if (QUERY_STOP_WORDS.has(w)) continue;
    if (MEDICAL_ABBREVS[w]) {
      expanded.push(...MEDICAL_ABBREVS[w].split(/\s+/));
      continue;
    }
    if (w.length < 3) continue;
    expanded.push(normalizeToken(w));
  }

  const keywords = expandKeywordsWithSynonyms([...new Set(expanded.filter(Boolean))]);
  const coreKeywords = keywords.filter((k) => !Object.values(MEDICAL_SYNONYMS).flat().includes(k));
  const searchQuery = (coreKeywords.length ? coreKeywords : keywords).slice(0, 6).join(' ') || original;

  const whoTerm = pickWhoTerm(keywords);

  return { original, searchQuery, whoTerm, keywords, coreKeywords };
};

/** Build provider-specific queries (quoted phrases improve PubMed/Europe PMC accuracy). */
const buildStructuredSearchQueries = (keywords, searchQuery) => {
  const phrases = keywords.filter((k) => k.includes(' '));
  const words = keywords.filter((k) => !k.includes(' '));

  let pubmedQuery = searchQuery;
  if (phrases.length || words.length) {
    const parts = [
      ...phrases.map((p) => `"${p}"[Title/Abstract]`),
      ...words
        .filter((w) => !phrases.some((p) => p.split(/\s+/).includes(w)))
        .map((w) => `${w}[Title/Abstract]`)
    ];
    pubmedQuery = parts.slice(0, 5).join(' AND ') || searchQuery;
  }

  const epmcQuery =
    phrases.length > 0
      ? `(TITLE:"${phrases[0]}" OR ABSTRACT:"${phrases[0]}")${words.length ? ` AND (${words.join(' OR ')})` : ''}`
      : searchQuery;

  return { pubmedQuery, epmcQuery, tavilyQuery: searchQuery };
};

const buildFallbackQueries = (keywords, searchQuery) => {
  const fallbacks = [];
  const phrase = keywords.find((k) => k.includes(' '));
  if (phrase) fallbacks.push(phrase);

  const topicWord = keywords.find((k) => WHO_TOPIC_PRIORITY.includes(k.split(/\s+/)[0]));
  if (topicWord) fallbacks.push(topicWord.split(/\s+/)[0]);

  const singleWords = keywords.filter((k) => !k.includes(' ') && k.length >= 4 && !WHO_GENERIC_TERMS.has(k));
  if (singleWords.length >= 2) {
    fallbacks.push(singleWords.slice(0, 3).join(' OR '));
  }
  if (searchQuery) fallbacks.push(searchQuery);

  return [...new Set(fallbacks.map((f) => f.trim()).filter(Boolean))].slice(0, 3);
};

const buildBroadPubMedQuery = (keywords) => {
  const terms = keywords
    .flatMap((k) => k.split(/\s+/))
    .filter((w) => w.length >= 4 && !WHO_GENERIC_TERMS.has(w))
    .slice(0, 4);
  if (!terms.length) return '';
  return `(${terms.map((t) => `${t}[Title/Abstract]`).join(' OR ')})`;
};

const JUNK_URL_PATTERNS = [
  /guide-for-authors/i,
  /\/publish\//i,
  /instructions-for-authors/i,
  /submit-your-paper/i
];

const NEGATIVE_TITLE_RULES = [
  { need: ['open', 'surgery'], reject: /\bopen bite\b/i },
  { need: ['kidney', 'ureteroscopy'], reject: /\btunicate\b/i },
  { need: ['surgery'], reject: /^(editorial comment|revealing secrets)\.?$/i }
];

const scoreSourceRelevance = (source, searchMeta) => {
  const { keywords = [], searchQuery = '' } = searchMeta;
  const haystack = `${source.title || ''} ${source.snippet || ''} ${source.url || ''}`.toLowerCase();
  let score = 0;

  for (const kw of keywords) {
    if (kw.includes(' ')) {
      if (haystack.includes(kw.toLowerCase())) score += 4;
      continue;
    }
    if (haystack.includes(kw.toLowerCase())) score += 2;
  }

  if (searchQuery && haystack.includes(searchQuery.toLowerCase())) score += 3;

  if (source.provider === 'who') score += 2;
  if (source.provider === 'pubmed' || source.provider === 'europe_pmc') score += 1.5;
  if (source.provider === 'tavily') score += 1;

  if (JUNK_URL_PATTERNS.some((re) => re.test(source.url || ''))) score -= 6;

  if (TRUSTED_MEDICAL_DOMAINS.some((d) => (source.url || '').toLowerCase().includes(d))) score += 2.5;

  for (const rule of NEGATIVE_TITLE_RULES) {
    const needed = rule.need.every((w) =>
      keywords.some((k) => k.toLowerCase().includes(w)) || searchQuery.toLowerCase().includes(w)
    );
    if (needed && rule.reject.test(source.title || '')) score -= 8;
  }

  if ((source.title || '').trim().length < 12) score -= 2;

  return score;
};

const rankAndFilterSources = (sources, searchMeta, { maxResults = 8, minScore = 2 } = {}) => {
  if (!sources.length) return [];

  const scored = sources.map((s) => ({
    ...s,
    relevanceScore: scoreSourceRelevance(s, searchMeta)
  }));

  scored.sort((a, b) => b.relevanceScore - a.relevanceScore);

  let kept = scored.filter((s) => s.relevanceScore >= minScore);
  if (!kept.length) kept = scored.slice(0, Math.min(3, scored.length));
  else if (kept.length < 2 && scored.length >= 2) {
    kept = scored.slice(0, Math.min(3, scored.length));
  }

  return kept.slice(0, maxResults);
};

const assessSourceQuality = (scoredSources) => {
  if (!scoredSources.length) return 'none';
  const top = scoredSources[0]?.relevanceScore ?? 0;
  const avg = scoredSources.reduce((sum, s) => sum + s.relevanceScore, 0) / scoredSources.length;
  if (top >= 8 && avg >= 5.5) return 'high';
  if (top >= 4 && avg >= 3) return 'medium';
  return 'low';
};

const enrichPubMedAbstracts = async (sources) => {
  const apiKey = getNcbiKey();
  const email = (process.env.NCBI_EMAIL || process.env.EMAIL_USER || 'contact@doclink.life').trim();
  const targets = sources.filter((s) => s.provider === 'pubmed' && s.pmid).slice(0, 2);
  if (!targets.length) return sources;

  try {
    const params = new URLSearchParams({
      db: 'pubmed',
      id: targets.map((s) => s.pmid).join(','),
      rettype: 'abstract',
      retmode: 'text',
      tool: 'doclink',
      email
    });
    if (apiKey) params.set('api_key', apiKey);

    const res = await learningFetch(`https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?${params}`);
    if (!res.ok) return sources;

    const text = await res.text();
    const chunks = text.split(/\n\s*\n/).filter((c) => c.trim().length > 40);
    return sources.map((s) => {
      if (s.provider !== 'pubmed' || !s.pmid) return s;
      const idx = targets.findIndex((t) => t.pmid === s.pmid);
      if (idx === -1 || !chunks[idx]) return s;
      const abstract = chunks[idx].replace(/\s+/g, ' ').trim().slice(0, 500);
      return abstract ? { ...s, snippet: abstract } : s;
    });
  } catch {
    return sources;
  }
};

const fetchLearningBatch = async (searchMeta, { fetchLimit = 5, label = 'primary' } = {}) => {
  const { searchQuery, whoTerm, keywords } = searchMeta;
  const { pubmedQuery, epmcQuery, tavilyQuery } = buildStructuredSearchQueries(keywords, searchQuery);
  const trimmedQuery = searchMeta.originalQuery;

  const [tavily, pubmed, europePmc, who] = await Promise.all([
    searchTavily(tavilyQuery || trimmedQuery, { maxResults: fetchLimit }).then((r) => {
      logProviderResult('tavily', tavilyQuery || trimmedQuery, r, { originalQuery: trimmedQuery, batch: label });
      return r;
    }),
    searchPubMed(pubmedQuery, { maxResults: fetchLimit }).then((r) => {
      logProviderResult('pubmed', pubmedQuery, r, { ncbiKey: Boolean(getNcbiKey()), originalQuery: trimmedQuery, batch: label });
      return r;
    }),
    searchEuropePmc(epmcQuery, { maxResults: fetchLimit }).then((r) => {
      logProviderResult('europe_pmc', epmcQuery, r, { originalQuery: trimmedQuery, batch: label });
      return r;
    }),
    searchWhoWithFallback(trimmedQuery, { maxResults: 3, whoTerm, keywords })
  ]);

  return { tavily, pubmed, europePmc, who, pubmedQuery, epmcQuery, tavilyQuery };
};

const searchWhoWithFallback = async (query, { maxResults = 4, whoTerm, keywords = [] } = {}) => {
  const candidates = [
    whoTerm,
    ...keywords
      .map((k) => k.split(/\s+/)[0])
      .filter((k) => WHO_TOPIC_PRIORITY.includes(k)),
    ...keywords
      .map((k) => k.split(/\s+/)[0])
      .filter((k) => k.length >= 4 && !WHO_GENERIC_TERMS.has(k))
  ].filter(Boolean);

  const tried = new Set();
  for (const term of candidates) {
    const key = term.toLowerCase();
    if (tried.has(key)) continue;
    tried.add(key);
    const result = await searchWhoHealthTopics(query, { maxResults, whoTerm: term, quietLog: tried.size > 1 });
    if (result.results?.length) return result;
  }

  return { ok: true, results: [] };
};

/** @deprecated use extractMedicalSearchQuery().whoTerm */
const simplifyWhoQueryTerm = (query) => extractMedicalSearchQuery(query).whoTerm;

const learningFetch = (url, options = {}) =>
  fetch(url, {
    ...options,
    headers: {
      'User-Agent': 'DocLink/1.0 (doctor-learning; contact@doclink.life)',
      Accept: 'application/json',
      ...(options.headers || {})
    }
  });

export const isLearningAiDebugEnabled = shouldLogLearning;

/** Shared logger for Doctor Learning AI (controller + sources). */
export const logLearningDebug = logLearning;

export const getLearningSourceStatus = () => ({
  tavily: Boolean(getTavilyKey()),
  ncbi: Boolean(getNcbiKey()),
  pubmed: true,
  europePmc: true,
  who: true,
  openai: Boolean(process.env.OPENAI_API_KEY?.trim())
});

/** Search the live web via Tavily for medical learning sources */
export const searchTavily = async (query, { maxResults = 5 } = {}) => {
  const apiKey = getTavilyKey();
  if (!apiKey) return { ok: false, results: [], error: 'TAVILY_API_KEY not configured' };

  try {
    const res = await fetch('https://api.tavily.com/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        api_key: apiKey,
        query: `${query} medical clinical guideline review`,
        search_depth: 'basic',
        include_answer: false,
        max_results: maxResults,
        topic: 'general'
      })
    });

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      return { ok: false, results: [], error: `Tavily HTTP ${res.status}: ${text.slice(0, 120)}` };
    }

    const data = await res.json();
    const results = (data.results || []).map((r) => ({
      title: r.title || 'Source',
      url: r.url || '',
      snippet: (r.content || r.snippet || '').slice(0, 400),
      provider: 'tavily'
    })).filter((r) => r.url);

    return { ok: true, results };
  } catch (error) {
    return { ok: false, results: [], error: error.message || 'Tavily search failed' };
  }
};

/** Search PubMed via NCBI E-utilities */
export const searchPubMed = async (query, { maxResults = 5 } = {}) => {
  const apiKey = getNcbiKey();
  const tool = 'doclink';
  const email = (process.env.NCBI_EMAIL || process.env.EMAIL_USER || 'contact@doclink.life').trim();

  try {
    const searchParams = new URLSearchParams({
      db: 'pubmed',
      term: query,
      retmax: String(maxResults),
      retmode: 'json',
      sort: 'relevance',
      tool,
      email
    });
    if (apiKey) searchParams.set('api_key', apiKey);

    const searchRes = await learningFetch(`https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?${searchParams}`);
    if (!searchRes.ok) {
      return { ok: false, results: [], error: `PubMed search HTTP ${searchRes.status}` };
    }

    const searchData = await searchRes.json();
    const ids = searchData?.esearchresult?.idlist || [];
    if (!ids.length) return { ok: true, results: [] };

    const summaryParams = new URLSearchParams({
      db: 'pubmed',
      id: ids.join(','),
      retmode: 'json',
      tool,
      email
    });
    if (apiKey) summaryParams.set('api_key', apiKey);

    const summaryRes = await learningFetch(`https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?${summaryParams}`);
    if (!summaryRes.ok) {
      return { ok: false, results: [], error: `PubMed summary HTTP ${summaryRes.status}` };
    }

    const summaryData = await summaryRes.json();
    const resultMap = summaryData?.result || {};
    const results = ids.map((id) => {
      const item = resultMap[id];
      if (!item) return null;
      return {
        title: item.title || `PubMed ${id}`,
        url: `https://pubmed.ncbi.nlm.nih.gov/${id}/`,
        snippet: [item.source, item.pubdate, item.authors?.[0]?.name].filter(Boolean).join(' · ').slice(0, 400),
        provider: 'pubmed',
        pmid: id
      };
    }).filter(Boolean);

    return { ok: true, results };
  } catch (error) {
    return { ok: false, results: [], error: error.message || 'PubMed search failed' };
  }
};

/**
 * Search Europe PMC — free, no API key (40M+ papers, open-access full text).
 * https://europepmc.org/developers
 */
export const searchEuropePmc = async (query, { maxResults = 5 } = {}) => {
  try {
    const params = new URLSearchParams({
      query: String(query).trim(),
      format: 'json',
      resultType: 'core',
      pageSize: String(Math.min(Math.max(maxResults, 1), 25)),
      sort: 'RELEVANCE'
    });

    const res = await learningFetch(`${EUROPE_PMC_SEARCH}?${params}`);
    if (!res.ok) {
      return { ok: false, results: [], error: `Europe PMC HTTP ${res.status}` };
    }

    const data = await res.json();
    const items = data?.resultList?.result || [];
    const results = items.map((item) => {
      const pmid = item.pmid || item.id;
      const pmcid = item.pmcid;
      let url = '';
      if (pmcid) url = `https://europepmc.org/article/PMC/${pmcid.replace(/^PMC/i, '')}`;
      else if (pmid) url = `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`;
      else if (item.doi) url = `https://doi.org/${item.doi}`;

      const journal = item.journalInfo?.journal?.title || item.journalTitle || '';
      const snippetParts = [
        journal,
        item.pubYear,
        item.authorString?.split(',')[0],
        item.isOpenAccess === 'Y' ? 'Open access' : null,
        (item.abstractText || '').slice(0, 280)
      ].filter(Boolean);

      return {
        title: item.title || 'Europe PMC article',
        url,
        snippet: snippetParts.join(' · ').slice(0, 400),
        provider: 'europe_pmc',
        pmid: pmid || undefined,
        pmcid: pmcid || undefined
      };
    }).filter((r) => r.url);

    return { ok: true, results };
  } catch (error) {
    return { ok: false, results: [], error: error.message || 'Europe PMC search failed' };
  }
};

/**
 * Search WHO official health topics — free OData API, no key required.
 * https://www.who.int/api/whoreference/healthtopics
 */
export const searchWhoHealthTopics = async (query, { maxResults = 4, whoTerm: whoTermOverride, quietLog = false } = {}) => {
  const term = escapeOData(whoTermOverride || extractMedicalSearchQuery(query).whoTerm);
  if (!term) {
    if (!quietLog) logProviderResult('who', query, { ok: true, results: [] }, { whoTerm: '', skipped: 'empty term' });
    return { ok: true, results: [] };
  }

  try {
    const params = new URLSearchParams({
      $filter: `contains(Title,'${term}')`,
      $top: String(Math.min(Math.max(maxResults, 1), 10)),
      $format: 'json',
      $select: 'Title,Summary,Tab1Summary,ItemDefaultUrl,MetaDescription'
    });

    const res = await learningFetch(`${WHO_HEALTH_TOPICS}?${params}`);
    if (!res.ok) {
      return { ok: false, results: [], error: `WHO Health Topics HTTP ${res.status}` };
    }

    const data = await res.json();
    const termLower = term.toLowerCase();
    const items = (data?.value || []).filter((item) =>
      String(item.Title || '').toLowerCase().includes(termLower)
      || String(item.Tab1Summary || '').toLowerCase().includes(termLower)
      || String(item.MetaDescription || '').toLowerCase().includes(termLower)
    );
    const results = items.map((item) => {
      const path = item.ItemDefaultUrl || '';
      const url = path.startsWith('http')
        ? path
        : `${WHO_BASE}${path.startsWith('/') ? path : `/${path}`}`;

      const snippet = (item.Tab1Summary || item.Summary || item.MetaDescription || '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 400);

      return {
        title: `${item.Title || 'WHO health topic'} (WHO)`,
        url,
        snippet: snippet || 'Official WHO health topic page.',
        provider: 'who'
      };
    }).filter((r) => r.url);

    const output = { ok: true, results };
    if (!quietLog) logProviderResult('who', query, output, { whoTerm: term });
    return output;
  } catch (error) {
    const output = { ok: false, results: [], error: error.message || 'WHO search failed' };
    if (!quietLog) logProviderResult('who', query, output, { whoTerm: term });
    return output;
  }
};

const dedupeSources = (lists) => {
  const seen = new Set();
  const merged = [];

  for (const list of lists) {
    for (const item of list || []) {
      const key = item.pmid
        ? `pmid:${item.pmid}`
        : item.pmcid
          ? `pmcid:${String(item.pmcid).toUpperCase()}`
          : item.url?.toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      merged.push(item);
    }
  }

  return merged;
};

/** Combined learning sources for a doctor question */
export const gatherLearningSources = async (query) => {
  const trimmedQuery = String(query || '').trim();
  const searchMeta = extractMedicalSearchQuery(trimmedQuery);
  const { searchQuery, whoTerm, keywords } = searchMeta;
  const startedAt = Date.now();
  const status = getLearningSourceStatus();

  logLearning('1/4 START data gathering', {
    originalQuery: trimmedQuery,
    searchQuery,
    whoTerm,
    keywords,
    integrations: status
  });

  const fetchLimit = 5;
  let batch = await fetchLearningBatch(searchMeta, { fetchLimit, label: 'primary' });

  let merged = dedupeSources([
    batch.who.results,
    batch.pubmed.results,
    batch.europePmc.results,
    batch.tavily.results
  ]);

  let scoredSources = rankAndFilterSources(merged, searchMeta, { maxResults: 8, minScore: 2 });

  if (scoredSources.length < 3) {
    const fallbacks = buildFallbackQueries(keywords, searchQuery);
    logLearning('1b/4 FALLBACK search (weak primary results)', { fallbacks, currentCount: scoredSources.length });

    for (const fb of fallbacks) {
      const broadPubmed = buildBroadPubMedQuery(keywords) || `${fb}[Title/Abstract]`;
      const [tExtra, pExtra, eExtra] = await Promise.all([
        searchTavily(fb, { maxResults: 4 }),
        searchPubMed(broadPubmed, { maxResults: 4 }),
        searchEuropePmc(fb, { maxResults: 4 })
      ]);

      merged = dedupeSources([merged, tExtra.results, pExtra.results, eExtra.results]);
      scoredSources = rankAndFilterSources(merged, searchMeta, { maxResults: 8, minScore: 2 });
      if (scoredSources.length >= 3) break;
    }
  }

  logLearning('2/4 RAW counts (before dedupe)', {
    who: batch.who.results?.length ?? 0,
    pubmed: batch.pubmed.results?.length ?? 0,
    europe_pmc: batch.europePmc.results?.length ?? 0,
    tavily: batch.tavily.results?.length ?? 0,
    mergedTotal: merged.length
  });

  const sourceQuality = assessSourceQuality(scoredSources);
  let finalSources = scoredSources.map(({ relevanceScore, ...rest }) => rest);
  finalSources = await enrichPubMedAbstracts(finalSources);

  const warnings = [];
  if (!batch.tavily.ok && batch.tavily.error) warnings.push(batch.tavily.error);
  if (!batch.pubmed.ok && batch.pubmed.error) warnings.push(batch.pubmed.error);
  if (!batch.europePmc.ok && batch.europePmc.error) warnings.push(batch.europePmc.error);
  if (!batch.who.ok && batch.who.error) warnings.push(batch.who.error);
  if (merged.length && scoredSources.length < merged.length) {
    warnings.push(`Filtered ${merged.length - scoredSources.length} low-relevance source(s)`);
  }
  if (sourceQuality === 'low' && scoredSources.length > 0) {
    warnings.push('Research match quality is low — verify sources carefully before clinical use');
  }
  if (!scoredSources.length) {
    warnings.push('No live research sources found — answer will use general medical knowledge only');
  }

  logLearning('3/4 FINAL sources (after dedupe + relevance rank)', {
    total: finalSources.length,
    sourceQuality,
    filteredOut: Math.max(0, merged.length - scoredSources.length),
    byProvider: finalSources.reduce((acc, s) => {
      acc[s.provider] = (acc[s.provider] || 0) + 1;
      return acc;
    }, {}),
    sources: scoredSources.map((s, i) => ({
      ...summarizeSourceResults([s])[0],
      n: i + 1,
      relevanceScore: s.relevanceScore
    }))
  });

  if (warnings.length) {
    logLearning('WARN source errors', warnings);
  }

  logLearning('4/4 DONE data gathering', {
    ms: Date.now() - startedAt,
    finalSourceCount: finalSources.length,
    sourceQuality
  });

  return {
    sources: finalSources,
    status,
    warnings,
    sourceQuality,
    searchMeta: {
      originalQuery: trimmedQuery,
      searchQuery,
      pubmedQuery: batch.pubmedQuery,
      epmcQuery: batch.epmcQuery,
      whoTerm,
      keywords
    }
  };
};
