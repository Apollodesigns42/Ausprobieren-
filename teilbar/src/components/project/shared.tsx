import { Text } from 'react-native';
import type { ProjectData } from '@/lib/api';
import { formatMoney } from '@/lib/money';
import { useColors } from '@/lib/theme';

export function memberName(data: Pick<ProjectData, 'members'>, id: string) {
  return data.members.find((m) => m.id === id)?.display_name ?? '–';
}

export function Amount({ cents, currency, signed, size = 16 }: { cents: number; currency: string; signed?: boolean; size?: number }) {
  const c = useColors();
  const color = !signed || cents === 0 ? c.ink : cents > 0 ? c.plus : c.minus;
  return (
    <Text style={{ color, fontSize: size, fontWeight: '700', fontVariant: ['tabular-nums'] }}>
      {signed && cents > 0 ? '+' : ''}
      {formatMoney(cents, currency)}
    </Text>
  );
}

export function formatDate(iso: string) {
  const [y, m, d] = iso.split('-');
  return `${d}.${m}.${y}`;
}
