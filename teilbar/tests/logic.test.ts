/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allocate, parseAmount } from '../src/lib/money.ts';
import { computeBalances, suggestTransfers } from '../src/lib/balances.ts';

test('allocate: gleich verteilt, Restcent geht an die ersten', () => {
  assert.deepEqual(allocate(1000, [{ memberId: 'a', weight: 1 }, { memberId: 'b', weight: 1 }, { memberId: 'c', weight: 1 }]), [
    { memberId: 'a', amountCents: 334 },
    { memberId: 'b', amountCents: 333 },
    { memberId: 'c', amountCents: 333 },
  ]);
});

test('allocate: Gewichte 2:1:1 und Prozent', () => {
  assert.deepEqual(
    allocate(10000, [{ memberId: 'a', weight: 2 }, { memberId: 'b', weight: 1 }, { memberId: 'c', weight: 1 }]).map((s) => s.amountCents),
    [5000, 2500, 2500],
  );
  assert.deepEqual(
    allocate(999, [{ memberId: 'a', weight: 60 }, { memberId: 'b', weight: 25 }, { memberId: 'c', weight: 15 }]).map((s) => s.amountCents),
    [599, 250, 150],
  );
});

test('allocate: Summe stimmt immer, Gewicht 0 fällt raus', () => {
  for (let amount = 0; amount < 2000; amount += 7) {
    const res = allocate(amount, [{ memberId: 'a', weight: 0.3 }, { memberId: 'b', weight: 1.7 }, { memberId: 'c', weight: 0 }, { memberId: 'd', weight: 3 }]);
    assert.equal(res.reduce((s, r) => s + r.amountCents, 0), amount);
    assert.equal(res.length, 3);
  }
  assert.throws(() => allocate(100, [{ memberId: 'a', weight: 0 }]));
});

test('parseAmount', () => {
  assert.equal(parseAmount('12,50'), 1250);
  assert.equal(parseAmount('12.5'), 1250);
  assert.equal(parseAmount('12'), 1200);
  assert.equal(parseAmount('1.234,56 €'), 123456);
  assert.equal(parseAmount('1,234.56'), 123456);
  assert.equal(parseAmount('1.234'), 123400);
  assert.equal(parseAmount('0,07'), 7);
  assert.equal(parseAmount('abc'), null);
  assert.equal(parseAmount('1,2,3,4'), 123400);
  assert.equal(parseAmount(''), null);
  assert.equal(parseAmount('-5'), null);
});

test('Salden und Ausgleich', () => {
  const bal = computeBalances(['a', 'b', 'c'], [
    { payerMemberId: 'a', amountCents: 9000, shares: [{ memberId: 'a', amountCents: 3000 }, { memberId: 'b', amountCents: 3000 }, { memberId: 'c', amountCents: 3000 }] },
    { payerMemberId: 'b', amountCents: 3000, shares: [{ memberId: 'c', amountCents: 3000 }] },
  ]);
  assert.deepEqual([...bal], [['a', 6000], ['b', 0], ['c', -6000]]);
  assert.deepEqual(suggestTransfers(bal), [{ from: 'c', to: 'a', amountCents: 6000 }]);

  const bal2 = new Map([['a', 500], ['b', 300], ['c', -400], ['d', -400]]);
  const t = suggestTransfers(bal2);
  assert.ok(t.length <= 3);
  const after = new Map(bal2);
  for (const x of t) {
    after.set(x.from, after.get(x.from)! + x.amountCents);
    after.set(x.to, after.get(x.to)! - x.amountCents);
  }
  assert.ok([...after.values()].every((v) => v === 0));
});
