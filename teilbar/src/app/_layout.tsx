import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Loading } from '@/components/ui';
import { AuthProvider, useAuth } from '@/lib/auth';
import { useColors } from '@/lib/theme';

function RootStack() {
  const { session, loading } = useAuth();
  const c = useColors();
  const scheme = useColorScheme();
  if (loading) return <Loading />;
  const signedIn = Boolean(session);
  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: c.bg },
          headerTintColor: c.accent,
          headerTitleStyle: { color: c.ink, fontWeight: '700' },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: c.bg },
          headerBackTitle: 'Zurück',
        }}
      >
        <Stack.Protected guard={signedIn}>
          <Stack.Screen name="index" options={{ title: 'Projekte' }} />
          <Stack.Screen name="new-project" options={{ title: 'Neues Projekt', presentation: 'modal' }} />
          <Stack.Screen name="join" options={{ title: 'Beitreten', presentation: 'modal' }} />
          <Stack.Screen name="project/[id]/index" options={{ title: '' }} />
          <Stack.Screen name="project/[id]/expense" options={{ title: 'Ausgabe', presentation: 'modal' }} />
          <Stack.Screen name="project/[id]/key" options={{ title: 'Verteilschlüssel', presentation: 'modal' }} />
        </Stack.Protected>
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="login" options={{ headerShown: false }} />
        </Stack.Protected>
        {/* Einladungslinks funktionieren auch abgemeldet; der Bildschirm fragt dann nach der Anmeldung. */}
        <Stack.Screen name="invite/[code]" options={{ title: 'Einladung' }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <RootStack />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
