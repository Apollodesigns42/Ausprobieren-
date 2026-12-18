import { JoinForm } from '@/components/JoinForm';
import { Body, Screen } from '@/components/ui';

export default function Join() {
  return (
    <Screen>
      <Body muted>Gib den 8-stelligen Code ein, den du bekommen hast, oder füge den Einladungslink ein.</Body>
      <JoinForm />
    </Screen>
  );
}
