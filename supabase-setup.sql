-- Create sanctuary_staff table (your internal back-office team - INDEPENDENT)
CREATE TABLE IF NOT EXISTS sanctuary_staff (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  team TEXT,
  role TEXT,
  pin TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS idx_sanctuary_staff_team ON sanctuary_staff(team);

-- Enable RLS (Row Level Security)
ALTER TABLE sanctuary_staff ENABLE ROW LEVEL SECURITY;

-- Create policies to allow public read/write
CREATE POLICY "Enable read access for all users" ON sanctuary_staff
  FOR SELECT USING (true);
CREATE POLICY "Enable insert for all users" ON sanctuary_staff
  FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable update for all users" ON sanctuary_staff
  FOR UPDATE USING (true);
CREATE POLICY "Enable delete for all users" ON sanctuary_staff
  FOR DELETE USING (true);

-- Add skills column for expertise tracking
ALTER TABLE sanctuary_staff
ADD COLUMN skills TEXT[] DEFAULT '{}';

-- Create GIN index for efficient skill searching
CREATE INDEX IF NOT EXISTS idx_sanctuary_staff_skills
ON sanctuary_staff USING GIN (skills);

-- Ensure existing records have empty array
UPDATE sanctuary_staff
SET skills = '{}'
WHERE skills IS NULL;
