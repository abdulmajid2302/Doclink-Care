import mongoose from 'mongoose';
import dotenv from 'dotenv';
import OpenAI from 'openai';
import MedicalDisease from '../Models/MedicalDisease.js';

dotenv.config();

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

const sampleData = [
    {
        disease: "Dengue",
        symptoms: ["fever", "headache", "joint pain", "rash", "nausea"],
        severity: "high",
        description: "A mosquito-borne viral infection causing high fever, severe joint pain, and potential internal bleeding if not monitored.",
        recommended_doctor: "General Physician"
    },
    {
        disease: "Common Flu",
        symptoms: ["fever", "cough", "sore throat", "runny nose", "fatigue", "body aches"],
        severity: "low",
        description: "A common viral infection of the respiratory tract causing fever and body aches.",
        recommended_doctor: "General Physician"
    },
    {
        disease: "Typhoid",
        symptoms: ["prolonged fever", "headache", "stomach pain", "nausea", "loss of appetite", "constipation"],
        severity: "medium",
        description: "A bacterial infection spread through contaminated food/water, leading to a rising fever and severe stomach issues.",
        recommended_doctor: "General Physician"
    },
    {
        disease: "Malaria",
        symptoms: ["fever", "chills", "sweating", "headache", "nausea", "shivering"],
        severity: "high",
        description: "A parasitic disease transmitted by mosquitoes, characterized by periodic fever and intense chills.",
        recommended_doctor: "General Physician"
    },
    {
        disease: "Gastroenteritis",
        symptoms: ["diarrhea", "stomach pain", "stomach cramps", "nausea", "vomiting", "fever"],
        severity: "medium",
        description: "Stomach flu causing inflammation of the digestive tract, often resulting in cramps and dehydration.",
        recommended_doctor: "Gastroenterologist"
    },
    {
        disease: "Migraine",
        symptoms: ["severe headache", "nausea", "sensitivity to light", "sensitivity to sound", "blurred vision"],
        severity: "medium",
        description: "A neurological condition that causes intense, throbbing headaches, often on one side of the head.",
        recommended_doctor: "Neurologist"
    },
    {
        disease: "Acid Reflux / GERD",
        symptoms: ["heartburn", "chest pain", "acid taste", "difficulty swallowing", "stomach pain"],
        severity: "low",
        description: "Common digestive condition where stomach acid flows back into the esophagus, causing burning sensations.",
        recommended_doctor: "Gastroenterologist"
    },
    {
        disease: "Chest Infection / Pneumonia",
        symptoms: ["persistent cough", "chest pain", "difficulty breathing", "fever", "phlegm"],
        severity: "high",
        description: "Infection that inflames the air sacs in one or both lungs, which may fill with fluid or pus.",
        recommended_doctor: "Pulmonologist"
    },
    {
        disease: "Allergic Reaction",
        symptoms: ["rash", "itching", "swelling", "sneezing", "runny nose"],
        severity: "medium",
        description: "Immune system reaction to a foreign substance, causing skin irritation or respiratory distress.",
        recommended_doctor: "Dermatologist"
    }
];

async function seedData() {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log("Connected to MongoDB...");

        // Clear existing data (optional, but good for testing)
        // await MedicalDisease.deleteMany({});

        for (const item of sampleData) {
            console.log(`Processing embedding for: ${item.disease}`);

            // Create a text representation for embedding
            const textToEmbed = `${item.disease} symptoms: ${item.symptoms.join(', ')}. ${item.description}`;

            const embeddingResponse = await openai.embeddings.create({
                model: "text-embedding-3-small",
                input: textToEmbed,
            });

            const embedding = embeddingResponse.data[0].embedding;

            await MedicalDisease.findOneAndUpdate(
                { disease: item.disease },
                { ...item, embedding },
                { upsert: true, new: true }
            );
        }

        console.log("Data seeded successfully with embeddings!");
        process.exit(0);
    } catch (error) {
        console.error("Error seeding data:", error);
        process.exit(1);
    }
}

seedData();
