/**
 * External learning sources for Doctor Learning AI.
 * PubMed (NCBI) · Europe PMC · WHO Health Topics · Tavily (web)
 */

const EUROPE_PMC_SEARCH = 'https://www.ebi.ac.uk/europepmc/webservices/rest/search';
const WHO_HEALTH_TOPICS = 'https://www.who.int/api/whoreference/healthtopics';
const WHO_BASE = 'https://www.who.int/health-topics';

const getTavilyKey = () =>
  (process.env.TAVILY_API_KEY || process.env.TAVILY_KEY || '').trim();

const getNcbiKey = () =>
  (process.env.NCBI_API_KEY || process.env.PUBMED_API_KEY || process.env.NCBI_KEY || '').trim();

const escapeOData = (value) => String(value || '').replace(/'/g, "''").slice(0, 120);

/** Use the main medical keyword for WHO topic title search (e.g. "diabetes type 2" → "diabetes"). */
const simplifyWhoQueryTerm = (query) => {
  const words = String(query || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/gi, ' ')
    .split(/\s+/)
    .filter(Boolean);
  const stop = new Set(['type', 'what', 'about', 'tell', 'explain', 'the', 'and', 'for', 'with', 'from', 'have', 'does']);
  const meaningful = words.filter((w) => w.length >= 4 && !stop.has(w));
  return meaningful[0] || words.find((w) => w.length >= 3) || words[0] || '';
};

const learningFetch = (url, options = {}) =>
  fetch(url, {
    ...options,
    headers: {
      'User-Agent': 'DocLink/1.0 (doctor-learning; contact@doclink.life)',
      Accept: 'application/json',
      ...(options.headers || {})
    }
  });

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
export const searchWhoHealthTopics = async (query, { maxResults = 4 } = {}) => {
  const term = escapeOData(simplifyWhoQueryTerm(query));
  if (!term) return { ok: true, results: [] };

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

    return { ok: true, results };
  } catch (error) {
    return { ok: false, results: [], error: error.message || 'WHO search failed' };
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
  const [tavily, pubmed, europePmc, who] = await Promise.all([
    searchTavily(query, { maxResults: 3 }),
    searchPubMed(query, { maxResults: 3 }),
    searchEuropePmc(query, { maxResults: 3 }),
    searchWhoHealthTopics(query, { maxResults: 3 })
  ]);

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

  return {
    sources,
    status: getLearningSourceStatus(),
    warnings
  };
};
