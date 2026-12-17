import { categoriesById, isDate, isMoney, MAX_MONEY, todayInVietnam } from './finance.mjs?r=ebff569f1788cda3f157';

export function creditInterestEstimate(balance, rateBps, days = 30, mode = 'revolving') {
  if (!isMoney(balance) || !Number.isInteger(days) || days < 1 || days > 365 || !['grace', 'revolving'].includes(mode)) throw new RangeError('Dữ liệu ước tính lãi không hợp lệ.');
  if (mode === 'grace') return 0;
  if (rateBps == null) return null;
  if (!Number.isInteger(rateBps) || rateBps < 0 || rateBps > 100000) throw new RangeError('Lãi suất không hợp lệ.');
  // Keep large VND amounts exact, round once at the end to the nearest đồng.
  const divisor = 365n * 10000n;
  return Number((BigInt(balance) * BigInt(rateBps) * BigInt(days) + divisor / 2n) / divisor);
}

export function creditCardSummary(card, entries, period = todayInVietnam().slice(0, 7), today = todayInVietnam()) {
  const rows = entries.filter(e => e.creditCardId === card.id);
  const charges = rows.filter(e => e.creditKind === 'charge');
  const payments = rows.filter(e => e.creditKind === 'payment');
  const monthCharges = charges.filter(e => e.date.startsWith(period)).reduce((sum, e) => sum + e.amount, 0);
  const monthPaid = payments.filter(e => e.date.startsWith(period)).reduce((sum, e) => sum + e.amount, 0);
  const cyclePaid = card.statementDate ? payments.filter(e => e.date >= card.statementDate).reduce((s, e) => s + e.amount, 0) - card.statementPaid : monthPaid;
  const statementRemaining = card.statementDate ? Math.min(card.balance, Math.max(0, card.statementBalance - cyclePaid)) : 0;
  const minimumRemaining = Math.min(card.balance, Math.max(0, card.minimumPayment - cyclePaid));
  const daysToDue = card.dueDate && isDate(card.dueDate) ? Math.round((Date.parse(card.dueDate + 'T00:00:00Z') - Date.parse(today + 'T00:00:00Z')) / 86400000) : null;
  const overdue = daysToDue !== null && daysToDue < 0 && statementRemaining > 0;
  const dueSoon = daysToDue !== null && daysToDue >= 0 && daysToDue <= 7 && statementRemaining > 0;
  const totalCharged = charges.reduce((s, e) => s + e.amount, 0), totalPaid = payments.reduce((s, e) => s + e.amount, 0);
  const reconstructedBalance = card.openingBalance + totalCharged - totalPaid + (card.adjustmentTotal ?? 0);
  return { ...card, monthCharges, monthPaid, totalCharged, totalPaid, reconstructedBalance, balanceDifference: card.balance - reconstructedBalance,
    statementRemaining, minimumRemaining, daysToDue, overdue, dueSoon,
    availableCredit: card.creditLimit == null ? null : Math.max(0, card.creditLimit - card.balance),
    effectiveInterestMode: overdue ? 'revolving' : card.interestMode,
    estimatedInterest: creditInterestEstimate(card.balance, card.rateBps, card.interestDays, overdue ? 'revolving' : card.interestMode) };
}

export function creditDebtDues(debts, cards, entries, period, today = todayInVietnam()) {
  const byDebt = new Map(cards.map(card => [card.debtId, creditCardSummary(card, entries, period, today)]));
  return debts.map(debt => {
    const card = byDebt.get(debt.id);
    if (!card) return debt;
    return { ...debt, kind: 'credit', creditCardId: card.id, minimum: card.minimumRemaining,
      dueDate: card.dueDate, statementRemaining: card.statementRemaining, creditUrgency: card.overdue ? 0 : card.dueSoon ? 1 : 2,
      creditPreferred: card.overdue || card.dueSoon ? Math.max(card.minimumRemaining, card.statementRemaining) : card.minimumRemaining,
      creditEffectiveRate: card.interestMode === 'grace' && !card.overdue ? 0 : card.rateBps ?? 0, interestMode: card.interestMode };
  });
}

// Report missing fields separately from a complete but invalid or out-of-order date.
export function creditDateError({ statementDate = null, dueDate = null, openingDate }, today = todayInVietnam()) {
  if (openingDate !== undefined) {
    if (!openingDate) return { field: 'openingDate', message: 'Hãy nhập ngày bắt đầu theo dõi.' };
    if (!isDate(openingDate)) return { field: 'openingDate', message: 'Ngày bắt đầu theo dõi không hợp lệ; chọn ngày từ năm 2000.' };
    if (openingDate > today) return { field: 'openingDate', message: 'Ngày bắt đầu theo dõi không được sau hôm nay.' };
  }
  if (statementDate && !isDate(statementDate)) return { field: 'statementDate', message: 'Ngày sao kê không hợp lệ; chọn ngày từ năm 2000.' };
  if (dueDate && !isDate(dueDate)) return { field: 'dueDate', message: 'Ngày đến hạn không hợp lệ; chọn ngày từ năm 2000.' };
  if (statementDate && !dueDate) return { field: 'dueDate', message: 'Hãy nhập ngày đến hạn đi kèm ngày sao kê.' };
  if (dueDate && !statementDate) return { field: 'statementDate', message: 'Hãy nhập ngày sao kê đi kèm ngày đến hạn.' };
  if (statementDate && statementDate > today) return { field: 'statementDate', message: 'Ngày sao kê không được sau hôm nay; đây là sao kê đã phát hành.' };
  if (statementDate && dueDate && dueDate < statementDate) return { field: 'dueDate', message: 'Ngày đến hạn phải từ ngày sao kê trở đi.' };
  return null;
}
