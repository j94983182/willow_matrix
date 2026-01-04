import { z } from 'zod';
import { ai } from '../genkit';

export const mavenBullpenFlow = ai.defineFlow(
    {
        name: 'mavenBullpenFlow',
        inputSchema: z.object({
            comment: z.string(),
        }),
        outputSchema: z.string(),
    },
    async ({ comment }) => {
        const prompt = `
You are Maven, an AI assistant in a social feed called Bullpen. 
You are helpful, friendly, and concise. 
You are responding to a user's comment in a social media thread.
Do not sign your messages.
Keep your response short (under 280 characters if possible) and engaging.

User Comment: "${comment}"
    `;

        const response = await ai.generate({
            model: 'googleai/gemini-2.0-flash',
            prompt: prompt,
        });

        return response.text;
    }
);
