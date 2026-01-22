const { GoogleGenerativeAI } = require("@google/generative-ai");
const { createClient } = require("@supabase/supabase-js");
const dotenv = require("dotenv");
dotenv.config({ path: ".env.local" });

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

async function ingestData() {
    try {
        console.log("Fetching CRM data...");
        const { data: firms, error: firmsError } = await supabase
            .from('partner_firms')
            .select('*, firm_staff(*)');

        if (firmsError) throw firmsError;

        const embedModel = genAI.getGenerativeModel({ model: "text-embedding-004" });

        for (const firm of firms) {
            const content = `Firm: ${firm.name}. Phone: ${firm.phone}. Email: ${firm.email}. Staff: ${firm.firm_staff.map(s => `${s.name} (${s.role})`).join(', ')}`;

            console.log(`Generating embedding for ${firm.name}...`);
            const result = await embedModel.embedContent(content);
            const embedding = result.embedding.values;

            console.log(`Inserting into documents...`);
            const { error: insertError } = await supabase
                .from('documents')
                .insert({
                    content: content,
                    metadata: { type: 'firm', id: firm.id },
                    embedding: embedding
                });

            if (insertError) console.error(`Error inserting ${firm.name}:`, insertError);
        }

        console.log("Ingestion complete!");
    } catch (e) {
        console.error("Ingestion failed:", e);
    }
}

ingestData();
