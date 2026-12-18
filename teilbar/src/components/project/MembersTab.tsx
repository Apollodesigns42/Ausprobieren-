import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Avatar, Body, Button, Card, Chip, Chips, Divider, ErrorText, Field, Label, Row } from '@/components/ui';
import { addPlaceholder, createInvite, deleteMember, deleteProject, leaveProject, renameMember, renameProject, type Member, type ProjectData } from '@/lib/api';
import { confirm } from '@/lib/confirm';
import { shareInvite } from '@/lib/invite';
import { errorText } from '@/lib/supabase';
import { useColors } from '@/lib/theme';

export function MembersTab({ data, reload }: { data: ProjectData; reload: () => Promise<void> }) {
  const c = useColors();
  const [newName, setNewName] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [projectName, setProjectName] = useState(data.project.name);
  const [error, setError] = useState('');
  const [lastCode, setLastCode] = useState<{ code: string; forName: string | null } | null>(null);
  const isOwner = data.me?.role === 'owner';

  const run = async (fn: () => Promise<unknown>) => {
    setError('');
    try {
      await fn();
      await reload();
    } catch (e) {
      setError(errorText(e));
    }
  };

  const invite = (m: Member | null) =>
    run(async () => {
      const code = await createInvite(data.project.id, m?.id ?? null);
      setLastCode({ code, forName: m?.display_name ?? null });
      await shareInvite(code, data.project.name, m?.display_name);
    });

  return (
    <>
      <Card style={{ paddingVertical: 4 }}>
        {data.members.map((m, i) => (
          <View key={m.id}>
            {i > 0 ? <Divider /> : null}
            {editing === m.id ? (
              <View style={{ paddingVertical: 12, gap: 8 }}>
                <Field value={editName} onChangeText={setEditName} autoFocus />
                <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                  <Button small title="Speichern" disabled={!editName.trim()} onPress={() => run(async () => { await renameMember(m.id, editName); setEditing(null); })} />
                  <Button small kind="ghost" title="Abbrechen" onPress={() => setEditing(null)} />
                  {!m.user_id ? (
                    <Button
                      small
                      kind="danger"
                      title="Entfernen"
                      onPress={async () => {
                        if (await confirm('Platzhalter entfernen?', `„${m.display_name}“ wird aus dem Projekt und allen Schlüsseln entfernt.`))
                          run(async () => { await deleteMember(m.id); setEditing(null); });
                      }}
                    />
                  ) : null}
                </View>
              </View>
            ) : (
              <Row onPress={() => { setEditing(m.id); setEditName(m.display_name); }}>
                <Avatar name={m.display_name} linked={Boolean(m.user_id)} />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: c.ink, fontSize: 16, fontWeight: '600' }}>
                    {m.display_name}
                    {m.id === data.me?.id ? ' (du)' : ''}
                  </Text>
                  <Body muted style={{ fontSize: 14 }}>
                    {m.user_id ? (m.role === 'owner' ? 'Verwaltet das Projekt' : 'Dabei') : 'Platzhalter – noch nicht eingeladen'}
                  </Body>
                </View>
                {!m.user_id ? <Button small kind="secondary" title="Einladen" onPress={() => invite(m)} /> : null}
              </Row>
            )}
          </View>
        ))}
      </Card>

      <Button title="Einladungslink teilen" onPress={() => invite(null)} />
      {lastCode ? (
        <Card>
          <Body muted>
            Code{lastCode.forName ? ` für ${lastCode.forName}` : ''} (14 Tage gültig{lastCode.forName ? ', einmalig' : ''}):
          </Body>
          <Text selectable style={{ color: c.ink, fontSize: 28, fontWeight: '800', letterSpacing: 4 }}>
            {lastCode.code}
          </Text>
        </Card>
      ) : null}
      <Body muted style={{ fontSize: 14 }}>
        Ein allgemeiner Link nimmt beliebig viele Leute auf. Für einen Platzhalter erzeugt „Einladen“ einen Link, mit dem genau diese Person seinen Platz samt Ausgaben übernimmt.
      </Body>

      <Label>Platzhalter hinzufügen</Label>
      <Card>
        <Body muted>Für Leute ohne App – du kannst sie später einladen.</Body>
        <Field value={newName} onChangeText={setNewName} placeholder="Name" onSubmitEditing={() => newName.trim() && run(async () => { await addPlaceholder(data.project.id, newName); setNewName(''); })} />
        <Button title="Hinzufügen" kind="secondary" disabled={!newName.trim()} onPress={() => run(async () => { await addPlaceholder(data.project.id, newName); setNewName(''); })} />
      </Card>

      <ErrorText>{error}</ErrorText>

      <Label>Projekt</Label>
      <Card>
        <Field label="Name" value={projectName} onChangeText={setProjectName} />
        {projectName.trim() && projectName.trim() !== data.project.name ? (
          <Button title="Umbenennen" kind="secondary" onPress={() => run(() => renameProject(data.project.id, projectName, data.project.currency))} />
        ) : null}
        <Chips>
          {['EUR', 'CHF', 'USD', 'GBP'].map((cur) => (
            <Chip key={cur} label={cur} selected={cur === data.project.currency} onPress={() => run(() => renameProject(data.project.id, data.project.name, cur))} />
          ))}
        </Chips>
        <Button
          title="Projekt verlassen"
          kind="ghost"
          onPress={async () => {
            if (await confirm('Projekt verlassen?', 'Dein Platz bleibt als Platzhalter erhalten, damit die Abrechnung stimmt.', 'Verlassen'))
              run(async () => { await leaveProject(data.project.id); router.dismissTo('/'); });
          }}
        />
        {isOwner ? (
          <Button
            title="Projekt löschen"
            kind="danger"
            onPress={async () => {
              if (await confirm('Projekt löschen?', 'Alle Ausgaben, Schlüssel und Mitglieder werden für alle gelöscht.'))
                run(async () => { await deleteProject(data.project.id); router.dismissTo('/'); });
            }}
          />
        ) : null}
      </Card>
    </>
  );
}
