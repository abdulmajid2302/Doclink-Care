"""
DocLink Retrieval-Augmented Generation (RAG) & Safety Gate (Phases 8 & 9)
Demonstrates deterministic emergency red-flag checking + source-grounded retrieval.
"""
import re
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

EMERGENCY_PATTERNS = [
    r"\bchest pain\b",
    r"\bshortness of breath\b",
    r"\bdifficulty breathing\b",
    r"\bstroke\b",
    r"\bunconscious\b",
    r"\bsevere bleeding\b",
    r"\bsuicide\b",
]

KNOWLEDGE_BASE = [
    {
        "source": "NIH Pakistan Dengue Guidelines",
        "text": "Suspected dengue fever requires hydration (ORS) and paracetamol for fever. Aspirin and NSAIDs such as ibuprofen are strictly contraindicated due to bleeding risk. Escalate immediately if warning signs appear (severe abdominal pain, persistent vomiting, mucosal bleeding).",
    },
    {
        "source": "MedlinePlus - Hypertension",
        "text": "High blood pressure often has no symptoms. Regular monitoring, reduced sodium intake, and physician follow-up are essential. Seek emergency care if accompanied by chest pain or shortness of breath.",
    },
    {
        "source": "WHO - Primary Care Triage Guidance",
        "text": "Digital symptom tools provide decision-support only and do not replace clinical evaluation by a licensed physician.",
    },
]


def check_emergency_red_flags(query: str) -> bool:
    q = query.lower()
    return any(re.search(pat, q) for pat in EMERGENCY_PATTERNS)


def retrieve_context(query: str, top_k: int = 2) -> list[dict]:
    docs = [item["text"] for item in KNOWLEDGE_BASE]
    vec = TfidfVectorizer(stop_words="english")
    matrix = vec.fit_transform(docs + [query])
    sims = cosine_similarity(matrix[-1], matrix[:-1]).flatten()
    top_indices = sims.argsort()[::-1][:top_k]
    return [
        {"source": KNOWLEDGE_BASE[i]["source"], "score": float(sims[i]), "text": KNOWLEDGE_BASE[i]["text"]}
        for i in top_indices
        if sims[i] > 0.0
    ]


if __name__ == "__main__":
    sample_query = "high fever and body aches, should I take ibuprofen?"
    if check_emergency_red_flags(sample_query):
        print("EMERGENCY RED FLAG DETECTED: Advise immediate 1122 / hospital care.")
    else:
        results = retrieve_context(sample_query)
        print("Retrieved Grounded Medical Context:")
        for r in results:
            print(f"- [{r['source']}] (score={r['score']:.3f}): {r['text']}")
