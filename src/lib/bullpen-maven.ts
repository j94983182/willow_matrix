import { db } from "@/firebase/config";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { analyzeDocuments } from "@/ai/flows/analyze-documents-flow";

export const MAVEN_USER_ID = "maven-ai";
export const MAVEN_NAME = "Maven";

/**
 * Checks if content mentions @Maven and triggers a response if it does.
 */
export async function triggerMavenReply(postId: string, content: string, authorName: string) {
    if (!content.toLowerCase().includes("@maven")) return;

    try {
        // 1. Analyze documents to get an answer
        const prompt = `User ${authorName} said in the Bullpen: "${content}". Please reply to them as Maven.`;
        const result = await analyzeDocuments({
            question: prompt,
            mode: "simple"
        });

        if (!result.answer) return;

        // 2. Post the answer as a comment
        await addDoc(collection(db, "posts", postId, "comments"), {
            authorId: MAVEN_USER_ID,
            authorName: MAVEN_NAME,
            authorPhotoUrl: "/maven-avatar.png", // We can use a default or actual photo if available
            content: result.answer,
            createdAt: serverTimestamp(),
            isAi: true // Flag to identify AI comments
        });

    } catch (error) {
        console.error("Error triggering Maven reply:", error);
    }
}
