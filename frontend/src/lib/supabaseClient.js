import { createClient } from '@supabase/supabase-js';

/**
 * Optional Supabase client integration.
 * Configured when VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are provided.
 * Primary MVP persistence runs against the Spring Boot PostgreSQL REST API.
 */
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;
