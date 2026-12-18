import { installMoneyInputs, formatMoneyFields } from './money-input.mjs?r=31595cd3f1653949c962';
import {
  balancesFor, categoriesById, DEBT_STRATEGIES, debtDuesFor, debtPaymentPlan, debtTotals, DEFAULT_DEBT_TARGET, fixedCostHistoryItems, fixedCostHistoryMonths, PRIORITIES,
  fixedCostsForMonth, fixedCostTotal, formatMoney, formatNumber, isDate, isDebtTarget, isMoney, isMonth, MAX_FIXED_COSTS, MAX_MONEY,
  monthlyBudgetBasis, monthToDateSpending, parseMoney, parseRate, poolDepositAllocations, recurringBudgetForMonth, recurringItems, savingsAllocations, savingsForecast, savingsGoalTarget, savingsNetFor, savingsPlan, savingsPoolTotals, shiftMonth, summarizeMonth, todayInVietnam,
} from './finance.mjs?r=31595cd3f1653949c962';
import {
  accountDialog, adminAccessDialog, adminEmailDialog, adminNavItem, adminView, advisor, appearanceDialog, birthdaySuggestion, changeCategoryOptions, debtDialog, debtResult, debts, defaultFilters, deleteDialog,
  entryDialog, fixedCostRow, goalAllocation, goalFields, goalForecast, icon, journalResults, monthDialog, monthSpendingCounter, navItems, overview, profileDialog, recurringBudgetDialog,
  poolDepositDialog, poolDepositPreview, savings, savingsPoolDialog, savingsResult, sharingDialog, signInView, suspendedView, transactions, transferDialog, wallets,
} from './view.mjs?r=31595cd3f1653949c962';
import { formatDateField, openDatePicker, parseDateInput, syncPickedDate } from './dates.mjs?r=31595cd3f1653949c962';
import { creditCardSummary, creditDateError, creditDebtDues, creditInterestEstimate } from './credit-finance.mjs?r=31595cd3f1653949c962';
import { creditCardDialog, creditReconciliationDialog, creditReconciliationPreview } from './credit-view.mjs?r=31595cd3f1653949c962';
import { createWealthScreen } from './wealth-screen.mjs?r=31595cd3f1653949c962';
import { createCommunityController } from './community.mjs?r=31595cd3f1653949c962';
import { communityNavItem, onlineBadge } from './community-view.mjs?r=31595cd3f1653949c962';
import { demoData } from './demo.mjs?r=31595cd3f1653949c962';
import { answerPlanQuestion } from './advisor.mjs?r=31595cd3f1653949c962';
import { APPEARANCE_PALETTES, validBirthDate, validPalette } from './appearance.mjs?r=31595cd3f1653949c962';
import { setupInstallation } from './install.mjs?r=31595cd3f1653949c962';

installMoneyInputs(document);
const main = document.querySelector('#main');
const nav = document.querySelector('#nav');
const dialog = document.querySelector('#dialog');
const dialogContent = document.querySelector('#dialog-content');
const themeButton = document.querySelector('#theme-toggle');
const toast = document.querySelector('#toast');
const views = { 'ke-hoach': () => wealthScreen.open(main, real), overview, transactions, wallets, debts, savings, advisor, admin: adminView, community: () => community.view() };
const monthlyForms = {
  'plan-form': ['debt'],
  'debt-plan-form': ['essentials', 'debtTarget', 'debtStrategy'],
};
const allPlanFields = ['debt', 'essentials', 'debtTarget', 'debtStrategy'];
const advisorMessages = [];
const demoEssentials = 4_000_000;
const recordTypes = {
  account: { path: 'accounts', noun: 'nguồn tiền', fields: accountFields, open: openAccount },
  entry: { path: 'entries', noun: 'giao dịch', fields: entryFields, open: openEntry },
  debt: { path: 'debts', noun: 'khoản nợ', fields: debtFields, open: openDebt },
  pool: { path: 'savings-pools', collection: 'savingsPools', noun: 'quỹ tổng', fields: poolFields, open: openPool },
};

let real;
let sessionInfo;
let loadVersion = 0;
let selectedForecastGoal = '';
let demo = false;
let sample;
import {openingMonth,hasHistoryView,historyStrip,followsCalendar,rememberCalendar,monthMessage} from './period.mjs?r=31595cd3f1653949c962';
let month, autoHistory=false;
let filters = {};
let page = 1;
let route = routeFromHash() ?? 'overview';
let activeDialog;
let previousFocus;
let saving = false;
let toastTimeout;
let activePalette = 'manifest';
let anonymousPalette = 'manifest';
let adminData;
let adminQuery = { search: '', status: 'all', page: 1 };
let adminLoading = false;
let adminError = '';
let adminSequence = 0;
let calendarDate;
const planDrafts = new Map();
const wealthScreen = createWealthScreen({ request });
const community = createCommunityController({
  request, render, route: () => route, identity: () => !!real && !!sessionInfo?.signedIn && !sessionInfo.suspended,
  open: (html, focus) => openDialog(html, { kind: 'community' }, focus), close: closeDialog,
  busy: setBusy, error: formError, notify, presenceUpdated: refreshAdminPresence,
  navigate: () => { if (location.hash === '#community') render(); else location.hash = 'community'; },
});
const installation = setupInstallation({ open: html => openDialog(html, { kind: 'install' }, '[data-action="install-now"]'), notify });

async function refreshAdminPresence() {
  if (route !== 'admin' || !sessionInfo?.isAdmin || !adminData || document.hidden) return;
  const ticket = adminSequence;
  try {
    const data = await request('admin/presence', 'POST', { ids: adminData.users.map(user => user.id) });
    if (ticket !== adminSequence || !sessionInfo?.isAdmin) return;
    adminData.stats.online = data.onlineTotal;
    for (const row of data.users) {
      const user = adminData.users.find(user => user.id === row.id);
      if (user) user.online = row.online;
      const cell = document.querySelector('.admin-online[data-id="' + row.id + '"]');
      if (cell) cell.innerHTML = onlineBadge(row.online);
    }
    const count = document.querySelector('#admin-online-count');
    if (count) count.textContent = formatNumber(data.onlineTotal);
  } catch (error) {
    if (error.status === 403 && sessionInfo) { sessionInfo.isAdmin = false; adminData = undefined; if (route === 'admin') render(); }
  }
}

function routeFromHash() {
  const name = location.hash.slice(1);
  return !['community','admin'].includes(name) && Object.hasOwn(views, name) ? name : null;
}

function today() {
  return real?.today && real.today > todayInVietnam() ? real.today : todayInVietnam();
}

function currentPlan(period = month) {
  return real.plans.find(plan => plan.month === period);
}

function recurringFor(period = month) {
  return demo ? null : recurringBudgetForMonth(real.recurringBudgets, period);
}

function formatPlanFields(values, keys = monthlyForms['plan-form']) {
  return Object.fromEntries(keys.map(key => {
    if (key === 'debtStrategy') return [key, values?.debtStrategy ?? 'smallest'];
    const value = values?.[key] ?? (key === 'debtTarget' ? DEFAULT_DEBT_TARGET : null);
    return [key, value === null ? '' : formatNumber(value)];
  }));
}

function parsePlanField(key, input) {
  if (key === 'debtStrategy') return DEBT_STRATEGIES.some(strategy => strategy.id === input) ? input : null;
  if (key === 'debtTarget') {
    if (!input.trim()) return DEFAULT_DEBT_TARGET;
    const value = Number(input);
    return /^\d{1,3}$/u.test(input.trim()) && isDebtTarget(value) ? value : null;
  }
  return parseMoney(input, { blankAsZero: key === 'debt' });
}

function readDebtPlan(fields) {
  const debtTarget = parsePlanField('debtTarget', fields.debtTarget);
  const debtStrategy = parsePlanField('debtStrategy', fields.debtStrategy);
  const essentials = parseMoney(fields.essentials);
  if (debtTarget === null || debtStrategy === null || (essentials === null && fields.essentials.trim())) return null;
  return { debtTarget, debtStrategy, essentials };
}

function context() {
  const data = demo ? sample : real;
  const { entries } = data;
  const monthly = summarizeMonth(entries, month);
  const creditCards = (data.creditCards ?? []).map(card => creditCardSummary(card, entries, month, today()));
  const debtRows = creditDebtDues(debtDuesFor(data.debts, monthly.rows), data.creditCards ?? [], entries, month, today());
  const totals = debtTotals(debtRows);
  const saved = demo ? { essentials: demoEssentials } : currentPlan();
  const recurring = recurringFor();
  const fixedCosts = fixedCostsForMonth(recurring, monthly.rows);
  const budget = monthlyBudgetBasis(monthly, saved, recurring, fixedCosts);
  const requiredDebt = monthly.debt + totals.minimum;
  const planFields = {
    ...formatPlanFields({ ...budget, debt: budget.debt ?? Math.min(MAX_MONEY, requiredDebt) }, allPlanFields),
    ...planDrafts.get(month),
  };
  if (creditCards.length && !saved && !planDrafts.get(month)?.debtStrategy) planFields.debtStrategy = 'credit';
  if (recurring) planFields.essentials = formatPlanFields(budget, ['essentials']).essentials;
  const { income, fixed } = budget;
  const debtSettings = readDebtPlan(planFields);
  const extraDebtBudget = parsePlanField('debt', planFields.debt);
  const essentials = parseMoney(planFields.essentials) ?? budget.essentials;
  const debtValues = income !== null && debtSettings ? { income, fixed, ...debtSettings, paid: monthly.debt } : null;
  const repayment = debtValues && debtValues.essentials !== null ? debtPaymentPlan(debtValues, totals) : null;
  const plannedDebt = Math.max(requiredDebt, monthly.debt + (repayment?.payment ?? 0), extraDebtBudget ?? 0);
  const planValues = income !== null && extraDebtBudget !== null
    ? { income, fixed, essentials: essentials ?? 0, debt: plannedDebt } : null;
  const accounts = balancesFor(data.accounts, entries);
  const savedSavings = savingsNetFor(monthly.rows, data.accounts);
  const savingRemaining = planValues ? Math.max(0, savingsPlan(planValues).savings - savedSavings) : 0;
  const goalAllocations = savingsAllocations(accounts, savingRemaining, month);
  const savingsPools = data.savingsPools ?? [];
  const poolSummaries = savingsPoolTotals(savingsPools, accounts, goalAllocations);
  const forecast = savingsForecast(accounts, planValues, month, { savedSavings, variableSpent: monthly.variable, essentialsKnown: essentials !== null });
  const monthlyNeed = fixed + (essentials ?? 0) + data.debts.reduce((sum, debt) =>
    sum + Math.min(debt.balance, debt.scheduledMinimum ?? debt.minimum), 0);
  return {
    goals:goalData(), demo, month, today: today(), accounts, entries, savingsPools, poolSummaries, creditCards, creditAdjustments: data.creditAdjustments ?? [],
    currentSpending: monthToDateSpending(entries, accounts, today()),
    monthly, filters, page, planFields, budget, fixedCosts, recurring,
    savedSavings, planValues, goalAllocations, savingRemaining, forecast, selectedForecastGoal, monthlyNeed, monthlyNeedKnown: essentials !== null, advisorMessages,
    debtRows, debtTotals: totals,
    debtValues,
  };
}

function appearancePreferences() {
  return real?.appearance ?? { birthDate: null, palette: sessionInfo?.signedIn ? 'manifest' : anonymousPalette, revision: 0 };
}

function updateThemeColor() {
  const palette = APPEARANCE_PALETTES.find(item => item.id === activePalette);
  document.querySelector('meta[name="theme-color"]').content = document.documentElement.dataset.theme === 'dark' ? '#1e2420' : palette.meta;
}

function showPalette(id) {
  activePalette = validPalette(id) ? id : 'manifest';
  document.documentElement.dataset.palette = activePalette;
  updateThemeColor();
}

function showTheme(dark) {
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  const label = dark ? 'Giao diện sáng' : 'Giao diện tối';
  themeButton.innerHTML = icon(dark ? 'sun' : 'moon', 19) + '<span>' + label + '</span>';
  themeButton.setAttribute('aria-pressed', String(dark));
  themeButton.setAttribute('aria-label', dark ? 'Bật giao diện sáng' : 'Bật giao diện tối');
  updateThemeColor();
}

try {
  showTheme(localStorage.getItem('so-chi-tieu-theme') === 'dark');
} catch {
  showTheme(false);
}

themeButton.addEventListener('click', () => {
  const dark = document.documentElement.dataset.theme !== 'dark';
  showTheme(dark);
  try { localStorage.setItem('so-chi-tieu-theme', dark ? 'dark' : 'light'); } catch {}
});

function renderNavigation() {
  if (!sessionInfo?.signedIn || sessionInfo.suspended) {
    nav.innerHTML = '';
    document.querySelector('#breadcrumb').textContent = 'Sổ Chi Tiêu';
    document.title = 'Sổ Chi Tiêu';
    return;
  }
  const socialNav = navItems;
  const navigation = sessionInfo.isAdmin ? [...socialNav, adminNavItem] : socialNav;
  nav.innerHTML = navigation.map(([id, title, glyph]) =>
    `<a href="#${id}"${route === id ? ' aria-current="page"' : ''}>${icon(glyph, 20)}<span>${title}</span></a>`
  ).join('');
  const title = [...navItems, communityNavItem, adminNavItem].find(([id]) => id === route)[1];
  document.querySelector('#breadcrumb').innerHTML = '<span>Sổ trên máy</span>' + icon('right', 14) + '<strong>' + title + '</strong>';
  document.title = title + ' · Sổ Chi Tiêu';
}

function render() {
  renderNavigation();
  if (!real) return;
  if (route === 'ke-hoach') {
    views[route]();
    return;
  }
  if (route === 'community') {
    main.innerHTML = community.view();
    community.ensureLoaded();
  } else if (route === 'admin') {
    main.innerHTML = adminView({ allowed: sessionInfo?.isAdmin, data: adminData, loading: adminLoading, error: adminError, query: adminQuery });
    if (sessionInfo?.isAdmin && !adminData && !adminLoading && !adminError) void loadAdminUsers();
  } else main.innerHTML = views[route](context());
  if (!demo && hasHistoryView(route)) {
    main.querySelector('.page-heading')?.insertAdjacentHTML('afterend',historyStrip(real.entries,today(),month,route));
  }
  formatMoneyFields(main);
}

function refreshCalendarCounter() {
  if (!real || document.hidden || saving) return;
  const date = today(), previous = calendarDate;
  if (date === previous) return;
  const changedMonth = previous && previous.slice(0,7) !== date.slice(0,7);
  if (changedMonth && !canRefresh()) return;
  calendarDate = date;
  if (!demo && previous && previous.slice(0, 7) !== date.slice(0, 7) && month === previous.slice(0, 7)) {
    if (followsCalendar()) filters = defaultFilters(date.slice(0,7));
    selectMonth(date.slice(0, 7));
  } else if (changedMonth && !demo && hasHistoryView(route)) {
    // A manually selected past month stays open. Refresh the shortcut's date.
    render();
  } else if (route === 'overview' && !demo) {
    const counter = main.querySelector('#month-spending-counter');
    if (counter) counter.outerHTML = monthSpendingCounter(context().currentSpending);
  }
}

async function loadAdminUsers() {
  if (!sessionInfo?.isAdmin) return;
  const ticket = ++adminSequence;
  adminLoading = true;
  adminError = '';
  if (route === 'admin') render();
  try {
    const data = await request('admin/users', 'POST', { ...adminQuery });
    if (ticket !== adminSequence) return;
    adminData = data;
    adminQuery.page = data.page;
  } catch (error) {
    if (ticket !== adminSequence) return;
    adminData = undefined;
    adminError = error.message;
    if (error.status === 403) { sessionInfo.isAdmin = false; closeDialog(); }
  } finally {
    if (ticket === adminSequence) {
      adminLoading = false;
      if (route === 'admin' && real) render();
    }
  }
}

async function submitAdminAccess(form) {
  if (!sessionInfo?.isAdmin || activeDialog?.kind !== 'admin-access') return;
  const reason = form.elements.reason.value.trim();
  if (reason.length < 5 || reason.length > 200) { formError(form, 'Nhập lý do từ 5 đến 200 ký tự.', form.elements.reason); return; }
  const { id, actionId, status, revision } = activeDialog;
  setBusy(form, true);
  try {
    await request('admin/user-access', 'POST', { id, actionId, status, revision, reason });
    closeDialog();
    await loadAdminUsers();
    notify(status === 'suspended' ? 'Đã tạm dừng quyền dùng app. Dữ liệu vẫn được giữ.' : 'Đã mở lại quyền dùng app.');
  } catch (error) {
    if (form.isConnected) formError(form, error.message);
  } finally { setBusy(form, false); }
}

function showSuspended(identity) {
  clearPersonalState();
  sessionInfo = { ...identity, suspended: true, isAdmin: false };
  document.querySelector('#profile-button').hidden = false;
  renderNavigation();
  main.innerHTML = suspendedView();
}

function renderJournal() {
  const results = document.querySelector('#journal-results');
  if (results) results.innerHTML = journalResults(context());
}

function selectMonth(value) {
  if (!isMonth(value) || value > today().slice(0, 7)) return false;
  autoHistory = false;
  month = value;
  filters = { ...filters, ...defaultFilters(month) };
  page = 1;
  render();
  return true;
}

function notify(message, failure = false) {
  clearTimeout(toastTimeout);
  toast.dataset.tone = failure ? 'error' : 'success';
  toast.innerHTML = icon(failure ? 'warning' : 'check', 20) + '<span></span>';
  toast.querySelector('span').textContent = message;
  toast.classList.add('is-visible');
  toastTimeout = setTimeout(() => toast.classList.remove('is-visible'), 3800);
}

import {deviceRequest as request, menu as deviceMenu, goalData} from './device.mjs?r=31595cd3f1653949c962';

function clearPersonalState() {
  wealthScreen.clear();
  community.clear();
  document.querySelector('#community-button').hidden = true;
  loadVersion += 1;
  sessionInfo = null;
  real = undefined;
  sample = undefined;
  demo = false;
  planDrafts.clear();
  calendarDate = undefined;
  advisorMessages.length = 0;
  selectedForecastGoal = '';
  adminSequence += 1;
  adminData = undefined;
  adminQuery = { search: '', status: 'all', page: 1 };
  adminLoading = false;
  adminError = '';
  closeDialog();
  anonymousPalette = 'manifest';
  showPalette('manifest');
  dialogContent.innerHTML = '';
  document.querySelector('#profile-button').hidden = true;
  toast.classList.remove('is-visible');
  toast.textContent = '';
  main.setAttribute('aria-busy', 'false');
}

async function load() {
  clearPersonalState();
  const version = loadVersion;
  renderNavigation();
  main.setAttribute('aria-busy', 'true');
  for (const button of document.querySelectorAll('[data-action="appearance"]')) button.disabled = true;
  main.innerHTML = '<div class="loading" role="status"><span class="spinner" aria-hidden="true"></span> Đang mở sổ của bạn…</div>';
  try {
    const identity = await request('session');
    if (version !== loadVersion) return;
    sessionInfo = identity;
    document.querySelector('#profile-button').hidden = !sessionInfo.signedIn;
    if (!sessionInfo.signedIn) {
      renderNavigation();
      main.innerHTML = signInView();
      return;
    }
    if (sessionInfo.suspended) { showSuspended(sessionInfo); return; }
    const state = await request('state');
    if (version !== loadVersion) return;
    real = state;
    calendarDate = today();

    showPalette(appearancePreferences().palette);
    demo = !real.started && real.accounts.length === 0 && real.entries.length === 0 && real.plans.length === 0 && real.debts.length === 0 && real.recurringBudgets.length === 0 && !real.savingsPools?.length;
    const currentMonth = today().slice(0, 7);
    const sampleMonth = shiftMonth(currentMonth, -1);
    if (demo) sample = demoData(sampleMonth);
    month = demo ? sampleMonth : openingMonth(real.entries,today(),route,followsCalendar());
    autoHistory = !demo && month !== currentMonth;
    filters = defaultFilters(month);
    render();
  } catch (error) {
    if (version !== loadVersion) return;
    main.innerHTML = `<section class="panel load-error"><span class="empty-icon">${icon('warning', 24)}</span><h1>Chưa mở được sổ</h1><p></p><button type="button" class="button button-primary" data-action="retry">Thử lại</button></section>`;
    main.querySelector('p').textContent = error.message;
  } finally {
    if (version === loadVersion) {
      main.setAttribute('aria-busy', 'false');
      for (const button of document.querySelectorAll('[data-action="appearance"]')) button.disabled = false;
    }
  }
}

async function begin() {
  if (!demo) return true;
  if (saving) return false;
  saving = true;
  try {
    real = await request('start', 'POST', {});
    demo = false;
    month = today().slice(0, 7);
    filters = defaultFilters(month);
    page = 1;
    planDrafts.clear();
    render();
    notify('Sổ cá nhân đã sẵn sàng.');
    return true;
  } catch (error) {
    notify(error.message, true);
    return false;
  } finally {
    saving = false;
  }
}

function openDialog(html, detail, focusSelector = 'input:not([type="radio"]):not([type="hidden"]), select') {
  if (!dialog.open) previousFocus = document.activeElement;
  activeDialog = detail;
  dialogContent.innerHTML = html;
  formatMoneyFields(dialogContent);
  if (!dialog.open) dialog.showModal();
  const control = dialogContent.querySelector(focusSelector) ??
    dialogContent.querySelector('[type="button"][data-action="close-dialog"]');
  control?.focus();
}

function closeDialog() {
  if (!dialog.open) return;
  if (activeDialog?.kind === 'appearance') showPalette(appearancePreferences().palette);
  dialog.close();
  if (activeDialog?.kind === 'admin-email') dialogContent.innerHTML = '';
  activeDialog = undefined;
  if (previousFocus?.isConnected) previousFocus.focus();
  else main.focus({ preventScroll: true });
}

dialog.addEventListener('cancel', event => {
  event.preventDefault();
  if (!saving) closeDialog();
});

function openEntry(entry, posting = {}) {
  const accounts = posting.debt || posting.salary ? real.accounts.filter(a => a.kind !== 'credit' && (!posting.debt || a.kind !== 'savings')) : posting.month ? real.accounts.filter(account => account.kind !== 'savings') : real.accounts;
  if (!accounts.length) {
    openAccount(null, () => openEntry(entry, posting), false, 'custom', undefined, !!posting.debt || !!posting.salary);
    return;
  }
  openDialog(entryDialog(entry, accounts, today(), posting), {
    kind: 'entry',
    id: entry?.id ?? crypto.randomUUID(),
    revision: entry?.revision,
    ...posting,
  });
  updateCreditEntry(dialogContent.querySelector('#entry-form'));
}

function openAccount(account, afterSave, savings = account?.kind === 'savings', goalType = 'custom', poolId, cashOnly = false) {
  if (account?.kind === 'credit') return openCreditCard(real.creditCards.find(c => c.id === account.id));
  const { monthlyNeed, monthlyNeedKnown } = context();
  const defaults = { allowCredit: !cashOnly, goalType, pools: real.savingsPools ?? [], poolId, monthlyExpenses: monthlyNeedKnown ? Math.min(MAX_MONEY, monthlyNeed) : undefined,
    purpose: goalType === 'emergency' ? 'Dự phòng 12 tháng sinh hoạt' : goalType === 'home' ? 'Tích lũy mua nhà' : '' };
  openDialog(accountDialog(account, !!afterSave, savings, defaults), {
    kind: 'account',
    id: account?.id ?? crypto.randomUUID(),
    revision: account?.revision,
    afterSave,
    goalDraft: { monthlyExpenses: defaults.monthlyExpenses, reserveMonths: 12, ownPercent: 100, target: account?.target },
  });
  if (savings) updateGoalTarget(dialogContent.querySelector('#account-form'));
}

function openDebt(debt) {
  const card = real.creditCards?.find(c => c.debtId === debt?.id);
  if (card) return openCreditCard(card);
  openDialog(debtDialog(debt), {
    kind: 'debt',
    id: debt?.id ?? crypto.randomUUID(),
    revision: debt?.revision,
  });
}

function openCreditCard(card, defaults = {}) {
  const linked = new Set((real.creditCards ?? []).map(c => c.debtId));
  const debts = real.debts.filter(d => !linked.has(d.id));
  const summary = card ? creditCardSummary(card, real.entries) : null;
  openDialog(creditCardDialog(summary, debts, defaults), { kind: 'credit-card', id: card?.id ?? crypto.randomUUID(), actionId: crypto.randomUUID(), card, defaults }, '[name="name"]');
  updateCreditForm(dialogContent.querySelector('#credit-card-form'), !!defaults.existingDebtId);
}
function updateCreditForm(form, changedDebt = false) {
  const f = form.elements;
  const existing = real.debts.find(d => d.id === f.existingDebtId?.value);
  if (changedDebt && existing) {
    f.openingBalance.value = formatNumber(existing.balance);
    if (!f.name.value.trim()) f.name.value = existing.name;
    f.priority.value = String(existing.priority ?? 2);
    f.statementBalance.value = formatNumber(existing.balance);
    f.minimumPayment.value = formatNumber(context().debtRows.find(d => d.id === existing.id)?.minimum ?? existing.minimum);
    f.rate.value = existing.rateBps == null ? '' : String(existing.rateBps / 100).replace('.', ',');
  }
  if (f.openingBalance) f.openingBalance.readOnly = !!existing;
  const balance = activeDialog.card?.balance ?? parseMoney(f.openingBalance.value);
  const rate = parseRate(f.rate.value), days = Number(f.interestDays.value);
  const preview = form.querySelector('#credit-interest-preview');
  try {
    const interest = creditInterestEstimate(balance, rate, days, f.interestMode.value);
    preview.textContent = interest === null ? 'Chưa có lãi suất để ước tính.' : f.interestMode.value === 'grace' ? '0 ₫ chỉ khi đủ điều kiện miễn lãi và trả đủ đúng hạn.' : 'Ước tính ' + formatMoney(interest) + ' cho ' + days + ' ngày, chưa cộng vào dư nợ.';
  } catch { preview.textContent = 'Kiểm tra dư nợ, lãi suất và số ngày để xem ước tính.'; }
}
async function submitCreditCard(form) {
  clearFormError(form);
  const f = form.elements, target = activeDialog;
  const existing = real.debts.find(d => d.id === f.existingDebtId?.value);
  const rateBps = parseRate(f.rate.value);
  const money = name => parseMoney(f[name].value, { blankAsZero: true });
  const creditLimit = f.creditLimit.value.trim() ? parseMoney(f.creditLimit.value) : null;
  const statementBalance = money('statementBalance'), minimumPayment = money('minimumPayment');
  if (Number.isNaN(rateBps) || f.creditLimit.value.trim() && !isMoney(creditLimit, 1) || !isMoney(statementBalance) || !isMoney(minimumPayment)) return formError(form, 'Kiểm tra số tiền và lãi suất đã nhập.');
  const dates = {};
  for (const [name, label] of [['openingDate', 'Ngày bắt đầu theo dõi'], ['statementDate', 'Ngày sao kê'], ['dueDate', 'Ngày đến hạn']]) {
    if (!f[name]) continue;
    const date = parseDateInput(f[name].value);
    if (date === null) return formError(form, label + ' không hợp lệ. Nhập theo ngày/tháng/năm, ví dụ 12/11/2026.', f[name]);
    dates[name] = date || (name === 'openingDate' ? '' : null);
  }
  const dateError = creditDateError(dates, today());
  if (dateError) return formError(form, dateError.message, f[dateError.field]);
  const payload = { id: target.id, actionId: target.actionId, name: f.name.value, creditLimit, priority: Number(f.priority.value), rateBps,
    statementDate: dates.statementDate, dueDate: dates.dueDate, statementBalance, minimumPayment,
    interestMode: f.interestMode.value, interestDays: Number(f.interestDays.value),
    ...(target.card ? { revision: target.card.revision, debtRevision: target.card.debtRevision } : { existingDebtId: existing?.id ?? null, debtRevision: existing?.revision, openingBalance: money('openingBalance'), openingDate: dates.openingDate }) };
  setBusy(form, true);
  try {
    real = await request('credit-cards', target.card ? 'PATCH' : 'POST', payload);
    demo = false; sample = undefined;
    if (!month) month = today().slice(0, 7);
    render(); closeDialog(); target.defaults.afterSave?.(); notify(target.card ? 'Đã cập nhật thẻ và sao kê.' : 'Đã tạo nguồn thẻ, liên kết dư nợ đúng một lần.');
  } catch (error) { formError(form, error.message); }
  finally { setBusy(form, false); }
}
function openCreditReconciliation(card, defaults = {}) {
  const summary = creditCardSummary(card, real.entries);
  openDialog(creditReconciliationDialog(summary, defaults), { kind: 'credit-reconciliation', card, actionId: crypto.randomUUID() }, '[name="balance"]');
}
async function submitCreditReconciliation(form) {
  clearFormError(form);
  const target = activeDialog, card = target.card, balance = parseMoney(form.elements.balance.value);
  if (!isMoney(balance)) return formError(form, 'Hãy nhập dư nợ thực tế từ 0 đến 99.999.999.999 ₫.', form.elements.balance);
  if (balance === card.balance) return formError(form, 'Dư nợ đã khớp, không cần điều chỉnh.', form.elements.balance);
  const reason = form.elements.reason.value.trim();
  if (!reason || reason.length > 160) return formError(form, 'Hãy ghi lý do điều chỉnh, tối đa 160 ký tự.', form.elements.reason);
  setBusy(form, true);
  try {
    real = await request('credit-reconciliations', 'POST', { id: card.id, actionId: target.actionId, balance, expectedBalance: card.balance, revision: card.revision, debtRevision: card.debtRevision, reason });
    render(); closeDialog(); notify('Đã đối soát dư nợ, lưu lịch sử điều chỉnh.');
  } catch (error) {
    formError(form, error.message);
    if (error.status === 409) form.querySelector('[data-action="refresh-credit-reconciliation"]').hidden = false;
  } finally { setBusy(form, false); }
}
function updateCreditEntry(form) {
  if (!form) return;
  const f = form.elements;
  const isIncome = f.type.value === 'income';
  for (const option of f.accountId.options) {
    const credit = real.accounts.find(a => a.id === option.value)?.kind === 'credit';
    option.disabled = credit && (isIncome || !!activeDialog.debt || !!activeDialog.salary);
    if (option.disabled && option.selected) f.accountId.value = '';
  }
  const card = real.creditCards?.find(c => c.id === f.accountId.value);
  const hint = form.querySelector('#credit-entry-hint');
  hint.hidden = !card && !activeDialog.debt?.creditCardId;
  hint.textContent = card ? 'Khoản chi này sẽ được cộng vào chi tiêu và tăng dư nợ ' + card.name + '. Tiền trong ví ngân hàng không thay đổi.' : 'Toàn bộ số tiền thanh toán giảm dư nợ thẻ và giảm ví nguồn, không tính thêm vào chi tiêu.';
  for (const option of f.categoryId.options ?? []) if (option.value === 'debt') option.disabled = !!card;
  if (card && f.categoryId.value === 'debt') f.categoryId.value = '';
  const confirm = form.querySelector('#credit-fee-confirm');
  confirm.hidden = !(card && f.categoryId.value === 'credit-interest');
}

function openPool(pool) {
  openDialog(savingsPoolDialog(pool), { kind: 'pool', id: pool?.id ?? crypto.randomUUID(), revision: pool?.revision });
}

function openPoolDeposit(poolId, amount) {
  const pool = real.savingsPools?.find(pool => pool.id === poolId);
  if (!pool) return;
  const spending = balancesFor(real.accounts, real.entries).filter(account => account.kind !== 'savings' && account.kind !== 'credit');
  if (!spending.length) return openAccount(null, () => openPoolDeposit(poolId, amount), false, 'custom', undefined, true);
  openDialog(poolDepositDialog({ pool, spending, amount, date: dateInPeriod(month), today: today(), month }), {
    kind: 'pool-deposit', id: crypto.randomUUID(), poolId, month,
  });
  updatePoolDepositPreview(dialogContent.querySelector('#pool-deposit-form'));
}

function poolDepositFormValues(form) {
  const amount = parseMoney(form.elements.amount.value);
  const date = parseDateInput(form.elements.date.value);
  const accounts = balancesFor(real.accounts, real.entries);
  const result = isMoney(amount, 1) && isDate(date) ? poolDepositAllocations(accounts, activeDialog.poolId, amount, date.slice(0, 7)) : null;
  const source = accounts.find(account => account.id === form.elements.accountId.value && account.kind !== 'savings');
  return { amount, date, result, source };
}

function updatePoolDepositPreview(form) {
  const { amount, result, source } = poolDepositFormValues(form);
  form.querySelector('#pool-deposit-preview').innerHTML = poolDepositPreview(result, amount, source?.balance ?? null);
}

async function submitPoolDeposit(form) {
  const target = activeDialog;
  const { amount, date, result, source } = poolDepositFormValues(form);
  if (!isMoney(amount, 1)) return formError(form, 'Nhập số tiền gửi nguyên lớn hơn 0 ₫.', form.elements.amount);
  if (!source || source.balance < amount) return formError(form, 'Chọn nguồn chi có đủ tiền cho toàn bộ khoản gửi.', form.elements.accountId);
  if (!isDate(date) || date > today() || date.slice(0, 7) !== target.month) return formError(form, 'Chọn ngày hợp lệ trong tháng đang xem.', form.elements.date);
  if (!result?.allocations.length || result.unallocated) return formError(form, 'Chưa phân bổ hết khoản gửi. Hãy thêm sổ nhỏ hoặc tăng mục tiêu trước.');
  setBusy(form, true);
  try {
    real = await request('pool-deposits', 'POST', { id: target.id, poolId: target.poolId, accountId: source.id, amount, date, note: form.elements.note.value,
      parts: result.allocations.map(({ accountId, amount, revision }) => ({ accountId, amount, revision })) });
    render(); closeDialog();
    notify('Đã ghi gửi chung ' + formatMoney(amount) + ' vào ' + result.allocations.length + ' sổ nhỏ.');
  } catch (error) { formError(form, error.message); }
  finally { setBusy(form, false); }
}

function dateInPeriod(period) {
  return period === today().slice(0, 7) ? today() : period + '-01';
}

function openFixedPayment(item, period = month) {
  openEntry({ amount: item.amount, note: item.name, type: 'expense', categoryId: 'fixed-other', date: dateInPeriod(period) },
    { fixedCostId: item.id, month: period });
}

function openTransfer(intent) {
  const accounts = balancesFor(real.accounts, real.entries);
  const spending = accounts.filter(account => account.kind !== 'savings' && account.kind !== 'credit');
  const savings = accounts.filter(account => account.kind === 'savings');
  if (!spending.length) return openAccount(null, () => openTransfer(intent));
  if (!savings.length) return openAccount(null, walletId => openTransfer({ ...intent, walletId }), true);
  openDialog(transferDialog({ ...intent, spending, savings, date: dateInPeriod(intent.month), today: today() }), {
    kind: 'entry', id: crypto.randomUUID(), transfer: true, month: intent.month,
  });
}

function openRecurringBudget(addItem) {
  const period = today().slice(0, 7);
  const recurring = recurringFor(period);
  const monthly = summarizeMonth(real.entries, period);
  const saved = currentPlan(period);
  const draft = planDrafts.get(period);
  const inheritedTotal = !recurring && monthly.fixed === monthly.debt && isMoney(saved?.fixed, 1);
  const existingItems = recurring ? recurringItems(recurring) : inheritedTotal ? [{ name: 'Tổng chi cố định hiện có', amount: saved.fixed }] : [];
  const addRow = addItem && existingItems.length < MAX_FIXED_COSTS;
  const items = addRow ? [...existingItems, { name: '', amount: 0 }] : existingItems;
  const essentials = recurring ? recurring.essentials : parseMoney(draft?.essentials ?? '') ?? saved?.essentials ?? null;
  const historyMonths = fixedCostHistoryMonths(real.entries, period);
  openDialog(recurringBudgetDialog({ month: period, essentials, items, inheritedTotal, historyMonths, addRow }), {
    month: period,
    revision: recurring?.month === period ? recurring.revision : 0,
    existingIds: new Set(existingItems.map(item => item.id).filter(Boolean)),
  }, addRow ? '.fixed-cost-row:last-child input[name="fixedName"]' : undefined);
}

function openDelete(record, kind) {
  const label = kind === 'entry' ? record.note || categoriesById.get(record.categoryId).name : record.name;
  openDialog(deleteDialog({ kind, label, restoresDebt: !!record.debtId }), { kind, id: record.id, revision: record.revision });
}

function formError(form, message, field) {
  const target = form.querySelector('.form-error');
  target.textContent = message;
  target.hidden = !message;
  if (field) {
    field.setAttribute('aria-invalid', 'true');
    field.setAttribute('aria-describedby', target.id);
    field.focus();
  }
}

function clearFormError(form) {
  formError(form, '');
  for (const field of form.querySelectorAll('[aria-invalid="true"]')) {
    field.removeAttribute('aria-invalid');
    field.removeAttribute('aria-describedby');
  }
}

function setBusy(form, value) {
  saving = value;
  form.setAttribute('aria-busy', String(value));
  for (const control of form.querySelectorAll('button, input, select, textarea')) control.disabled = value;
}

const moneyError = 'Hãy nhập số tiền nguyên từ 0 đến ' + formatMoney(MAX_MONEY) + ' (VD 15.000).';

function goalSettings(form) {
  const fields = form.elements;
  const goalType = fields.goalType.value;
  let goalData = {};
  if (goalType === 'emergency') goalData = { monthlyExpenses: parseMoney(fields.monthlyExpenses.value), months: Number(fields.reserveMonths.value) };
  if (goalType === 'home') goalData = { price: parseMoney(fields.homePrice.value), ownPercent: Number(fields.ownPercent.value),
    extraCosts: parseMoney(fields.extraCosts.value, { blankAsZero: true }) };
  const manualText = fields.target?.value.trim() ?? '';
  const manualTarget = manualText ? parseMoney(manualText) : null;
  if (manualText && manualTarget === null) throw new RangeError('Số tiền mục tiêu không hợp lệ.');
  const target = savingsGoalTarget(goalType, goalData, manualTarget);
  const priority = Number(fields.priority.value);
  const deadline = fields.deadline.value || null;
  if (deadline && !isMonth(deadline)) throw new RangeError('Tháng muốn đạt mục tiêu không hợp lệ.');
  return { goalType, goalData, target, priority, deadline };
}

function updateGoalTarget(form) {
  const box = form.querySelector('.goal-calculation');
  box.hidden = form.elements.goalType.value === 'custom';
  if (box.hidden) return;
  try {
    box.querySelector('output').value = formatMoney(goalSettings(form).target);
  } catch (error) {
    box.querySelector('output').value = error.message;
  }
}

function entryFields(form) {
  const fields = form.elements;
  const { transfer, fixedCostId, debt, month: period } = activeDialog;
  const amount = parseMoney(fields.amount.value);
  if (amount === null || amount < 1) {
    formError(form, 'Hãy nhập số tiền từ 1 đến ' + formatMoney(MAX_MONEY) + ' (VD 15.000).', fields.amount);
    return null;
  }
  if (!fields.accountId.value) {
    formError(form, 'Hãy chọn nguồn tiền.', fields.accountId);
    return null;
  }
  if (!transfer && !fields.categoryId.value) {
    formError(form, 'Hãy chọn danh mục.', fields.categoryId);
    return null;
  }
  const date = parseDateInput(fields.date.value);
  if (!isDate(date) || date > today() || (period && date.slice(0, 7) !== period)) {
    formError(form, period ? 'Hãy chọn ngày hợp lệ trong tháng đang xem.' : 'Hãy chọn ngày hợp lệ từ năm 2000 đến hôm nay.', fields.date);
    return null;
  }
  const values = { amount, date, accountId: fields.accountId.value, note: fields.note.value };
  if (transfer) {
    const toAccountId = fields.toAccountId.value;
    if (!toAccountId) {
      formError(form, 'Hãy chọn ví nhận.', fields.toAccountId);
      return null;
    }
    return { ...values, type: 'transfer', categoryId: 'savings-transfer', toAccountId };
  }
  Object.assign(values, { type: fields.type.value, categoryId: fields.categoryId.value });
  if (fields.interestConfirmed?.checked) values.interestConfirmed = true;
  if (fixedCostId) values.fixedCostId = fixedCostId;
  if (debt) {
    const principal = debt.creditCardId ? amount : parseMoney(fields.principal.value);
    if (principal === null || principal > Math.min(amount, debt.balance)) {
      formError(form, 'Phần trả gốc phải từ 0 ₫ đến số nhỏ hơn giữa dư nợ và khoản đã trả.', fields.principal);
      return null;
    }
    Object.assign(values, { debtId: debt.id, principal });
  }
  return values;
}

function accountFields(form) {
  const fields = form.elements;
  const name = fields.name.value.trim();
  if (!name) {
    formError(form, 'Hãy nhập tên nguồn tiền.', fields.name);
    return null;
  }
  const startingBalance = parseMoney(fields.startingBalance.value, { signed: true, blankAsZero: true });
  if (startingBalance === null) {
    formError(form, 'Hãy nhập số dư nguyên trong khoảng ±' + formatMoney(MAX_MONEY) + '.', fields.startingBalance);
    return null;
  }
  const kind = fields.kind.value;
  if (kind !== 'savings') return { name, startingBalance, kind };
  const purpose = fields.purpose.value.trim();
  if (!purpose) {
    formError(form, 'Hãy nhập mục đích tiết kiệm.', fields.purpose);
    return null;
  }
  if (startingBalance < 0) {
    formError(form, 'Số dư ví tiết kiệm phải từ 0 ₫.', fields.startingBalance);
    return null;
  }
  try {
    return { name, startingBalance, kind, purpose, ...goalSettings(form), poolId: fields.poolId.value || null };
  } catch (error) {
    formError(form, error.message);
    return null;
  }
}

function poolFields(form) {
  const name = form.elements.name.value.trim();
  if (!name) { formError(form, 'Hãy nhập tên quỹ tổng.', form.elements.name); return null; }
  return { name, institution: form.elements.institution.value.trim() };
}

function debtFields(form) {
  const fields = form.elements;
  const name = fields.name.value.trim();
  if (!name) {
    formError(form, 'Hãy nhập tên khoản nợ.', fields.name);
    return null;
  }
  const balance = parseMoney(fields.balance.value);
  if (balance === null) {
    formError(form, moneyError, fields.balance);
    return null;
  }
  const minimum = parseMoney(fields.minimum.value, { blankAsZero: true });
  if (minimum === null || minimum > balance) {
    formError(form, 'Số tối thiểu phải từ 0 đến dư nợ còn lại.', fields.minimum);
    return null;
  }
  const priority = Number(fields.priority.value);
  const rateBps = parseRate(fields.rate.value);
  if (Number.isNaN(rateBps)) {
    formError(form, 'Nhập lãi suất năm từ 0 đến 1.000%, tối đa hai số thập phân.', fields.rate);
    return null;
  }
  return { name, balance, minimum, priority, rateBps };
}

function capturePlan(form) {
  const fields = Object.fromEntries(monthlyForms[form.id].map(key => [key, form.elements[key].value]));
  const editable = Object.entries(fields).filter(([key]) => !form.elements[key].readOnly);
  planDrafts.set(month, { ...planDrafts.get(month), ...Object.fromEntries(editable) });
  return fields;
}

function updatePlanPreview(form) {
  capturePlan(form);
  const { debtValues, debtRows, planValues, savedSavings, budget, goalAllocations, savingRemaining, forecast } = context();
  if (form.id === 'debt-plan-form') {
    document.querySelector('#debt-result').innerHTML = debtResult(debtValues, debtRows, { demo, hasSalary: !!budget.income });
  } else {
    document.querySelector('#plan-result').innerHTML = savingsResult(planValues, { demo, savedSavings, hasSalary: !!budget.income, preferredGoal: goalAllocations[0] });
    document.querySelector('#goal-allocation').outerHTML = goalAllocation(goalAllocations, savingRemaining, demo);
    document.querySelector('#goal-forecast').outerHTML = goalForecast(forecast, selectedForecastGoal, month, demo);
  }
}

function updateFixedCostTotal(form) {
  const amounts = [...form.querySelectorAll('input[name="fixedAmount"]')]
    .map(input => ({ amount: parseMoney(input.value) ?? 0 }));
  form.querySelector('[data-fixed-total]').value = formatMoney(fixedCostTotal(amounts));
  form.querySelector('[data-action="add-fixed-cost"]').disabled = amounts.length >= MAX_FIXED_COSTS;
}

function readFixedCosts(form) {
  const items = [];
  for (const row of form.querySelectorAll('.fixed-cost-row')) {
    const nameField = row.querySelector('input[name="fixedName"]');
    const amountField = row.querySelector('input[name="fixedAmount"]');
    const name = nameField.value.trim();
    if (!name && !amountField.value.trim()) continue;
    if (!name) {
      formError(form, 'Hãy nhập tên khoản chi.', nameField);
      return null;
    }
    const amount = parseMoney(amountField.value);
    if (!isMoney(amount, 1)) {
      formError(form, 'Hãy nhập số tiền lớn hơn 0 ₫ cho khoản chi này.', amountField);
      return null;
    }
    row.dataset.id ||= crypto.randomUUID();
    items.push({ id: row.dataset.id, name, amount });
  }
  if (!isMoney(fixedCostTotal(items))) {
    formError(form, 'Tổng chi cố định vượt ' + formatMoney(MAX_MONEY) + '.');
    return null;
  }
  return items;
}

async function submitRecurringBudget(form, openPosting) {
  const essentialsField = form.elements.essentials;
  const essentials = parseMoney(essentialsField.value);
  if (essentials === null && essentialsField.value.trim()) {
    formError(form, moneyError, essentialsField);
    return;
  }
  const items = readFixedCosts(form);
  if (!items) return;

  const { month: period, revision, existingIds } = activeDialog;
  const itemToPost = openPosting ? items.findLast(item => !existingIds.has(item.id)) : null;
  if (openPosting && !itemToPost) {
    formError(form, 'Hãy nhập khoản chi mới trước khi ghi chi.');
    return;
  }
  setBusy(form, true);
  try {
    real = await request('recurring-budget', 'PUT', { month: period, essentials, items, revision });
    const draft = planDrafts.get(period);
    if (draft) delete draft.essentials;
    selectMonth(period);
    if (itemToPost) openFixedPayment(itemToPost, period);
    else closeDialog();
    notify('Đã lưu danh sách chi cố định.');
  } catch (error) {
    formError(form, error.message);
  } finally {
    setBusy(form, false);
    updateFixedCostTotal(form);
  }
}

function followEntryMonth(date) {
  const recordMonth = date.slice(0, 7);
  if (recordMonth === month) return;
  const defaults = defaultFilters(month);
  if (filters.from === defaults.from && filters.to === defaults.to) {
    filters = { ...filters, ...defaultFilters(recordMonth) };
  }
  month = recordMonth;
}

async function submitRecord(form) {
  const target = activeDialog;
  if (!target) return;
  const { kind, id, revision, afterSave } = target;
  const remove = form.id === 'delete-form';
  const { path, noun, fields: readFields } = recordTypes[kind];
  const fields = remove ? {} : readFields(form);
  if (!fields) return;
  const method = remove ? 'DELETE' : revision ? 'PATCH' : 'POST';

  setBusy(form, true);
  try {
    real = await request(path, method, { id, revision, ...fields });
    if (path === 'accounts' && remove && filters.accountId === id) delete filters.accountId;
    if (kind === 'entry' && !remove) followEntryMonth(fields.date);
    page = 1;
    render();
    if (afterSave && !remove) afterSave(id);
    else closeDialog();
    notify(remove ? 'Đã xóa ' + noun + '.' : 'Đã lưu ' + noun + '.');
  } catch (error) {
    formError(form, error.message);
  } finally {
    setBusy(form, false);
  }
}

async function submitPlan(form) {
  if (demo) return;
  const fields = capturePlan(form);
  const keys = monthlyForms[form.id];
  const forDebt = form.id === 'debt-plan-form';
  const debt = parsePlanField('debt', fields.debt ?? '');
  const values = forDebt ? readDebtPlan(fields) : debt === null ? null : { debt };
  if (!values) {
    const bad = keys.find(key => (key !== 'essentials' || fields[key].trim()) && parsePlanField(key, fields[key]) === null);
    const field = form.elements[bad];
    const message = bad === 'debtTarget' ? 'Nhập tỷ lệ nguyên từ 0 đến 100%.' : moneyError;
    formError(form, message, field);
    return;
  }

  const savingMonth = month;
  const revision = currentPlan()?.revision ?? 0;
  const payload = { month: savingMonth, revision, ...values };
  setBusy(form, true);
  try {
    real = await request(forDebt ? 'debt-plan' : 'plans', 'PUT', payload);
    const draft = planDrafts.get(savingMonth) ?? {};
    for (const key of keys) {
      if (draft[key] === fields[key]) delete draft[key];
    }
    if (!Object.keys(draft).length) planDrafts.delete(savingMonth);
    render();
    document.querySelector('#' + form.id + ' button[type="submit"]')?.focus();
    notify(forDebt ? 'Đã lưu ngân sách trả nợ.' : 'Đã lưu kế hoạch tháng.');
  } catch (error) {
    formError(form, error.message);
    if (!form.isConnected) notify(error.message, true);
  } finally {
    setBusy(form, false);
  }
}

async function submitAppearance(form) {
  const palette = form.elements.palette.value;
  const birthDateText = form.elements.birthDate?.value.trim() ?? '';
  const birthDate = parseDateInput(birthDateText) || null;
  if (!validPalette(palette)) { formError(form, 'Hãy chọn một bảng màu.'); return; }
  if (birthDateText && (!birthDate || !validBirthDate(birthDate, today()))) {
    formError(form, 'Hãy nhập ngày sinh hợp lệ từ 01/01/1900 đến hôm nay.', form.elements.birthDate);
    return;
  }
  if (!sessionInfo?.signedIn) {
    anonymousPalette = palette;
    closeDialog();
    notify('Đã áp dụng bảng màu cho phiên này. Đăng nhập để lưu riêng.');
    return;
  }
  const revision = activeDialog.revision;
  setBusy(form, true);
  try {
    real = await request('appearance', 'PUT', { birthDate, palette, revision });
    showPalette(real.appearance.palette);
    render();
    closeDialog();
    notify('Đã lưu màu giao diện và ngày sinh riêng cho bạn.');
  } catch (error) {
    if (form.isConnected) formError(form, error.message);
  } finally { setBusy(form, false); }
}

function askPlan(question) {
  if (!question.trim()) return;
  advisorMessages.push({ question: question.trim().slice(0, 500), month, answer: answerPlanQuestion(question, context()) });
  if (advisorMessages.length > 20) advisorMessages.shift();
  render();
  main.querySelector('#advisor-form textarea')?.focus({ preventScroll: true });
}

document.addEventListener('submit', event => {
  const form = event.target;
  if (form.id === 'credit-reconciliation-form') { event.preventDefault(); if (!saving) void submitCreditReconciliation(form); return; }
  if (form.id === 'credit-card-form') { event.preventDefault(); if (!saving) void submitCreditCard(form); return; }
  if (form.id.startsWith('community-')) { event.preventDefault(); if (!saving) void community.submit(form); return; }
  if (form.id === 'admin-filter-form') {
    event.preventDefault();
    if (!sessionInfo?.isAdmin || adminLoading || saving) return;
    adminQuery = { search: form.elements.search.value.trim(), status: form.elements.status.value, page: 1 };
    void loadAdminUsers();
    return;
  }
  if (form.id === 'advisor-form') {
    event.preventDefault();
    askPlan(form.elements.question.value);
    return;
  }
  const isMonthlyPlan = Object.hasOwn(monthlyForms, form.id);
  if (!isMonthlyPlan && !['admin-access-form', 'appearance-form', 'entry-form', 'account-form', 'debt-form', 'pool-form', 'pool-deposit-form', 'delete-form', 'month-form', 'recurring-budget-form'].includes(form.id)) return;
  event.preventDefault();
  if (saving) return;
  clearFormError(form);
  if (form.id === 'admin-access-form') {
    void submitAdminAccess(form);
  } else if (form.id === 'appearance-form') {
    void submitAppearance(form);
  } else if (form.id === 'month-form') {
    const value = form.elements.year.value + '-' + form.elements.number.value;
    if (selectMonth(value)) closeDialog();
    else formError(form, 'Hãy chọn tháng hiện tại hoặc một tháng trước đó.', form.elements.number);
  } else if (form.id === 'pool-deposit-form') {
    void submitPoolDeposit(form);
  } else if (form.id === 'recurring-budget-form') {
    void submitRecurringBudget(form, event.submitter?.value === 'record');
  } else if (isMonthlyPlan) {
    void submitPlan(form);
  } else {
    void submitRecord(form);
  }
});

document.addEventListener('change', event => {
  const field = event.target;
  if (syncPickedDate(field)) return;
  if (community.change(field)) return;
  if (field.form?.id === 'credit-card-form') { updateCreditForm(field.form, field.name === 'existingDebtId'); return; }
  if (field.form?.id === 'account-form' && field.name === 'kind' && field.value === 'credit') { openCreditCard(null, { name: field.form.elements.name.value, afterSave: activeDialog.afterSave }); return; }
  if (field.form?.id === 'debt-form' && field.name === 'debtKind' && field.value === 'credit') { const f = field.form.elements; openCreditCard(null, { name: f.name.value, openingBalance: parseMoney(f.balance.value) ?? 0, minimumPayment: parseMoney(f.minimum.value) ?? 0, priority: Number(f.priority.value), rateBps: parseRate(f.rate.value) }); return; }
  if (field.form?.id === 'entry-form' && ['accountId', 'categoryId', 'type'].includes(field.name)) updateCreditEntry(field.form);
  if (field.form?.id === 'appearance-form') {
    if (field.name === 'palette') showPalette(field.value);
    if (field.name === 'birthDate') document.querySelector('#birthday-result').innerHTML = birthdaySuggestion(field.value, today());
  } else if (field.matches('select[data-priority-kind]')) {
    void changePriority(field);
  } else if (field.form?.id === 'pool-deposit-form') {
    updatePoolDepositPreview(field.form);
  } else if (field.id === 'forecast-goal') {
    selectedForecastGoal = field.value;
    document.querySelector('#goal-forecast').outerHTML = goalForecast(context().forecast, selectedForecastGoal, month, demo);
    document.querySelector('#forecast-goal')?.focus({ preventScroll: true });
  } else if (field.form?.id === 'account-form' && field.name === 'goalType') {
    const form = field.form;
    for (const name of ['monthlyExpenses', 'reserveMonths', 'homePrice', 'ownPercent', 'extraCosts', 'target']) {
      if (form.elements[name]) activeDialog.goalDraft[name] = form.elements[name].value;
    }
    form.querySelector('#goal-fields').innerHTML = goalFields(field.value, activeDialog.goalDraft);
    formatMoneyFields(form);
    updateGoalTarget(form);
  } else if (field.closest('#filters')) {
    filters[field.name] = field.matches('[data-date]') ? parseDateInput(field.value) ?? field.value : field.value;
    page = 1;
    renderJournal();
  } else if (field.form?.id === 'entry-form' && field.name === 'type') {
    changeCategoryOptions(field.form.elements.categoryId, field.value);
    updateCreditEntry(field.form);
  }
});

document.addEventListener('input', event => {
  const field = event.target;
  community.input(field);
  if (field.form?.id === 'credit-card-form') updateCreditForm(field.form);
  if (field.form?.id === 'credit-reconciliation-form' && field.name === 'balance') field.form.querySelector('#credit-reconciliation-preview').innerHTML = creditReconciliationPreview(creditCardSummary(activeDialog.card, real.entries), parseMoney(field.value));
  if (field.form?.querySelector('.form-error:not([hidden])')) clearFormError(field.form);
  if (field.form?.id === 'appearance-form' && field.name === 'birthDate') {
    document.querySelector('#birthday-result').innerHTML = birthdaySuggestion(field.value, today());
    return;
  }
  if (field.form?.id === 'pool-deposit-form') { updatePoolDepositPreview(field.form); return; }
  if (Object.hasOwn(monthlyForms, field.form?.id)) updatePlanPreview(field.form);
  else if (field.form?.id === 'recurring-budget-form' && field.name === 'fixedAmount') updateFixedCostTotal(field.form);
  else if (field.form?.id === 'account-form' && field.form.elements.kind.value === 'savings') updateGoalTarget(field.form);
});

document.addEventListener('focusout', event => {
  const field = event.target;
  formatDateField(field);
  if (!field.matches?.('input[data-money]') || field.readOnly) return;
  const value = parseMoney(field.value, { signed: field.name === 'startingBalance' });
  if (value === null) return;
  field.value = formatNumber(value);
  if (Object.hasOwn(monthlyForms, field.form?.id)) capturePlan(field.form);
});

window.addEventListener('hashchange', () => {
  if (location.hash === '#main') return;
  const next = routeFromHash() ?? 'overview';
  if (next === route) return;
  if (autoHistory && !hasHistoryView(next)) {
    month = today().slice(0,7);
    filters = defaultFilters(month);
    autoHistory = false;
  }
  route = next;
  page = 1;
  if (!saving) closeDialog();
  render();
  window.scrollTo(0, 0);
  main.focus({ preventScroll: true });
});

function findRecord(kind, id) {
  return (real[recordTypes[kind].collection ?? recordTypes[kind].path] ?? []).find(record => record.id === id);
}

async function changePriority(field) {
  const { priorityKind: kind, id } = field.dataset;
  if (!real || demo || !['account', 'debt'].includes(kind)) return;
  const record = findRecord(kind, id);
  if (!record) return;
  const priority = Number(field.value);
  if (saving || !PRIORITIES.some(level => level.id === priority)) {
    field.value = String(record.priority ?? 2);
    return;
  }
  if (priority === (record.priority ?? 2)) return;
  saving = true;
  for (const control of main.querySelectorAll('select[data-priority-kind]')) control.disabled = true;
  try {
    real = await request(recordTypes[kind].path, 'PATCH', { ...record, priority });
    render();
    const replacement = [...main.querySelectorAll('select[data-priority-kind]')].find(control =>
      control.dataset.priorityKind === kind && control.dataset.id === id);
    replacement?.focus({ preventScroll: true });
    notify('Đã lưu Priority ' + PRIORITIES.find(level => level.id === priority).name + '.');
  } catch (error) {
    try {
      real = await request('state');
      render();
    } catch {
      field.value = String(record.priority ?? 2);
    }
    notify(error.message, true);
  } finally {
    saving = false;
    for (const control of main.querySelectorAll('select[data-priority-kind]')) control.disabled = false;
  }
}

document.addEventListener('click', async event => {
  const button = event.target.closest('[data-action]');
  if (!button || saving) return;
  const { action, id } = button.dataset;
  if (action === 'current-month-spending' || action === 'flexible-spending-detail') {
    const current = context().currentSpending;
    month = current.month; filters = { from: current.from, to: current.to }; page = 1;
    if (action === 'flexible-spending-detail') {
      filters.type = 'flexible';
      if (button.dataset.category) filters.categoryId = button.dataset.category;
    }
    location.hash = 'transactions'; return;
  }
  if (installation.click(action)) { event.preventDefault(); return; }
  if (action === 'pick-date') { event.preventDefault(); openDatePicker(button); return; }
  if (action.startsWith('community-')) { event.preventDefault(); await community.click(action.slice(10), button); return; }
  if (action === 'refresh-credit-reconciliation' && activeDialog?.kind === 'credit-reconciliation') {
    const cardId = activeDialog.card.id, form = button.form;
    const defaults = { balance: parseMoney(form.elements.balance.value), reason: form.elements.reason.value };
    setBusy(form, true);
    try {
      real = await request('state'); render();
      const card = real.creditCards?.find(c => c.id === cardId);
      if (card) openCreditReconciliation(card, defaults); else closeDialog();
    } catch (error) { formError(form, error.message); }
    finally { setBusy(form, false); }
    return;
  }
  if (['new-credit', 'edit-credit', 'link-credit', 'reconcile-credit', 'spend-credit', 'pay-credit', 'fee-credit'].includes(action)) {
    if (action === 'new-credit') { if (await begin()) openCreditCard(); return; }
    if (demo) return;
    if (action === 'link-credit') { const debt = real.debts.find(d => d.id === id); if (debt) openCreditCard(null, { existingDebtId: id, name: debt.name }); return; }
    const card = real.creditCards?.find(c => c.id === id);
    if (!card) return;
    if (action === 'edit-credit') openCreditCard(card);
    else if (action === 'reconcile-credit') openCreditReconciliation(card);
    else if (action === 'pay-credit') { const debt = real.debts.find(d => d.id === card.debtId); const summary = creditCardSummary(card, real.entries); openEntry({ type: 'expense', categoryId: 'debt', amount: summary.statementRemaining || summary.minimumRemaining || undefined, date: today(), note: 'Thanh toán ' + card.name }, { debt, month: today().slice(0, 7) }); }
    else openEntry({ accountId: card.id, type: 'expense', categoryId: action === 'fee-credit' ? 'credit-interest' : 'food', date: today(), note: action === 'fee-credit' ? 'Lãi / phí ' + card.name : '' });
    return;
  }
  if (action === 'retry') {
    void load();
    return;
  }
  if (action === 'close-dialog') { closeDialog(); return; }
  if (action === 'admin-open') {
    event.preventDefault();
    if (!sessionInfo?.isAdmin) return;
    closeDialog();
    if (location.hash === '#admin') render();
    else location.hash = 'admin';
    return;
  }
  if (['admin-refresh', 'admin-page', 'admin-email', 'admin-access'].includes(action)) {
    if (!sessionInfo?.isAdmin || adminLoading) return;
    if (action === 'admin-refresh') { void loadAdminUsers(); return; }
    if (action === 'admin-page') {
      adminQuery.page = Number(button.dataset.page);
      void loadAdminUsers();
      return;
    }
    const user = adminData?.users.find(user => user.id === id);
    if (!user) return;
    if (action === 'admin-access') {
      if (user.isSelf || user.isAdmin) return;
      openDialog(adminAccessDialog(user), { kind: 'admin-access', id, actionId: crypto.randomUUID(), revision: user.revision, status: user.status === 'active' ? 'suspended' : 'active' }, 'textarea');
      return;
    }
    const adminSession = loadVersion;
    button.disabled = true;
    try {
      const response = await request('admin/user-email', 'POST', { id });
      if (adminSession === loadVersion && route === 'admin' && sessionInfo?.isAdmin) openDialog(adminEmailDialog(response.email, id), { kind: 'admin-email' }, '[data-action="close-dialog"]');
    } catch (error) { notify(error.message, true); }
    finally { if (button.isConnected) button.disabled = false; }
    return;
  }
  if (action === 'appearance') {
    if (main.getAttribute('aria-busy') === 'true') return;
    const settings = appearancePreferences();
    openDialog(appearanceDialog(settings, today(), !!sessionInfo?.signedIn), { kind: 'appearance', revision: settings.revision }, 'input[name="palette"]:checked');
    return;
  }
  if (action === 'birthday-palette') {
    if (activeDialog?.kind !== 'appearance' || !validPalette(id)) return;
    const radio = dialogContent.querySelector('input[name="palette"][value="' + id + '"]');
    if (radio) { radio.checked = true; showPalette(id); radio.focus(); }
    return;
  }
  if (action === 'share-app') {
    openDialog(sharingDialog(new URL('./',location.href).href), { kind: 'sharing' }, '#app-share-url');
    return;
  }
  if (action === 'copy-app-link') {
    const field = document.querySelector('#app-share-url');
    try {
      await navigator.clipboard.writeText(field.value);
      notify('Đã sao chép link ứng dụng. Người nhận sẽ mở sổ riêng.');
    } catch {
      field.focus(); field.select();
      notify('Hãy sao chép link đã được chọn.');
    }
    return;
  }
  if (action === 'profile') {
    if (sessionInfo?.signedIn) deviceMenu(openDialog, () => { page = 1; return load(); });
    return;
  }
  if (!real) return;

  switch (action) {
    case 'new-savings-pool':
      if (await begin()) openPool();
      break;
    case 'edit-pool':
      openPool(findRecord('pool', id));
      break;
    case 'delete-pool':
      openDelete(findRecord('pool', id), 'pool');
      break;
    case 'new-pool-book':
      openAccount(null, undefined, true, 'custom', id);
      break;
    case 'pool-deposit':
      openPoolDeposit(id, Number(button.dataset.amount) || undefined);
      break;
    case 'view-goal-forecast':
      selectedForecastGoal = id;
      render();
      document.querySelector('#goal-forecast')?.scrollIntoView({ block: 'start' });
      document.querySelector('#forecast-goal')?.focus({ preventScroll: true });
      break;
    case 'start':
      if (await begin()) main.focus({ preventScroll: true });
      break;
    case 'start-month': {
      const period = today().slice(0,7);
      filters = defaultFilters(period);
      if (selectMonth(period)) {
        const remembered = rememberCalendar();
        notify(monthMessage(real.entries,period,remembered));
        main.querySelector('[data-action="start-month"]')?.focus({preventScroll:true});
      }
      break;
    }
    case 'book-month':
      if (isMonth(button.dataset.period) && button.dataset.period <= today().slice(0,7)) {
        filters = defaultFilters(button.dataset.period);
        selectMonth(button.dataset.period);
      }
      break;
    case 'book-transfer':
      if (sessionInfo?.signedIn) deviceMenu(openDialog);
      break;
    case 'new-entry':
      if (await begin()) openEntry();
      break;
    case 'new-account':
      if (await begin()) openAccount();
      break;
    case 'new-savings-wallet':
      if (await begin()) openAccount(null, undefined, true);
      break;
    case 'new-goal':
      if (await begin()) openAccount(null, undefined, true, button.dataset.type);
      break;
    case 'ask-plan':
      askPlan(button.dataset.question ?? '');
      break;
    case 'new-salary':
      if (await begin()) openEntry({ type: 'income', categoryId: 'salary', date: dateInPeriod(month) }, { salary: true, month });
      break;
    case 'post-fixed': {
      const item = context().fixedCosts.find(cost => cost.id === id);
      if (item && !item.posted) openFixedPayment(item);
      break;
    }
    case 'post-debt': {
      const debt = findRecord('debt', id);
      if (debt?.balance) openEntry({ type: 'expense', categoryId: 'debt', amount: Number(button.dataset.amount) || undefined, date: dateInPeriod(month), note: debt.name },
        { debt, month });
      break;
    }
    case 'new-transfer':
      if (await begin()) openTransfer({ walletId: id, amount: Number(button.dataset.amount) || undefined, withdraw: button.dataset.withdraw === 'true', month });
      break;
    case 'new-debt':
      if (await begin()) openDebt();
      break;
    case 'edit-recurring-budget':
      if (await begin()) openRecurringBudget(button.dataset.add === 'true');
      break;
    case 'use-fixed-history': {
      const form = button.form;
      const sourceMonth = form.elements.costHistoryMonth.value;
      if (!isMonth(sourceMonth) || sourceMonth >= activeDialog.month) break;
      const items = fixedCostHistoryItems(real.entries, sourceMonth);
      clearFormError(form);
      if (!items.length || !isMoney(fixedCostTotal(items))) {
        formError(form, items.length ? 'Tổng chi cố định của tháng này vượt giới hạn.' : 'Tháng này chưa có khoản chi cố định.');
        break;
      }
      const existing = recurringItems(recurringFor(activeDialog.month));
      form.querySelector('.fixed-cost-items').innerHTML = items.map(item =>
        fixedCostRow({ ...item, id: existing.find(cost => cost.name === item.name)?.id })).join('');
      updateFixedCostTotal(form);
      form.querySelector('.fixed-cost-row input').focus();
      break;
    }
    case 'add-fixed-cost': {
      const items = button.form.querySelector('.fixed-cost-items');
      if (items.children.length >= MAX_FIXED_COSTS) break;
      items.insertAdjacentHTML('beforeend', fixedCostRow());
      items.lastElementChild.querySelector('input[name="fixedName"]').focus();
      updateFixedCostTotal(button.form);
      break;
    }
    case 'remove-fixed-cost': {
      const form = button.form;
      button.closest('.fixed-cost-row').remove();
      clearFormError(form);
      updateFixedCostTotal(form);
      form.querySelector('[data-action="add-fixed-cost"]').focus();
      break;
    }
    case 'shift-month': {
      const offset = Number(button.dataset.offset);
      if (selectMonth(shiftMonth(month, offset))) {
        const replacement = main.querySelector('[data-offset="' + offset + '"]:not([disabled])') ??
          main.querySelector('[data-action="pick-month"]');
        replacement?.focus();
      }
      break;
    }
    case 'pick-month':
      openDialog(monthDialog(month, today()), {});
      break;
    case 'close-dialog':
      closeDialog();
      break;
    case 'filter-month':
    case 'filter-clear':
      filters = action === 'filter-month' ? defaultFilters(month) : {};
      page = 1;
      render();
      main.querySelector('[data-action="' + action + '"]')?.focus();
      break;
    case 'page': {
      page = Number(button.dataset.page);
      renderJournal();
      const buttons = [...main.querySelectorAll('[data-action="page"]:not([disabled])')];
      (buttons.find(next => next.textContent.trim() === button.textContent.trim()) ?? buttons[0])?.focus();
      break;
    }
    case 'wallet-entries':
      filters = { accountId: id };
      location.hash = 'transactions';
      break;
    case 'reuse-expense': {
      if (demo) break;
      const entry = findRecord('entry', id);
      if (entry?.type !== 'expense' || entry.fixedCostId || entry.debtId) break;
      const { accountId, categoryId, type, amount, note } = entry;
      openEntry({ accountId, categoryId, type, amount, note, date: today() });
      break;
    }
    case 'edit-entry':
    case 'edit-account':
    case 'edit-debt':
    case 'delete-entry':
    case 'delete-account':
    case 'delete-debt': {
      if (demo) break;
      const [operation, kind] = action.split('-');
      const record = findRecord(kind, id);
      if (!record) break;
      if (operation === 'delete') openDelete(record, kind);
      else recordTypes[kind].open(record);
      break;
    }
    case 'apply-debt-plan': {
      const { debtValues, debtTotals: totals, monthly } = context();
      if (debtValues?.essentials == null) break;
      const { payment } = debtPaymentPlan(debtValues, totals);
      const debt = monthly.debt + Math.max(payment, totals.minimum);
      if (debt <= 0 || debt > MAX_MONEY) break;
      const fields = formatPlanFields({ debt });
      planDrafts.set(month, { ...planDrafts.get(month), ...fields });
      location.hash = 'savings';
      notify('Đã điền khoản trả nợ vào Tiết kiệm.');
      break;
    }
    case 'fill-plan': {
      const form = document.querySelector('#plan-form');
      const { monthly } = context();
      clearFormError(form);
      if (!isMoney(monthly.debt)) {
        formError(form, moneyError);
        break;
      }
      form.elements.debt.value = formatNumber(monthly.debt);
      updatePlanPreview(form);
      break;
    }
  }
});

document.querySelector('[data-action="share-app"]').innerHTML = icon('share', 17) + '<span>Chia sẻ</span>';
document.querySelector('#community-button').innerHTML = icon('share', 17) + '<span>Bạn bè</span>';
document.querySelector('#profile-button').innerHTML = icon('lock', 17) + '<span>Sao lưu</span>';
window.addEventListener('pageshow', event => { if (event.persisted) void load(); else refreshCalendarCounter(); });
window.addEventListener('pagehide', event => {
  if (event.persisted) {
    clearPersonalState();
    main.innerHTML = '<div class="loading" role="status">Đang mở sổ của bạn…</div>';
  }
});
document.addEventListener('visibilitychange', async () => {
  if (document.hidden || saving || !sessionInfo?.signedIn) return;
  refreshCalendarCounter();
  try {
    const current = await request('session');
    if (!current.signedIn || current.userId !== sessionInfo.userId || current.suspended !== sessionInfo.suspended || current.isAdmin !== sessionInfo.isAdmin) void load();
  } catch { /* The next API request will still check the authenticated user. */ }
});
setInterval(refreshCalendarCounter, 30_000);
void load();

export function showPlan(plan,revision){
  wealthScreen.draft(plan,revision);
  if(route!=='ke-hoach')history.pushState(null,'','#ke-hoach');
  route='ke-hoach';page=1;render();window.scrollTo(0,0);
}

export {openDialog,closeDialog,notify};
export function hasDraft(){return saving || planDrafts.size>0 || wealthScreen.hasDraft() || !!document.querySelector('#advisor-form [name=question]')?.value.trim();}
export function canRefresh(){return !dialog.open && !hasDraft() && !document.activeElement?.matches('input,textarea,select,[contenteditable]');}
export async function refreshBookView(){page=1; await load();}
