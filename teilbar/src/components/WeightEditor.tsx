import { Pressable, Text, TextInput, View } from 'react-native';
import type { Member } from '@/lib/api';
import { allocate, formatMoney, type Weight } from '@/lib/money';
import { radius, useColors } from '@/lib/theme';
import { Divider } from './ui';

/** Gewicht je Mitglied mit −/+ und freiem Eingabefeld, dazu Prozent und Beispielbetrag. */
export function WeightEditor({
  members,
  weights,
  onChange,
  previewCents,
  currency,
  readOnly,
}: {
  members: Member[];
  weights: Weight[];
  onChange?: (w: Weight[]) => void;
  previewCents: number;
  currency: string;
  readOnly?: boolean;
}) {
  const c = useColors();
  const get = (id: string) => weights.find((w) => w.memberId === id)?.weight ?? 0;
  const total = members.reduce((s, m) => s + get(m.id), 0);
  const shares = total > 0 ? allocate(previewCents, members.map((m) => ({ memberId: m.id, weight: get(m.id) }))) : [];
  const shareOf = (id: string) => shares.find((s) => s.memberId === id)?.amountCents ?? 0;
  const set = (id: string, v: number) =>
    onChange?.(members.map((m) => ({ memberId: m.id, weight: m.id === id ? Math.max(0, Math.round(v * 100) / 100) : get(m.id) })));

  return (
    <View>
      {members.map((m, i) => {
        const w = get(m.id);
        const pct = total > 0 ? (w / total) * 100 : 0;
        return (
          <View key={m.id}>
            {i > 0 ? <Divider /> : null}
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10, gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: w > 0 ? c.ink : c.muted, fontSize: 16, fontWeight: '600' }} numberOfLines={1}>
                  {m.display_name}
                </Text>
                <Text style={{ color: c.muted, fontSize: 13, fontVariant: ['tabular-nums'] }}>
                  {pct.toFixed(1).replace('.', ',')} % · {formatMoney(shareOf(m.id), currency)}
                </Text>
              </View>
              {readOnly ? (
                <Text style={{ color: c.ink, fontWeight: '700', fontSize: 16 }}>{String(w).replace('.', ',')}</Text>
              ) : (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Step label="−" onPress={() => set(m.id, w - 1)} />
                  <TextInput
                    accessibilityLabel={`Gewicht ${m.display_name}`}
                    value={String(w).replace('.', ',')}
                    onChangeText={(t) => {
                      const v = Number(t.replace(',', '.').replace(/[^\d.]/g, ''));
                      if (!Number.isNaN(v)) set(m.id, v);
                    }}
                    keyboardType="decimal-pad"
                    selectTextOnFocus
                    style={{ width: 56, textAlign: 'center', backgroundColor: c.sunk, color: c.ink, borderRadius: radius - 4, paddingVertical: 8, fontSize: 16, fontWeight: '700' }}
                  />
                  <Step label="+" onPress={() => set(m.id, w + 1)} />
                </View>
              )}
            </View>
          </View>
        );
      })}
    </View>
  );
}

function Step({ label, onPress }: { label: string; onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label === '+' ? 'mehr' : 'weniger'}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => ({ width: 36, height: 36, borderRadius: 18, backgroundColor: c.accentSoft, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}
    >
      <Text style={{ color: c.accent, fontSize: 20, fontWeight: '700' }}>{label}</Text>
    </Pressable>
  );
}
