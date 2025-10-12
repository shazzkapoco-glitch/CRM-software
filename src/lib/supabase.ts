import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://wuvszmuvxmaxtkmacboe.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Ind1dnN6bXV2eG1heHRrbWFjYm9lIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTkzNTU3OTgsImV4cCI6MjA3NDkzMTc5OH0.nqJMYqpz_W_CZtBkLyaK1BkkBM_8VYgb7amX4GJMZTQ';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Database types
export interface Database {
  public: {
    Tables: {
      clients: {
        Row: {
          id: number;
          name: string;
          created_at: string;
        };
        Insert: {
          id?: number;
          name: string;
          created_at?: string;
        };
        Update: {
          id?: number;
          name?: string;
          created_at?: string;
        };
      };
      tasks: {
        Row: {
          id: number;
          client_id: number;
          task: string;
          description: string;
          status: 'Completed' | 'In-progress' | 'In Review' | 'Not Started';
          category: string;
          assigned_to: string | null;
          estimated_duration: string;
          comments: string | null;
          starred: boolean;
          created_date: string | null;
          due_date: string | null;
          created_at: string;
          completed_at: string | null;
        };
        Insert: {
          id?: number;
          client_id: number;
          task: string;
          description: string;
          status?: 'Completed' | 'In-progress' | 'In Review' | 'Not Started';
          category: string;
          assigned_to?: string | null;
          estimated_duration: string;
          comments?: string | null;
          starred?: boolean;
          created_date?: string | null;
          due_date?: string | null;
          created_at?: string;
          completed_at?: string | null;
        };
        Update: {
          id?: number;
          client_id?: number;
          task?: string;
          description?: string;
          status?: 'Completed' | 'In-progress' | 'In Review' | 'Not Started';
          category?: string;
          assigned_to?: string | null;
          estimated_duration?: string;
          comments?: string | null;
          starred?: boolean;
          created_date?: string | null;
          due_date?: string | null;
          created_at?: string;
          completed_at?: string | null;
        };
      };
      assignees: {
        Row: {
          id: number;
          name: string;
        };
        Insert: {
          id?: number;
          name: string;
        };
        Update: {
          id?: number;
          name?: string;
        };
      };
      categories: {
        Row: {
          id: number;
          name: string;
        };
        Insert: {
          id?: number;
          name: string;
        };
        Update: {
          id?: number;
          name?: string;
        };
      };
      assets: {
        Row: {
          id: number;
          client_id: number;
          name: string;
          url: string;
          created_at: string;
        };
        Insert: {
          id?: number;
          client_id: number;
          name: string;
          url: string;
          created_at?: string;
        };
        Update: {
          id?: number;
          client_id?: number;
          name?: string;
          url?: string;
          created_at?: string;
        };
      };
    };
  };
}
