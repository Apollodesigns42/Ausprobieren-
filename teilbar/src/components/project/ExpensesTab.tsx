import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { Body, Card, Divider, Empty, Label, Row } from '@/components/ui';
import type { ProjectData } from '@/lib/api';
import { useColors } from '@/lib/theme';
import { Amount, formatDate, memberName } from './shared';

export function ExpensesTab({ data, balances }: { data: ProjectData; balances: Map<string, number> }) {
  const c = useColors();
  const cur = data.project.currency;
  const total = data.expenses.filter((e) => e.kind === 'expense').reduce((s, e) => s + e.amount_cents, 0);
  const myShare = data.me
    ? data.expenses.filter((e) => e.kind === 'expense').reduce((s, e) => s + (e.shares.find((x) => x.memberId === data.me!.id)?.amountCents ?? 0), 0)
    : 0;
  const myBalance = data.me ? balances.get(data.me.id) ?? 0 : 0;
  const keyName = (id: string | null) => (id ? data.keys.find((k) => k.id === id)?.name ?? 'Schlüssel gelöscht' : 'Individuell');

  return (
    <>
      <Card style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <View style={{ gap: 2 }}>
          <Label>Gesamt</Label>
          <Amount cents={total} currency={cur} size={18} />
        </View>
        <View style={{ gap: 2 }}>
          <Label>Dein Anteil</Label>
          <Amount cents={myShare} currency={cur} size={18} />
        </View>
        <View style={{ gap: 2, alignItems: 'flex-end' }}>
          <Label>Dein Saldo</Label>
          <Amount cents={myBalance} currency={cur} signed size={18} />
        </View>
      </Card>

      {data.expenses.length === 0 ? (
        <Empty title="Noch keine Ausgaben" text="Trage die erste Ausgabe ein. Sie wird nach dem Standardschlüssel des Projekts verteilt – oder nach einem anderen, den du auswählst." />
      ) : (
        <Card style={{ paddingVertical: 4 }}>
          {data.expenses.map((e, i) => {
            const mine = data.me ? e.shares.find((s) => s.memberId === data.me!.id)?.amountCents ?? 0 : 0;
            const transfer = e.kind === 'transfer';
            return (
              <View key={e.id}>
                {i > 0 ? <Divider /> : null}
                <Row onPress={() => router.push({ pathname: '/project/[id]/expense', params: { id: data.project.id, expenseId: e.id } })}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={{ color: c.ink, fontSize: 16, fontWeight: '600' }} numberOfLines={1}>
                      {transfer ? '↔ ' : ''}
                      {e.title}
                    </Text>
                    <Body muted style={{ fontSize: 14 }}>
                      {transfer
                        ? `${memberName(data, e.payer_member_id)} → ${memberName(data, e.shares[0]?.memberId ?? '')}`
                        : `${memberName(data, e.payer_member_id)} hat bezahlt · ${keyName(e.split_key_id)}`}
                      {' · '}
                      {formatDate(e.spent_on)}
                    </Body>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Amount cents={e.amount_cents} currency={cur} />
                    {!transfer && mine > 0 ? <Body muted style={{ fontSize: 13 }}>du: {(mine / 100).toFixed(2).replace('.', ',')}</Body> : null}
                  </View>
                </Row>
              </View>
            );
          })}
        </Card>
      )}
    </>
  );
}
