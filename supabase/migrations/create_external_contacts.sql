-- Create external_contacts table for vendor/custodian contacts CRM
-- Run this in Supabase SQL Editor

CREATE TABLE IF NOT EXISTS external_contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  company TEXT NOT NULL,  -- Schwab, Fidelity, Goldman, Pershing, TD Ameritrade, BNY, 55IP, etc.
  title TEXT,             -- Job title at the vendor company
  department TEXT,        -- e.g., "Advisor Services", "Trading", "Operations"
  notes TEXT,             -- Free-form notes about this contact
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create index on company for faster filtering
CREATE INDEX IF NOT EXISTS idx_external_contacts_company ON external_contacts(company);

-- Create index on name for faster searching
CREATE INDEX IF NOT EXISTS idx_external_contacts_name ON external_contacts(name);

-- Enable Row Level Security (optional - adjust based on your auth setup)
-- ALTER TABLE external_contacts ENABLE ROW LEVEL SECURITY;

-- Grant access (adjust based on your setup)
-- CREATE POLICY "Allow all operations for authenticated users" ON external_contacts
--   FOR ALL
--   USING (true)
--   WITH CHECK (true);
