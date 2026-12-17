import {
  balancesFor, cashUsageFor, categoriesById, debtDuesFor, fixedCostsForMonth, fixedCostTotal,
  monthlyBudgetBasis, recurringBudgetForMonth, summarizeMonth,
} from './finance.mjs?r=ebff569f1788cda3f157';
import { creditCardSummary } from './credit-finance.mjs?r=ebff569f1788cda3f157';
import { wealthPlan } from './wealth-plan.mjs?r=ebff569f1788cda3f157';

const expenseGroups = {
  rent: 'fixed', bills: 'fixed', 'fixed-other': 'fixed', 'credit-interest': 'fixed',
  food: 'essential', transport: 'essential', shopping: 'flexible', fun: 'flexible',
  health: 'flexible', 'expense-other': 'flexible', education: 'learning',
};

export function ledgerFigures(ledger, month) {
  const sums = {};
  const emergency = new Set(ledger.accounts.filter(a => a.goalType === 'emergency').map(a => a.id));
  const spending = new Set(ledger.accounts.filter(a => !['credit', 'savings'].includes(a.kind)).map(a => a.id));
  const monthly = summarizeMonth(ledger.entries, month);
  for (const entry of monthly.rows) {
    let key;
    if (entry.type === 'income') key = entry.categoryId === 'salary' ? 'salary' : 'other';
    if (entry.type === 'expense' && !entry.debtId && entry.creditKind !== 'payment') key = expenseGroups[entry.categoryId];
    if (entry.type === 'transfer' && spending.has(entry.accountId) && emergency.has(entry.toAccountId)) key = 'reserveAdd';
    if (key) sums[key] = (sums[key] ?? 0) + entry.amount;
  }
  return { monthly, sums };
}

const total = (rows, field) => rows.reduce((sum, item) => sum + item[field], 0);
const nonnegative = value => Math.max(0, value);

function loanAndCardBudget(ledger, month, monthly, plan, actual, saved, cashFlow) {
  const current = month === ledger.today.slice(0, 7);
  const liveOrFuture = month >= ledger.today.slice(0, 7);
  const cards = liveOrFuture ? ledger.creditCards ?? [] : [];
  const loans = liveOrFuture ? ledger.debts.filter(debt => !debt.creditCardId) : [];
  const loanMinimum = total(debtDuesFor(loans, monthly.rows), 'minimum');
  const loanPaid = monthly.debt - (cashFlow.creditRepaid ?? 0);
  const plannedLoan = Math.max(actual.scheduled ?? 0, Math.min(plan.debt, plan.installment));
  const loanDue = Math.max(loanPaid + loanMinimum, plannedLoan + (actual.extraDebt ?? 0));
  let oldCardDebt = 0;
  let unconfirmed = false;
  let expensiveCard = false;
  for (const card of cards) {
    const summary = creditCardSummary(card, ledger.entries, month, ledger.today);
    // Purchases already appear in living costs. Set aside only debt carried into this month.
    oldCardDebt += nonnegative(card.balance + summary.monthPaid - summary.monthCharges);
    if (card.balance <= 0) continue;
    if (summary.effectiveInterestMode === 'revolving') expensiveCard = true;
    if (!card.statementDate || !card.dueDate) unconfirmed = true;
  }
  const manualCard = plan.card > oldCardDebt && plan.card > (actual.cardPay ?? 0);
  if (manualCard && (plan.mode === 'unknown' || plan.due === null || plan.due > plan.card)) unconfirmed = true;
  if (manualCard && plan.mode === 'accruing') expensiveCard = true;
  const cardDue = Math.max(oldCardDebt, actual.cardPay ?? 0, plan.card, plan.due ?? 0);
  const debt = Math.max(saved?.debt ?? 0, loanDue + cardDue);
  const highRate = loans.some(loan => loan.balance > 0 && loan.rateBps >= 800);
  const unknownRate = loans.some(loan => loan.balance > 0 && loan.rateBps == null);
  return { debt, expensiveCard, highRate, unknownRate, unconfirmed, current };
}

export function investmentForMonth(ledger, data) {
  const month = data.selected;
  const { plan, actual } = data.periods[month];
  const { monthly, sums } = ledgerFigures(ledger, month);
  const saved = ledger.plans.find(record => record.month === month);
  const recurring = recurringBudgetForMonth(ledger.recurringBudgets, month);
  const fixedItems = fixedCostsForMonth(recurring, monthly.rows);
  const basis = monthlyBudgetBasis(monthly, saved, recurring, fixedItems);
  const unpaid = fixedCostTotal(fixedItems.filter(item => !item.posted));
  const spentFixed = total(monthly.rows.filter(e => e.type === 'expense' && e.categoryId !== 'debt'
    && categoriesById.get(e.categoryId)?.group === 'fixed'), 'amount');
  const salary = sums.salary ?? actual.salary ?? plan.salary;
  const source = sums.salary != null ? 'ledger' : actual.salary != null ? 'actual' : 'forecast';
  const fixed = Math.max(plan.fixed, actual.fixed ?? 0, spentFixed + unpaid, basis.fixed);
  const essential = Math.max(plan.essential, basis.essentials ?? 0, actual.essential ?? 0, sums.essential ?? 0);
  const flexible = Math.max(plan.flexible, actual.flexible ?? 0, sums.flexible ?? 0);
  const learning = Math.max(plan.learning, actual.learning ?? 0, sums.learning ?? 0);
  const costs = fixed + essential + flexible + learning;
  const cashFlow = cashUsageFor(monthly.rows, ledger.accounts);
  const obligations = loanAndCardBudget(ledger, month, monthly, plan, actual, saved, cashFlow);
  const balances = balancesFor(ledger.accounts, ledger.entries.filter(e => e.date.slice(0, 7) <= month));
  const emergency = balances.filter(a => a.kind === 'savings' && a.goalType === 'emergency');
  const paidReserve = Math.max(sums.reserveAdd ?? 0, actual.reserveAdd ?? 0);
  const reserve = emergency.length ? nonnegative(total(emergency, 'balance')) : plan.reserve + paidReserve;
  const reserveTarget = (fixed + essential) * plan.months;
  const reserveGap = nonnegative(reserveTarget - reserve);
  const savedThisMonth = cashFlow.deposits + nonnegative(paidReserve - (sums.reserveAdd ?? 0));
  const committed = (actual.longTerm ?? 0) + (actual.btc ?? 0);
  const spending = balances.filter(a => a.kind !== 'credit' && a.kind !== 'savings');
  const cashAvailable = nonnegative(total(spending, 'balance'));
  const cashOut = cashFlow.cashOut ?? cashFlow.totalOut;
  // A negative opening balance can consume part of a paycheck. Include only cash
  // already paid this month when comparing the wallet balance with monthly income.
  const cashShortfall = source === 'ledger' && obligations.current
    ? nonnegative(salary - cashAvailable - cashOut) : 0;
  const beforeReserve = salary - cashShortfall - costs - plan.buffer - obligations.debt - savedThisMonth - committed;
  const topUp = Math.min(nonnegative(beforeReserve), reserveGap);
  const remainder = nonnegative(beforeReserve - topUp);
  const limit = Number(BigInt(salary) * BigInt(plan.investLimit) / 100n);
  const available = nonnegative(limit - committed);
  let reason = '';
  if (!salary) reason = 'salary';
  else if (!plan.essential && !basis.essentials && actual.essential == null) reason = 'living';
  else if (!plan.months || !reserveTarget) reason = 'reserveSetup';
  else if (obligations.expensiveCard || obligations.highRate) reason = 'interest';
  else if (obligations.unconfirmed) reason = 'statement';
  else if (obligations.unknownRate) reason = 'rate';
  else if (beforeReserve <= 0) reason = 'cash';
  else if (reserveGap >= beforeReserve) reason = 'reserve';
  else if (!available) reason = 'limit';
  const amount = reason ? 0 : Math.min(available, remainder);
  const equityPercent = plan.horizon <= 5 ? 0 : [0, 40, 70][plan.risk];
  const equity = Number(BigInt(amount) * BigInt(equityPercent) / 100n);
  const target = Math.ceil(wealthPlan.monthlyTarget(data.goals, plan.horizon));
  const gap = nonnegative(target - amount - (actual.longTerm ?? 0));
  const forecast = source === 'forecast' || month > ledger.today.slice(0, 7);
  return {
    month, source, salary, costs, fixed, essential, flexible, learning, debt: obligations.debt,
    savedThisMonth, reserve, reserveTarget, reserveGap, topUp, committed, beforeReserve, remainder, cashShortfall,
    amount, limit, reason, equity, equityPercent, liquid: amount - equity, target, gap,
    forecast, current: obligations.current, amountNow: forecast || !obligations.current ? 0 : amount,
    reserveFromLedger: emergency.length > 0,
  };
}
