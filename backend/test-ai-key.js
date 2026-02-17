import { GoogleGenerativeAI } from "@google/generative-ai";
import fs from 'fs';
import path from 'path';

async function diagnoseAI() {
    console.log("🔍 Starting Deep Diagnosis...");

    // Read raw .env file
    const envPath = path.resolve(process.cwd(), '.env');
    const envContent = fs.readFileSync(envPath, 'utf8');
    const match = envContent.match(/GEMINI_API_KEY=(.*)/);

    if (!match || !match[1]) {
        console.log("❌ NO API KEY FOUND IN .env FILE.");
        return;
    }

    const apiKey = match[1].trim();
    console.log(`📡 Key found: ${apiKey.substring(0, 10)}... (Length: ${apiKey.length})`);

    const genAI = new GoogleGenerativeAI(apiKey);

    // 1. Try to list models (This is the ultimate test)
    console.log("\n📋 Step 1: Attempting to list available models...");
    try {
        // Note: The public SDK doesn't have a direct 'listModels' method in the same way the REST API does,
        // but it will fail early with a more descriptive error if the key is invalid.
        // We'll try a simple generate call on the most basic model.

        const testModel = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
        const result = await testModel.generateContent("test");
        const response = await result.response;
        console.log("✅ API KEY IS ACTIVE! Model responded successfully.");
        return;

    } catch (error) {
        console.log("\n❌ DIAGNOSIS FAILED");
        console.log("Response Code:", error.status || "Unknown");
        console.log("Error Message:", error.message);

        if (error.message.includes("404") || error.message.includes("not found")) {
            console.log("\n🚩 VERDICT: YOUR API KEY IS INVALID OR EXPIRED.");
            console.log("Explanation: Google is saying 'I don't know what model this is.' This happens when the API KEY you provided doesn't have permission to use the Gemini service.");
        } else if (error.message.includes("403")) {
            console.log("\n🚩 VERDICT: PERMISSION DENIED.");
            console.log("Explanation: Your key exists but isn't allowed to reach this model. Check your region or billing status.");
        } else if (error.message.includes("429")) {
            console.log("\n🚩 VERDICT: RATE LIMITED.");
            console.log("Explanation: You've used up your free quota for today.");
        } else {
            console.log("\n🚩 VERDICT: KEY EXPIRED.");
            console.log("Explanation: This key has been deactivated by Google.");
        }

        console.log("\n💡 NEXT STEPS:");
        console.log("1. Go to https://aistudio.google.com/app/apikey");
        console.log("2. Create a BRAND NEW key.");
        console.log("3. Ensure you copy the ENTIRE key.");
        console.log("4. Replace GEMINI_API_KEY in your .env");
    }
}

diagnoseAI();
