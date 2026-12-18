# DocLink AI Model Research, Development & Training Guide (Phases 2–10)

## Phase 2: Authoritative Medical Knowledge Sources
1. **MedlinePlus (`https://medlineplus.gov/`)**: Used for disease descriptions, common symptoms, risk factors, and patient-friendly guidance. Always preserve source URLs.
2. **World Health Organization (`https://www.who.int/`)**: Used for AI safety governance (human autonomy, transparency, non-diagnostic disclaimers) and emergency referral principles.
3. **NIH Pakistan**: Used for local disease protocols (e.g., Dengue fever management: paracetamol only, strict avoidance of Aspirin/NSAIDs).

## Phase 3 & 4: Dataset Collection, Licensing & Preparation
- **Where to obtain real datasets:** Publicly available symptom-to-disease / medical-text datasets on **Kaggle** or **Hugging Face** (always verify license, e.g., CC-BY / MIT, before commercial use).
- **Privacy & Governance:** Never use identifiable patient records without explicit consent and anonymization (remove names, phone numbers, CNIC, exact addresses).
- **Cleaning & Splitting:** Remove missing/duplicate rows, normalize text, and split into **70% Train / 15% Validation / 15% Test** using stratified sampling.

## Phase 5 & 6: Model Selection
- **Baseline (Fast & Interpretable):** TF-IDF + Logistic Regression / LinearSVC — ideal for mapping short symptom descriptions to ~18 medical specialties on CPU.
- **Advanced (Transformer):** Fine-tuned **BERT / BioBERT** when you have thousands of labeled clinical sentences and GPU access (Jo et al., 2024).
- **RAG + Safety Gate:** Deterministic red-flag regex gate (Sutaria et al., 2025) + RAG over MedlinePlus/WHO/NIH documents.

## Phase 7–10: Training, Evaluation & Deployment
Run the starter pipeline in `G:\DocLink\ai_training`:
```bash
pip install -r requirements.txt
python train_specialty_classifier.py
python rag_pipeline.py
```
- **Evaluation Metrics:** Accuracy, Precision, Recall, F1-score, Confusion Matrix, and **False Negative Rate** on emergency red flags.
- **Deployment:** Wrap the saved `.joblib` artifacts in a **FastAPI** endpoint (`uvicorn`) or call from the Node.js backend, with logging, versioning, and strict non-diagnostic disclaimers.
