import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://jjkbbrhusmnzncgffxme.supabase.co';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Impqa2Jicmh1c21uem5jZ2ZmeG1lIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ1NTg2NDgsImV4cCI6MjA5MDEzNDY0OH0.UuCpXdO9fZ0h5zX-gy1WW0_f3HpBmNm1ja7mpNSNnIw';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
