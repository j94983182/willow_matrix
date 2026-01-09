'use server';

import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

export async function processReminder(text: string) {
    if (!process.env.GEMINI_API_KEY) {
        return {
            success: false,
            message: 'GEMINI_API_KEY is not set',
            data: { text, tags: [], dueDate: null }
        };
    }

    try {
        const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

        const prompt = `
            Analyze the following task description and extract structured data.
            Description: "${text}"
            Current Date: ${new Date().toISOString()}

            Return ONLY a valid JSON object with these fields:
            - text: A clean, concise version of the task text.
            - tags: An array of strings (e.g., "Urgent", "Personal", "Work", "Follow-up") inferred from context.
            - dueDate: A valid ISO 8601 date string (YYYY-MM-DD) closest to the user's intent. If no date is mentioned, return null.
            - type: "timer" if the user explicitly asks to "set a timer" or "countdown", otherwise "reminder".
            - timerDuration: If type is "timer", the duration in SECONDS (e.g., 5 min = 300). Otherwise null.

            Example JSON:
            { "text": "Call John", "tags": ["Work"], "dueDate": "2024-10-25", "type": "reminder", "timerDuration": null }
            { "text": "Pasta", "tags": ["Kitchen"], "dueDate": null, "type": "timer", "timerDuration": 600 }
        `;

        const result = await model.generateContent(prompt);
        const response = await result.response;
        const resultText = response.text();

        // Basic clean up of code blocks if Gemini returns them
        const jsonStr = resultText.replace(/```json/g, '').replace(/```/g, '').trim();
        const data = JSON.parse(jsonStr);

        return { success: true, data };
    } catch (error) {
        console.error("Gemini API Error:", error);
        return {
            success: false,
            message: 'Failed to process with AI',
            data: { text, tags: [], dueDate: null }
        };
    }
}
