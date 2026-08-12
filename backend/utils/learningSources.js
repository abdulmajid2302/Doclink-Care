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
  'what', 'when', 'where', 'please', 'like', 'this', 'that', 'would', 'could',
  'should', 'into', 'through', 'been', 'being', 'have', 'has', 'had', 'does',
  'the', 'and', 'for', 'with', 'from', 'your', 'mine', 'they', 'them', 'then',
  'than', 'very', 'just', 'also', 'only', 'some', 'such', 'more', 'most',
  'can', 'may', 'might', 'need', 'help', 'give', 'show', 'describe', 'understand',
  'type', 'make', 'made', 'i', 'a', 'an', 'to', 'of', 'in', 'on', 'at', 'is', 'it', 'be', 'are', 'was',
  'me', 'my', 'we', 'you', 'do', 'did', 'get', 'got', 'going', 'work', 'works'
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
  if (word === 'surger') return 'surgery';
  if (word === 'renal') return 'kidney';
  return word;
};

/**
 * Turn conversational doctor questions into search keywords.
 * e.g. "i want to know about kidney URS surgery" → { searchQuery: "kidney ureteroscopy surgery", whoTerm: "kidney" }
 */
export const extractMedicalSearchQuery = (query) => {
  const original = String(query || '').trim();
  const words = original
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/gi, ' ')
    .split(/\s+/)
    .filter(Boolean);

  const expanded = [];
  for (const w of words) {
    if (QUERY_STOP_WORDS.has(w)) continue;
    if (MEDICAL_ABBREVS[w]) {
      expanded.push(...MEDICAL_ABBREVS[w].split(/\s+/));
      continue;
    }
    if (w.length < 3) continue;
    expanded.push(normalizeToken(w));
  }

  const keywords = [...new Set(expanded)];
  const searchQuery = keywords.slice(0, 6).join(' ') || original;

  const whoTerm =
    keywords.find((k) => WHO_TOPIC_PRIORITY.includes(k))
    || keywords.find((k) => k.length >= 4 && !['surgery', 'procedure', 'treatment', 'management', 'clinical'].includes(k))
    || keywords.find((k) => k.length >= 4)
    || keywords[0]
    || '';

  return { original, searchQuery, whoTerm, keywords };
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
export const searchWhoHealthTopics = async (query, { maxResults = 4, whoTerm: whoTermOverride } = {}) => {
  const term = escapeOData(whoTermOverride || extractMedicalSearchQuery(query).whoTerm);
  if (!term) {
    logProviderResult('who', query, { ok: true, results: [] }, { whoTerm: '', skipped: 'empty term' });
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
    logProviderResult('who', query, output, { whoTerm: term });
    return output;
  } catch (error) {
    const output = { ok: false, results: [], error: error.message || 'WHO search failed' };
    logProviderResult('who', query, output, { whoTerm: term });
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
  const { searchQuery, whoTerm, keywords } = extractMedicalSearchQuery(trimmedQuery);
  const startedAt = Date.now();
  const status = getLearningSourceStatus();

  logLearning('1/4 START data gathering', {
    originalQuery: trimmedQuery,
    searchQuery,
    whoTerm,
    keywords,
    integrations: status
  });

  const [tavily, pubmed, europePmc, who] = await Promise.all([
    searchTavily(trimmedQuery, { maxResults: 3 }).then((r) => {
      logProviderResult('tavily', trimmedQuery, r);
      return r;
    }),
    searchPubMed(searchQuery, { maxResults: 3 }).then((r) => {
      logProviderResult('pubmed', searchQuery, r, { ncbiKey: Boolean(getNcbiKey()), originalQuery: trimmedQuery });
      return r;
    }),
    searchEuropePmc(searchQuery, { maxResults: 3 }).then((r) => {
      logProviderResult('europe_pmc', searchQuery, r, { originalQuery: trimmedQuery });
      return r;
    }),
    searchWhoHealthTopics(trimmedQuery, { maxResults: 3, whoTerm })
  ]);

  logLearning('2/4 RAW counts (before dedupe)', {
    who: who.results?.length ?? 0,
    pubmed: pubmed.results?.length ?? 0,
    europe_pmc: europePmc.results?.length ?? 0,
    tavily: tavily.results?.length ?? 0
  });

  const sources = dedupeSources([
    who.results,
    pubmed.results,
    europePmc.results,
    tavily.results
  ]).slice(0, 10);

  const warnings = [];
  if (!tavily.ok && tavily.error) warnings.push(tavily.error);
  if (!pubmed.ok && pubmed.error) warnings.push(pubmed.error);
  if (!europePmc.ok && europePmc.error) warnings.push(europePmc.error);
  if (!who.ok && who.error) warnings.push(who.error);

  logLearning('3/4 FINAL sources (after dedupe)', {
    total: sources.length,
    byProvider: sources.reduce((acc, s) => {
      acc[s.provider] = (acc[s.provider] || 0) + 1;
      return acc;
    }, {}),
    sources: summarizeSourceResults(sources)
  });

  if (warnings.length) {
    logLearning('WARN source errors', warnings);
  }

  logLearning('4/4 DONE data gathering', {
    ms: Date.now() - startedAt,
    finalSourceCount: sources.length
  });

  return {
    sources,
    status,
    warnings,
    searchMeta: {
      originalQuery: trimmedQuery,
      searchQuery,
      whoTerm,
      keywords
    }
  };
};
