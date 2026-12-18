import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';

// These come from the app's .env file (EXPO_PUBLIC_ values are built into the
// app). The publishable / anon key is designed to be public: Row Level
// Security in the database decides what each signed-in user can touch.
const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const key = process.env.EXPO_PUBLIC_SUPABASE_KEY ?? '';

/** False until the .env file has the Supabase URL and key. */
export const supabaseConfigured = url.startsWith('https://') && key.length > 20;

export const supabase = createClient(supabaseConfigured ? url : 'https://placeholder.supabase.co', supabaseConfigured ? key : 'placeholder-key-placeholder', {
  auth: {
    storage: AsyncStorage, // keeps you logged in after closing the app
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Refresh the login token only while the app is on screen.
AppState.addEventListener('change', (state) => {
  if (state === 'active') supabase.auth.startAutoRefresh();
  else supabase.auth.stopAutoRefresh();
});

/** Turns Supabase's technical messages into plain ones. */
export function friendlyAuthError(message: string | undefined): string {
  const m = (message ?? '').toLowerCase();
  if (m.includes('invalid login credentials')) return 'That email or password is wrong.';
  if (m.includes('already registered') || m.includes('already been registered')) return 'An account with this email already exists. Try logging in.';
  if (m.includes('email not confirmed')) return 'Please confirm your email first. Check your inbox for the link.';
  if (m.includes('password should be') || m.includes('weak')) return 'Choose a stronger password: at least 8 characters with a number.';
  if (m.includes('valid email') || m.includes('invalid email')) return 'Enter a valid email address.';
  if (m.includes('rate limit') || m.includes('too many')) return 'Too many tries. Wait a minute and try again.';
  if (m.includes('network') || m.includes('fetch')) return "Can't reach the server. Check your internet connection.";
  return message || 'Something went wrong. Please try again.';
}
