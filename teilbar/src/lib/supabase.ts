import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

export const isConfigured = Boolean(url && anonKey);

export const supabase = createClient(url || 'http://localhost:54321', anonKey || 'missing-key', {
  auth: {
    storage: Platform.OS === 'web' && typeof window === 'undefined' ? undefined : AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Token nur erneuern, solange die App im Vordergrund ist.
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}

/** Supabase-Fehler in einen lesbaren Satz verwandeln. */
export function errorText(e: unknown): string {
  if (!e) return 'Unbekannter Fehler';
  if (typeof e === 'string') return e;
  const msg = (e as { message?: string }).message ?? String(e);
  if (/Failed to fetch|Network request failed/i.test(msg)) return 'Keine Verbindung zum Server.';
  if (/violates foreign key constraint.*expense_shares|expenses_payer/i.test(msg))
    return 'Dieses Mitglied kommt in Ausgaben vor und kann nicht gelöscht werden.';
  return msg;
}
