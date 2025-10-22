-- Add Looker Studio URL field to clients table
-- Run this in your Supabase SQL Editor

-- Add looker_studio_url column to clients table
ALTER TABLE clients 
ADD COLUMN IF NOT EXISTS looker_studio_url TEXT;

-- Add comment for documentation
COMMENT ON COLUMN clients.looker_studio_url IS 'Embedded Looker Studio report URL for this client';

-- Verify the column was added
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'clients' 
AND column_name = 'looker_studio_url';
