import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Body, Button, Card, Chip, Chips, ErrorText, Field, Label, Loading, Screen, Segmented } from '@/components/ui';
import { WeightEditor } from '@/components/WeightEditor';
import { deleteExpense, saveExpense } from '@/lib/api';
import { confirm } from '@/lib/confirm';
import { centsToInput, parseAmount, type Weight } from '@/lib/money';
import { errorText } from '@/lib/supabase';
import { useProject } from '@/lib/useProject';

const CUSTOM = 'custom';

function toIsoDate(input: string): string | null {
  const m = input.trim().match(/^(\d{1,2})\.(\d{1,2})\.(\d{2}|\d{4})$/);
  if (!m) return null;
  const y = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
  const d = new Date(Date.UTC(y, Number(m[2]) - 1, Number(m[1])));
  if (d.getUTCDate() !== Number(m[1]) || d.getUTCMonth() !== Number(m[2]) - 1) return null;
  return d.toISOString().slice(0, 10);
}

function fromIsoDate(iso: string) {
  const [y, m, d] = iso.split('-');
  return `${d}.${m}.${y}`;
}

function todayLocal() {
  const d = new Date();
  return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`;
}

export default function ExpenseEditor() {
  const { id, expenseId } = useLocalSearchParams<{ id: string; expenseId?: string }>();
  const { data } = useProject(id);
  const [kind, setKind] = useState<'expense' | 'transfer'>('expense');
  const [title, setTitle] = useState('');
  const [amountText, setAmountText] = useState('');
  const [dateText, setDateText] = useState(todayLocal());
  const [payerId, setPayerId] = useState('');
  const [recipientId, setRecipientId] = useState('');
  const [split, setSplit] = useState<string>(CUSTOM);
  const [customWeights, setCustomWeights] = useState<Weight[]>([]);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!data || ready) return;
    const e = expenseId ? data.expenses.find((x) => x.id === expenseId) : undefined;
    const defaultKey = data.keys.find((k) => k.id === data.project.default_key_id) ?? data.keys[0];
    if (e) {
      setKind(e.kind);
      setTitle(e.title);
      setAmountText(centsToInput(e.amount_cents));
      setDateText(fromIsoDate(e.spent_on));
      setPayerId(e.payer_member_id);
      setRecipientId(e.shares[0]?.memberId ?? '');
      const key = data.keys.find((k) => k.id === e.split_key_id);
      setSplit(key ? key.id : CUSTOM);
      setCustomWeights(data.members.map((m) => ({ memberId: m.id, weight: (e.shares.find((s) => s.memberId === m.id)?.amountCents ?? 0) / 100 })));
    } else {
      setPayerId(data.me?.id ?? data.members[0]?.id ?? '');
      setRecipientId(data.members.find((m) => m.id !== data.me?.id)?.id ?? '');
      setSplit(defaultKey?.id ?? CUSTOM);
      setCustomWeights(data.members.map((m) => ({ memberId: m.id, weight: 1 })));
    }
    setReady(true);
  }, [data, expenseId, ready]);

  if (!data || !ready) return <Loading />;

  const amountCents = parseAmount(amountText);
  const spentOn = toIsoDate(dateText);
  const key = data.keys.find((k) => k.id === split);
  const weights: Weight[] = kind === 'transfer' ? [{ memberId: recipientId, weight: 1 }] : key ? key.weights : customWeights;
  const weightTotal = weights.reduce((s, w) => s + w.weight, 0);
  const cur = data.project.currency;

  const problems = [
    !amountCents ? 'Betrag fehlt' : null,
    !spentOn ? 'Datum als TT.MM.JJJJ' : null,
    kind === 'expense' && !title.trim() ? 'Beschreibung fehlt' : null,
    kind === 'transfer' && (!recipientId || recipientId === payerId) ? 'Empfänger wählen' : null,
    kind === 'expense' && weightTotal <= 0 ? 'Mindestens eine Person muss etwas tragen' : null,
  ].filter(Boolean);

  const save = async () => {
    setBusy(true);
    setError('');
    try {
      await saveExpense(id, {
        id: expenseId ?? null,
        kind,
        title: kind === 'transfer' ? title.trim() || 'Ausgleich' : title,
        amountCents: amountCents!,
        payerId,
        spentOn: spentOn!,
        splitKeyId: kind === 'expense' && key ? key.id : null,
        weights,
      });
      router.back();
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  };

  return (
    <Screen
      footer={
        <>
          {problems.length && amountText ? <Body muted style={{ fontSize: 14, marginBottom: 8 }}>{problems[0]}</Body> : null}
          <Button title="Speichern" onPress={save} busy={busy} disabled={problems.length > 0} />
        </>
      }
    >
      <Stack.Screen options={{ title: expenseId ? 'Bearbeiten' : kind === 'transfer' ? 'Neue Überweisung' : 'Neue Ausgabe' }} />
      <Segmented
        value={kind}
        onChange={setKind}
        options={[
          { value: 'expense', label: 'Ausgabe' },
          { value: 'transfer', label: 'Überweisung' },
        ]}
      />
      <Field
        label={kind === 'transfer' ? 'Notiz (optional)' : 'Wofür?'}
        value={title}
        onChangeText={setTitle}
        placeholder={kind === 'transfer' ? 'Ausgleich' : 'z. B. Wocheneinkauf'}
        autoFocus={!expenseId}
      />
      <Field label={`Betrag (${cur})`} value={amountText} onChangeText={setAmountText} keyboardType="decimal-pad" placeholder="0,00" />
      <Field label="Datum" value={dateText} onChangeText={setDateText} placeholder="TT.MM.JJJJ" keyboardType="numbers-and-punctuation" />

      <Label>{kind === 'transfer' ? 'Von' : 'Bezahlt von'}</Label>
      <Chips>
        {data.members.map((m) => (
          <Chip key={m.id} label={m.display_name} selected={m.id === payerId} onPress={() => setPayerId(m.id)} />
        ))}
      </Chips>

      {kind === 'transfer' ? (
        <>
          <Label>An</Label>
          <Chips>
            {data.members
              .filter((m) => m.id !== payerId)
              .map((m) => (
                <Chip key={m.id} label={m.display_name} selected={m.id === recipientId} onPress={() => setRecipientId(m.id)} />
              ))}
          </Chips>
        </>
      ) : (
        <>
          <Label>Verteilen nach</Label>
          <Chips>
            {data.keys.map((k) => (
              <Chip key={k.id} label={k.name} selected={split === k.id} onPress={() => setSplit(k.id)} />
            ))}
            <Chip label="Individuell" selected={split === CUSTOM} onPress={() => setSplit(CUSTOM)} />
          </Chips>
          <Card style={{ paddingVertical: 4 }}>
            <WeightEditor
              members={data.members}
              weights={weights}
              onChange={setCustomWeights}
              readOnly={split !== CUSTOM}
              previewCents={amountCents ?? 0}
              currency={cur}
            />
          </Card>
          {split !== CUSTOM ? (
            <Body muted style={{ fontSize: 14 }}>Die Gewichte kommen aus dem Schlüssel. Ändern unter „Schlüssel“ oder hier „Individuell“ wählen.</Body>
          ) : (
            <Body muted style={{ fontSize: 14 }}>Gewichte nur für diese Ausgabe. Tipp: Beträge direkt als Gewicht eintragen.</Body>
          )}
        </>
      )}

      <ErrorText>{error}</ErrorText>
      {expenseId ? (
        <Button
          title="Löschen"
          kind="danger"
          onPress={async () => {
            if (!(await confirm('Eintrag löschen?', `„${title || 'Ausgleich'}“ wird für alle gelöscht.`))) return;
            try {
              await deleteExpense(expenseId);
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
