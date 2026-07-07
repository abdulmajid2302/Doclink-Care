/** Partial specialty / alias matching for the patient doctor search bar */

const SPECIALTY_ALIASES = {
    cardio: ['cardio', 'cardiology', 'cardiologist', 'cardiac', 'heart'],
    dermat: ['dermat', 'dermatology', 'dermatologist', 'skin', 'hair'],
    skin: ['dermat', 'dermatology', 'dermatologist', 'skin', 'hair'],
    neuro: ['neuro', 'neurology', 'neurologist', 'brain', 'nerve'],
    pediat: ['pediat', 'pediatrics', 'pediatrician', 'child', 'children', 'baby'],
    dent: ['dent', 'dentist', 'dental', 'tooth', 'teeth'],
    ortho: ['ortho', 'orthopedic', 'orthopedics', 'orthopaedic', 'bone', 'joint'],
    psych: ['psych', 'psychiatry', 'psychiatrist', 'mental'],
    gynec: ['gynec', 'gynecologist', 'gynaec', 'gynaecologist', 'women', 'obgyn'],
    ent: ['ent', 'ear', 'nose', 'throat', 'otolaryngology'],
    eye: ['eye', 'ophthal', 'ophthalmologist', 'ophthalmology', 'vision'],
    urolog: ['urolog', 'urology', 'urologist', 'kidney', 'bladder'],
    gastro: ['gastro', 'gastroenterology', 'stomach', 'digest'],
    general: ['general physician', 'general medicine', 'physician', 'gp'],
    surgeon: ['surgeon', 'surgery', 'surgical'],
    endocr: ['endocr', 'endocrinology', 'diabetes', 'hormone', 'thyroid'],
    oncol: ['oncol', 'oncology', 'cancer'],
    nephro: ['nephro', 'nephrology', 'kidney'],
    radio: ['radio', 'radiology', 'xray', 'x-ray'],
};

export const normalizeSearchText = (str) =>
    (str || '')
        .toLowerCase()
        .replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, '')
        .replace(/\s+/g, ' ')
        .trim();

export const expandSearchTerms = (query) => {
    const normalized = normalizeSearchText(query);
    if (!normalized) return [];

    const terms = new Set(normalized.split(/\s+/).filter(Boolean));
    terms.add(normalized);

    for (const aliases of Object.values(SPECIALTY_ALIASES)) {
        const hit = aliases.some(
            (alias) => normalized.includes(alias) || alias.includes(normalized)
        );
        if (hit) aliases.forEach((alias) => terms.add(alias));
    }

    return [...terms];
};

/** True when query partially matches a doctor's specialty / specialization */
export const matchesSpecialtyQuery = (specialty, query) => {
    const spec = normalizeSearchText(specialty);
    const q = normalizeSearchText(query);
    if (!spec || !q || q.length < 2) return false;

    if (spec.includes(q) || q.includes(spec)) return true;

    const specWords = spec.split(/[\s,&/()-]+/).filter(Boolean);
    const queryTerms = expandSearchTerms(q);

    return queryTerms.some((term) => {
        if (term.length < 2) return false;
        if (spec.includes(term)) return true;
        return specWords.some(
            (word) =>
                word.startsWith(term) ||
                term.startsWith(word) ||
                (term.length >= 3 && word.includes(term))
        );
    });
};

export const doctorMatchesSearch = (doctor, query) => {
    const q = normalizeSearchText(query);
    if (!q) return { match: true, score: 1 };

    const specialty = doctor.specialty || doctor.specialization || '';
    const name = normalizeSearchText(doctor.name);
    const city = normalizeSearchText(doctor.city);
    const clinic = normalizeSearchText(doctor.clinicName);
    const location = normalizeSearchText(doctor.location);
    const bio = normalizeSearchText(doctor.bio);

    if (matchesSpecialtyQuery(specialty, q)) {
        return { match: true, score: 90 };
    }

    const queryWords = q.split(/\s+/).filter(Boolean);
    const synonyms = ['dr', 'doctor', 'doc'];

    let relevanceScore = 0;
    const fields = [
        { val: name, weight: 10 },
        { val: normalizeSearchText(specialty), weight: 8 },
        { val: city, weight: 5 },
        { val: clinic, weight: 4 },
        { val: location, weight: 3 },
        { val: bio, weight: 2 },
    ];

    const matchesAll = queryWords.every((qWord) => {
        let found = synonyms.includes(qWord);

        fields.forEach(({ val, weight }) => {
            if (!val || found) return;
            if (val === qWord) {
                relevanceScore += weight * 50;
                found = true;
            } else if (val.startsWith(qWord)) {
                relevanceScore += weight * 20;
                found = true;
            } else if (val.includes(qWord)) {
                relevanceScore += weight * 5;
                found = true;
            }
        });

        if (!found && matchesSpecialtyQuery(specialty, qWord)) {
            relevanceScore += 40;
            found = true;
        }

        return found;
    });

    return { match: matchesAll, score: relevanceScore };
};

/** User query looks like a specialty search (for empty-state copy) */
export const isLikelySpecialtySearch = (query, knownSpecialties = []) => {
    const q = normalizeSearchText(query);
    if (q.length < 2) return false;

    if (knownSpecialties.some((spec) => matchesSpecialtyQuery(spec, q))) return true;

    return Object.entries(SPECIALTY_ALIASES).some(([key, aliases]) => {
        if (q.includes(key) || key.includes(q)) return true;
        return aliases.some((alias) => q.includes(alias) || alias.includes(q));
    });
};

export const getMatchingSpecialtyLabel = (query, knownSpecialties = []) => {
    const q = normalizeSearchText(query);
    if (!q) return query;

    const direct = knownSpecialties.find((spec) => matchesSpecialtyQuery(spec, q));
    if (direct) return direct;

    for (const [key, aliases] of Object.entries(SPECIALTY_ALIASES)) {
        if (aliases.some((alias) => q.includes(alias) || alias.includes(q))) {
            const canonical = knownSpecialties.find((spec) =>
                matchesSpecialtyQuery(spec, key)
            );
            if (canonical) return canonical;
            return key.charAt(0).toUpperCase() + key.slice(1);
        }
    }

    return query.trim();
};
