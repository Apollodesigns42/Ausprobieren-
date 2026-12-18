import { useState } from 'react';
import { Text, View } from 'react-native';
import { Body, Button, Card, Divider, ErrorText, Label, Row, Avatar } from '@/components/ui';
import { saveExpense, type ProjectData } from '@/lib/api';
import { suggestTransfers } from '@/lib/balances';
import { formatMoney } from '@/lib/money';
import { errorText } from '@/lib/supabase';
import { useColors } from '@/lib/theme';
import { Amount, memberName } from './shared';

export function BalancesTab({ data, balances, reload }: { data: ProjectData; balances: Map<string, number>; reload: () => Promise<void> }) {
  const c = useColors();
  const cur = data.project.currency;
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState('');
  const transfers = suggestTransfers(balances);
  const max = Math.max(1, ...[...balances.values()].map(Math.abs));
  const today = new Date().toISOString().slice(0, 10);

  const markPaid = async (i: number) => {
    const t = transfers[i];
    setBusy(i);
    setError('');
    try {
      await saveExpense(data.project.id, {
        id: null,
        kind: 'transfer',
        title: 'Ausgleich',
        amountCents: t.amountCents,
        payerId: t.from,
        spentOn: today,
        splitKeyId: null,
        weights: [{ memberId: t.to, weight: 1 }],
      });
      await reload();
    } catch (e) {
      setError(errorText(e));
    }
    setBusy(null);
  };

  return (
    <>
      <Card style={{ paddingVertical: 4 }}>
        {data.members.map((m, i) => {
          const v = balances.get(m.id) ?? 0;
          return (
            <View key={m.id}>
              {i > 0 ? <Divider /> : null}
              <Row>
                <Avatar name={m.display_name} linked={Boolean(m.user_id)} />
                <View style={{ flex: 1, gap: 6 }}>
                  <Text style={{ color: c.ink, fontSize: 16, fontWeight: '600' }}>
                    {m.display_name}
                    {m.id === data.me?.id ? ' (du)' : ''}
                  </Text>
                  <View style={{ height: 6, borderRadius: 3, backgroundColor: c.sunk, overflow: 'hidden' }}>
                    <View
                      style={{
                        width: `${(Math.abs(v) / max) * 100}%`,
                        height: 6,
                        borderRadius: 3,
                        backgroundColor: v >= 0 ? c.plus : c.minus,
                      }}
                    />
                  </View>
                </View>
                <Amount cents={v} currency={cur} signed />
              </Row>
            </View>
          );
        })}
      </Card>

      <Label>So wird ausgeglichen</Label>
      {transfers.length === 0 ? (
        <Card>
          <Body>Alles ausgeglichen. 🎉</Body>
        </Card>
      ) : (
        <Card style={{ paddingVertical: 4 }}>
          {transfers.map((t, i) => (
            <View key={`${t.from}-${t.to}`}>
              {i > 0 ? <Divider /> : null}
              <Row style={{ flexWrap: 'wrap' }}>
                <View style={{ flex: 1, minWidth: 180 }}>
                  <Body>
                    <Body style={{ fontWeight: '700' }}>{memberName(data, t.from)}</Body> zahlt{' '}
                    <Body style={{ fontWeight: '700' }}>{memberName(data, t.to)}</Body>
                  </Body>
                  <Body style={{ fontWeight: '700', fontSize: 18 }}>{formatMoney(t.amountCents, cur)}</Body>
                </View>
                <Button title="Erledigt" kind="secondary" small busy={busy === i} disabled={busy !== null} onPress={() => markPaid(i)} />
              </Row>
            </View>
          ))}
        </Card>
      )}
      <ErrorText>{error}</ErrorText>
      <Body muted style={{ fontSize: 14 }}>
        „Erledigt“ trägt die Zahlung als Ausgleich ein. Positive Salden bekommen Geld, negative schulden Geld.
      </Body>
    </>
  );
}
