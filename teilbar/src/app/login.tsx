import { Text, View } from 'react-native';
import { SignIn } from '@/components/SignIn';
import { Body, Screen } from '@/components/ui';
import { useColors } from '@/lib/theme';

export default function Login() {
  const c = useColors();
  return (
    <Screen>
      <View style={{ paddingTop: 64, paddingBottom: 16, gap: 8 }}>
        <Text style={{ color: c.accent, fontSize: 40, fontWeight: '800', letterSpacing: -1 }}>Teilbar</Text>
        <Body muted>Gemeinsame Ausgaben fair aufteilen – mit festen Verteilschlüsseln für jedes Projekt.</Body>
      </View>
      <SignIn />
    </Screen>
  );
}
