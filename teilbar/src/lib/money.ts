// Beträge werden überall als ganze Cent geführt.

export type Weight = { memberId: string; weight: number };
export type Share = { memberId: string; amountCents: number };

/**
 * Teilt einen Betrag nach Gewichten auf (z. B. 2:1:1) und verteilt Restcents nach
 * dem größten Rest, damit die Summe immer exakt stimmt. Bei Gleichstand bekommt
 * zuerst, wer weiter vorne in der Liste steht.
 */
export function allocate(amountCents: number, weights: Weight[]): Share[] {
  if (!Number.isInteger(amountCents) || amountCents < 0) throw new Error('Betrag muss ganze Cent ≥ 0 sein');
  const active = weights.filter((w) => w.weight > 0);
  const total = active.reduce((s, w) => s + w.weight, 0);
  if (total <= 0) throw new Error('Mindestens ein Gewicht muss größer als 0 sein');

  const raw = active.map((w, i) => {
    const exact = (amountCents * w.weight) / total;
    const floor = Math.floor(exact + 1e-9);
    return { i, memberId: w.memberId, floor, rest: exact - floor };
  });
  let left = amountCents - raw.reduce((s, r) => s + r.floor, 0);
  const order = [...raw].sort((a, b) => b.rest - a.rest || a.i - b.i);
  for (const r of order) {
    if (left <= 0) break;
    r.floor += 1;
    left -= 1;
  }
  return raw.map((r) => ({ memberId: r.memberId, amountCents: r.floor }));
}

/** Liest "12,50", "12.5", "1.234,56" oder "1,234.56" als Cent. Gibt null bei Unsinn. */
export function parseAmount(input: string): number | null {
  let s = input.replace(/[\s€]/g, '');
  if (!s) return null;
  const lastComma = s.lastIndexOf(',');
  const lastDot = s.lastIndexOf('.');
  let decimal: ',' | '.' | null = null;
  if (lastComma >= 0 && lastDot >= 0) {
    decimal = lastComma > lastDot ? ',' : '.';
  } else if (lastComma >= 0 || lastDot >= 0) {
    const sep = lastComma >= 0 ? ',' : '.';
    const parts = s.split(sep);
    // Genau ein Trenner mit 1–2 Ziffern dahinter ist Dezimaltrenner, sonst Tausender.
    if (parts.length === 2 && parts[1].length <= 2) decimal = sep;
  }
  const thousand = decimal === ',' ? '.' : decimal === '.' ? ',' : null;
  if (thousand) s = s.split(thousand).join('');
  else if (!decimal) s = s.replace(/[.,]/g, '');
  if (decimal) s = s.replace(decimal, '.');
  if (!/^\d+(\.\d{0,2})?$/.test(s)) return null;
  const [int, frac = ''] = s.split('.');
  return Number(int) * 100 + Number((frac + '00').slice(0, 2));
}

export function formatMoney(cents: number, currency = 'EUR'): string {
  try {
    return new Intl.NumberFormat('de-DE', { style: 'currency', currency }).format(cents / 100);
  } catch {
    return `${(cents / 100).toFixed(2).replace('.', ',')} ${currency}`;
  }
}

/** Für Eingabefelder: 1250 -> "12,50" */
export function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2).replace('.', ',');
}
