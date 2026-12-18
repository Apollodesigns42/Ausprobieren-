import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { Body, Card } from '@/components/ui';
import type { ProjectData } from '@/lib/api';
import { useColors } from '@/lib/theme';
import { memberName } from './shared';

export function KeysTab({ data }: { data: ProjectData }) {
  const c = useColors();
  return (
    <>
      <Body muted>
        Ein Verteilschlüssel legt fest, wer welchen Anteil trägt – z. B. 2 : 1 : 1 nach Zimmergröße oder 60 % / 40 % nach Einkommen. Jede Ausgabe nutzt einen Schlüssel.
      </Body>
      {data.keys.map((k) => {
        const total = k.weights.reduce((s, w) => s + w.weight, 0);
        const isDefault = k.id === data.project.default_key_id;
        return (
          <Card key={k.id}>
            <Text
              onPress={() => router.push({ pathname: '/project/[id]/key', params: { id: data.project.id, keyId: k.id } })}
              style={{ color: c.ink, fontSize: 17, fontWeight: '700' }}
            >
              {k.name}
              {isDefault ? <Text style={{ color: c.accent, fontSize: 14 }}>  · Standard</Text> : null}
            </Text>
            <View style={{ gap: 6 }}>
              {k.weights.length === 0 ? <Body muted>Niemand zugeordnet</Body> : null}
              {k.weights.map((w) => {
                const pct = total > 0 ? (w.weight / total) * 100 : 0;
                return (
                  <View key={w.memberId} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <Text style={{ color: c.ink, width: 110 }} numberOfLines={1}>
                      {memberName(data, w.memberId)}
                    </Text>
                    <View style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: c.sunk, overflow: 'hidden' }}>
                      <View style={{ width: `${pct}%`, height: 8, backgroundColor: c.accent }} />
                    </View>
                    <Text style={{ color: c.muted, width: 92, textAlign: 'right', fontVariant: ['tabular-nums'] }}>
                      {formatWeight(w.weight)} · {pct.toFixed(pct % 1 ? 1 : 0).replace('.', ',')} %
                    </Text>
                  </View>
                );
              })}
            </View>
            <Text
              onPress={() => router.push({ pathname: '/project/[id]/key', params: { id: data.project.id, keyId: k.id } })}
              style={{ color: c.accent, fontWeight: '700' }}
            >
              Bearbeiten
            </Text>
          </Card>
        );
      })}
    </>
  );
}

export function formatWeight(w: number) {
  return String(Math.round(w * 100) / 100).replace('.', ',');
}
