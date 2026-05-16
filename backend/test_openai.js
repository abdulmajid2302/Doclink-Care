import 'dotenv/config';
import OpenAI from 'openai';

console.log("Testing OpenAI API key...");
console.log("Key starts with:", process.env.OPENAI_API_KEY?.substring(0, 20));

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY?.trim() });

try {
    const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [{ role: "user", content: "Say hello in JSON: {\"message\": \"hello\"}" }],
        response_format: { type: "json_object" },
        max_tokens: 50
    });
    console.log("✅ OpenAI is WORKING. Response:", response.choices[0].message.content);
} catch (err) {
    console.error("❌ OpenAI FAILED:", err.message);
    if (err.message.includes('quota')) {
        console.error("👉 Your OpenAI account is OUT OF CREDITS. Top up at: https://platform.openai.com/billing");
    } else if (err.message.includes('invalid_api_key')) {
        console.error("👉 Your OPENAI_API_KEY in .env is WRONG or EXPIRED.");
    } else if (err.message.includes('model')) {
        console.error("👉 Your key does not have access to gpt-4o. Trying gpt-3.5-turbo...");
    }
}
