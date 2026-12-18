import { useLocalSearchParams } from 'expo-router';
import { JoinForm } from '@/components/JoinForm';
import { SignIn } from '@/components/SignIn';
import { Body, Screen } from '@/components/ui';
import { useAuth } from '@/lib/auth';

export default function InviteLink() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const { session } = useAuth();
  return (
    <Screen>
      {session ? (
        <JoinForm initialCode={code ?? ''} />
      ) : (
        <>
          <Body muted>Du wurdest in ein Projekt eingeladen. Melde dich zuerst an – danach geht es hier weiter.</Body>
          <SignIn />
        </>
      )}
    </Screen>
  );
}
