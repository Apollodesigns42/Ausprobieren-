import * as Linking from 'expo-linking';
import { Share } from 'react-native';

/**
 * Link zur Einladung. Mit EXPO_PUBLIC_INVITE_BASE_URL (z. B. https://teilbar.example)
 * entsteht ein normaler https-Link (Universal/App Link), sonst der App-eigene teilbar://-Link.
 */
export function inviteUrl(code: string): string {
  const base = process.env.EXPO_PUBLIC_INVITE_BASE_URL;
  if (base) return `${base.replace(/\/$/, '')}/invite/${code}`;
  return Linking.createURL(`invite/${code}`);
}

export async function shareInvite(code: string, projectName: string, forName?: string | null) {
  const url = inviteUrl(code);
  const who = forName ? ` als „${forName}“` : '';
  await Share.share({
    message: `Komm in mein Teilbar-Projekt „${projectName}“${who}: ${url}\n\nOder in der App unter „Beitreten“ den Code ${code} eingeben.`,
    url,
  });
}

/** Code aus eingefügtem Text oder Link herausziehen. */
export function extractCode(text: string): string {
  const m = text.match(/invite\/([A-Za-z0-9]{6,})/);
  return (m ? m[1] : text).replace(/[^A-Za-z0-9]/g, '').toUpperCase();
}
