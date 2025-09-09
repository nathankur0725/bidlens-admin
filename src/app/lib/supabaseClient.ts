import { createClient } from '@supabase/supabase-js';
import { mockAPI } from './mockData';

// Use valid placeholder values that won't cause URL errors
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://demo.supabase.co';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0';

// Helper function to check if Supabase is properly configured
export const isSupabaseConfigured = () => {
  return supabaseUrl !== 'https://demo.supabase.co' && 
         supabaseAnonKey !== 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0' &&
         process.env.NEXT_PUBLIC_SUPABASE_URL &&
         process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
};

// Create a mock supabase client that uses mock data
const createMockSupabaseClient = () => ({
  from: (table: string) => {
    if (mockAPI[table as keyof typeof mockAPI]) {
      return mockAPI[table as keyof typeof mockAPI];
    }
    return {
      select: () => ({ data: [], error: null }),
      insert: () => ({ data: null, error: { message: 'Table not found' } }),
      update: () => ({ data: null, error: { message: 'Table not found' } }),
      delete: () => ({ data: null, error: { message: 'Table not found' } })
    };
  },
  auth: {
    signInWithPassword: ({ email, password }: any) => {
      return new Promise((resolve) => {
        setTimeout(() => {
          if (email === 'admin@demo.com' && password === 'demo123') {
            resolve({ data: { user: { id: 'demo-user', email } }, error: null });
          } else {
            resolve({ data: null, error: { message: 'Invalid credentials' } });
          }
        }, 1000);
      });
    }
  }
});

// Always use mock client for now to avoid URL errors
export const supabase = createMockSupabaseClient() as any;
