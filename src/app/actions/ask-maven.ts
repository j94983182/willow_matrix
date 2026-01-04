'use server';

import { mavenBullpenFlow } from '@/ai/flows/maven-bullpen-flow';

export async function askMavenAction(comment: string) {
    // console.log("askMavenAction called with:", comment);
    try {
        const response = await mavenBullpenFlow({ comment });
        console.log("mavenBullpenFlow success:", response);
        return response;
    } catch (error) {
        console.error('Error asking Maven:', error);
        return "Something went wrong while trying to reach Maven. Please try again later.";
    }
}
