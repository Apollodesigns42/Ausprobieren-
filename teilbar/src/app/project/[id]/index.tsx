import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BalancesTab } from '@/components/project/BalancesTab';
import { ExpensesTab } from '@/components/project/ExpensesTab';
import { KeysTab } from '@/components/project/KeysTab';
import { MembersTab } from '@/components/project/MembersTab';
import { Button, ErrorText, Loading, Segmented } from '@/components/ui';
import { computeBalances } from '@/lib/balances';
import { useColors } from '@/lib/theme';
import { useProject } from '@/lib/useProject';

type Tab = 'expenses' | 'balances' | 'keys' | 'members';

export default function ProjectScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { data, error, reload } = useProject(id);
  const [tab, setTab] = useState<Tab>('expenses');
  const [refreshing, setRefreshing] = useState(false);

  const balances = useMemo(
    () =>
      data
        ? computeBalances(
            data.members.map((m) => m.id),
            data.expenses.map((e) => ({ payerMemberId: e.payer_member_id, amountCents: e.amount_cents, shares: e.shares })),
          )
        : new Map<string, number>(),
    [data],
  );

  if (!data) {
    return error ? (
      <View style={{ flex: 1, padding: 16, backgroundColor: c.bg }}>
        <ErrorText>{error}</ErrorText>
      </View>
    ) : (
      <Loading />
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen options={{ title: data.project.name }} />
      <View style={{ paddingHorizontal: 16, paddingBottom: 8 }}>
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: 'expenses', label: 'Ausgaben' },
            { value: 'balances', label: 'Salden' },
            { value: 'keys', label: 'Schlüssel' },
            { value: 'members', label: 'Leute' },
          ]}
        />
      </View>
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingTop: 8, gap: 16, paddingBottom: 110 + insets.bottom }}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await reload(); setRefreshing(false); }} />}
      >
        <ErrorText>{error}</ErrorText>
        {tab === 'expenses' ? <ExpensesTab data={data} balances={balances} /> : null}
        {tab === 'balances' ? <BalancesTab data={data} balances={balances} reload={reload} /> : null}
        {tab === 'keys' ? <KeysTab data={data} /> : null}
        {tab === 'members' ? <MembersTab data={data} reload={reload} /> : null}
      </ScrollView>
      {tab === 'expenses' || tab === 'keys' ? (
        <View style={{ position: 'absolute', left: 16, right: 16, bottom: 16 + insets.bottom }}>
          <Button
            title={tab === 'expenses' ? '+ Ausgabe' : '+ Schlüssel'}
            onPress={() =>
              router.push({ pathname: tab === 'expenses' ? '/project/[id]/expense' : '/project/[id]/key', params: { id } })
            }
          />
        </View>
      ) : null}
    </View>
  );
}
