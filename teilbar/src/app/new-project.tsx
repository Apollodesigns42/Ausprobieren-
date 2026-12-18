import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Body, Button, Chip, Chips, ErrorText, Field, Label, Screen } from '@/components/ui';
import { createProject, getMyName } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { errorText } from '@/lib/supabase';

const CURRENCIES = ['EUR', 'CHF', 'USD', 'GBP', 'SEK', 'DKK', 'PLN', 'CZK'];

export default function NewProject() {
  const { session } = useAuth();
  const [name, setName] = useState('');
  const [myName, setMyName] = useState('');
  const [currency, setCurrency] = useState('EUR');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    getMyName(session!.user.id).then((n) => setMyName((v) => v || n));
  }, [session]);

  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      const id = await createProject(name, currency, myName);
      router.dismiss();
      router.push({ pathname: '/project/[id]', params: { id } });
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  };

  return (
    <Screen footer={<Button title="Projekt anlegen" onPress={submit} busy={busy} disabled={!name.trim() || !myName.trim()} />}>
      <Field label="Name des Projekts" value={name} onChangeText={setName} placeholder="z. B. WG Lindenstraße" autoFocus />
      <Field label="Dein Name im Projekt" value={myName} onChangeText={setMyName} placeholder="Vorname" />
      <Label>Währung</Label>
      <Chips>
        {CURRENCIES.map((cur) => (
          <Chip key={cur} label={cur} selected={cur === currency} onPress={() => setCurrency(cur)} />
        ))}
      </Chips>
      <Body muted>
        Das Projekt startet mit dem Schlüssel „Gleichmäßig“. Weitere Schlüssel – etwa nach Zimmergröße oder Einkommen – legst du danach unter „Schlüssel“ an.
      </Body>
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}
