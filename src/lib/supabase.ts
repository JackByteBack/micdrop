import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type Session } from '@supabase/supabase-js';
import { useSyncExternalStore } from 'react';
import 'react-native-url-polyfill/auto';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  throw new Error('Missing EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY. Copy .env.example to .env.');
}

if (url.includes('your-project') || anonKey === 'your-anon-key') {
  throw new Error('Fill in the real Supabase URL and anon key in .env, then restart with: npx expo start -c');
}

export const supabase = createClient(url, anonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Session is global, so a tiny module store is enough; no context/provider needed.
let session: Session | null = null;
let ready = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

supabase.auth.getSession().then(({ data }) => {
  session = data.session;
  ready = true;
  notify();
});

supabase.auth.onAuthStateChange((_event, nextSession) => {
  session = nextSession;
  ready = true;
  notify();
});

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const getSession = () => session;
const getReady = () => ready;

export function useAuth() {
  return {
    session: useSyncExternalStore(subscribe, getSession, getSession),
    ready: useSyncExternalStore(subscribe, getReady, getReady),
  };
}
