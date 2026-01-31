import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';
import { cookies } from 'next/headers';
import { z } from 'zod';

function getSupabase() {
    return createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!
    );
}

function getGenAI() {
    return new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
}

// --- Security Schemas ---

const StaffSchema = z.object({
    name: z.string().optional(),
    email: z.string().email().optional(),
    phone: z.string().optional(),
    role: z.string().optional(),
    pin: z.string().optional(),
    crd: z.string().optional(),
    is_advisor: z.boolean().optional(),
});

const FirmSchema = z.object({
    name: z.string().optional(),
    phone: z.string().optional(),
    email: z.string().email().optional(),
    tags: z.array(z.string()).optional(),
    category: z.string().optional(),
});

// --- Tool Definitions ---

const tools = [
    {
        functionDeclarations: [
            {
                name: "update_staff_member",
                description: "Update a staff member's information in the CRM. Only provide the fields that need updating.",
                parameters: {
                    type: SchemaType.OBJECT,
                    properties: {
                        staff_id: { type: SchemaType.STRING, description: "The UUID of the staff member to update." },
                        name: { type: SchemaType.STRING },
                        email: { type: SchemaType.STRING },
                        phone: { type: SchemaType.STRING },
                        role: { type: SchemaType.STRING },
                        pin: { type: SchemaType.STRING },
                        crd: { type: SchemaType.STRING },
                        is_advisor: { type: SchemaType.BOOLEAN }
                    },
                    required: ["staff_id"]
                }
            },
            {
                name: "update_firm_details",
                description: "Update a partner firm's information in the CRM.",
                parameters: {
                    type: SchemaType.OBJECT,
                    properties: {
                        firm_id: { type: SchemaType.STRING, description: "The UUID of the firm to update." },
                        name: { type: SchemaType.STRING },
                        phone: { type: SchemaType.STRING },
                        email: { type: SchemaType.STRING },
                        tags: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING }, description: "List of custodians (e.g. ['Schwab', 'Fidelity'])" },
                        category: { type: SchemaType.STRING }
                    },
                    required: ["firm_id"]
                }
            },
            {
                name: "create_firm",
                description: "Create a new partner firm in the CRM.",
                parameters: {
                    type: SchemaType.OBJECT,
                    properties: {
                        name: { type: SchemaType.STRING },
                        phone: { type: SchemaType.STRING },
                        email: { type: SchemaType.STRING },
                        tags: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING }, description: "List of custodians (e.g. ['Schwab', 'Fidelity'])" },
                        category: { type: SchemaType.STRING }
                    },
                    required: ["name"]
                }
            },
            {
                name: "create_staff_member",
                description: "Add a new staff member to a firm in the CRM.",
                parameters: {
                    type: SchemaType.OBJECT,
                    properties: {
                        firm_id: { type: SchemaType.STRING, description: "The UUID of the firm this staff belongs to." },
                        name: { type: SchemaType.STRING },
                        email: { type: SchemaType.STRING },
                        phone: { type: SchemaType.STRING },
                        role: { type: SchemaType.STRING },
                        pin: { type: SchemaType.STRING },
                        crd: { type: SchemaType.STRING },
                        is_advisor: { type: SchemaType.BOOLEAN }
                    },
                    required: ["firm_id", "name"]
                }
            },
            {
                name: "export_data",
                description: "Export the current CRM or firm data to an Excel/CSV file for the user to download.",
                parameters: {
                    type: SchemaType.OBJECT,
                    properties: {
                        scope: { type: SchemaType.STRING, enum: ["current_page", "all_crm"], description: "Whether to export only the current page data or all CRM data." }
                    }
                }
            }
        ]
    }
];

// --- Function Handlers ---

async function runTool(name: string, args: any, supabase: any) {
    console.log(`Executing tool: ${name}`, args);

    if (name === "export_data") {
        return { success: true, message: "Export triggered successfully. The file should begin downloading now." };
    }

    if (name === "update_staff_member") {
        const { staff_id, ...updates } = args;
        const validated = StaffSchema.parse(updates);
        const { data, error } = await supabase
            .from('firm_staff')
            .update(validated)
            .eq('id', staff_id)
            .select();

        if (error) throw error;
        return { success: true, updated: data[0] };
    }

    if (name === "update_firm_details") {
        const { firm_id, ...updates } = args;
        const validated = FirmSchema.parse(updates);
        const { data, error } = await supabase
            .from('partner_firms')
            .update(validated)
            .eq('id', firm_id)
            .select();

        if (error) throw error;
        return { success: true, updated: data[0] };
    }

    if (name === "create_firm") {
        const validated = FirmSchema.parse(args);
        const { data, error } = await supabase
            .from('partner_firms')
            .insert([validated])
            .select();

        if (error) throw error;
        return { success: true, created: data[0] };
    }

    if (name === "create_staff_member") {
        const { firm_id, ...staffData } = args;
        const validated = StaffSchema.parse(staffData);
        const { data, error } = await supabase
            .from('firm_staff')
            .insert([{ ...validated, firm_id }])
            .select();

        if (error) throw error;
        return { success: true, created: data[0] };
    }

    throw new Error(`Tool ${name} not found`);
}

// --- Main Route ---

export async function POST(request: NextRequest) {
    try {
        // 1. Authorization Check
        const cookieStore = await cookies();
        const authToken = cookieStore.get('auth_token');
        if (!authToken) {
            return NextResponse.json({ success: false, response: "Authentication required. Please log in again." }, { status: 401 });
        }

        const { message, pathname } = await request.json();

        if (!message) return NextResponse.json({ success: false, response: "No message" }, { status: 400 });

        const supabase = getSupabase();
        const genAI = getGenAI();

        // 2. Fetch Context (Restricted to Firm data for context)
        const { data: firms } = await supabase.from('partner_firms').select('*, firm_staff(*)');


        const context = `You are Maven, a CRM assistant.
FIRM AND STAFF DATA (WITH IDs):
${JSON.stringify(firms, null, 2)}

User wants to do: ${message}

STRICT RESPONSE RULES:
1. BE EXTREMELY CONCISE.
2. Provide only the direct answer.
3. NO conversational filler (e.g., "Okay, I can help with that", "According to my data").
4. Use bullet points for lists.
5. If the user wants to CREATE, UPDATE, or EDIT information, use the provided tools first, then confirm ONLY the successful action.
6. If the user wants to EXPORT or DOWNLOAD data, use the export_data tool.
7. Use the exact UUID (id) from the context when calling tools for updates.`;

        // 3. Initialize Gemini with Tools
        const model = genAI.getGenerativeModel({
            model: "gemini-2.0-flash",
            tools: tools as any
        });

        // 4. Start Chat
        const chat = model.startChat();
        let result = await chat.sendMessage(context);
        let response = result.response;

        // 5. Handle Function Calls
        const calls = response.functionCalls();
        if (calls) {
            const toolResults = [];
            let triggerExport = false;
            for (const call of calls) {
                if (call.name === "export_data") triggerExport = true;
                const toolResult = await runTool(call.name, call.args, supabase);
                toolResults.push({
                    functionResponse: {
                        name: call.name,
                        response: toolResult
                    }
                });
            }

            // Send back the tool results to Gemini to get a final natural language response
            result = await chat.sendMessage(toolResults);
            return NextResponse.json({
                success: true,
                response: result.response.text(),
                triggerExport
            });
        }

        return NextResponse.json({ success: true, response: response.text() });

    } catch (error: any) {
        console.error('Maven Edit Error:', error);
        return NextResponse.json({ success: false, response: "I had trouble with that request. " + error.message });
    }
}
