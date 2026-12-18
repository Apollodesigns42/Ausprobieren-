import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Body, Button, Card, ErrorText, Field } from '@/components/ui';
import { acceptInvite, getMyName, previewInvite, type InvitePreview } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { extractCode } from '@/lib/invite';
import { errorText } from '@/lib/supabase';

/** Code prüfen, Vorschau zeigen, beitreten. Wird vom Beitreten-Dialog und vom Einladungslink benutzt. */
export function JoinForm({ initialCode = '' }: { initialCode?: string }) {
  const { session } = useAuth();
  const [code, setCode] = useState(extractCode(initialCode));
  const [preview, setPreview] = useState<InvitePreview | null | undefined>(undefined);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (session) getMyName(session.user.id).then((n) => setName((v) => v || n));
  }, [session]);

  useEffect(() => {
    setPreview(undefined);
    setError('');
    if (code.length < 8) return;
    let cancelled = false;
    previewInvite(code)
      .then((p) => {
        if (cancelled) return;
        setPreview(p);
        if (p?.member_name) setName(p.member_name);
      })
      .catch((e) => !cancelled && setError(errorText(e)));
    return () => {
      cancelled = true;
    };
  }, [code]);

  const join = async () => {
    setBusy(true);
    setError('');
    try {
      const id = await acceptInvite(code, name);
      router.dismissAll();
      router.replace('/');
      router.push({ pathname: '/project/[id]', params: { id } });
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  };

  return (
    <Card>
      <Field
        label="Einladungscode oder Link"
        value={code}
        onChangeText={(t) => setCode(extractCode(t).slice(0, 8))}
        autoCapitalize="characters"
        autoCorrect={false}
        placeholder="ABCD2345"
        style={{ letterSpacing: 3, fontWeight: '700' }}
      />
      {preview === null ? <ErrorText>Diesen Code gibt es nicht.</ErrorText> : null}
      {preview ? (
        <>
          <Body>
            Projekt: <Body style={{ fontWeight: '700' }}>{preview.project_name}</Body>
          </Body>
          {preview.member_name ? <Body muted>Du übernimmst den Platz von „{preview.member_name}“ samt bisherigen Ausgaben.</Body> : null}
          {!preview.valid ? <ErrorText>Diese Einladung ist abgelaufen oder wurde schon benutzt.</ErrorText> : null}
          <Field label="Dein Name im Projekt" value={name} onChangeText={setName} placeholder="Vorname" />
          <Button title="Beitreten" onPress={join} busy={busy} disabled={!preview.valid || !name.trim()} />
        </>
      ) : null}
      <ErrorText>{error}</ErrorText>
    </Card>
  );
}
