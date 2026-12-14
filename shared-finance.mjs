// Integer VND only. Sort stable public IDs so every device sees the same remainder.
export function splitSharedAmount(amount, participants) {
  if (!Number.isSafeInteger(amount) || amount < 1 || amount > 99_999_999_999 || !Array.isArray(participants) || !participants.length || participants.length > 20 ||
    participants.some(id => typeof id !== 'string' || !id) || new Set(participants).size !== participants.length) throw new Error('Khoản chia không hợp lệ.');
  const sorted = [...participants].sort();
  return sorted.map((owner, i) => ({ owner, amount: Math.floor(amount / sorted.length) + Number(i < amount % sorted.length) }));
}

export function sharedBalances(members, expenses, settlements) {
  const nets = new Map(members.map(owner => [owner, 0]));
  const add = (owner, amount) => {
    if (!nets.has(owner) || !Number.isSafeInteger(amount)) throw new Error('Thành viên hoặc số tiền không hợp lệ.');
    const next = nets.get(owner) + amount;
    if (!Number.isSafeInteger(next)) throw new Error('Số tiền vượt giới hạn.');
    nets.set(owner, next);
  };
  for (const expense of expenses) {
    if (expense.removed) continue;
    add(expense.paidBy, expense.amount);
    for (const split of expense.splits) add(split.owner, -split.amount);
  }
  for (const item of settlements) { add(item.from, item.amount); add(item.to, -item.amount); }
  return [...nets].map(([owner, net]) => ({ owner, net }));
}

export function sharedPaymentSuggestions(balances) {
  const debtors = balances.filter(x => x.net < 0).map(x => ({ ...x, left: -x.net })).sort((a, b) => a.owner.localeCompare(b.owner));
  const creditors = balances.filter(x => x.net > 0).map(x => ({ ...x, left: x.net })).sort((a, b) => a.owner.localeCompare(b.owner));
  const payments = [];
  let i = 0, j = 0;
  while (i < debtors.length && j < creditors.length) {
    const amount = Math.min(debtors[i].left, creditors[j].left);
    payments.push({ from: debtors[i].owner, to: creditors[j].owner, amount });
    if ((debtors[i].left -= amount) === 0) i += 1;
    if ((creditors[j].left -= amount) === 0) j += 1;
  }
  return payments;
}
