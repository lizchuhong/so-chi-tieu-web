export const MAX_MONEY = 99_999_999_999;
export const MAX_ACCOUNTS = 100;
export const MAX_ENTRIES = 10_000;
export const MAX_DEBTS = 100;
export const MAX_FIXED_COSTS = 30;
export const DEFAULT_DEBT_TARGET = 20;
export const PRIORITIES = [{ id: 0, name: 'Critical' }, { id: 1, name: 'High' }, { id: 2, name: 'Medium' }, { id: 3, name: 'Low' }];
export const DEBT_STRATEGIES = [{ id: 'credit', name: 'Thẻ đến hạn & lãi cao trước' }, { id: 'smallest', name: 'Dư nợ nhỏ trước' }, { id: 'interest', name: 'Lãi suất cao trước' }];
export const GOAL_TYPES = [{ id: 'custom', name: 'Tự đặt mục tiêu' }, { id: 'emergency', name: 'Quỹ dự phòng' }, { id: 'home', name: 'Mua nhà' }];
export const TIME_ZONE = 'Asia/Ho_Chi_Minh';
export const WALLET_TYPES = [
  { id: 'bank', name: 'Ngân hàng', icon: 'bank', color: 'sage' },
  { id: 'cash', name: 'Tiền mặt', icon: 'wallet', color: 'sand' },
  { id: 'ewallet', name: 'Ví điện tử', icon: 'phone', color: 'rose' },
  { id: 'other', name: 'Nguồn khác', icon: 'layers', color: 'lilac' },
  { id: 'credit', name: 'Thẻ tín dụng', icon: 'card', color: 'rose' },
  { id: 'savings', name: 'Ví tiết kiệm', icon: 'savings', color: 'sage' },
];

export const CATEGORIES = [
  { id: 'rent', name: 'Nhà ở', type: 'expense', group: 'fixed', icon: 'home', color: 'lilac' },
  { id: 'bills', name: 'Hóa đơn cố định', type: 'expense', group: 'fixed', icon: 'receipt', color: 'sand' },
  { id: 'debt', name: 'Trả nợ', type: 'expense', group: 'fixed', icon: 'card', color: 'rose' },
  { id: 'fixed-other', name: 'Cố định khác', type: 'expense', group: 'fixed', icon: 'layers', color: 'lilac' },
  { id: 'food', name: 'Ăn uống', type: 'expense', group: 'variable', icon: 'food', color: 'sand' },
  { id: 'transport', name: 'Đi lại', type: 'expense', group: 'variable', icon: 'transport', color: 'blue' },
  { id: 'shopping', name: 'Mua sắm', type: 'expense', group: 'variable', icon: 'bag', color: 'rose' },
  { id: 'fun', name: 'Giải trí', type: 'expense', group: 'variable', icon: 'sparkles', color: 'lilac' },
  { id: 'health', name: 'Sức khỏe', type: 'expense', group: 'variable', icon: 'heart', color: 'rose' },
  { id: 'education', name: 'Học tập', type: 'expense', group: 'variable', icon: 'book', color: 'blue' },
  { id: 'expense-other', name: 'Chi tiêu khác', type: 'expense', group: 'variable', icon: 'layers', color: 'sand' },
  { id: 'credit-interest', name: 'Lãi / phí thẻ tín dụng', type: 'expense', group: 'fixed', icon: 'card', color: 'rose' },
  { id: 'salary', name: 'Lương', type: 'income', icon: 'briefcase', color: 'sage' },
  { id: 'side-income', name: 'Thu nhập thêm', type: 'income', icon: 'trend', color: 'sage' },
  { id: 'bonus', name: 'Thưởng', type: 'income', icon: 'sparkles', color: 'sage' },
  { id: 'income-other', name: 'Thu nhập khác', type: 'income', icon: 'layers', color: 'sage' },
  { id: 'savings-transfer', name: 'Chuyển ví tiết kiệm', type: 'transfer', icon: 'arrows', color: 'sage' },
];

export const categoriesById = new Map(CATEGORIES.map(category => [category.id, category]));
const vndNumber = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 });
const vndToday = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function formatNumber(amount) {
  return vndNumber.format(amount);
}

export function formatMoney(amount) {
  return formatNumber(amount) + ' ₫';
}

export function signedMoney(amount) {
  return (amount > 0 ? '+' : '') + formatMoney(amount);
}

export function parseMoney(value, { signed = false, blankAsZero = false } = {}) {
  const input = String(value).trim();
  if (!input) return blankAsZero ? 0 : null;
  const text = input.replace(/\s*(?:VNĐ|VND|₫|đ)\s*$/iu, '');
  if (!text) return null;

  const match = /^([−-]?)(.+)$/u.exec(text);
  if (!match || (match[1] && !signed)) return null;

  const body = match[2].replace(/[\u00a0\u202f]/gu, ' ');
  let amount;
  if (/^\d+k$/iu.test(body)) {
    amount = Number(body.slice(0, -1)) * 1000;
  } else if (/^(?:\d+|\d{1,3}([., ])\d{3}(?:\1\d{3})*)$/u.test(body)) {
    amount = Number(body.replace(/[., ]/gu, ''));
  } else {
    return null;
  }
  if (!Number.isSafeInteger(amount) || amount > MAX_MONEY) return null;
  return match[1] && amount !== 0 ? -amount : amount;
}

export function isMoney(value, minimum = 0) {
  return Number.isSafeInteger(value) && value >= minimum && value <= MAX_MONEY;
}

export function todayInVietnam(now = new Date()) {
  const parts = Object.fromEntries(vndToday.formatToParts(now).map(part => [part.type, part.value]));
  return parts.year + '-' + parts.month + '-' + parts.day;
}

export function isMonth(value) {
  return typeof value === 'string' && /^[2-9]\d{3}-(?:0[1-9]|1[0-2])$/u.test(value);
}

export function monthBounds(month) {
  const [year, number] = month.split('-').map(Number);
  const days = new Date(Date.UTC(year, number, 0)).getUTCDate();
  return { from: month + '-01', to: month + '-' + days, days };
}

export function isDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/u.test(value)) return false;
  const month = value.slice(0, 7);
  return isMonth(month) && value >= month + '-01' && value <= monthBounds(month).to;
}

export function shiftMonth(month, offset) {
  const [year, number] = month.split('-').map(Number);
  const result = new Date(Date.UTC(year, number - 1 + offset, 1)).toISOString().slice(0, 7);
  return isMonth(result) ? result : month;
}

export function balancesFor(accounts, entries) {
  const totals = new Map(accounts.map(account => [account.id, account.startingBalance]));
  for (const entry of entries) {
    const delta = entry.type === 'income' ? entry.amount : -entry.amount;
    totals.set(entry.accountId, totals.get(entry.accountId) + delta);
    if (entry.type === 'transfer') totals.set(entry.toAccountId, totals.get(entry.toAccountId) + entry.amount);
  }
  return accounts.map(account => ({ ...account, balance: account.kind === 'credit' ? -(account.creditBalance ?? 0) : totals.get(account.id) }));
}

export function isFlexibleExpense(entry) {
  return entry.type === 'expense' && entry.creditKind !== 'payment' && !entry.fixedCostId && !entry.debtId && !entry.toAccountId &&
    categoriesById.get(entry.categoryId)?.group === 'variable';
}

export function flexibleExpenseSummary(entries) {
  const rows = entries.filter(isFlexibleExpense);
  const total = rows.reduce((sum, entry) => sum + entry.amount, 0);
  const credit = rows.filter(entry => entry.creditKind === 'charge').reduce((sum, entry) => sum + entry.amount, 0);
  const byCategory = new Map();
  for (const entry of rows) {
    const category = byCategory.get(entry.categoryId) ?? { id: entry.categoryId, name: categoriesById.get(entry.categoryId).name, total: 0, count: 0 };
    category.total += entry.amount; category.count += 1; byCategory.set(entry.categoryId, category);
  }
  return { total, count: rows.length, cash: total - credit, credit,
    categories: [...byCategory.values()].sort((a, b) => b.total - a.total || a.id.localeCompare(b.id)) };
}

export function filterEntries(entries, { from = '', to = '', categoryId = '', accountId = '', type = '' } = {}) {
  return entries.filter(entry =>
    (!from || entry.date >= from) &&
    (!to || entry.date <= to) &&
    (!categoryId || entry.categoryId === categoryId) &&
    (!accountId || entry.accountId === accountId || entry.toAccountId === accountId || entry.creditCardId === accountId) &&
    (!type || (type === 'flexible' ? isFlexibleExpense(entry) : entry.type === type))
  );
}

export function totalsFor(entries) {
  return entries.reduce((totals, entry) => {
    if (entry.type === 'transfer') return totals;
    if (entry.type === 'income') {
      totals.income += entry.amount;
      return totals;
    }

    if (entry.creditKind === 'payment') { totals.debt += entry.amount; return totals; }
    totals.expense += entry.amount;
    if (categoriesById.get(entry.categoryId)?.group === 'fixed') totals.fixed += entry.amount;
    else totals.variable += entry.amount;
    if (entry.categoryId === 'debt') totals.debt += entry.amount;
    return totals;
  }, { income: 0, expense: 0, fixed: 0, variable: 0, debt: 0 });
}

export function summarizeMonth(entries, month) {
  const { from, to, days } = monthBounds(month);
  const rows = filterEntries(entries, { from, to });
  const weeks = Array.from({ length: Math.ceil(days / 7) }, (_, index) => ({
    first: 1 + index * 7,
    last: Math.min(days, (index + 1) * 7),
    income: 0,
    expense: 0,
  }));
  let salary = 0;
  for (const entry of rows) {
    if (entry.type === 'transfer' || entry.creditKind === 'payment') continue;
    if (entry.type === 'income' && entry.categoryId === 'salary') salary += entry.amount;
    const index = Math.floor((Number(entry.date.slice(-2)) - 1) / 7);
    weeks[index][entry.type] += entry.amount;
  }
  return { ...totalsFor(rows), salary, rows, weeks };
}

export function savingsNetFor(rows, accounts) {
  return savingsFlowsFor(rows, accounts).net;
}

export function savingsFlowsFor(rows, accounts) {
  const savingsIds = new Set(accounts.filter(account => account.kind === 'savings').map(account => account.id));
  let deposits = 0, withdrawals = 0;
  for (const entry of rows) {
    if (entry.type !== 'transfer') continue;
    const fromSavings = savingsIds.has(entry.accountId);
    const toSavings = savingsIds.has(entry.toAccountId);
    if (!fromSavings && toSavings) deposits += entry.amount;
    if (fromSavings && !toSavings) withdrawals += entry.amount;
  }
  return { deposits, withdrawals, net: deposits - withdrawals };
}

export function cashUsageFor(rows, accounts) {
  const { income, expense } = totalsFor(rows);
  const { deposits, withdrawals, net } = savingsFlowsFor(rows, accounts);
  const totalOut = expense + deposits;
  const totalIn = income + withdrawals;
  const creditCharged = rows.filter(e => e.creditKind === 'charge').reduce((sum, e) => sum + e.amount, 0);
  const creditRepaid = rows.filter(e => e.creditKind === 'payment').reduce((sum, e) => sum + e.amount, 0);
  const cashOut = totalOut - creditCharged + creditRepaid;
  return { income, expense, deposits, withdrawals, totalOut, totalIn, netOut: expense + net, netCash: totalIn - cashOut,
    ...(creditCharged || creditRepaid ? { creditCharged, creditRepaid, cashOut } : {}) };
}

// A new calendar month selects a new slice of the same ledger; no rows are reset
// or deleted. Card purchases count once and savings deposits remain explicit.
export function monthToDateSpending(entries, accounts, asOf = todayInVietnam()) {
  if (!isDate(asOf)) throw new RangeError('Ngày tính tổng chi không hợp lệ.');
  const month = asOf.slice(0, 7), from = month + '-01';
  const rows = filterEntries(entries, { from, to: asOf });
  return { month, from, to: asOf, nextReset: shiftMonth(month, 1) + '-01', ...cashUsageFor(rows, accounts), flexible: flexibleExpenseSummary(rows) };
}

const isBudgetAmount = value => Number.isSafeInteger(value) && value >= 0;

function wholeShare(amount, numerator, denominator) {
  return Math.floor(amount / denominator) * numerator + Math.floor((amount % denominator) * numerator / denominator);
}

export function savingsPlan({ income, fixed, debt, essentials = 0 }) {
  if (![income, fixed, debt, essentials].every(isBudgetAmount)) {
    throw new RangeError('Số tiền trong kế hoạch không hợp lệ.');
  }

  const obligations = fixed + debt;
  const available = income - obligations;
  const surplus = Math.max(0, available);
  const highPressure = obligations > wholeShare(income, 7, 10);
  const baseSavings = highPressure
    ? Math.min(Math.floor(income / 20), Math.floor(surplus / 10))
    : Math.min(Math.floor(income / 5), wholeShare(surplus, 2, 5));
  const savings = Math.min(baseSavings, Math.max(0, surplus - essentials));

  return {
    obligations,
    available,
    savings,
    flexible: surplus - savings,
    highPressure,
    deficit: Math.max(0, -available),
    pressurePercent: income === 0 ? null : obligations / income * 100,
  };
}


export function isDebtTarget(value) {
  return Number.isInteger(value) && value >= 0 && value <= 100;
}

export function debtTotals(debts) {
  const result = debts.reduce((totals, debt) => ({ balance: totals.balance + debt.balance, minimum: totals.minimum + debt.minimum }), { balance: 0, minimum: 0 });
  if (debts.some(d => d.kind === 'credit')) result.creditPreferred = debts.reduce((sum, d) => sum + Math.min(d.balance, d.creditPreferred ?? d.minimum), 0);
  return result;
}

export function debtDuesFor(debts, rows) {
  const paid = new Map();
  for (const entry of rows) {
    if (entry.debtId) paid.set(entry.debtId, (paid.get(entry.debtId) ?? 0) + entry.amount);
  }
  return debts.map(debt => {
    const scheduled = debt.scheduledMinimum ?? debt.minimum;
    return { ...debt, minimum: Math.min(debt.balance, Math.max(0, scheduled - (paid.get(debt.id) ?? 0))) };
  });
}

export function debtPaymentPlan({ income, fixed, essentials, debtTarget, paid = 0, debtStrategy }, { balance, minimum, creditPreferred = minimum }) {
  if (![income, fixed, essentials, paid].every(isBudgetAmount) || !isDebtTarget(debtTarget)) {
    throw new RangeError('Ngân sách trả nợ không hợp lệ.');
  }
  if (![balance, minimum].every(value => Number.isSafeInteger(value) && value >= 0) || minimum > balance) {
    throw new RangeError('Dư nợ hoặc mức tối thiểu không hợp lệ.');
  }

  const capacity = Math.max(0, income - fixed - essentials - paid);
  const target = wholeShare(income, debtTarget, 100);
  const payment = Math.min(balance, capacity, Math.max(target - paid, minimum, debtStrategy === 'credit' ? creditPreferred : minimum));

  return {
    capacity,
    target,
    payment,
    share: income > 0 ? payment / income * 100 : null,
    extra: Math.max(0, payment - minimum),
    shortfall: Math.max(0, minimum - payment),
    remaining: capacity - payment,
  };
}

export function rankDebts(debts, strategy = 'smallest') {
  const open = debts.filter(debt => debt.balance > 0);
  const useInterest = strategy === 'interest' && open.every(debt => debt.rateBps != null);
  return open.sort((left, right) =>
    (left.priority ?? 2) - (right.priority ?? 2) ||
    (strategy === 'credit' ? (left.creditUrgency ?? 2) - (right.creditUrgency ?? 2) || (right.creditEffectiveRate ?? right.rateBps ?? 0) - (left.creditEffectiveRate ?? left.rateBps ?? 0) : 0) ||
    (useInterest ? right.rateBps - left.rateBps : 0) ||
    left.balance - right.balance);
}

export function debtPaymentsByLoan(debts, { extra, shortfall }, strategy = 'smallest') {
  let remainingExtra = extra;
  if (strategy === 'credit') {
    const ordered = rankDebts(debts, strategy);
    const allocations = new Map(ordered.map(d => [d.id, d.minimum]));
    for (const priority of [0, 1, 2, 3]) {
      const group = ordered.filter(d => (d.priority ?? 2) === priority);
      const give = (d, maximum) => { const amount = Math.min(remainingExtra, Math.max(0, maximum - allocations.get(d.id))); allocations.set(d.id, allocations.get(d.id) + amount); remainingExtra -= amount; };
      for (const d of group.filter(d => d.kind === 'credit' && d.creditUrgency < 2)) give(d, Math.min(d.balance, d.statementRemaining));
      for (const d of [...group].sort((a, b) => (b.creditEffectiveRate ?? b.rateBps ?? 0) - (a.creditEffectiveRate ?? a.rateBps ?? 0) || a.balance - b.balance)) give(d, d.balance);
    }
    return ordered.map(d => ({ ...d, payment: shortfall ? null : allocations.get(d.id) }));
  }
  return rankDebts(debts, strategy)
    .map(debt => {
      const additional = Math.min(remainingExtra, debt.balance - debt.minimum);
      remainingExtra -= additional;
      return { ...debt, payment: shortfall ? null : debt.minimum + additional };
    });
}

export function parseRate(value) {
  const text = String(value ?? '').trim().replace(',', '.');
  if (!text) return null;
  if (!/^\d{1,4}(?:\.\d{1,2})?$/u.test(text)) return NaN;
  const [whole, fractional = ''] = text.split('.');
  const rate = Number(whole) * 100 + Number(fractional.padEnd(2, '0'));
  return rate <= 100_000 ? rate : NaN;
}

export function savingsGoalTarget(type, data = {}, manualTarget = null) {
  let target;
  if (type === 'custom') {
    if (manualTarget !== null && !isMoney(manualTarget, 1)) throw new RangeError('Mục tiêu phải là số tiền lớn hơn 0 ₫.');
    return manualTarget;
  }
  if (type === 'emergency') {
    if (!isMoney(data.monthlyExpenses, 1) || !Number.isInteger(data.months) || data.months < 1 || data.months > 120) {
      throw new RangeError('Nhập chi phí sống mỗi tháng và số tháng dự phòng từ 1 đến 120.');
    }
    target = data.monthlyExpenses * data.months;
  } else if (type === 'home') {
    if (!isMoney(data.price, 1) || !Number.isInteger(data.ownPercent) || data.ownPercent < 1 || data.ownPercent > 100 || !isMoney(data.extraCosts)) {
      throw new RangeError('Nhập giá nhà, tỷ lệ vốn tự có từ 1 đến 100% và chi phí bổ sung hợp lệ.');
    }
    target = Math.ceil(data.price * data.ownPercent / 100) + data.extraCosts;
  } else {
    throw new RangeError('Loại mục tiêu không hợp lệ.');
  }
  if (!isMoney(target, 1)) throw new RangeError('Mục tiêu tính được vượt giới hạn số tiền của một ví.');
  return target;
}

export function savingsGoalSummary(wallet) {
  const data = wallet.goalData ?? {};
  if (wallet.goalType === 'emergency') return formatMoney(data.monthlyExpenses) + ' / tháng × ' + data.months + ' tháng';
  if (wallet.goalType === 'home') return formatMoney(data.price) + ' × ' + data.ownPercent + '% + ' + formatMoney(data.extraCosts);
  return 'Mục tiêu do bạn đặt';
}

export function savingsAllocations(accounts, budget, month) {
  const goals = accounts.filter(account => account.kind === 'savings' && account.target && account.target > account.balance);
  goals.sort((left, right) =>
    (left.priority ?? 2) - (right.priority ?? 2) ||
    Number(right.goalType === 'emergency') - Number(left.goalType === 'emergency') ||
    (left.deadline ?? '9999-12').localeCompare(right.deadline ?? '9999-12') ||
    (left.target - left.balance) - (right.target - right.balance));
  let available = budget;
  return goals.map(wallet => {
    const remaining = wallet.target - wallet.balance;
    const payment = Math.min(available, remaining);
    available -= payment;
    let monthsLeft = null;
    if (wallet.deadline) {
      const [goalYear, goalMonth] = wallet.deadline.split('-').map(Number);
      const [year, currentMonth] = month.split('-').map(Number);
      monthsLeft = Math.max(0, (goalYear - year) * 12 + goalMonth - currentMonth + 1);
    }
    return {
      ...wallet, remaining, payment, monthsLeft,
      neededPerMonth: monthsLeft ? Math.ceil(remaining / monthsLeft) : null,
    };
  });
}

export function savingsPoolTotals(pools, accounts, allocations = []) {
  return pools.map(pool => {
    const books = accounts.filter(account => account.kind === 'savings' && account.poolId === pool.id);
    const ids = new Set(books.map(book => book.id));
    return { ...pool, books, balance: books.reduce((sum, book) => sum + book.balance, 0),
      target: books.reduce((sum, book) => sum + (book.target ?? 0), 0),
      suggested: allocations.filter(item => ids.has(item.id)).reduce((sum, item) => sum + item.payment, 0) };
  });
}

export function poolDepositAllocations(accounts, poolId, amount, month) {
  if (!isMoney(amount, 1) || !isMonth(month)) throw new RangeError('Khoản gửi chung không hợp lệ.');
  const books = accounts.filter(account => account.kind === 'savings' && account.poolId === poolId);
  const allocations = savingsAllocations(books, amount, month).filter(book => book.payment > 0)
    .map(book => ({ accountId: book.id, name: book.name, amount: book.payment, revision: book.revision }));
  let unallocated = amount - allocations.reduce((sum, item) => sum + item.amount, 0);
  const flexible = books.filter(book => !book.target).sort((a, b) => (a.priority ?? 2) - (b.priority ?? 2))[0];
  if (flexible && unallocated > 0) {
    allocations.push({ accountId: flexible.id, name: flexible.name, amount: unallocated, revision: flexible.revision });
    unallocated = 0;
  }
  return { allocations, unallocated };
}

function forecastMonth(month, offset) {
  const [year, number] = month.split('-').map(Number);
  const index = year * 12 + number - 1 + offset;
  const resultYear = Math.floor(index / 12);
  return resultYear <= 9999 ? String(resultYear).padStart(4, '0') + '-' + String(index % 12 + 1).padStart(2, '0') : null;
}

export function savingsForecast(accounts, values, month, { savedSavings = 0, variableSpent = 0, essentialsKnown = true } = {}) {
  if (!isMonth(month) || !Number.isSafeInteger(savedSavings) || !isBudgetAmount(variableSpent)) {
    throw new RangeError('Dữ liệu dự phóng không hợp lệ.');
  }
  const goals = savingsAllocations(accounts, 0, month);
  const completed = accounts.filter(account => account.kind === 'savings' && account.target && account.balance >= account.target);
  if (!values || !essentialsKnown) return { status: values ? 'missing-living' : 'missing-income', goals: [...goals, ...completed] };
  const plan = savingsPlan(values);
  const living = values.essentials ?? 0;
  const maximum = Math.max(0, values.income - values.fixed - values.debt - living);
  const comfortable = plan.savings;
  const overrun = Math.max(0, variableSpent - living);
  const maximumNow = Math.max(0, maximum - overrun - savedSavings);
  const comfortableNow = Math.min(maximumNow, Math.max(0, comfortable - savedSavings));
  let earlier = 0;
  const project = (goal, monthly, current) => {
    const cumulative = earlier + goal.remaining;
    const months = cumulative <= current ? 0 : monthly > 0 ? Math.ceil((cumulative - current) / monthly) : null;
    const waitingMonths = earlier < current ? 0 : monthly > 0 ? Math.floor(Math.max(0, earlier - current) / monthly) + 1 : null;
    return {
      monthly: Math.min(monthly, goal.remaining),
      thisMonth: Math.min(goal.remaining, Math.max(0, current - earlier)),
      months, waitingMonths,
      endMonth: months === null ? null : forecastMonth(month, months),
    };
  };
  const projected = goals.map(goal => {
    const result = { ...goal, earlier, comfortable: project(goal, comfortable, comfortableNow), maximum: project(goal, maximum, maximumNow) };
    earlier += goal.remaining;
    return result;
  });
  const done = completed.map(goal => ({ ...goal, remaining: 0, earlier: 0, completed: true }));
  return {
    status: 'ready', values, comfortable, maximum, comfortableNow, maximumNow, overrun,
    flexibleExtra: Math.max(0, maximum - comfortable),
    shortfall: Math.max(0, values.fixed + values.debt + living - values.income),
    goals: [...projected, ...done],
  };
}


export function fixedCostTotal(items) {
  return items.reduce((total, item) => total + item.amount, 0);
}

export function recurringBudgetForMonth(budgets, month) {
  let active = null;
  for (const budget of budgets) {
    if (budget.month <= month && (!active || budget.month > active.month)) active = budget;
  }
  return active;
}

export function recurringItems(budget) {
  return budget?.items.map((item, index) => ({ ...item, id: item.id ?? 'legacy-' + budget.month + '-' + index })) ?? [];
}

export function fixedCostsForMonth(budget, rows) {
  const linked = new Map();
  const matches = new Map();
  const keyFor = (name, amount) => JSON.stringify([name?.normalize('NFC').trim().replace(/\s+/gu, ' '), amount]);
  for (const entry of rows) {
    if (!fixedExpenseCategory(entry)) continue;
    if (entry.fixedCostId) {
      linked.set(entry.fixedCostId, entry);
    } else {
      const key = keyFor(entry.note, entry.amount);
      if (!matches.has(key)) matches.set(key, []);
      matches.get(key).push(entry);
    }
  }
  return recurringItems(budget).map(item => ({
    ...item, posted: linked.get(item.id) ?? matches.get(keyFor(item.name, item.amount))?.pop(),
  }));
}

export function monthlyBudgetBasis(monthly, saved, recurring, costs = fixedCostsForMonth(recurring, monthly.rows ?? [])) {
  const creditPaid = (monthly.rows ?? []).filter(e => e.creditKind === 'payment').reduce((sum, e) => sum + e.amount, 0);
  const creditFixed = (monthly.rows ?? []).filter(e => e.creditKind === 'charge' && categoriesById.get(e.categoryId)?.group === 'fixed').reduce((sum, e) => sum + e.amount, 0);
  const actualFixed = monthly.fixed - monthly.debt + creditPaid - creditFixed;
  const unpaidFixed = fixedCostTotal(costs.filter(item => !item.posted));
  return {
    ...saved,
    income: monthly.salary || null,
    fixed: recurring ? actualFixed + unpaidFixed : Math.max(actualFixed, saved?.fixed ?? 0),
    essentials: recurring ? recurring.essentials : saved?.essentials ?? null,
  };
}

function fixedExpenseCategory(entry) {
  const category = categoriesById.get(entry.categoryId);
  return entry.type === 'expense' && category?.group === 'fixed' && category.id !== 'debt' ? category : null;
}

export function fixedCostHistoryMonths(entries, before) {
  const months = new Set();
  for (const entry of entries) {
    const month = entry.date.slice(0, 7);
    if (month < before && fixedExpenseCategory(entry)) months.add(month);
  }
  return [...months].sort().reverse();
}

export function fixedCostHistoryItems(entries, month) {
  const costs = new Map();
  const categoryCosts = new Map();
  const { from, to } = monthBounds(month);
  for (const entry of filterEntries(entries, { from, to, type: 'expense' })) {
    const category = fixedExpenseCategory(entry);
    if (!category) continue;
    const name = entry.note?.normalize('NFC').trim().replace(/\s+/gu, ' ').slice(0, 60) || category.name;
    costs.set(name, (costs.get(name) ?? 0) + entry.amount);
    categoryCosts.set(category.name, (categoryCosts.get(category.name) ?? 0) + entry.amount);
  }
  // Group unusually long lists by category so the full total fits the budget form.
  const totals = costs.size <= MAX_FIXED_COSTS ? costs : categoryCosts;
  return [...totals].map(([name, amount]) => ({ name, amount }));
}
