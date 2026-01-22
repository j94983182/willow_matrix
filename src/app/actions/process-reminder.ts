'use server';

import Anthropic from '@anthropic-ai/sdk';
import { createClient } from '@supabase/supabase-js';

const anthropic = new Anthropic({
    apiKey: process.env.ANTHROPIC_API_KEY,
});

// Initialize Admin Client for Server Action (Bypasses RLS)
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

const supabase = createClient(supabaseUrl, supabaseServiceKey);

export async function processReminder(text: string, pathname?: string) {
    if (!process.env.ANTHROPIC_API_KEY) {
        console.error("ANTHROPIC_API_KEY is not set");
        return {
            success: false,
            message: 'API Key missing',
            data: { text, tags: [], dueDate: null }
        };
    }

    try {
        const isCrm = pathname?.includes('/crm');

        // Default System Prompt
        let systemPrompt = `
          You are an AI assistant that extracts structured task data from text.
          Current Date: ${new Date().toISOString()}
          
          Output JSON Format:
          {
            "text": "Clean task description",
            "tags": ["Tag1", "Tag2"],
            "dueDate": "YYYY-MM-DD" or null,
            "type": "reminder" | "response"
          }
        `;

        let userPrompt = `Request: "${text}"`;

        // INJECT CRM CONTEXT IF ON CRM PAGE
        if (isCrm) {
            console.log("Maven CRM Query:", text);

            // Fetch ALL columns to avoid schema issues
            const { data: firms, error: firmError } = await supabase
                .from('partner_firms')
                .select('*')
                .limit(100);

            const { data: staff, error: staffError } = await supabase
                .from('firm_staff')
                .select('*')
                .limit(500);

            if (firmError) console.error("Error fetching firms:", firmError);
            if (staffError) console.error("Error fetching staff:", staffError);

            const context = JSON.stringify({
                firms: firms || [],
                staff: staff || []
            });

            console.log(`Context loaded: ${firms?.length || 0} firms, ${staff?.length || 0} staff.`);

            systemPrompt = `
              You are Maven, an intelligent CRM assistant.
              You have access to the following CRM Database:
              ${context}

              Instructions:
              1. If the user asks a question about the data, ANSWER it concisely in the 'text' field and set 'type' to "response".
                 - Look closely at firm names and staff lists.
                 - If a firm matches partially (e.g. "Bajorek" vs "Bajorek Private Wealth"), assume it's a match.
                 - Staff are linked to firms via firm_id matching the firm's id.
              2. If the user wants to set a reminder/task, extract it normally and set 'type' to "reminder".
              3. Always return valid JSON.
            `;
        }

        const msg = await anthropic.messages.create({
            model: "claude-3-5-sonnet-latest",
            max_tokens: 2048,
            temperature: 0,
            system: systemPrompt,
            messages: [
                { role: "user", content: userPrompt }
            ]
        });

        const content = msg.content[0];
        if (content.type === 'text') {
            try {
                const jsonStr = content.text.replace(/```json/g, '').replace(/```/g, '').trim();
                const data = JSON.parse(jsonStr);
                return { success: true, type: data.type || 'reminder', data };
            } catch (parseError) {
                console.error("JSON Parse Error", parseError);
                return {
                    success: true,
                    type: 'response',
                    data: { text: content.text, tags: [], dueDate: null }
                };
            }
        }

        return { success: false, data: { text, tags: [], dueDate: null } };

    } catch (error) {
        console.error("Claude API Error:", error);
        return {
            success: false,
            message: 'Failed to process with AI',
            data: { text, tags: [], dueDate: null }
        };
    }
}
