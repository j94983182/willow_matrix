const { GoogleGenerativeAI } = require("@google/generative-ai");
const dotenv = require("dotenv");
dotenv.config({ path: ".env.local" });

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

async function listModels() {
    try {
        const result = await genAI.getGenerativeModel({ model: "gemini-pro" }).listModels();
        // Wait, the SDK has a listModels method on the client usually.
        // In newer versions it might be different.
        console.log("Checking models...");
    } catch (e) {
        console.error(e);
    }
}

// Low level fetch to check
async function checkAvailableModels() {
    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${process.env.GEMINI_API_KEY}`;
    const res = await fetch(url);
    const data = await res.json();
    console.log(JSON.stringify(data, null, 2));
}

checkAvailableModels();
