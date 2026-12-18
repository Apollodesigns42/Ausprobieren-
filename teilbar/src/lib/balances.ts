export type ExpenseForBalance = {
  payerMemberId: string;
  amountCents: number;
  shares: { memberId: string; amountCents: number }[];
};

export type Transfer = { from: string; to: string; amountCents: number };

/** Saldo je Mitglied: positiv = bekommt Geld, negativ = schuldet Geld. */
export function computeBalances(memberIds: string[], expenses: ExpenseForBalance[]): Map<string, number> {
  const bal = new Map<string, number>(memberIds.map((id) => [id, 0]));
  const add = (id: string, v: number) => bal.set(id, (bal.get(id) ?? 0) + v);
  for (const e of expenses) {
    add(e.payerMemberId, e.amountCents);
    for (const s of e.shares) add(s.memberId, -s.amountCents);
  }
  return bal;
}

/**
 * Schlägt Ausgleichszahlungen vor: wer am meisten schuldet, zahlt an den,
 * der am meisten bekommt. Ergibt höchstens n−1 Überweisungen.
 */
export function suggestTransfers(balances: Map<string, number>): Transfer[] {
  const debtors = [...balances].filter(([, v]) => v < 0).map(([id, v]) => ({ id, v: -v }));
  const creditors = [...balances].filter(([, v]) => v > 0).map(([id, v]) => ({ id, v }));
  debtors.sort((a, b) => b.v - a.v || a.id.localeCompare(b.id));
  creditors.sort((a, b) => b.v - a.v || a.id.localeCompare(b.id));
  const out: Transfer[] = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const amount = Math.min(debtors[i].v, creditors[j].v);
    if (amount > 0) out.push({ from: debtors[i].id, to: creditors[j].id, amountCents: amount });
    debtors[i].v -= amount;
    creditors[j].v -= amount;
    if (debtors[i].v === 0) i++;
    if (creditors[j].v === 0) j++;
  }
  return out;
}
