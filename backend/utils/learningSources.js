/**
 * External learning sources for Doctor Learning AI.
 * Uses Tavily (web) + NCBI/PubMed when keys are present.
 */

const getTavilyKey = () =>
  (process.env.TAVILY_API_KEY || process.env.TAVILY_KEY || '').trim();

const getNcbiKey = () =>
  (process.env.NCBI_API_KEY || process.env.PUBMED_API_KEY || process.env.NCBI_KEY || '').trim();

export const getLearningSourceStatus = () => ({
  tavily: Boolean(getTavilyKey()),
  ncbi: Boolean(getNcbiKey()),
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

    const searchRes = await fetch(`https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?${searchParams}`);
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

    const summaryRes = await fetch(`https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?${summaryParams}`);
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

/** Combined learning sources for a doctor question */
export const gatherLearningSources = async (query) => {
  const [tavily, pubmed] = await Promise.all([
    searchTavily(query, { maxResults: 4 }),
    searchPubMed(query, { maxResults: 4 })
  ]);

  const sources = [...(pubmed.results || []), ...(tavily.results || [])];
  const warnings = [];
  if (!tavily.ok && tavily.error) warnings.push(tavily.error);
  if (!pubmed.ok && pubmed.error) warnings.push(pubmed.error);

  return {
    sources,
    status: getLearningSourceStatus(),
    warnings
  };
};
