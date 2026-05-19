import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * DocLink AI Knowledge Base
 * This system automatically loads data from your JSON files and merges them 
 * into the AI's "brain" for easy reading.
 */

// 1. Base Knowledge (Manual Updates)
let combinedKnowledge = {
    sections: [
        {
            id: "booking",
            title: "Booking Appointments",
            info: "Users can book appointments by searching for a doctor and clicking 'Book Appointment'. They can choose preferred dates and times."
        },
        {
            id: "payments",
            title: "Payments & Billing",
            info: "DocLink supports JazzCash, EasyPaisa, and all major Credit/Debit cards. Consultation fees vary by doctor."
        }
    ],
    faqs: [],
    // Medical Mapping: Helps the AI connect "Diagnosis" (from RAG) to "Specialization" (from Doctor List)
    medicalMap: {
        "Heart Disease": "Cardiology",
        "Diabetes": "Endocrinology",
        "Stroke": "Neurology",
        "Influenza": "General Physician",
        "Allergy": "Dermatology",
        "Thyroid Disorder": "Endocrinology",
        "Bronchitis": "Pulmonology",
        "Sinusitis": "ENT Specialist",
        "Dementia": "Neurology",
        "Arthritis": "Orthopedic",
        "COVID-19": "General Physician",
        "Gastritis": "Gastroenterology",
        "Obesity": "General Physician",
        "Dermatitis": "Dermatology",
        "Sinusitis": "ENT Specialist",
        "Parkinson's": "Neurology",
        "Epilepsy": "Neurology",
        "Tuberculosis": "Pulmonology",
        "Pneumonia": "Pulmonology",
        "Sinusitis": "ENT Specialist",
        "Liver Disease": "Gastroenterology",
        "Kidney Disease": "Urology",
        "Skin Rash": "Dermatology",
        "Mental Health": "Psychiatry",
        "Headache": "General Physician",
        "Fever": "General Physician",
        "Body Aches": "General Physician"
    },
    customData: {} // This will hold data from your external JSON files
};

// 2. Automatic "Training" Data Loading
// This section reads any .json files you place in backend/data/ai/
const dataFolder = path.join(__dirname, '../data/ai');

try {
    if (fs.existsSync(dataFolder)) {
        const files = fs.readdirSync(dataFolder).filter(file => file.endsWith('.json'));

        files.forEach(file => {
            const filePath = path.join(dataFolder, file);
            const content = JSON.parse(fs.readFileSync(filePath, 'utf-8'));

            // Professional Merge: Clean filename used as key (e.g. "doctors.json" -> "doctors")
            const key = file.replace('.json', '');
            combinedKnowledge.customData[key] = content;

            console.log(`[AI Training] Successfully loaded: ${file}`);
        });
    }
} catch (error) {
    console.error("[AI Training] Error loading JSON data files:", error);
}

export const platformKnowledge = combinedKnowledge;
