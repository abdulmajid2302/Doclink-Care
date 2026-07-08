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
            title: "How to Book an Appointment on DocLink",
            info: "To book an appointment on DocLink: (1) Sign in or create a free patient account. (2) Find a doctor using Search, Top Rated, Near Me, or AI MediGenius. (3) Open the doctor's profile and tap Book Appointment. (4) Choose the clinic (if they have more than one), pick an available date and time slot, then confirm. (5) Your booking appears under My Appointments on the patient dashboard. Attend on the scheduled date; you can leave a review after your visit.",
            keywords: ["book", "booking", "appointment", "schedule", "slot", "reserve", "how to book", "book doctor", "appointment kaise", "booking karein", "doctor book", "time slot"]
        },
        {
            id: "payments",
            title: "Payments & Billing",
            info: "DocLink supports JazzCash, EasyPaisa, and all major Credit/Debit cards. Consultation fees vary by doctor."
        }
    ],
    faqs: [
        {
            question: "How do I book an appointment on DocLink?",
            answer: "Sign in to your patient account, find a doctor (search, Near Me, or AI MediGenius), open their profile, tap Book Appointment, select a clinic and available slot, then confirm. Your appointment will show in My Appointments."
        },
        {
            question: "Appointment kaise book karein / booking kaise hoti hai?",
            answer: "Pehle patient account se sign in karein. Doctor search karein ya AI se recommendation lein. Doctor ki profile khol kar Book Appointment par click karein, clinic aur available date/time slot choose karein, phir confirm karein. Booking My Appointments mein dikhegi."
        }
    ],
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
