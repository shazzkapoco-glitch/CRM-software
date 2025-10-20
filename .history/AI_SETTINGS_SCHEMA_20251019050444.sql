-- AI Settings Schema for Supabase
-- Run this in Supabase SQL Editor

-- Create table for storing user AI settings
CREATE TABLE IF NOT EXISTS user_ai_settings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- AI Provider Selection
  active_provider TEXT NOT NULL DEFAULT 'gemini', -- 'gemini', 'chatgpt', 'groq'
  
  -- Gemini Settings
  gemini_api_key TEXT,
  gemini_model TEXT DEFAULT 'gemini-2.0-flash-exp', -- 'gemini-2.0-flash-exp', 'gemini-2.5-flash-exp', 'gemini-1.5-pro'
  gemini_rate_delay INTEGER DEFAULT 2000, -- Delay in milliseconds between requests
  
  -- ChatGPT Settings
  chatgpt_api_key TEXT,
  chatgpt_model TEXT DEFAULT 'gpt-4o-mini', -- 'gpt-4o', 'gpt-4o-mini', 'gpt-4-turbo', 'gpt-3.5-turbo'
  
  -- Groq Settings
  groq_api_key TEXT,
  groq_model TEXT DEFAULT 'llama-3.3-70b-versatile', -- 'llama-3.3-70b-versatile', 'mixtral-8x7b-32768', 'gemma2-9b-it'
  
  -- Common Settings
  max_tokens INTEGER DEFAULT 3000,
  temperature DECIMAL(3,2) DEFAULT 0.7,
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Ensure one settings row per user
  UNIQUE(user_id)
);

-- Enable Row Level Security
ALTER TABLE user_ai_settings ENABLE ROW LEVEL SECURITY;

-- Policy: Users can only read their own settings
CREATE POLICY "Users can read own AI settings"
  ON user_ai_settings
  FOR SELECT
  USING (auth.uid() = user_id);

-- Policy: Users can insert their own settings
CREATE POLICY "Users can insert own AI settings"
  ON user_ai_settings
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Policy: Users can update their own settings
CREATE POLICY "Users can update own AI settings"
  ON user_ai_settings
  FOR UPDATE
  USING (auth.uid() = user_id);

-- Policy: Users can delete their own settings
CREATE POLICY "Users can delete own AI settings"
  ON user_ai_settings
  FOR DELETE
  USING (auth.uid() = user_id);

-- Create index for faster lookups
CREATE INDEX idx_user_ai_settings_user_id ON user_ai_settings(user_id);

-- Function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_ai_settings_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update updated_at on changes
CREATE TRIGGER trigger_update_ai_settings_updated_at
  BEFORE UPDATE ON user_ai_settings
  FOR EACH ROW
  EXECUTE FUNCTION update_ai_settings_updated_at();

-- Grant permissions
GRANT ALL ON user_ai_settings TO authenticated;

-- Insert default settings for existing users (optional)
-- INSERT INTO user_ai_settings (user_id, active_provider)
-- SELECT id, 'gemini' FROM auth.users
-- ON CONFLICT (user_id) DO NOTHING;

COMMENT ON TABLE user_ai_settings IS 'Stores user preferences for AI providers and API keys';
COMMENT ON COLUMN user_ai_settings.gemini_rate_delay IS 'Delay in milliseconds between Gemini API requests to respect rate limits';
COMMENT ON COLUMN user_ai_settings.active_provider IS 'Currently active AI provider: gemini, chatgpt, or groq';
