'use server';

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

export const GenerateAvatarInputSchema = z.object({
    image: z.string().describe('The base64 encoded image data'),
});

export const GenerateAvatarOutputSchema = z.object({
    avatarUrl: z.string().describe('The URL of the generated avatar image'),
});

export const generateAvatarFlow = ai.defineFlow(
    {
        name: 'generateAvatarFlow',
        inputSchema: GenerateAvatarInputSchema,
        outputSchema: GenerateAvatarOutputSchema,
    },
    async (input) => {
        // 1. Analyze the image with Gemini to get a description
        const response = await ai.generate({
            model: 'googleai/gemini-2.0-flash',
            prompt: [
                {
                    text: `Analyze this person's face and features. 
          Generate a detailed and creative prompt for an AI image generator to create a 
          cartoonish, professional, minimalist, and high-quality 3D rendered avatar version of them.
          Focus on their hair, eye color, glasses (if any), facial hair, and general facial structure.
          The style should be similar to a Pixar character or a modern tech company avatar.
          Keep the output brief - just the prompt for the image generator.`,
                },
                {
                    media: {
                        url: input.image,
                        contentType: 'image/jpeg',
                    },
                },
            ],
        });

        const promptDescription = response.text.trim();

        // 2. Use Pollinations.ai to generate the image URL
        // We encode the prompt for a URL
        const encodedPrompt = encodeURIComponent(
            `modern professional 3D cartoon avatar, ${promptDescription}, minimalist style, solid light gray background, high quality, 4k`
        );
        const avatarUrl = `https://pollinations.ai/p/${encodedPrompt}?width=512&height=512&seed=${Math.floor(Math.random() * 1000000)}&nologo=true&model=flux`;

        return { avatarUrl };
    }
);
