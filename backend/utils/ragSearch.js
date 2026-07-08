const BOOKING_QUERY = /book|booking|appointment|slot|schedule|reserve|وقت|بک|اپائنٹ/i;

const dedupeSnippets = (snippets) => {
    const seen = new Set();
    return snippets.filter((item) => {
        const key = typeof item === 'object' ? JSON.stringify(item) : String(item);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
    });
};

/**
 * Optimized RAG (Retrieval-Augmented Generation) Search
 * Scans platform sections, FAQs, and custom datasets for relevant entries.
 */
export const searchKnowledge = (query, platformKnowledge) => {
    const relevantSnippets = [];
    const normalizedQuery = (query || '').toLowerCase().trim();
    const keywords = normalizedQuery.split(/\s+/).filter((w) => w.length > 2);

    if (!normalizedQuery || !platformKnowledge) return [];

    // Always surface booking guide when user asks about booking
    if (BOOKING_QUERY.test(normalizedQuery)) {
        const bookingSection = platformKnowledge.sections?.find((s) => s.id === 'booking');
        if (bookingSection) relevantSnippets.push(bookingSection);

        const bookingFaqs = (platformKnowledge.faqs || []).filter((faq) =>
            BOOKING_QUERY.test(`${faq.question || ''} ${faq.answer || ''}`)
        );
        relevantSnippets.push(...bookingFaqs);
    }

    const matchesKeywords = (text) => keywords.length > 0 && keywords.some((k) => text.includes(k));

    // Search built-in platform sections (booking, payments, etc.)
    (platformKnowledge.sections || []).forEach((section) => {
        const text = JSON.stringify(section).toLowerCase();
        const sectionKeywords = (section.keywords || []).map((k) => k.toLowerCase());
        if (matchesKeywords(text) || sectionKeywords.some((k) => normalizedQuery.includes(k))) {
            relevantSnippets.push(section);
        }
    });

    // Search FAQs
    (platformKnowledge.faqs || []).forEach((faq) => {
        const text = JSON.stringify(faq).toLowerCase();
        if (matchesKeywords(text)) relevantSnippets.push(faq);
    });

    // Search external JSON datasets in backend/data/ai/
    try {
        Object.values(platformKnowledge.customData || {}).forEach((data) => {
            if (Array.isArray(data)) {
                const matches = data.filter((item) => {
                    const text = JSON.stringify(item).toLowerCase();
                    return matchesKeywords(text);
                }).slice(0, 8);
                relevantSnippets.push(...matches);
            } else if (typeof data === 'object' && data !== null) {
                const text = JSON.stringify(data).toLowerCase();
                if (matchesKeywords(text)) relevantSnippets.push(data);
            }
        });
    } catch (error) {
        console.error('RAG Search Error:', error);
    }

    return dedupeSnippets(relevantSnippets).slice(0, 15);
};
