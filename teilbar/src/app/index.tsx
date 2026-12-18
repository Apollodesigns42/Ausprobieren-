import { router, Stack, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Body, Button, Card, Divider, Empty, ErrorText, Field, Label, Row } from '@/components/ui';
import { getMyName, listProjects, setMyName, type Project } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { errorText, supabase } from '@/lib/supabase';
import { useColors } from '@/lib/theme';

export default function Projects() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { session } = useAuth();
  const userId = session!.user.id;
  const [projects, setProjects] = useState<(Project & { memberCount: number })[] | null>(null);
  const [name, setName] = useState('');
  const [savedName, setSavedName] = useState('');
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [p, n] = await Promise.all([listProjects(), getMyName(userId)]);
      setProjects(p);
      setName(n);
      setSavedName(n);
      setError('');
    } catch (e) {
      setError(errorText(e));
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.bg }}
      contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 32 + insets.bottom }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}
    >
      <Stack.Screen options={{ title: 'Projekte' }} />
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Button title="Neues Projekt" onPress={() => router.push('/new-project')} />
        </View>
        <View style={{ flex: 1 }}>
          <Button title="Beitreten" kind="secondary" onPress={() => router.push('/join')} />
        </View>
      </View>
      <ErrorText>{error}</ErrorText>

      {projects && projects.length === 0 ? (
        <Empty
          title="Noch keine Projekte"
          text="Lege ein Projekt an – etwa für die WG, den Urlaub oder das Vereinsfest – oder tritt mit einem Einladungscode bei."
        />
      ) : null}

      {projects && projects.length > 0 ? (
        <Card style={{ paddingVertical: 4 }}>
          {projects.map((p, i) => (
            <View key={p.id}>
              {i > 0 ? <Divider /> : null}
              <Row onPress={() => router.push({ pathname: '/project/[id]', params: { id: p.id } })}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: c.ink, fontSize: 17, fontWeight: '700' }}>{p.name}</Text>
                  <Body muted>
                    {p.memberCount} {p.memberCount === 1 ? 'Person' : 'Personen'} · {p.currency}
                  </Body>
                </View>
                <Text style={{ color: c.muted, fontSize: 22 }}>›</Text>
              </Row>
            </View>
          ))}
        </Card>
      ) : null}

      <Label>Dein Konto</Label>
      <Card>
        <Body muted>{session!.user.email}</Body>
        <Field label="Dein Name (Vorschlag für neue Projekte)" value={name} onChangeText={setName} placeholder="Vorname" />
        {name.trim() !== savedName ? (
          <Button
            title="Name speichern"
            kind="secondary"
            onPress={async () => {
              try {
                await setMyName(userId, name);
                setSavedName(name.trim());
              } catch (e) {
                setError(errorText(e));
              }
            }}
          />
        ) : null}
        <Button title="Abmelden" kind="ghost" onPress={() => supabase.auth.signOut()} />
      </Card>
    </ScrollView>
  );
}
