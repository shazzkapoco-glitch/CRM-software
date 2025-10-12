-- Supabase Database Schema for Napollo CRM
-- Copy and paste this into Supabase SQL Editor

-- 1. Clients table
CREATE TABLE IF NOT EXISTS clients (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 2. Tasks table
CREATE TABLE IF NOT EXISTS tasks (
  id SERIAL PRIMARY KEY,
  client_id INTEGER REFERENCES clients(id) ON DELETE CASCADE,
  task TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  status TEXT DEFAULT 'Not Started' CHECK (status IN ('Completed', 'In-progress', 'In Review', 'Not Started')),
  category TEXT NOT NULL,
  assigned_to TEXT,
  estimated_duration TEXT NOT NULL DEFAULT '1d',
  comments TEXT,
  starred BOOLEAN DEFAULT FALSE,
  created_date DATE DEFAULT CURRENT_DATE,
  due_date DATE,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 3. Assignees table
CREATE TABLE IF NOT EXISTS assignees (
  id SERIAL PRIMARY KEY,
  name TEXT UNIQUE NOT NULL
);

-- 4. Categories table
CREATE TABLE IF NOT EXISTS categories (
  id SERIAL PRIMARY KEY,
  name TEXT UNIQUE NOT NULL
);

-- 5. Assets table
CREATE TABLE IF NOT EXISTS assets (
  id SERIAL PRIMARY KEY,
  client_id INTEGER REFERENCES clients(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  url TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 6. Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_tasks_client_id ON tasks(client_id);
CREATE INDEX IF NOT EXISTS idx_tasks_category ON tasks(category);
CREATE INDEX IF NOT EXISTS idx_tasks_starred ON tasks(starred);
CREATE INDEX IF NOT EXISTS idx_assets_client_id ON assets(client_id);

-- 7. Insert default data (optional - you can skip this if you want to start fresh)
-- Insert a default client
INSERT INTO clients (name) VALUES ('Default Client') ON CONFLICT DO NOTHING;

-- Insert default categories
INSERT INTO categories (name) VALUES
  ('On Page SEO'),
  ('Off Page SEO'),
  ('Technical SEO'),
  ('Content Marketing'),
  ('Analytics')
ON CONFLICT (name) DO NOTHING;

-- Insert some default assignees (optional)
INSERT INTO assignees (name) VALUES
  ('Unassigned')
ON CONFLICT (name) DO NOTHING;

-- 8. Enable Row Level Security (RLS) - Important for security
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE assignees ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE assets ENABLE ROW LEVEL SECURITY;

-- 9. Create policies to allow all operations (you can restrict later based on user roles)
-- For now, we'll allow all authenticated and anonymous users to perform all operations

-- Clients policies
CREATE POLICY "Allow all operations on clients" ON clients FOR ALL USING (true) WITH CHECK (true);

-- Tasks policies
CREATE POLICY "Allow all operations on tasks" ON tasks FOR ALL USING (true) WITH CHECK (true);

-- Assignees policies
CREATE POLICY "Allow all operations on assignees" ON assignees FOR ALL USING (true) WITH CHECK (true);

-- Categories policies
CREATE POLICY "Allow all operations on categories" ON categories FOR ALL USING (true) WITH CHECK (true);

-- Assets policies
CREATE POLICY "Allow all operations on assets" ON assets FOR ALL USING (true) WITH CHECK (true);
