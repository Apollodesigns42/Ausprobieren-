import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Switch, View } from 'react-native';
import { Body, Button, Card, ErrorText, Field, Label, Loading, Screen } from '@/components/ui';
import { WeightEditor } from '@/components/WeightEditor';
import { deleteSplitKey, saveSplitKey } from '@/lib/api';
import { confirm } from '@/lib/confirm';
import type { Weight } from '@/lib/money';
import { errorText } from '@/lib/supabase';
import { useColors } from '@/lib/theme';
import { useProject } from '@/lib/useProject';

const PRESETS: { label: string; build: (n: number) => number[] }[] = [
  { label: 'Alle gleich', build: (n) => Array(n).fill(1) },
  { label: 'Prozent (100)', build: (n) => Array.from({ length: n }, (_, i) => Math.floor(100 / n) + (i < 100 % n ? 1 : 0)) },
];

export default function KeyEditor() {
  const { id, keyId } = useLocalSearchParams<{ id: string; keyId?: string }>();
  const c = useColors();
  const { data } = useProject(id);
  const [name, setName] = useState('');
  const [weights, setWeights] = useState<Weight[]>([]);
  const [autoInclude, setAutoInclude] = useState(false);
  const [makeDefault, setMakeDefault] = useState(false);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!data || ready) return;
    const existing = keyId ? data.keys.find((k) => k.id === keyId) : undefined;
    if (existing) {
      setName(existing.name);
      setWeights(existing.weights);
      setAutoInclude(existing.auto_include);
      setMakeDefault(data.project.default_key_id === existing.id);
    } else {
      setWeights(data.members.map((m) => ({ memberId: m.id, weight: 1 })));
    }
    setReady(true);
  }, [data, keyId, ready]);

  if (!data || !ready) return <Loading />;
  const isDefault = keyId && data.project.default_key_id === keyId;
  const total = weights.reduce((s, w) => s + w.weight, 0);

  const save = async () => {
    setBusy(true);
    setError('');
    try {
      await saveSplitKey(id, keyId ?? null, name, autoInclude, weights, makeDefault);
      router.back();
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  };

  return (
    <Screen footer={<Button title="Speichern" onPress={save} busy={busy} disabled={!name.trim() || total <= 0} />}>
      <Stack.Screen options={{ title: keyId ? 'Schlüssel bearbeiten' : 'Neuer Schlüssel' }} />
      <Field label="Name" value={name} onChangeText={setName} placeholder="z. B. Nach Zimmergröße" autoFocus={!keyId} />

      <Label>Anteile</Label>
      <Body muted style={{ fontSize: 14 }}>
        Die Zahlen sind Gewichte: 2 zahlt doppelt so viel wie 1, 0 zahlt nichts. Du kannst auch Prozent eintragen.
      </Body>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {PRESETS.map((p) => (
          <Button
            key={p.label}
            small
            kind="secondary"
            title={p.label}
            onPress={() => {
              const vals = p.build(data.members.length);
              setWeights(data.members.map((m, i) => ({ memberId: m.id, weight: vals[i] })));
            }}
          />
        ))}
      </View>
      <Card style={{ paddingVertical: 4 }}>
        <WeightEditor members={data.members} weights={weights} onChange={setWeights} previewCents={10000} currency={data.project.currency} />
      </Card>
      <Body muted style={{ fontSize: 13 }}>Beträge zeigen, wie 100 {data.project.currency} verteilt würden.</Body>

      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Body>Neue Mitglieder automatisch aufnehmen</Body>
            <Body muted style={{ fontSize: 14 }}>Wer neu dazukommt, bekommt hier Gewicht 1.</Body>
          </View>
          <Switch value={autoInclude} onValueChange={setAutoInclude} trackColor={{ true: c.accent }} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Body>Standard für neue Ausgaben</Body>
          </View>
          <Switch value={makeDefault} onValueChange={setMakeDefault} disabled={Boolean(isDefault)} trackColor={{ true: c.accent }} />
        </View>
      </Card>

      <Body muted style={{ fontSize: 14 }}>
        Änderungen gelten für neue Ausgaben und für Ausgaben, die du danach bearbeitest. Bereits gespeicherte Ausgaben behalten ihre Aufteilung.
      </Body>
      <ErrorText>{error}</ErrorText>

      {keyId && data.keys.length > 1 ? (
        <Button
          title="Schlüssel löschen"
          kind="danger"
          onPress={async () => {
            if (!(await confirm('Schlüssel löschen?', 'Ausgaben, die ihn nutzen, behalten ihre Aufteilung und gelten danach als „Individuell“.'))) return;
            try {
              await deleteSplitKey(keyId);
              router.back();
            } catch (e) {
              setError(errorText(e));
            }
          }}
        />
      ) : null}
    </Screen>
  );
}
