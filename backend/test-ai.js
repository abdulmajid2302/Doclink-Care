import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from "dotenv";
dotenv.config();

async function testAI() {
    const key = process.env.GEMINI_API_KEY;
    if (!key || key.includes('REPLACE')) {
        console.error("❌ ERROR: No API Key found in .env file!");
        return;
    }

    console.log(`🔍 Testing API Key starting with: ${key.substring(0, 4)}...`);
    const genAI = new GoogleGenerativeAI(key.trim());

    try {
        console.log("📡 Attempting to list all available models for your key...");

        // Use the native fetch or the SDK's fetch if available
        const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${key.trim()}`;
        const response = await fetch(url);
        const data = await response.json();

        if (!response.ok) {
            console.error("❌ FAILED to list models!");
            console.error(JSON.stringify(data, null, 2));
            return;
        }

        console.log("✅ Models found:", data.models?.length || 0);
        if (data.models) {
            console.log("\nTop 5 available models:");
            data.models.slice(0, 5).forEach(m => console.log(`- ${m.name} (${m.displayName})`));

            const hasFlash = data.models.some(m => m.name.includes('flash'));
            console.log(`\nIs Gemini Flash available? ${hasFlash ? 'YES ✅' : 'NO ❌'}`);
        }

    } catch (error) {
        console.error("❌ FAILED!");
        console.error("Status Code:", error.status);
        console.error("Message:", error.message);

        if (error.message.includes('404')) {
            console.log("\n💡 SUGGESTION: Your key is connecting, but the model is 'Not Found'.");
            console.log("1. Go to https://aistudio.google.com/");
            console.log("2. Create a NEW API Key.");
            console.log("3. Make sure you are NOT using a 'Service Account' or 'Google Cloud Console' key, but a direct 'AI Studio' key.");
        }
    }
}

testAI();
