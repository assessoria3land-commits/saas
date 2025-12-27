import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://aeneelxamfywspjeqjbc.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFlbmVlbHhhbWZ5d3NwamVxamJjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjUzMjY3MzgsImV4cCI6MjA4MDkwMjczOH0.Veh2-MIkD13duozOjsUuL7jIPXkpunD76OubZv8Iv-4';

const customSupabaseClient = createClient(supabaseUrl, supabaseAnonKey);

export default customSupabaseClient;

export { 
    customSupabaseClient,
    customSupabaseClient as supabase,
};
