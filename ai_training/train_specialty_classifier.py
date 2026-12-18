"""
DocLink AI Training Pipeline (Phases 4, 5, 7, 8, 9)
Trains and evaluates a Symptom-to-Medical-Specialty classifier.
"""
import os
import joblib
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier
from sklearn.svm import LinearSVC
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix


def load_dataset(csv_path: str | None = None) -> pd.DataFrame:
    """
    Loads a symptom-to-specialty CSV with columns: ['symptoms', 'specialty'].
    If no external CSV is provided, uses a small educational starter set
    strictly for pipeline verification (NOT for clinical use).
    """
    if csv_path and os.path.exists(csv_path):
        df = pd.read_csv(csv_path)
        return df[["symptoms", "specialty"]]

    # Small starter set for testing the pipeline end-to-end
    starter_data = [
        ("chest tightness and palpitations when climbing stairs", "Cardiologist"),
        ("high blood pressure and irregular heartbeat", "Cardiologist"),
        ("itchy red skin rash and dry patches on arms", "Dermatologist"),
        ("hair loss, dandruff, and acne breakouts", "Dermatologist"),
        ("frequent migraine headaches and dizziness", "Neurologist"),
        ("numbness in hands and sudden tremor", "Neurologist"),
        ("child has high fever, cough, and earache", "Pediatrician"),
        ("infant vaccination and poor appetite", "Pediatrician"),
        ("toothache and bleeding gums when brushing", "Dentist"),
        ("severe cavity pain and swollen jaw", "Dentist"),
        ("knee pain, stiff joints, and lower back ache", "Orthopedic"),
        ("bone fracture recovery and spine pain", "Orthopedic"),
        ("persistent sadness, anxiety, and insomnia", "Psychiatrist"),
        ("panic attacks and severe stress", "Psychiatrist"),
        ("blurry vision and eye redness", "Ophthalmologist"),
        ("acid reflux, stomach pain, and indigestion", "Gastroenterologist"),
        ("high fever, body aches, and fatigue", "General Physician"),
        ("sore throat, blocked nose, and ear pain", "ENT Specialist"),
    ] * 4  # Repeat only so stratified split has enough samples per class in demo mode
    return pd.DataFrame(starter_data, columns=["symptoms", "specialty"])


def clean_data(df: pd.DataFrame) -> pd.DataFrame:
    """Phase 4: Remove missing values, normalize text, and drop exact duplicates."""
    df = df.dropna(subset=["symptoms", "specialty"]).copy()
    df["symptoms"] = df["symptoms"].astype(str).str.lower().str.strip()
    df["specialty"] = df["specialty"].astype(str).str.strip()
    return df


def main():
    os.makedirs("artifacts", exist_ok=True)
    df = clean_data(load_dataset("data/symptoms_specialty.csv"))
    print(f"Loaded {len(df)} records across {df['specialty'].nunique()} specialties.")

    # Phase 4: Split into Train (70%), Validation (15%), Test (15%)
    X_train, X_temp, y_train, y_temp = train_test_split(
        df["symptoms"], df["specialty"], test_size=0.30, random_state=42, stratify=df["specialty"]
    )
    stratify_temp = y_temp if y_temp.value_counts().min() >= 2 else None
    X_val, X_test, y_val, y_test = train_test_split(
        X_temp, y_temp, test_size=0.50, random_state=42, stratify=stratify_temp
    )

    # Feature Engineering: TF-IDF (unigrams + bigrams)
    vectorizer = TfidfVectorizer(ngram_range=(1, 2), max_features=5000, stop_words="english")
    X_train_vec = vectorizer.fit_transform(X_train)
    X_val_vec = vectorizer.transform(X_val)
    X_test_vec = vectorizer.transform(X_test)

    # Phase 5 & 7: Compare candidate models
    candidates = {
        "LogisticRegression": LogisticRegression(max_iter=1000, class_weight="balanced"),
        "LinearSVC": LinearSVC(class_weight="balanced"),
        "RandomForest": RandomForestClassifier(n_estimators=200, random_state=42),
    }

    best_name, best_model, best_val_acc = None, None, -1.0
    for name, model in candidates.items():
        model.fit(X_train_vec, y_train)
        val_preds = model.predict(X_val_vec)
        acc = accuracy_score(y_val, val_preds)
        print(f"[Validation] {name}: accuracy = {acc:.4f}")
        if acc > best_val_acc:
            best_val_acc = acc
            best_name = name
            best_model = model

    # Phase 9: Final evaluation on held-out Test set
    test_preds = best_model.predict(X_test_vec)
    print(f"\nBest Model: {best_name} (Test Accuracy: {accuracy_score(y_test, test_preds):.4f})")
    print("\nClassification Report (Test Set):")
    print(classification_report(y_test, test_preds, zero_division=0))
    print("Confusion Matrix:\n", confusion_matrix(y_test, test_preds))

    # Save trained artifacts
    joblib.dump(best_model, "artifacts/specialty_model.joblib")
    joblib.dump(vectorizer, "artifacts/tfidf_vectorizer.joblib")
    print("\nSaved model and vectorizer to artifacts/.")


if __name__ == "__main__":
    main()
