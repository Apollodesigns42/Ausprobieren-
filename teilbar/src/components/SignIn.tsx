import { useState } from 'react';
import { Button, Card, ErrorText, Field } from '@/components/ui';
import { errorText, isConfigured, supabase } from '@/lib/supabase';

/** Anmeldung ohne Passwort: E-Mail eingeben, 6-stelligen Code aus der Mail eintippen. */
export function SignIn() {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const sendCode = async () => {
    setBusy(true);
    setError('');
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true } });
    setBusy(false);
    if (error) setError(errorText(error));
    else setStep('code');
  };

  const verify = async () => {
    setBusy(true);
    setError('');
    const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' });
    setBusy(false);
    if (error) setError(errorText(error));
  };

  if (!isConfigured) {
    return (
      <Card>
        <ErrorText>
          Die App ist noch nicht mit Supabase verbunden. Trage EXPO_PUBLIC_SUPABASE_URL und EXPO_PUBLIC_SUPABASE_ANON_KEY in die Datei .env ein (siehe README).
        </ErrorText>
      </Card>
    );
  }

  return (
    <Card>
      {step === 'email' ? (
        <>
          <Field
            label="E-Mail"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            placeholder="du@beispiel.de"
            onSubmitEditing={sendCode}
            returnKeyType="send"
          />
          <ErrorText>{error}</ErrorText>
          <Button title="Code senden" onPress={sendCode} busy={busy} disabled={!/\S+@\S+\.\S+/.test(email)} />
        </>
      ) : (
        <>
          <Field
            label={`Code aus der Mail an ${email.trim()}`}
            value={code}
            onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 8))}
            keyboardType="number-pad"
            autoComplete="one-time-code"
            textContentType="oneTimeCode"
            placeholder="123456"
            onSubmitEditing={verify}
          />
          <ErrorText>{error}</ErrorText>
          <Button title="Anmelden" onPress={verify} busy={busy} disabled={code.length < 6} />
          <Button title="Andere E-Mail" kind="ghost" onPress={() => { setStep('email'); setCode(''); setError(''); }} />
        </>
      )}
    </Card>
  );
}
