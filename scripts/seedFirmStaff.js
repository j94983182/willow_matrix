
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';

// Load env vars
dotenv.config({ path: '.env.local' });

// Constants from dummy-generator.ts
const CLIENT_NAMES = [
    "James Smith", "Maria Garcia", "Robert Johnson", "Lisa Davis",
    "Michael Brown", "Jennifer Wilson", "William Moore", "Elizabeth Taylor",
    "David Anderson", "Sarah Thomas", "Richard Jackson", "Karen White",
    "Joseph Harris", "Nancy Martin", "Thomas Thompson", "Margaret Garcia",
    "Charles Martinez", "Sandra Robinson", "Daniel Clark", "Ashley Rodriguez"
];

const getConsistentIndex = (str) => {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    return Math.abs(hash);
};

// Logic adapted from dummy-generator.ts
const generateStaffForFirm = (firm) => {
    const seed = getConsistentIndex(firm.name || "default");

    return [0, 1].map((offset) => {
        const nameIndex = (seed + offset) % CLIENT_NAMES.length;
        const fullName = CLIENT_NAMES[nameIndex];
        const [firstName, lastName] = fullName.split(" ");
        const domain = firm.email && firm.email.includes("@") ? firm.email.split("@")[1] : "gmail.com";

        let phoneBase = "555-000";
        if (firm.phone && firm.phone.length > 4) {
            phoneBase = firm.phone.slice(0, -4);
        }
        const phoneSuffix = 1000 + nameIndex;

        return {
            firm_id: firm.id,
            name: fullName,
            phone: `${phoneBase}${phoneSuffix}`,
            email: `${lastName.toLowerCase()}@${domain}`,
            role: offset === 0 ? "Financial Advisor" : "Client Associate",
            pin: (1000 + (nameIndex * 7) % 9000).toString(),
            crd: (1000000 + (nameIndex * 13) % 900000).toString(), // Added CRD generation
            is_advisor: offset === 0
        };
    });
};

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
// Note: Normally seeding requires Service Role Key to bypass RLS, 
// but if RLS is effectively open or Anon has insert rights, this works.
// Given the user context, we'll try Anon. 
// If it fails, we will ask user for SERVICE_ROLE_KEY or to relax RLS.

if (!supabaseUrl || !supabaseKey) {
    console.error("Missing Supabase URL or Key in .env.local");
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function seed() {
    console.log("Fetching partner firms...");
    const { data: firms, error: fetchError } = await supabase
        .from('partner_firms')
        .select('*');

    if (fetchError) {
        console.error("Error fetching firms:", fetchError);
        return;
    }

    console.log(`Found ${firms.length} firms.`);

    // 1. Delete existing staff to avoid duplicates/orphans if re-running (optional but good for dev)
    // Note: We won't delete all rows in production, but for this 'dummy' setup it's fine.
    // However, since we don't have service role, DELETE might be blocked by RLS. 
    // We will skip delete and just insert if not exists (or just insert and let user manage duplicates for now).
    // Actually, let's just insert.

    let totalInserted = 0;

    for (const firm of firms) {
        // Check if staff already exists for this firm
        const { count } = await supabase
            .from('firm_staff')
            .select('*', { count: 'exact', head: true })
            .eq('firm_id', firm.id);

        if (count > 0) {
            console.log(`Skipping ${firm.name} (already has ${count} staff)`);
            continue;
        }

        const staffMembers = generateStaffForFirm(firm);
        const { error: insertError } = await supabase
            .from('firm_staff')
            .insert(staffMembers);

        if (insertError) {
            console.error(`Error inserting staff for ${firm.name}:`, insertError);
        } else {
            console.log(`Added ${staffMembers.length} staff to ${firm.name}`);
            totalInserted += staffMembers.length;
        }
    }

    console.log(`Seeding complete. Inserted ${totalInserted} new staff members.`);
}

seed().catch(console.error);
