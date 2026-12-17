import {
  cashUsageFor, categoriesById, CATEGORIES, DEBT_STRATEGIES, debtPaymentPlan, debtPaymentsByLoan, debtTotals, filterEntries, fixedCostTotal, formatMoney, formatNumber,
  GOAL_TYPES, isDate, isMonth, MAX_FIXED_COSTS, MAX_MONEY, monthBounds, PRIORITIES, savingsGoalSummary, savingsPlan, signedMoney, totalsFor, WALLET_TYPES,
} from './finance.mjs?r=250580d1b3d68ace0363';
import { dateInputField, parseDateInput } from './dates.mjs?r=250580d1b3d68ace0363';
import { creditOverview, creditWallets } from './credit-view.mjs?r=250580d1b3d68ace0363';
import { APPEARANCE_PALETTES, suggestBirthdayPalette } from './appearance.mjs?r=250580d1b3d68ace0363';

const paths = {
  overview: '<rect x="3" y="3" width="7" height="7" rx="1.2"/><rect x="14" y="3" width="7" height="7" rx="1.2"/><rect x="3" y="14" width="7" height="7" rx="1.2"/><rect x="14" y="14" width="7" height="7" rx="1.2"/>',
  arrows: '<path d="M4 7h15m-4-4 4 4-4 4m5 6H5m4-4-4 4 4 4"/>',
  wallet: '<path d="M20 8V5H6a3 3 0 0 0 0 6h15v8H6a3 3 0 0 1-3-3V8m18 6h-4m2 0v.01"/>',
  savings: '<path d="M11 5a2 2 0 1 1 4 0m-1 3 3-2 1 3c2 1 3 3 3 5l-2 1-1 4h-2l-1-2H9l-1 2H6l-1-4c-2-1-3-3-2-5m8-3c-4 0-7 2-7 5m13 0h.01"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  moon: '<path d="M20.8 14.8A9 9 0 0 1 9.2 3.2 9.1 9.1 0 1 0 20.8 14.8Z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  left: '<path d="m15 18-6-6 6-6"/>',
  right: '<path d="m9 6 6 6-6 6"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 5h.01m4 0h.01m4 0h.01"/>',
  up: '<path d="M7 17 17 7M8 7h9v9"/>',
  down: '<path d="M17 7 7 17m9 0H7V8"/>',
  trend: '<path d="m3 17 6-6 4 4 7-8m-6 0h6v6"/>',
  bank: '<path d="M3 9h18L12 4 3 9zm2 11h14M7 10v7m5-7v7m5-7v7M3 21h18"/>',
  phone: '<rect x="6" y="3" width="12" height="18" rx="2"/><path d="M11 17h2"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',
  home: '<path d="m3 11 9-8 9 8m-2-2v11H5V9m5 11v-6h4v6"/>',
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3zm3 5h6m-6 4h6"/>',
  card: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18m-14 5h3"/>',
  food: '<path d="M6 3v6m-3-6v4a3 3 0 0 0 6 0V3M6 10v11m12 0V3c-3 2-4 5-4 9h4"/>',
  transport: '<path d="m5 11 2-5h10l2 5m-16 5v-3c0-1 1-2 2-2h14c1 0 2 1 2 2v3zm2 0v2m14-2v2m-12-4h.01m10 0h.01"/>',
  bag: '<path d="M5 8h14l1 13H4L5 8zm4 0V6a3 3 0 0 1 6 0v2"/>',
  sparkles: '<path d="m12 3 2.3 6.7L21 12l-6.7 2.3L12 21l-2.3-6.7L3 12l6.7-2.3L12 3Zm7 0v4m-2-2h4"/>',
  heart: '<path d="M20.5 5.8a5 5 0 0 0-7.1 0L12 7.2l-1.4-1.4a5 5 0 1 0-7.1 7.1l8.5 8.3 8.5-8.3a5 5 0 0 0 0-7.1Z"/>',
  book: '<path d="M12 6v14m0-14C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1Z"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V4h8v3M3 13h18m-11 0v2h4v-2"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m9 10 6-3m-6 7 6 3"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>',
  edit: '<path d="m4 16 11-11a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4zm9-9 3 3"/>',
  trash: '<path d="M4 7h16m-10 4v6m4-6v6M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
  warning: '<path d="m10.5 4.5-8 14A1.5 1.5 0 0 0 3.8 21h16.4a1.5 1.5 0 0 0 1.3-2.5l-8-14a1.7 1.7 0 0 0-3 0ZM12 10v4m0 3h.01"/>',
  filter: '<path d="M4 6h16M7 12h10m-7 6h4"/>',
  dot: '<circle cx="12" cy="12" r="4" fill="currentColor" stroke="none"/>',
};

export const navItems = [
  ['overview', 'Tổng quan', 'overview'],
  ['transactions', 'Giao dịch', 'arrows'],
  ['wallets', 'Nguồn tiền', 'wallet'],
  ['debts', 'Trả nợ', 'card'],
  ['savings', 'Tiết kiệm', 'savings'],
  ['ke-hoach', 'Kế hoạch', 'trend'],
  ['advisor', 'Hỏi đáp', 'sparkles'],
];
export const adminNavItem = ['admin', 'Quản trị', 'lock'];

export function icon(name, size = 20) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
}

export function safe(value) {
  return String(value ?? '').replace(/[&<>"']/gu, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[char]));
}

const walletType = kind => WALLET_TYPES.find(option => option.id === kind);
const badge = item => `<span class="symbol ${item.color}">${icon(item.icon, 19)}</span>`;
const option = (id, name, selected) => `<option value="${safe(id)}"${id === selected ? ' selected' : ''}>${safe(name)}</option>`;
const dateLabel = date => date.split('-').reverse().join('/');
const monthLabel = month => 'Tháng ' + month.slice(-2) + '/' + month.slice(0, 4);
const day = value => String(value).padStart(2, '0');
const ratio = (value, total) => total ? value / total * 100 : 0;
const percent = value => new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 }).format(value) + '%';
const priorityLabel = value => PRIORITIES.find(priority => priority.id === (value ?? 2))?.name ?? 'Medium';

function priorityBadge(value) {
  return `<span class="priority-badge priority-${value ?? 2}">${priorityLabel(value)}</span>`;
}

function priorityControl(record, kind, demo) {
  if (demo) return priorityBadge(record.priority);
  const value = record.priority ?? 2;
  return `<label class="priority-inline"><span>Priority</span>
    <select class="priority-select priority-${value}" data-priority-kind="${kind}" data-id="${record.id}" aria-label="Priority cho ${safe(record.name)}">
      ${PRIORITIES.map(priority => option(String(priority.id), priority.name, String(value))).join('')}
    </select>
  </label>`;
}

function priorityField(value = 2) {
  return `<label>Mức ưu tiên (Priority)<select name="priority">${PRIORITIES.map(priority => option(String(priority.id), priority.name, String(value))).join('')}</select>
    <small>Bạn tự chọn cho từng khoản. Phần phân bổ thêm đi theo Critical → High → Medium → Low.</small></label>`;
}

function monthPicker(month, today) {
  return `<div class="month-control" aria-label="Tháng đang xem">
    <button class="icon-button" type="button" data-action="shift-month" data-offset="-1" aria-label="Tháng trước" ${month === '2000-01' ? 'disabled' : ''}>${icon('left', 17)}</button>
    <button class="month-label" type="button" data-action="pick-month" aria-label="Chọn tháng, đang xem ${monthLabel(month)}">${icon('calendar', 17)} ${monthLabel(month)}</button>
    <button class="icon-button" type="button" data-action="shift-month" data-offset="1" aria-label="Tháng sau" ${month >= today.slice(0, 7) ? 'disabled' : ''}>${icon('right', 17)}</button>
  </div>`;
}

function primary(action, label, name = 'plus') {
  return `<button type="button" class="button button-primary" data-action="${action}">${icon(name, 18)}<span>${label}</span></button>`;
}

function heading({ eyebrow, title, subtitle, actions }) {
  return `<section class="page-heading">
    <div><p class="eyebrow">${eyebrow}</p><h1>${title}</h1><p class="page-description">${subtitle}</p></div>
    <div class="heading-actions">${actions}</div>
  </section>`;
}

function demoBanner(demo) {
  return demo ? `<aside class="demo-banner">
    <span class="demo-icon">${icon('sparkles', 18)}</span>
    <div><strong>Dữ liệu mẫu</strong><span> · Xem thử cách app theo dõi thu chi.</span></div>
    <button type="button" class="button button-link" data-action="start">Bắt đầu sổ của tôi ${icon('arrow', 16)}</button>
  </aside>` : '';
}

function empty(iconName, title, detail, action = '') {
  return `<div class="empty-state"><span class="empty-icon">${icon(iconName, 23)}</span><strong>${title}</strong><p>${detail}</p>${action}</div>`;
}

function wealthBanner(saving=false,goals) {
  const target=goals?.target??20000000000,capital=goals?.capital??0;
  const progress=target>0?Math.min(100,capital*100/target):0;
  const title=target===20000000000?'Kế hoạch 20 tỷ':'Kế hoạch '+formatMoney(target);
  return `<aside class="wealth-banner${saving?' wealth-banner-saving':''}" aria-label="Mục tiêu dài hạn">
    <div class="wealth-banner-copy"><span class="wealth-tag">${icon('trend',16)} TÍCH LŨY DÀI HẠN</span>
      <h2>${title}</h2>
      <p>${goals?'Vốn dài hạn '+formatMoney(capital)+' · Còn thiếu '+formatMoney(Math.max(0,target-capital)):'Nhập vốn hiện có và lương tháng để tính mức góp cho mục tiêu.'}</p>
      ${goals?'<progress value="'+progress+'" max="100" aria-label="Tiến độ mục tiêu"></progress>':''}
      <a class="wealth-theme-link" href="#ke-hoach">Xem kế hoạch và đầu tư theo lương</a></div>
    <div class="wealth-banner-art" aria-hidden="true"><img src="./art/three-blessings.png" alt="" width="120" height="166"><img class="wealth-peach" src="./art/manifest-peach.png" alt="" width="88" height="158"></div></aside>`;
}

function balanceHero(accounts, link = true) {
  const spending = accounts.filter(account => account.kind !== 'savings' && account.kind !== 'credit');
  const savings = accounts.filter(account => account.kind === 'savings');
  const balance = spending.reduce((sum, wallet) => sum + wallet.balance, 0);
  const reserved = savings.reduce((sum, wallet) => sum + wallet.balance, 0);
  return `<article class="balance-hero">
    <div class="hero-art" aria-hidden="true"><svg viewBox="0 0 230 160" fill="none">
      <ellipse cx="164" cy="89" rx="68" ry="43" transform="rotate(-37 164 89)"/>
      <ellipse cx="164" cy="89" rx="84" ry="56" transform="rotate(-37 164 89)"/>
      <ellipse cx="164" cy="89" rx="99" ry="69" transform="rotate(-37 164 89)"/>
      <ellipse cx="164" cy="89" rx="114" ry="82" transform="rotate(-37 164 89)"/>
      <circle cx="149" cy="54" r="3.5"/><circle cx="211" cy="105" r="3"/>
    </svg></div>
    <div class="hero-label">${icon('wallet', 19)} <span>Số dư có thể chi</span></div>
    <strong class="hero-value">${formatMoney(balance)}</strong>
    <div class="hero-foot"><span>${savings.length ? 'Để dành ' + formatMoney(reserved) : 'Tổng từ ' + spending.length + ' nguồn chi'}</span>${link ? `<a href="#wallets">Xem nguồn tiền ${icon('arrow', 15)}</a>` : ''}</div>
  </article>`;
}

function metric(label, value, type, detail = 'Trong tháng đang xem') {
  const isIncome = type === 'income';
  return `<article class="metric panel">
    <span class="symbol ${isIncome ? 'sage' : 'sand'}">${icon(isIncome ? 'down' : 'up', 20)}</span>
    <div><p class="metric-label">${label}</p><strong class="metric-value">${formatMoney(value)}</strong></div>
    <div class="metric-detail">${detail}</div>
  </article>`;
}

function panelHeading(title, detail, right = '') {
  return `<header class="panel-head"><div><h2>${title}</h2><p>${detail}</p></div>${right}</header>`;
}

function compactAmount(value) {
  if (value >= 1_000_000_000) return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 }).format(value / 1_000_000_000) + ' tỷ';
  if (value >= 1_000_000) return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 }).format(value / 1_000_000) + ' tr';
  if (value >= 1000) return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 }).format(value / 1000) + 'k';
  return formatNumber(value);
}

function barChart(monthly) {
  if (!monthly.rows.length) return empty('trend', 'Chưa có dòng tiền trong tháng', 'Thu nhập và chi tiêu sẽ xuất hiện sau khi ghi giao dịch.');
  const peak = Math.max(...monthly.weeks.flatMap(week => [week.income, week.expense]));
  const stepMagnitude = 10 ** Math.floor(Math.log10(Math.max(1, peak / 3)));
  const step = [1, 2, 2.5, 5, 10].map(factor => Math.ceil(factor * stepMagnitude)).find(value => value * 3 >= peak);
  const max = step * 3;
  const baseline = 148;
  const plotHeight = 132;
  const left = 61;
  const width = 498;
  const interval = width / monthly.weeks.length;
  const grid = [3, 2, 1, 0].map(mark => {
    const y = baseline - plotHeight * mark / 3;
    return `<line class="chart-grid" x1="${left}" x2="559" y1="${y}" y2="${y}"/><text x="${left - 10}" y="${y + 4}" text-anchor="end">${compactAmount(mark * step)}</text>`;
  }).join('');
  const bars = monthly.weeks.map((week, index) => {
    const center = left + interval * (index + 0.5);
    const makeBar = (type, x) => {
      const value = week[type];
      if (!value) return '';
      const height = Math.max(1, value / max * plotHeight);
      return `<rect class="bar-${type}" x="${x}" y="${baseline - height}" width="23" height="${height}" rx="${Math.min(4, height / 2)}"><title>${type === 'income' ? 'Tiền vào' : 'Chi & gửi tiết kiệm'} ${day(week.first)}–${day(week.last)} · ${formatMoney(value)}</title></rect>`;
    };
    return makeBar('income', center - 25) + makeBar('expense', center + 2) +
      `<text x="${center}" y="176" text-anchor="middle">${day(week.first)}–${day(week.last)}</text>`;
  }).join('');
  const summary = monthly.weeks.map(week => `Ngày ${week.first} đến ${week.last}, tiền vào ${formatMoney(week.income)}, chi và gửi tiết kiệm ${formatMoney(week.expense)}`).join('. ');
  return `<svg class="cashflow-chart" viewBox="0 0 568 185" role="img" aria-label="${safe(summary)}">${grid}${bars}</svg>`;
}

function cashflow(monthly, accounts) {
  const usage = cashUsageFor(monthly.rows, accounts);
  const chart = { ...monthly, weeks: monthly.weeks.map(week => {
    const rows = monthly.rows.filter(entry => { const day = Number(entry.date.slice(-2)); return day >= week.first && day <= week.last; });
    const totals = cashUsageFor(rows, accounts);
    return { ...week, income: totals.totalIn, expense: totals.totalOut };
  }) };
  return `<article class="panel chart-panel">
    ${panelHeading(usage.creditCharged || usage.creditRepaid ? 'Thu nhập & chi theo tuần' : 'Dòng tiền theo tuần', usage.creditCharged || usage.creditRepaid ? 'Chi gồm khoản quẹt thẻ; thanh toán thẻ được theo dõi riêng.' : 'Tiền vào gồm thu nhập và rút tiết kiệm.', '<div class="chart-legend"><span><i class="legend-dot income-dot"></i>Tiền vào</span><span><i class="legend-dot expense-dot"></i>Chi & gửi tiết kiệm</span></div>')}
    ${barChart(chart)}
    <footer class="chart-footer"><span>${usage.creditCharged || usage.creditRepaid ? 'Chênh lệch tiền thực, gồm thanh toán thẻ' : 'Tiền vào − chi & gửi tiết kiệm'}</span><strong class="${usage.netCash < 0 ? 'negative' : 'positive'}">${signedMoney(usage.netCash)}</strong></footer>
  </article>`;
}

function spending(monthly, accounts) {
  const usage = cashUsageFor(monthly.rows, accounts);
  const fixedRatio = ratio(monthly.fixed, usage.totalOut);
  const variableRatio = ratio(monthly.variable, usage.totalOut);
  const savingsRatio = ratio(usage.deposits, usage.totalOut);
  return `<article class="panel spending-panel">
    ${panelHeading('Cơ cấu chi & tiết kiệm', 'Chi ghi theo ngày mua, gồm cả thẻ tín dụng')}
    <div class="spending-graphic">
      <svg viewBox="0 0 132 132" width="130" height="130" role="img" aria-label="Cố định ${percent(fixedRatio)}, biến đổi ${percent(variableRatio)}, gửi tiết kiệm ${percent(savingsRatio)}">
        <circle cx="66" cy="66" r="52" fill="none" class="donut-base" stroke-width="12"/>
        ${usage.totalOut ? `<circle cx="66" cy="66" r="52" fill="none" class="donut-variable" stroke-width="12"/>` : ''}
        ${monthly.fixed ? `<circle cx="66" cy="66" r="52" fill="none" class="donut-fixed" stroke-width="12" pathLength="100" stroke-dasharray="${fixedRatio} ${100 - fixedRatio}" transform="rotate(-90 66 66)"/>` : ''}
        ${usage.deposits ? `<circle cx="66" cy="66" r="52" fill="none" class="donut-savings" stroke-width="12" pathLength="100" stroke-dasharray="${savingsRatio} ${100 - savingsRatio}" stroke-dashoffset="${-fixedRatio}" transform="rotate(-90 66 66)"/>` : ''}
        <text x="66" y="59" text-anchor="middle" class="donut-label">CHI & GỬI</text>
        <text x="66" y="81" text-anchor="middle" class="donut-value">${compactAmount(usage.totalOut)} ₫</text>
      </svg>
    </div>
    <div class="spending-legend">
      <div><span><i class="legend-dot fixed-dot"></i>Cố định <small>${percent(fixedRatio)}</small></span><strong>${formatMoney(monthly.fixed)}</strong></div>
      <div><span><i class="legend-dot expense-dot"></i>Biến đổi <small>${percent(variableRatio)}</small></span><strong>${formatMoney(monthly.variable)}</strong></div>
      <div><span><i class="legend-dot savings-dot"></i>Gửi tiết kiệm <small>${percent(savingsRatio)}</small></span><strong>${formatMoney(usage.deposits)}</strong></div>
    </div>
  </article>`;
}

function entriesTable(rows, accounts, { actions = false, compact = false } = {}) {
  const byId = new Map(accounts.map(account => [account.id, account.name]));
  return `<div class="table-frame"><table class="entries-table ${compact ? 'compact-table' : ''}">
    <thead><tr><th scope="col">Giao dịch</th><th scope="col">Ngày</th><th scope="col">Nguồn tiền</th><th scope="col" class="amount-head">Số tiền</th>${actions ? '<th scope="col" class="row-actions-head"><span class="sr-only">Thao tác</span></th>' : ''}</tr></thead>
    <tbody>${rows.map(entry => {
      const category = categoriesById.get(entry.categoryId);
      const transfer = entry.type === 'transfer';
      const savingIn = accounts.find(account => account.id === entry.toAccountId)?.kind === 'savings';
      const title = entry.note || (transfer ? savingIn ? 'Gửi vào ví tiết kiệm' : 'Rút từ ví tiết kiệm' : category.name);
      const description = entry.creditKind === 'payment' ? 'Thanh toán thẻ · Không tính chi tiêu lần hai' : entry.creditKind === 'charge' ? category.name + ' · Chi bằng thẻ' : compact || entry.type !== 'expense' ? category.name : category.name + (category.group === 'fixed' ? ' · Cố định' : ' · Biến đổi');
      const editable = !transfer && !entry.fixedCostId && !entry.debtId;
      return `<tr>
        <td class="tx-title"><div class="tx-label">${badge(category)}<span><strong>${safe(title)}</strong><small>${description}</small></span></div></td>
        <td class="tx-date"><time datetime="${entry.date}">${dateLabel(entry.date)}</time></td>
        <td class="tx-wallet">${safe(byId.get(entry.accountId))}${transfer ? ' → ' + safe(byId.get(entry.toAccountId)) : entry.creditKind === 'payment' ? ' → ' + safe(byId.get(entry.creditCardId)) : ''}</td>
        <td class="tx-amount ${entry.type === 'income' ? 'positive' : ''}">${transfer ? formatMoney(entry.amount) : signedMoney(entry.type === 'income' ? entry.amount : -entry.amount)}</td>
        ${actions ? `<td class="row-actions">
          ${editable && entry.type === 'expense' ? `<button type="button" class="icon-button" data-action="reuse-expense" data-id="${entry.id}" aria-label="Dùng lại khoản chi ${safe(title)}" title="Dùng lại">${icon('copy', 17)}</button>` : ''}
          ${editable ? `<button type="button" class="icon-button" data-action="edit-entry" data-id="${entry.id}" aria-label="Sửa giao dịch ${safe(title)}" title="Sửa">${icon('edit', 17)}</button>` : ''}
          <button type="button" class="icon-button delete-button" data-action="delete-entry" data-id="${entry.id}" aria-label="Xóa giao dịch ${safe(title)}" title="Xóa">${icon('trash', 17)}</button>
        </td>` : ''}
      </tr>`;
    }).join('')}</tbody>
  </table></div>`;
}

function walletList(accounts) {
  if (!accounts.length) return empty('wallet', 'Chưa có nguồn tiền', 'Thêm ví tiền mặt hoặc tài khoản ngân hàng để bắt đầu.', primary('new-account', 'Thêm nguồn tiền'));
  return `<ul class="wallet-list">${accounts.slice(0, 5).map(account => `<li>
    ${badge(walletType(account.kind))}<div><strong>${safe(account.name)}</strong><small>${walletType(account.kind).name}</small></div>
    <strong class="wallet-list-value ${account.balance < 0 ? 'negative' : ''}">${formatMoney(account.balance)}</strong>
  </li>`).join('')}</ul>`;
}

export function monthSpendingCounter(spending) {
  return `<section id="month-spending-counter" class="panel month-spending-counter" aria-labelledby="month-spending-title"><div class="month-counter-main"><p class="eyebrow">BỘ ĐẾM THÁNG HIỆN TẠI · ${monthLabel(spending.month)}</p><h2 id="month-spending-title">Tổng chi đến hiện tại</h2><p class="month-counter-period">Từ <time datetime="${spending.from}">${dateLabel(spending.from)}</time> đến <time datetime="${spending.to}">${dateLabel(spending.to)}</time></p><strong class="month-counter-amount" aria-live="polite">${formatMoney(spending.totalOut)}</strong><p class="budget-hint">Chi tiêu + gửi tiết kiệm trong tháng này, tính theo ngày giao dịch.</p><button class="button button-secondary" type="button" data-action="current-month-spending">Xem chi tiết tháng này ${icon('arrow', 16)}</button></div>
    <div class="month-counter-detail"><dl><div><dt>Chi thực tế <small>Gồm chi bằng thẻ tín dụng</small></dt><dd>${formatMoney(spending.expense)}</dd></div><div><dt>Gửi tiết kiệm</dt><dd>${formatMoney(spending.deposits)}</dd></div></dl><p class="month-counter-reset">${icon('calendar', 18)}<span>Tự đếm tháng mới từ <strong>${dateLabel(spending.nextReset)}</strong>. Lịch sử các tháng trước vẫn được giữ.</span></p><small>Chi bằng thẻ được tính lúc mua; thanh toán thẻ không cộng lại lần hai. Bộ đếm chạy theo ngày tại Việt Nam.</small></div>
    ${flexibleSpendingCounter(spending)}</section>`;
}

function flexibleSpendingCounter(spending) {
  const summary = spending.flexible;
  return `<section id="flexible-spending" class="flexible-spending" aria-labelledby="flexible-spending-title"><div class="flexible-counter-main"><p class="eyebrow">ĂN UỐNG · ĐI LẠI · MUA SẮM · GIẢI TRÍ…</p><h3 id="flexible-spending-title">Chi lặt vặt trong tháng</h3><p class="month-counter-period">Từ ${dateLabel(spending.from)} đến ${dateLabel(spending.to)}</p><strong class="flexible-counter-amount" aria-live="polite">${formatMoney(summary.total)}</strong><p class="flexible-sources">${formatNumber(summary.count)} khoản · Từ ví ${formatMoney(summary.cash)} · Bằng thẻ ${formatMoney(summary.credit)}</p><button type="button" class="button button-secondary" data-action="flexible-spending-detail">Xem các khoản lặt vặt ${icon('arrow', 16)}</button></div><div class="flexible-counter-detail"><p>Chỉ tính các khoản chi linh hoạt. Loại trừ chi cố định, trả nợ và gửi tiết kiệm.</p>
    ${summary.categories.length ? '<p class="flexible-category-label">Chi theo từng danh mục</p><ul class="flexible-categories">' + summary.categories.map(category => `<li><button type="button" data-action="flexible-spending-detail" data-category="${safe(category.id)}"><span>${safe(category.name)}</span><strong>${formatMoney(category.total)}</strong>${icon('arrow', 14)}</button></li>`).join('') + '</ul>' : '<p class="flexible-empty">Chưa có khoản chi lặt vặt nào được ghi trong tháng này.</p>'}
    <small>Khoản mua lặt vặt bằng thẻ tín dụng vẫn được tính. Số này đã nằm trong Chi thực tế ở trên; sang tháng mới tự đếm lại, không xóa lịch sử.</small></div></section>`;
}

export function overview({ goals, demo, month, today, monthly, accounts, creditCards = [], currentSpending }) {
  const usage = cashUsageFor(monthly.rows, accounts);
  const outflowDetail = `<dl class="metric-breakdown"><div><dt>Chi thực tế</dt><dd>${formatMoney(usage.expense)}</dd></div><div><dt>Gửi tiết kiệm</dt><dd>${formatMoney(usage.deposits)}</dd></div>
    ${usage.withdrawals ? '<div><dt>Rút tiết kiệm về</dt><dd>' + formatMoney(usage.withdrawals) + '</dd></div>' : ''}</dl>
    ${usage.withdrawals ? '<p class="metric-net">Chi & gửi − tiền rút: ' + formatMoney(usage.netOut) + '</p>' : ''}`;
  return heading({
    eyebrow: 'DÒNG TIỀN CÁ NHÂN',
    title: 'Tổng quan',
    subtitle: 'Theo dõi tiền vào, tiền ra và số dư của bạn.',
    actions: monthPicker(month, today) + primary('new-entry', 'Thêm giao dịch'),
  }) + demoBanner(demo) + wealthBanner(false,goals) + `<section class="metrics-grid" aria-label="Tổng hợp số dư và thu chi">
    ${balanceHero(accounts)}
    ${metric('Thu nhập', monthly.income, 'income')}
    ${metric('Chi & gửi tiết kiệm', usage.totalOut, 'expense', outflowDetail)}
  </section>
  ${!demo && currentSpending ? monthSpendingCounter(currentSpending) : ''}
  ${creditOverview(creditCards)}
  <section class="dashboard-grid" aria-label="Biểu đồ trong tháng">${cashflow(monthly, accounts)}${spending(monthly, accounts)}</section>
  <section class="dashboard-grid" aria-label="Giao dịch và nguồn tiền">
    <article class="panel recent-panel">
      ${panelHeading('Giao dịch gần đây', 'Trong tháng đang xem', `<a class="section-link" href="#transactions">Xem tất cả ${icon('arrow', 15)}</a>`)}
      ${monthly.rows.length
        ? entriesTable(monthly.rows.slice(0, 5), accounts, { compact: true })
        : empty('receipt', 'Chưa có giao dịch', 'Ghi lại khoản thu hoặc chi đầu tiên.', primary('new-entry', 'Thêm giao dịch'))}
    </article>
    <article class="panel wallets-panel">
      ${panelHeading('Nguồn tiền', 'Số dư hiện tại', `<a class="section-link" href="#wallets">Quản lý ${icon('arrow', 15)}</a>`)}
      ${walletList(accounts)}
    </article>
  </section>`;
}

const PAGE_SIZE = 12;

export function journalResults({ entries, accounts, demo, filters, page }) {
  const { from, to } = filters;
  if ((from && !isDate(from)) || (to && !isDate(to))) return empty('calendar', 'Ngày lọc chưa hợp lệ', 'Hãy chọn ngày hợp lệ từ năm 2000.');
  if (from && to && from > to) return empty('calendar', 'Khoảng ngày chưa hợp lệ', 'Ngày bắt đầu cần trước hoặc bằng ngày kết thúc.');

  const rows = filterEntries(entries, filters);
  const totals = cashUsageFor(rows, accounts);
  const lastPage = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const index = Math.min(page, lastPage);
  const visible = rows.slice((index - 1) * PAGE_SIZE, index * PAGE_SIZE);
  return `<div class="results-meta">
    <span><strong>${formatNumber(rows.length)}</strong> giao dịch</span>
    <div><span>Thu nhập <strong class="positive">${formatMoney(totals.income)}</strong></span><span>Chi thực <strong>${formatMoney(totals.expense)}</strong></span>
      <span>Gửi tiết kiệm <strong>${formatMoney(totals.deposits)}</strong></span>${totals.withdrawals ? '<span>Rút tiết kiệm <strong>' + formatMoney(totals.withdrawals) + '</strong></span>' : ''}
      <span class="results-total">Tổng chi & gửi <strong>${formatMoney(totals.totalOut)}</strong></span></div>
  </div>
  ${visible.length
    ? entriesTable(visible, accounts, { actions: !demo })
    : empty('receipt', 'Chưa có giao dịch phù hợp', 'Bạn có thể đổi bộ lọc hoặc ghi thêm giao dịch.')}
  ${lastPage > 1 ? `<div class="pagination">
    <button type="button" class="button button-secondary" data-action="page" data-page="${index - 1}" ${index === 1 ? 'disabled' : ''}>${icon('left', 16)} Trước</button>
    <span>Trang ${index}/${lastPage}</span>
    <button type="button" class="button button-secondary" data-action="page" data-page="${index + 1}" ${index === lastPage ? 'disabled' : ''}>Sau ${icon('right', 16)}</button>
  </div>` : ''}`;
}

export function transactions(context) {
  const { demo, month, today, accounts, filters } = context;
  return heading({
    eyebrow: 'NHẬT KÝ THU CHI',
    title: 'Giao dịch',
    subtitle: 'Xem lại từng khoản thu chi và tìm giao dịch theo bộ lọc.',
    actions: monthPicker(month, today) + primary('new-entry', 'Thêm giao dịch'),
  }) + demoBanner(demo) + `<section class="panel journal-panel">
    <div class="filters-head"><h2>${icon('filter', 19)} Bộ lọc giao dịch</h2>
      <div><button type="button" class="button button-link" data-action="filter-month">Theo tháng đang xem</button>
      <button type="button" class="button button-link" data-action="filter-clear">Xóa bộ lọc</button></div>
    </div>
    <div class="filters" id="filters">
      <label>Từ ngày${dateInputField('from', filters.from, { min: '2000-01-01', label: 'ngày bắt đầu lọc' })}</label>
      <label>Đến ngày${dateInputField('to', filters.to, { min: '2000-01-01', label: 'ngày kết thúc lọc' })}</label>
      <label>Nguồn tiền<select name="accountId">${option('', 'Tất cả', filters.accountId)}${accounts.map(account => option(account.id, account.name, filters.accountId)).join('')}</select></label>
      <label>Danh mục<select name="categoryId">${option('', 'Tất cả', filters.categoryId)}${categoryOptions(filters.categoryId)}</select></label>
      <label>Loại<select name="type">${option('', 'Tất cả', filters.type)}${option('expense', 'Chi tiêu', filters.type)}${option('flexible', 'Chi lặt vặt', filters.type)}${option('income', 'Thu nhập', filters.type)}${option('transfer', 'Chuyển ví', filters.type)}</select></label>
    </div>
    <div id="journal-results" aria-live="polite">${journalResults(context)}</div>
  </section>`;
}

export function wallets({ demo, accounts, entries, creditCards = [], creditAdjustments = [] }) {
  accounts = accounts.filter(a => a.kind !== 'credit');
  const counts = new Map();
  for (const entry of entries) {
    counts.set(entry.accountId, (counts.get(entry.accountId) ?? 0) + 1);
    if (entry.toAccountId) counts.set(entry.toAccountId, (counts.get(entry.toAccountId) ?? 0) + 1);
  }
  return heading({
    eyebrow: 'SỐ DƯ THỰC TẾ',
    title: 'Nguồn tiền',
    subtitle: 'Quản lý các nguồn chi và ví tiết kiệm.',
    actions: primary('new-account', 'Thêm nguồn tiền'),
  }) + demoBanner(demo) + `<div class="wallets-overview">${balanceHero(accounts, false)}
    <div class="panel balance-explainer"><span class="symbol sage">${icon('info', 21)}</span><div><h2>Tổng tiền ở tất cả ví</h2><strong>${formatMoney(accounts.reduce((sum, account) => sum + account.balance, 0))}</strong><p>Bao gồm các nguồn chi và ví tiết kiệm.</p></div></div>
  </div>
  ${accounts.length ? `<div class="wallet-grid">${accounts.map(account => {
    const type = walletType(account.kind);
    const count = counts.get(account.id) ?? 0;
    return `<article class="panel wallet-card">
      <header>${badge(type)}<div class="wallet-title"><h2>${safe(account.name)}</h2><p>${type.name}</p></div>
        ${demo ? '' : `<div class="wallet-actions">
          <button class="icon-button" type="button" data-action="edit-account" data-id="${account.id}" aria-label="Sửa nguồn ${safe(account.name)}" title="Sửa">${icon('edit', 17)}</button>
          <button class="icon-button delete-button" type="button" data-action="delete-account" data-id="${account.id}" aria-label="Xóa nguồn ${safe(account.name)}" title="Xóa">${icon('trash', 17)}</button>
        </div>`}
      </header>
      <div class="wallet-balance"><span>Số dư hiện tại</span><strong class="${account.balance < 0 ? 'negative' : ''}">${formatMoney(account.balance)}</strong></div>
      ${account.kind === 'savings' ? `<div class="wallet-start"><span>Mục đích</span><strong>${safe(account.purpose)}</strong></div>` :
        `<div class="wallet-start"><span>Số dư ban đầu</span><strong>${formatMoney(account.startingBalance)}</strong></div>`}
      <footer><span>${formatNumber(count)} giao dịch</span><button type="button" class="button button-link" data-action="wallet-entries" data-id="${account.id}">Xem giao dịch ${icon('arrow', 15)}</button></footer>
    </article>`;
  }).join('')}</div>` : `<div class="panel">${empty('wallet', 'Tạo nguồn tiền đầu tiên', 'Nhập số dư đang có để bắt đầu theo dõi.', primary('new-account', 'Thêm nguồn tiền'))}</div>`}${creditWallets(creditCards, demo, creditAdjustments)}`;
}

export function savingsResult(values, { savedSavings = 0, demo = false, hasSalary = !!values, preferredGoal } = {}) {
  if (!values) return hasSalary
    ? empty('savings', 'Kiểm tra số tiền dự trù', 'Kết quả sẽ cập nhật khi số tiền hợp lệ.')
    : empty('savings', 'Chưa ghi lương tháng này', 'Ghi giao dịch danh mục Lương để xem đề xuất tiết kiệm.');
  const plan = savingsPlan(values);
  const remaining = Math.max(0, plan.savings - savedSavings);
  const { income, essentials = 0 } = values;
  const livingShortfall = Math.max(0, essentials - plan.flexible);
  const committedWidth = ratio(Math.min(income, plan.obligations), income);
  const savedWidth = ratio(plan.savings, income);
  const flexWidth = ratio(plan.flexible, income);
  const pressureMessage = plan.deficit
    ? `Chi cố định và trả nợ cao hơn thu nhập ${formatMoney(plan.deficit)}. Mức tiết kiệm và hạn mức linh hoạt đều là 0 ₫.`
    : plan.available === 0
      ? 'Thu nhập vừa đủ trả chi phí cố định và nợ. Mức tiết kiệm và hạn mức linh hoạt đều là 0 ₫.'
      : 'Chi cố định và trả nợ vượt 70% thu nhập. App giảm mức tiết kiệm để dành thêm tiền cho các chi phí sinh hoạt còn lại.';
  return `<div class="plan-highlight">
    <span>${icon('savings', 19)} ${plan.highPressure ? 'Mức tiết kiệm dự phòng' : 'Tiết kiệm đề xuất'}</span>
    <strong>${formatMoney(plan.savings)}</strong><small>Mỗi tháng</small>
  </div>
  <div class="plan-breakdown">
    <div><span>Đã gửi ròng trong tháng</span><strong>${formatMoney(savedSavings)}</strong></div>
    <div><span>Còn lại so với đề xuất</span><strong>${formatMoney(remaining)}</strong></div>
  </div>
  ${!demo && remaining > 0 ? `<div class="debt-apply"><button type="button" class="button button-primary" data-action="new-transfer" data-id="${safe(preferredGoal?.id)}" data-amount="${Math.min(preferredGoal?.payment ?? remaining, MAX_MONEY)}">${icon('savings', 17)} Ghi tiết kiệm</button></div>` : ''}
  ${plan.highPressure ? `<div class="pressure-alert">${icon('warning', 20)}<div><strong>Áp lực tài chính cao</strong><p>${pressureMessage}</p></div></div>` : ''}
  <div class="plan-breakdown">
    <div><span>Chi cố định + trả nợ</span><strong>${formatMoney(plan.obligations)}${plan.pressurePercent === null ? '' : ` <small>(${percent(plan.pressurePercent)})</small>`}</strong></div>
    <div><span>Thu nhập khả dụng</span><strong class="${plan.available < 0 ? 'negative' : ''}">${formatMoney(plan.available)}</strong></div>
    <div><span>Hạn mức chi linh hoạt</span><strong class="positive">${formatMoney(plan.flexible)}</strong></div>
    ${essentials > 0 ? `<div><span>Tiền sinh hoạt cần chừa</span><strong class="${livingShortfall ? 'negative' : ''}">${formatMoney(essentials)}${livingShortfall ? ` <small>(thiếu ${formatMoney(livingShortfall)})</small>` : ''}</strong></div>` : ''}
  </div>
  ${income ? `<div class="allocation">
    <svg viewBox="0 0 100 10" preserveAspectRatio="none" role="img" aria-label="Phân bổ thu nhập. Chi cố định và nợ ${formatMoney(Math.min(income, plan.obligations))}, tiết kiệm ${formatMoney(plan.savings)}, chi linh hoạt ${formatMoney(plan.flexible)}">
      <rect class="allocation-fixed" x="0" y="0" width="${committedWidth}" height="10"/>
      <rect class="allocation-saved" x="${committedWidth}" y="0" width="${savedWidth}" height="10"/>
      <rect class="allocation-flex" x="${committedWidth + savedWidth}" y="0" width="${flexWidth}" height="10"/>
    </svg>
    <div class="chart-legend"><span><i class="legend-dot fixed-dot"></i>Cố định và nợ</span><span><i class="legend-dot income-dot"></i>Tiết kiệm</span><span><i class="legend-dot expense-dot"></i>Linh hoạt</span></div>
  </div>` : ''}`;
}

function recurringSummary(recurring, items, month, today, demo) {
  const current = month === today.slice(0, 7);
  const description = items.length
    ? `${items.length} khoản ngoài nợ · Tổng <strong>${formatMoney(fixedCostTotal(items))}</strong> / tháng`
    : 'Thêm tiền nhà, điện nước, internet và các khoản ngoài nợ để dùng lại hằng tháng.';
  const itemRows = items.map(item => `<li>
    <div><strong>${safe(item.name)}</strong><small>Dự trù ${formatMoney(item.amount)} / tháng</small></div>
    ${item.posted ? `<span class="fixed-paid">${icon('check', 15)} Đã chi ${formatMoney(item.posted.amount)}</span>` :
      demo ? '' : `<button type="button" class="button button-secondary" data-action="post-fixed" data-id="${safe(item.id)}">Ghi đã chi</button>`}
  </li>`);
  const previewCount = 4;
  return `<section class="panel recurring-summary">
    <div class="recurring-head">
      <div class="recurring-title">
        ${badge({ icon: 'calendar', color: 'sage' })}
        <div><h2>Chi phí cố định hằng tháng</h2><p>${description}</p></div>
      </div>
      <div class="recurring-actions">
        <button class="button button-primary" type="button" data-action="edit-recurring-budget" data-add="true"${current && items.length >= MAX_FIXED_COSTS ? ' disabled' : ''}>${icon('plus', 16)} Thêm khoản cố định</button>
        ${recurring ? `<button class="button button-secondary" type="button" data-action="edit-recurring-budget">${icon('edit', 16)} Sửa danh sách</button>` : ''}
      </div>
    </div>
    ${items.length ? '<p>Chọn Ghi đã chi để lưu giao dịch và cập nhật số dư của nguồn thanh toán.</p>' : ''}
    ${items.length ? `<ul class="fixed-cost-list" aria-label="Các khoản chi cố định">${itemRows.slice(0, previewCount).join('')}</ul>` : ''}
    ${items.length > previewCount ? `<details class="fixed-cost-more"><summary>Xem thêm ${items.length - previewCount} khoản</summary>
      <ul class="fixed-cost-list" aria-label="Các khoản chi cố định còn lại">${itemRows.slice(previewCount).join('')}</ul></details>` : ''}
    ${current ? '' : '<p class="budget-hint">Thay đổi áp dụng từ tháng hiện tại.</p>'}
    ${current && items.length >= MAX_FIXED_COSTS ? `<p class="budget-hint">Đã lưu tối đa ${MAX_FIXED_COSTS} khoản. Bạn có thể sửa hoặc bỏ một khoản trong danh sách.</p>` : ''}
  </section>`;
}

function budgetFacts(budget, inSavings = false) {
  return `<div class="budget-facts">
    <div><span>Lương đã ghi</span><strong>${budget.income === null ? 'Chưa có' : formatMoney(budget.income)}</strong>
      <button type="button" class="button button-link" data-action="new-salary">${budget.income === null ? 'Ghi lương' : 'Ghi thêm lương'}</button></div>
    <div><span>Chi cố định ngoài nợ</span><strong>${formatMoney(budget.fixed)}</strong>
      ${inSavings ? '<a class="section-link" href="#debts">Xem ở Trả nợ</a>' : ''}</div>
  </div>`;
}

function savingsWallets(accounts, savedSavings, demo, pools = []) {
  const wallets = accounts.filter(account => account.kind === 'savings');
  const total = wallets.reduce((sum, wallet) => sum + wallet.balance, 0);
  return `<section class="panel savings-wallets">
    ${panelHeading('Ví tiết kiệm', 'Tổng đang để dành ' + formatMoney(total) + ' · Gửi ròng tháng này ' + formatMoney(savedSavings), primary('new-savings-wallet', 'Thêm mục tiêu'))}
    <div class="goal-presets">
      <button class="button button-secondary" type="button" data-action="new-goal" data-type="emergency">${icon('savings', 17)} Quỹ dự phòng 1 năm</button>
      <button class="button button-secondary" type="button" data-action="new-goal" data-type="home">${icon('home', 17)} Mua nhà</button>
      <a class="button button-link" href="#advisor">Hỏi về mục tiêu ${icon('arrow', 15)}</a>
    </div>
    ${wallets.length ? `<div class="savings-wallet-grid">${wallets.map(wallet => `<article class="savings-wallet">
      <header>${badge(walletType(wallet.kind))}<div><h3>${safe(wallet.name)}</h3><p>${safe(wallet.purpose)}</p></div>
        ${demo ? '' : `<button class="icon-button" type="button" data-action="edit-account" data-id="${wallet.id}" aria-label="Sửa ví ${safe(wallet.name)}">${icon('edit', 17)}</button>`}</header>
      ${wallet.poolId ? '<p class="book-pool-label">' + icon('wallet', 14) + ' ' + safe(pools.find(pool => pool.id === wallet.poolId)?.name ?? 'Quỹ tổng') + ' · Sổ nhỏ</p>' : ''}
      <div class="goal-priority-line">${priorityControl(wallet, 'account', demo)}${wallet.deadline ? '<small>Mốc ' + monthLabel(wallet.deadline).toLowerCase() + '</small>' : ''}</div>
      <strong class="savings-wallet-value">${formatMoney(wallet.balance)}</strong>
      ${wallet.goalType && wallet.goalType !== 'custom' ? `<p>${safe(savingsGoalSummary(wallet))}</p>` : ''}
      ${wallet.target ? `<div class="savings-goal"><progress value="${Math.max(0, Math.min(wallet.balance, wallet.target))}" max="${wallet.target}" aria-label="Tiến độ ${safe(wallet.name)}"></progress>
        <small>Mục tiêu ${formatMoney(wallet.target)} · ${wallet.balance >= wallet.target ? 'Đã đạt' : 'Còn ' + formatMoney(wallet.target - wallet.balance)}</small></div>` : ''}
      <footer><button type="button" class="button button-secondary" data-action="new-transfer" data-id="${wallet.id}">Ghi tiền gửi</button>
        ${wallet.balance > 0 ? `<button type="button" class="button button-link" data-action="new-transfer" data-id="${wallet.id}" data-withdraw="true">Ghi tiền rút</button>` : ''}
        ${wallet.target ? `<button type="button" class="button button-link" data-action="view-goal-forecast" data-id="${wallet.id}" aria-label="Xem lộ trình ${safe(wallet.name)}">Lộ trình</button>` : ''}
        <button type="button" class="button button-link" data-action="wallet-entries" data-id="${wallet.id}">Lịch sử</button></footer>
    </article>`).join('')}</div>` : empty('savings', 'Chưa có ví tiết kiệm', 'Tạo ví theo mục đích như quỹ dự phòng hoặc du lịch, rồi ghi số tiền đã chuyển vào ví.')}
  </section>`;
}

function savingsPoolsSection(pools = [], demo) {
  return `<section class="panel savings-pools">
    ${panelHeading('Ngân hàng & quỹ tổng', 'Gom nhiều sổ nhỏ vào cùng một nơi gửi.', primary('new-savings-pool', 'Tạo quỹ tổng'))}
    <p class="budget-hint">Quỹ tổng cộng số dư của các sổ nhỏ bên dưới. Tổng tài sản chỉ tính tiền trong từng sổ một lần. Đây là nơi theo dõi khoản bạn đã gửi, ứng dụng không tự mở sổ hay chuyển tiền tại ngân hàng.</p>
    ${pools.length ? `<div class="savings-pool-grid">${pools.map(pool => `<article class="savings-pool">
      <header><div><h3>${safe(pool.name)}</h3><p>${safe(pool.institution || 'Quỹ tổng của bạn')}</p></div>${demo ? '' : `<div class="wallet-actions">
        <button class="icon-button" type="button" data-action="edit-pool" data-id="${pool.id}" aria-label="Sửa quỹ ${safe(pool.name)}">${icon('edit', 17)}</button>
        <button class="icon-button" type="button" data-action="delete-pool" data-id="${pool.id}" aria-label="Xóa quỹ ${safe(pool.name)}"${pool.books.length ? ' disabled title="Chuyển các sổ nhỏ ra khỏi quỹ trước khi xóa"' : ''}>${icon('trash', 17)}</button></div>`}</header>
      <strong class="pool-balance">${formatMoney(pool.balance)}</strong><p>${pool.books.length} sổ nhỏ${pool.target ? ' · Tổng mục tiêu ' + formatMoney(pool.target) : ''}</p>
      ${pool.books.length ? `<ul class="pool-books">${pool.books.map(book => `<li><span>${safe(book.name)} ${priorityBadge(book.priority)}</span><strong>${formatMoney(book.balance)}</strong></li>`).join('')}</ul>` : '<p class="budget-estimate">Thêm sổ nhỏ hoặc chọn quỹ này khi sửa một ví tiết kiệm đã có.</p>'}
      ${pool.suggested > 0 ? `<p class="pool-suggestion">Gợi ý gửi chung tháng này: <strong>${formatMoney(pool.suggested)}</strong></p>` : ''}
      <footer><button type="button" class="button button-secondary" data-action="new-pool-book" data-id="${pool.id}">${icon('plus', 16)} Thêm sổ nhỏ</button>
        ${pool.books.length ? `<button type="button" class="button button-primary" data-action="pool-deposit" data-id="${pool.id}" data-amount="${pool.suggested > 0 ? Math.min(pool.suggested, MAX_MONEY) : ''}">Ghi gửi chung</button>` : ''}</footer>
    </article>`).join('')}</div>` : '<p class="budget-estimate">Ví dụ: tạo quỹ “Tiết kiệm Techcombank”, rồi thêm sổ “Dự phòng 5 triệu” và “Du lịch 3 triệu”. Bạn có thể gom các ví đã có vào quỹ mà giữ nguyên lịch sử.</p>'}
  </section>`;
}

export function goalAllocation(allocations, savingRemaining, demo) {
  return `<section class="panel goal-allocation" id="goal-allocation">
    ${panelHeading('Thứ tự tiết kiệm trong tháng', 'Còn phân bổ ' + formatMoney(savingRemaining) + ' so với đề xuất')}
    <p class="budget-hint">Bạn tự gán Priority cho từng mục tiêu. App phân bổ theo Critical → High → Medium → Low. Trong cùng mức, app xếp quỹ dự phòng trước, rồi mốc gần hơn và số tiền còn thiếu nhỏ hơn.</p>
    ${allocations.length ? `<ol class="goal-order">${allocations.map(goal => `<li>
      <div><strong>${safe(goal.name)}</strong><p>${priorityBadge(goal.priority)} · Còn ${formatMoney(goal.remaining)}</p>
        ${goal.monthsLeft === 0 ? '<p class="negative">Mốc đã qua. Hãy cập nhật tháng muốn đạt.</p>' :
          goal.neededPerMonth !== null ? `<p class="${goal.neededPerMonth > goal.payment ? 'negative' : ''}">Cần khoảng ${formatMoney(goal.neededPerMonth)} / tháng trong ${goal.monthsLeft} tháng để kịp mốc.</p>` : ''}
      </div>
      <div class="goal-order-amount"><strong>${formatMoney(goal.payment)}</strong><small>Phân bổ lần này</small>
        ${!demo && goal.payment > 0 ? `<button class="button button-secondary" type="button" data-action="new-transfer" data-id="${goal.id}" data-amount="${Math.min(goal.payment, MAX_MONEY)}">Ghi tiết kiệm</button>` : ''}
      </div>
    </li>`).join('')}</ol>` : '<p class="budget-estimate">Đặt số tiền mục tiêu cho ví để xem phân bổ. Các mục tiêu đã đủ tiền được tính hoàn thành.</p>'}
  </section>`;
}

function forecastDuration(scenario) {
  if (scenario.months === null) return 'Chưa thể đạt với ngân sách này';
  if (scenario.months === 0) return 'Ngay trong tháng đang xem';
  return scenario.months > 1200 ? 'Trên 100 năm' : 'Sau ' + formatNumber(scenario.months) + ' tháng';
}

export function goalForecast(forecast, selectedId, month, demo) {
  const start = `<section class="panel goal-forecast" id="goal-forecast">${panelHeading('Bao lâu đạt mục tiêu?', 'So sánh hai phương án từ ' + monthLabel(month).toLowerCase())}`;
  if (!forecast.goals.length) return start + '<p>Thêm số tiền mục tiêu cho ví tiết kiệm để xem lộ trình đạt được.</p></section>';
  if (forecast.status !== 'ready') return start + (forecast.status === 'missing-living'
    ? '<p>Hãy điền tiền chừa cho sinh hoạt trong thiết lập chi phí cố định để tính mức tiết kiệm phù hợp với mức sống.</p><button class="button button-secondary" type="button" data-action="edit-recurring-budget">Thiết lập sinh hoạt</button>'
    : '<p>Ghi lương tháng đang xem và kiểm tra khoản trả nợ dự trù để tính lộ trình.</p><a class="section-link" href="#debts">Kiểm tra ngân sách tháng</a>') + '</section>';
  const goal = forecast.goals.find(goal => goal.id === selectedId) ?? forecast.goals[0];
  const { values } = forecast;
  const modeCard = (key, title, description) => {
    const scenario = goal[key];
    return `<article class="forecast-mode ${key === 'maximum' ? 'forecast-maximum' : ''}">
      <h3>${title}</h3><p>${description}</p>
      <strong class="forecast-amount">${formatMoney(forecast[key])}</strong><small>Ngân sách tiết kiệm chung / tháng</small>
      <div class="forecast-time"><strong>${forecastDuration(scenario)}</strong>${scenario.endMonth ? '<span>Dự kiến ' + monthLabel(scenario.endMonth).toLowerCase() + '</span>' : ''}</div>
      <dl><div><dt>Cho mục tiêu này / tháng khi đến lượt</dt><dd>${formatMoney(scenario.monthly)}</dd></div>
        <div><dt>Có thể gửi thêm vào mục tiêu trong tháng này</dt><dd>${formatMoney(scenario.thisMonth)}</dd></div>
        <div><dt>Tiền linh hoạt ngoài sinh hoạt khi dùng đủ ngân sách</dt><dd>${formatMoney(key === 'maximum' ? 0 : forecast.flexibleExtra)}</dd></div></dl>
      ${scenario.waitingMonths > 0 && goal.earlier > 0 ? '<p class="budget-estimate">Mục tiêu này bắt đầu được phân bổ sau ' + formatNumber(scenario.waitingMonths) + ' tháng, khi các mục tiêu đứng trước đã đủ.</p>' : ''}
      ${goal.deadline ? '<p class="' + (scenario.endMonth && scenario.endMonth <= goal.deadline ? 'positive' : 'negative') + '">' +
        (scenario.endMonth && scenario.endMonth <= goal.deadline ? 'Kịp' : 'Chưa kịp') + ' mốc ' + monthLabel(goal.deadline).toLowerCase() + '.</p>' : ''}
      ${!demo && scenario.thisMonth > 0 ? `<button type="button" class="button button-secondary" data-action="new-transfer" data-id="${goal.id}" data-amount="${Math.min(scenario.thisMonth, MAX_MONEY)}">Ghi tiết kiệm theo phương án này</button>` : ''}
    </article>`;
  };
  return start + `<label class="forecast-picker">Mục tiêu muốn xem<select id="forecast-goal">${forecast.goals.map(item => option(item.id, item.name, goal.id)).join('')}</select></label>
    <div class="forecast-goal-heading"><strong>${safe(goal.name)}</strong>${priorityBadge(goal.priority)}<span>Còn thiếu ${formatMoney(goal.remaining)}</span></div>
    ${goal.completed ? '<p class="positive">Ví đã đủ số tiền mục tiêu. Bạn có thể đặt mục tiêu mới.</p>' : `
    <div class="forecast-basis"><span>Lương <strong>${formatMoney(values.income)}</strong></span><span>Chi cố định <strong>${formatMoney(values.fixed)}</strong></span><span>Trả nợ dự trù <strong>${formatMoney(values.debt)}</strong></span><span>Sinh hoạt <strong>${formatMoney(values.essentials ?? 0)}</strong></span></div>
    ${goal.earlier > 0 ? '<p class="budget-hint">Theo Priority, các mục tiêu đứng trước còn cần ' + formatMoney(goal.earlier) + '. Thời gian dưới đây đã tính cả phần chờ này; ngân sách được dùng lần lượt, không cộng lặp cho nhiều mục tiêu.</p>' : ''}
    ${forecast.shortfall ? '<p class="negative">Ngân sách đang thiếu ' + formatMoney(forecast.shortfall) + ' sau chi cố định, trả nợ và sinh hoạt. Hãy cân đối lại trước khi tăng tiết kiệm.</p>' : ''}
    ${forecast.overrun ? '<p class="budget-estimate">Chi biến đổi đã ghi cao hơn tiền sinh hoạt dự trù ' + formatMoney(forecast.overrun) + '; phần có thể gửi thêm trong tháng này đã được giảm tương ứng.</p>' : ''}
    <div class="forecast-modes">${modeCard('comfortable', 'Vừa mức sống', 'Chừa tiền sinh hoạt đã nhập và thêm khoản chi linh hoạt theo mức tiết kiệm đề xuất.')}${modeCard('maximum', 'Tối đa · Đạt sớm nhất', 'Dùng toàn bộ phần dư sau chi cố định, sinh hoạt và trả nợ. Không còn khoản linh hoạt thêm.')}</div>`}
    <details class="forecast-assumptions"><summary>Giả định và cách tính</summary><p>Hai phương án dùng chung lương tháng đã ghi, chi cố định và trả nợ dự trù. Mức tối đa = max(0, lương − chi cố định − trả nợ − sinh hoạt). Mức vừa mức sống dùng đề xuất tiết kiệm hiện có, không vượt mức tối đa.</p>
    <p>Số dư ví đã có và tiền đã gửi ròng trong tháng đều được tính. Tháng đang xem chỉ dùng ngân sách còn lại; từ tháng sau dùng đủ ngân sách tháng. Các mục tiêu được hoàn thành lần lượt theo Priority, quỹ dự phòng, mốc thời gian và phần còn thiếu.</p>
    <p>Thời gian là ước tính với lương, mức sống và khoản trả nợ giữ nguyên như tháng đang xem; chưa cộng lãi tiền gửi, lạm phát hoặc giả định tăng tiết kiệm sau khi hết nợ. Chỉnh dữ liệu tháng để tính lại.</p>
    <a href="https://www.consumerfinance.gov/documents/7276/cfpb_my-new-money-goal_worksheet.pdf" target="_blank" rel="noopener noreferrer">Tham khảo cách lập kế hoạch mục tiêu của CFPB</a></details></section>`;
}

export function savings({ goals, month, today, demo, planFields, planValues, budget, accounts, savedSavings, goalAllocations, savingRemaining, forecast, selectedForecastGoal, savingsPools, poolSummaries }) {
  return heading({
    eyebrow: 'KẾ HOẠCH TÀI CHÍNH',
    title: 'Tiết kiệm',
    subtitle: 'Ước tính số tiền có thể để dành sau khi trả các khoản bắt buộc.',
    actions: monthPicker(month, today) + '<a class="button button-secondary" href="#ke-hoach">Đầu tư theo lương</a>',
  }) + demoBanner(demo) + wealthBanner(true,goals) + savingsPoolsSection(poolSummaries, demo) + savingsWallets(accounts, savedSavings, demo, savingsPools) + goalAllocation(goalAllocations, savingRemaining, demo) + `<div class="planner-grid">
    <article class="panel plan-inputs">
      ${panelHeading('Kế hoạch tháng', monthLabel(month))}
      ${budgetFacts(budget, true)}
      <form id="plan-form" novalidate>
        <div><label>Trả nợ dự trù trong tháng ${moneyField('debt', planFields.debt, 'VD 3.000.000')}<small>Đề xuất chừa ít nhất số đã trả và số tối thiểu còn phải trả.</small></label>
          <a class="section-link plan-link" href="#debts">Tính mức trả nợ ${icon('arrow', 15)}</a></div>
        <div class="form-error" id="plan-error" role="alert" hidden></div>
        <div class="plan-form-actions">
          <button type="button" class="button button-secondary" data-action="fill-plan">${icon('down', 17)} Lấy số trả nợ đã ghi</button>
          ${demo ? '' : `<button type="submit" class="button button-primary">${icon('check', 18)} Lưu kế hoạch</button>`}
        </div>
      </form>
    </article>
    <article class="panel plan-results">
      ${panelHeading('Đề xuất trong tháng', '50/30/20 điều chỉnh theo chi phí bắt buộc')}
      <div id="plan-result" aria-live="polite">${savingsResult(planValues, { savedSavings, demo, hasSalary: !!budget.income, preferredGoal: goalAllocations[0] })}</div>
    </article>
  </div>
  ${goalForecast(forecast, selectedForecastGoal, month, demo)}
  <details class="panel method">
    <summary>${icon('info', 19)} Cách tính đề xuất</summary>
    <div>
      <p>Thu nhập khả dụng bằng thu nhập thực nhận trừ chi cố định và trả nợ. Hạn mức linh hoạt bao gồm cả nhu cầu thiết yếu phát sinh như ăn uống và đi lại. App chừa khoản sinh hoạt đã nhập ở mục Trả nợ trước khi đề xuất tiết kiệm.</p>
      <ul>
        <li>Khi khoản bắt buộc ở mức tối đa 70% thu nhập, app lấy mức thấp hơn giữa 20% thu nhập và 40% phần khả dụng dương. Khi khoản bắt buộc bằng 50%, kết quả tương ứng với 20% tiết kiệm và 30% linh hoạt.</li>
        <li>Khi khoản bắt buộc vượt 70%, mức dự phòng bằng số thấp hơn giữa 5% thu nhập và 10% phần khả dụng dương. Nếu đã hết hoặc thiếu tiền sau các khoản bắt buộc, cả mức tiết kiệm và chi linh hoạt bằng 0 ₫.</li>
      </ul>
      <p><a href="https://www.consumerfinance.gov/documents/8392/cfpb_building_block_activities_analyzing-budgets_guide.pdf" target="_blank" rel="noopener noreferrer">Xem quy tắc 50/30/20 gốc của CFPB</a></p>
    </div>
  </details>`;
}

function debtAllocation(debts, plan, provisional, demo, strategy) {
  const title = plan.shortfall ? 'Mức tối thiểu theo từng khoản nợ'
    : provisional ? 'Tạm tính theo từng khoản nợ' : 'Đề xuất theo từng khoản nợ';
  const missingRates = strategy === 'interest' && debts.some(debt => debt.balance > 0 && debt.rateBps == null);
  const missingCreditRates = strategy === 'credit' && debts.some(debt => debt.balance > 0 && debt.rateBps == null);
  const method = strategy === 'credit' ? 'sao kê thẻ quá hạn hoặc đến hạn trong 7 ngày, tiếp đến lãi suất cao đã biết' : strategy === 'interest' && !missingRates ? 'lãi suất cao trước' : 'dư nợ nhỏ trước';
  const description = plan.shortfall ? 'Đây là các mức tối thiểu còn phải trả.'
    : 'Chừa mức tối thiểu cho từng khoản. Phần trả thêm đi theo mức ưu tiên, rồi ' + method + '.';
  return `<section class="debt-allocation">
    <h3>${title}</h3>
    <p>${description}</p>
    ${missingCreditRates ? '<p class="budget-estimate">Một số khoản chưa có lãi suất nên chưa so sánh đầy đủ chi phí lãi. Bổ sung đúng lãi suất của từng khoản để tối ưu phần trả thêm.</p>' : ''}
    ${missingRates ? '<p class="budget-estimate">Chưa đủ lãi suất cho các khoản đang nợ. App tạm xếp theo dư nợ nhỏ trong cùng mức ưu tiên.</p>' : ''}
    <ul>${debtPaymentsByLoan(debts, plan, strategy).map((debt, index) => `<li>
      <div><strong>${index + 1}. ${safe(debt.name)}</strong><small>${priorityBadge(debt.priority)}${debt.rateBps == null ? '' : ' · ' + percent(debt.rateBps / 100) + '/năm'}</small><small>${debt.payment === null
        ? 'Dư nợ ' + formatMoney(debt.balance) : 'Tối thiểu ' + formatMoney(debt.minimum)}</small></div>
      <div class="debt-allocation-amount">
        <strong>${formatMoney(debt.payment ?? debt.minimum)}</strong>
        <small>${debt.payment === null ? 'Tối thiểu' : provisional ? 'Tạm tính' : 'Đề xuất'}</small>
        ${!demo && debt.payment > 0 ? `<button type="button" class="button button-secondary" data-action="post-debt" data-id="${debt.id}" data-amount="${debt.payment}">Ghi trả nợ</button>` : ''}
      </div>
    </li>`).join('')}</ul>
  </section>`;
}

export function debtResult(values, debts, { demo = false, hasSalary = !!values } = {}) {
  const totals = debtTotals(debts);
  if (!totals.balance) return empty('card', 'Chưa có dư nợ cần tính', 'Thêm khoản nợ và số phải trả tối thiểu để xem đề xuất.');
  if (!values) return hasSalary
    ? empty('card', 'Kiểm tra ngân sách trả nợ', 'Kết quả sẽ cập nhật khi tỷ lệ và số tiền hợp lệ.')
    : empty('card', 'Chưa ghi lương tháng này', 'Ghi giao dịch danh mục Lương để xem đề xuất trả nợ.');

  const provisional = values.essentials === null;
  const plan = debtPaymentPlan({ ...values, essentials: values.essentials ?? 0 }, totals);
  const paid = values.paid ?? 0;
  const budgetedDebt = paid + Math.max(plan.payment, totals.minimum);
  const title = provisional ? 'Tạm tính trước chi sinh hoạt' : plan.shortfall ? 'Có thể dành thêm để trả nợ' : paid ? 'Đề xuất trả thêm tháng này' : 'Đề xuất trả nợ tháng này';
  const highlight = `<div class="plan-highlight">
    <span>${icon('card', 19)} ${title}</span>
    <strong>${formatMoney(plan.payment)}</strong>
    <small>${plan.share === null ? 'Thu nhập thực nhận bằng 0 ₫' : 'Chiếm ' + percent(plan.share) + ' thu nhập thực nhận'}</small>
  </div>`;
  const warning = plan.shortfall ? `<div class="pressure-alert">${icon('warning', 20)}<div>
    <strong>Thiếu ${provisional ? 'ít nhất ' : ''}${formatMoney(plan.shortfall)} so với mức tối thiểu</strong>
    <p>Tổng cần trả tối thiểu là ${formatMoney(totals.minimum)}.</p>
  </div></div>` : '';
  const estimate = provisional ? '<p class="budget-estimate">Bổ sung tiền sinh hoạt để tính mức trả theo ngân sách. Nhập 0 ₫ nếu đã tính đủ các khoản thiết yếu.</p>' : '';
  const summary = highlight + estimate + warning + debtAllocation(debts, plan, provisional, demo, values.debtStrategy);
  if (provisional) return summary;

  return summary + `<div class="plan-breakdown">
    <div><span>Mục tiêu ${percent(values.debtTarget)} thu nhập</span><strong>${formatMoney(plan.target)}</strong></div>
    <div><span>Đã trả trong tháng</span><strong>${formatMoney(paid)}</strong></div>
    <div><span>Có thể dành sau chi phí thiết yếu</span><strong>${formatMoney(plan.capacity)}</strong></div>
    <div><span>Tổng phải trả tối thiểu</span><strong>${formatMoney(totals.minimum)}</strong></div>
    <div><span>Có thể trả thêm ngoài mức tối thiểu</span><strong>${formatMoney(plan.extra)}</strong></div>
    <div><span>Còn lại cho tiết kiệm và chi linh hoạt</span><strong>${formatMoney(plan.remaining)}</strong></div>
  </div>
  ${budgetedDebt > 0 && budgetedDebt <= MAX_MONEY ? `<div class="debt-apply">
    <button type="button" class="button button-secondary" data-action="apply-debt-plan">Dùng trong Tiết kiệm ${icon('arrow', 16)}</button>
    <small>Dự trù ${formatMoney(budgetedDebt)} trả nợ trong kế hoạch tiết kiệm.</small>
  </div>` : ''}`;
}

export function debts({ month, today, demo, debtRows, debtTotals, planFields, debtValues, recurring, fixedCosts, budget, creditCards = [] }) {
  return heading({
    eyebrow: 'KẾ HOẠCH TÀI CHÍNH',
    title: 'Nợ & trả nợ',
    subtitle: 'Theo dõi dư nợ và tính phần thu nhập có thể dành để trả mỗi tháng.',
    actions: monthPicker(month, today) + primary('new-credit', 'Thêm thẻ tín dụng') + primary('new-debt', 'Thêm khoản nợ'),
  }) + demoBanner(demo) + recurringSummary(recurring, fixedCosts, month, today, demo) + `<section class="debt-totals" aria-label="Tổng dư nợ">
    <article class="metric panel">
      ${badge({ icon: 'card', color: 'rose' })}
      <div><p class="metric-label">Dư nợ hiện tại</p><strong class="metric-value">${formatMoney(debtTotals.balance)}</strong></div>
      <span class="metric-detail">${debtRows.filter(debt => debt.balance > 0).length} khoản còn dư nợ</span>
    </article>
    <article class="metric panel">
      ${badge({ icon: 'calendar', color: 'sand' })}
      <div><p class="metric-label">Còn phải trả tối thiểu</p><strong class="metric-value">${formatMoney(debtTotals.minimum)}</strong></div>
      <span class="metric-detail">Trong tháng đang xem</span>
    </article>
  </section>
  <div class="planner-grid">
    <article class="panel plan-inputs">
      ${panelHeading('Ngân sách trả nợ', monthLabel(month) + ' · Dùng chung với Tiết kiệm')}
      ${budgetFacts(budget)}
      ${creditCards.length ? '<p class="budget-hint">Ngân sách dùng tiền thực: chi bằng thẻ được chuyển thành dư nợ, thanh toán thẻ tính vào tiền đã trả. Đề xuất sao kê đến hạn vẫn bị giới hạn bởi khả năng chi trả. Chi tiêu thẻ và lãi/phí được thống kê riêng trong Nguồn tiền.</p>' : ''}
      <form id="debt-plan-form" novalidate>
        <label>Tiền chừa cho sinh hoạt ${moneyField('essentials', planFields.essentials, recurring ? 'Chưa dự trù' : 'VD 4.000.000', !!recurring)}<small>${recurring ? 'Chỉnh khoản sinh hoạt trong thiết lập chi phí cố định.' : 'Ăn uống, đi lại và các khoản thiết yếu chưa tính trong chi cố định. Nhập 0 ₫ nếu đã tính đủ ở trên.'}</small></label>
        <label>Tỷ lệ mục tiêu (tùy chọn)
          <span class="input-money"><input type="text" inputmode="numeric" name="debtTarget" value="${safe(planFields.debtTarget)}" maxlength="3" autocomplete="off"><span aria-hidden="true">%</span></span>
          <small>App dùng 20% nếu để trống. Bạn có thể chỉnh từ 0 đến 100%.</small>
        </label>
        <label>Trong cùng mức ưu tiên<select name="debtStrategy">${DEBT_STRATEGIES.map(strategy => option(strategy.id, strategy.name, planFields.debtStrategy)).join('')}</select>
          <small>Chừa mức tối thiểu của mọi khoản trước. Với Thẻ đến hạn & lãi cao: giữ Priority bạn đặt, ưu tiên sao kê đến hạn trong 7 ngày rồi lãi suất cao; không suy đoán lãi suất còn thiếu.</small></label>
        <div class="form-error" id="debt-plan-error" role="alert" hidden></div>
        ${demo ? '' : '<div class="plan-form-actions"><button type="submit" class="button button-primary">Lưu ngân sách tháng</button></div>'}
      </form>
    </article>
    <article class="panel plan-results">
      ${panelHeading('Gợi ý trả nợ', 'Dựa trên số tiền còn lại sau chi phí thiết yếu')}
      <div id="debt-result" aria-live="polite">${debtResult(debtValues, debtRows, { demo, hasSalary: !!budget.income })}</div>
    </article>
  </div>
  <section class="panel debt-register">
    ${panelHeading('Các khoản nợ', 'Cập nhật dư nợ và số tối thiểu theo sao kê hoặc lịch trả.')}
    ${debtRows.length ? `<ul class="debt-list">${debtRows.map(debt => `<li>
      ${badge({ icon: 'card', color: 'rose' })}
      <div class="debt-name"><strong>${safe(debt.name)}</strong>${priorityControl(debt, 'debt', demo)}
        ${debt.creditCardId ? '<span class="credit-debt-label">Thẻ tín dụng · Tự cộng dồn chi tiêu</span>' : ''}
        ${debt.rateBps == null ? '' : '<small>Lãi suất ' + percent(debt.rateBps / 100) + '/năm</small>'}<small>${debt.balance ? 'Còn tối thiểu ' + formatMoney(debt.minimum) + ' trong tháng' : 'Đã tất toán'}</small>
        ${!demo && debt.balance > 0 ? `<button type="button" class="button button-link" data-action="post-debt" data-id="${debt.id}" data-amount="${debt.minimum}">Ghi trả nợ</button>` : ''}</div>
      <div class="debt-balance"><span>Dư nợ</span><strong>${formatMoney(debt.balance)}</strong></div>
      ${demo ? '' : `<div class="wallet-actions">
        <button type="button" class="icon-button" data-action="edit-debt" data-id="${debt.id}" aria-label="Sửa khoản nợ ${safe(debt.name)}" title="Sửa">${icon('edit', 17)}</button>
        ${debt.creditCardId ? '' : `<button type="button" class="icon-button delete-button" data-action="delete-debt" data-id="${debt.id}" aria-label="Xóa khoản nợ ${safe(debt.name)}" title="Xóa">${icon('trash', 17)}</button>`}
      </div>`}
    </li>`).join('')}</ul>` : empty('card', 'Chưa có khoản nợ', 'Thêm từng khoản để app tính tổng dư nợ và số phải trả mỗi tháng.', primary('new-debt', 'Thêm khoản nợ'))}
  </section>
  <details class="panel method">
    <summary>${icon('info', 19)} Cách tính mức trả nợ</summary>
    <div>
      <p>App lấy tỷ lệ mục tiêu nhân thu nhập thực nhận và ưu tiên mức tối thiểu nếu mức đó cao hơn. Số gợi ý được giới hạn bởi dư nợ và số tiền còn sau chi cố định, sinh hoạt.</p>
      <p>Sau phần tối thiểu, app dùng mức ưu tiên bạn đặt và cách xếp theo lãi suất hoặc dư nợ. <a href="https://files.consumerfinance.gov/f/documents/cfpb_your-money-your-goals_debt-action-plan_tool_2018-11.pdf" target="_blank" rel="noopener noreferrer">Hai cách lập kế hoạch trả nợ của CFPB</a></p>
      <p>Dùng Ghi trả nợ để giảm số dư nguồn chi và cập nhật phần gốc còn nợ. App tính khoản đã ghi vào số trả trong tháng. Bạn có thể đối chiếu trong <a href="#transactions">Giao dịch</a>.</p>
      <p><a href="https://www.consumerfinance.gov/ask-cfpb/what-should-i-do-if-i-cant-pay-my-credit-card-bills-en-1697/" target="_blank" rel="noopener noreferrer">Hướng dẫn lập ngân sách trả nợ thẻ của CFPB</a></p>
    </div>
  </details>`;
}

function moneyField(name, value = '', placeholder = 'VD 15.000', readOnly = false) {
  return `<span class="input-money"><input type="text" inputmode="numeric" name="${name}" value="${safe(value)}" placeholder="${placeholder}" maxlength="30" autocomplete="off" data-money${readOnly ? ' readonly' : ''}><span aria-hidden="true">₫</span></span>`;
}

function categoryOptions(selected, type) {
  if (type) return CATEGORIES.filter(category => category.type === type).map(category => option(category.id, category.name, selected)).join('');
  return `<optgroup label="Chi tiêu">${categoryOptions(selected, 'expense')}</optgroup><optgroup label="Thu nhập">${categoryOptions(selected, 'income')}</optgroup>`;
}

function dialogHead(title, description) {
  return `<header class="dialog-head"><div><h2 id="dialog-title">${title}</h2><p>${description}</p></div>
    <button type="button" class="icon-button" data-action="close-dialog" aria-label="Đóng">${icon('close')}</button>
  </header>`;
}

export function signInView() {
  return `<section class="wealth-welcome">
    <div class="welcome-copy"><span class="wealth-tag">${icon('sparkles', 16)} MANIFEST GIÀU</span><h1>Tiền ơi,<br>về nhà!</h1>
      <p class="welcome-lead">Một chiếc sổ nhỏ.<br>Một tương lai dư dả hơn.</p>
      <p>Ghi thu chi, sắp xếp khoản nợ và gom từng chút cho điều mình muốn. Bắt đầu từ hôm nay, theo nhịp của bạn.</p>
      <a class="button button-primary welcome-signin" href="./signin-with-chatgpt?return_to=%2F" target="_top">Mở sổ của tôi ${icon('arrow', 18)}</a>
      <button class="wealth-theme-link" type="button" data-action="appearance">${icon('sparkles', 17)} Chọn một tông màu dịu mắt</button>
      <p class="welcome-private">${icon('lock', 17)} Đăng nhập bằng ChatGPT. Mỗi tài khoản có sổ và ví độc lập, đồng bộ trên máy tính và điện thoại.</p>
      <details class="welcome-data-notice"><summary>Quản trị thấy thông tin gì?</summary><p>Tên/email đăng nhập, thời điểm sử dụng và trạng thái quyền dùng app được lưu để hỗ trợ quản trị. Quản trị thấy tên và email đầy đủ, cùng trạng thái online gần đây; xem danh sách hoặc đổi quyền đều có nhật ký. Trang quản trị không mở số dư, giao dịch, khoản nợ, ngày sinh, chat hay nội dung sổ chung.</p></details></div>
    <div class="welcome-art" aria-label="Bộ hình tài lộc bạn đã chọn"><span class="art-note">Gọi vía phú quý ✧</span>
      <img class="welcome-art-main" src="./art/three-blessings.png" alt="Đa Tài, Đa Lộc, Đa Phú Quý" width="424" height="684">
      <img class="welcome-art-peach" src="./art/manifest-peach.png" alt="Cho con giàu" width="375" height="817">
      <span class="art-stamp">GIỮ TIỀN<br>GIỮ LỘC</span></div>
  </section>`;
}

export function birthdaySuggestion(birthDate, today) {
  birthDate = parseDateInput(birthDate) || '';
  const result = suggestBirthdayPalette(birthDate, today);
  if (!result) return `<p class="birthday-empty">${birthDate ? 'Hãy kiểm tra lại ngày sinh từ 01/01/1900 đến hôm nay.' : 'Nhập ngày sinh để xem gợi ý màu của bạn.'}</p>`;
  const palette = APPEARANCE_PALETTES.find(item => item.id === result.palette);
  return `<div class="birthday-suggestion"><span class="birthday-glyph">${icon('sparkles', 24)}</span>
    <div><small>${safe(result.sign)} · Nhóm ${safe(result.element)}</small><strong>Gợi ý: ${palette.name}</strong><p>${palette.description}</p></div>
    <button type="button" class="button button-secondary" data-action="birthday-palette" data-id="${palette.id}">Chọn màu gợi ý</button></div>`;
}

export function appearanceDialog(settings, today, signedIn) {
  return dialogHead('Màu của bạn, vía của bạn', 'Tông dịu mắt, điểm nhấn tài lộc. Chọn màu bạn thấy dễ chịu nhất.') +
    `<form class="dialog-form appearance-form" id="appearance-form" novalidate>
      <fieldset class="palette-fieldset"><legend>Bảng màu</legend><div class="palette-grid">${APPEARANCE_PALETTES.map(palette =>
        `<label class="palette-choice"><input type="radio" name="palette" value="${palette.id}"${settings.palette === palette.id ? ' checked' : ''}>
          <span class="palette-card"><span class="palette-colors palette-${palette.id}" aria-hidden="true"><i></i><i></i><i></i></span><strong>${palette.name}</strong><small>${palette.description}</small><span class="palette-selected">${icon('check', 13)} Đang chọn</span></span></label>`
      ).join('')}</div></fieldset>
      <section class="birthday-section"><h3>Gợi ý màu theo ngày sinh</h3>
        ${signedIn ? `<label>Ngày sinh dương lịch <small>(không bắt buộc)</small>${dateInputField('birthDate', settings.birthDate ?? '', { min: '1900-01-01', max: today, label: 'ngày sinh', describedby: 'birthday-privacy' })}</label>
          <p id="birthday-privacy" class="budget-hint">Lưu riêng trong tài khoản của bạn, dùng lại trên các thiết bị. Bạn có thể để trống và lưu để bỏ ngày sinh.</p>
          <div id="birthday-result" aria-live="polite">${birthdaySuggestion(settings.birthDate, today)}</div>`
          : '<p class="budget-hint">Đăng nhập để nhập và lưu ngày sinh riêng trong tài khoản. Bạn vẫn có thể thử các bảng màu ở trên.</p>'}
        <details class="birthday-method"><summary>Cách gợi ý màu</summary><p>App dùng ngày và tháng sinh theo mốc cung hoàng đạo phương Tây phổ biến để gợi ý một bảng màu do app thiết kế. Năm sinh dùng để kiểm tra ngày hợp lệ; đây không phải cách tính mệnh ngũ hành hoặc lá số tử vi.</p>
          <p>Gợi ý mang tính thẩm mỹ và biểu tượng, không dự đoán tài lộc hay quyết định số tiền nên tiết kiệm, trả nợ.</p>
          <a href="https://downloads.bbc.co.uk/schools/teachers/underageandpregnant/uap_youth_pack.pdf" target="_blank" rel="noopener noreferrer">Tham khảo mốc ngày cung hoàng đạo (BBC)</a></details>
      </section>
      ${dialogError}${dialogActions(signedIn ? 'Lưu màu của tôi' : 'Áp dụng màu')}
    </form>`;
}

export function sharingDialog(url) {
  return dialogHead('Chia sẻ ứng dụng', 'Người nhận dùng ứng dụng với sổ và ví riêng của họ.') +
    `<div class="dialog-form"><label>Link ứng dụng<input id="app-share-url" type="url" value="${safe(url)}" readonly></label>
      <button class="button button-primary" type="button" data-action="copy-app-link">${icon('copy', 17)} Sao chép link</button>
      <p class="budget-hint">Đường dẫn này mở ứng dụng. Số dư và giao dịch vẫn nằm trên trình duyệt của bạn.</p>
      <p class="budget-hint">Không chia sẻ mật khẩu hay bản sao khi gửi đường dẫn.</p></div>`;
}

export function profileDialog(email, isAdmin = false) {
  return dialogHead('Tài khoản của tôi', 'Dữ liệu được lưu riêng theo tài khoản đăng nhập.') +
    `<div class="dialog-form"><p class="profile-identity">${icon('user', 21)} ${safe(email || 'Bạn đang đăng nhập bằng ChatGPT')}</p>
      <p>Chỉ tài khoản đang đăng nhập mở được sổ này trong ứng dụng. Để người khác dùng, hãy chia sẻ link và để họ đăng nhập tài khoản riêng.</p>
      <button type="button" class="button button-secondary" data-action="appearance">${icon('sparkles', 17)} Màu giao diện & ngày sinh</button>
      <button type="button" class="button button-secondary" data-action="community-open">${icon('share', 17)} Bạn bè, chat & sổ chung</button>
      ${isAdmin ? '<a class="button button-secondary" href="#admin" data-action="admin-open">' + icon('lock', 17) + ' Quản trị người dùng</a>' : ''}
      <p class="budget-hint">Quản trị thấy tên/email đầy đủ, trạng thái online gần đây, thời điểm sử dụng và quyền dùng app để hỗ trợ và quản lý quyền dùng app. Trang quản trị không mở số dư, giao dịch, khoản nợ, ngày sinh, chat hay nội dung sổ chung của bạn.</p>
      <button type="button" class="button button-secondary" data-action="share-app">${icon('share', 17)} Chia sẻ ứng dụng</button>
      <button type="button" class="button button-secondary" data-action="install-app">Cài app lên điện thoại</button>
      <a class="button button-quiet" href="./signout-with-chatgpt?return_to=%2F" target="_top">Đăng xuất</a></div>`;
}

const adminTime = value => {
  const time = new Date(value);
  return value && Number.isFinite(time.getTime()) ? safe(new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh',
  }).format(time)) : '<span class="admin-unknown">Chưa ghi nhận</span>';
};
const adminRef = value => 'U-' + String(value).slice(0, 8).toUpperCase();

export function suspendedView() {
  return `<section class="panel load-error admin-denied"><span class="empty-icon">${icon('lock', 25)}</span><h1>Quyền dùng app đang tạm dừng</h1>
    <p>Dữ liệu của bạn vẫn được giữ. Hãy liên hệ chủ ứng dụng nếu cần hỗ trợ. Bạn có thể kiểm tra lại sau khi quyền truy cập được mở lại.</p>
    <button class="button button-primary" type="button" data-action="retry">Kiểm tra lại</button>
    <a class="button button-secondary" href="./signout-with-chatgpt?return_to=%2F" target="_top">Đăng xuất</a></section>`;
}

export function adminView({ allowed, data, loading, error, query }) {
  if (!allowed) return `<section class="panel load-error admin-denied"><span class="empty-icon">${icon('lock', 25)}</span><h1>Khu vực quản trị</h1><p>Tài khoản hiện tại không có quyền mở danh sách người dùng.</p><a class="button button-secondary" href="#overview">Về sổ của tôi</a></section>`;
  const stats = data?.stats;
  return heading({ eyebrow: 'CHỦ ỨNG DỤNG', title: 'Quản trị người dùng', subtitle: 'Theo dõi việc sử dụng ứng dụng, giữ riêng dữ liệu tài chính.',
    actions: `<button class="button button-secondary" type="button" data-action="admin-refresh"${loading ? ' disabled' : ''}>${icon('arrows', 17)} Tải lại</button>` }) +
    `<aside class="admin-privacy">${icon('lock', 22)}<div><strong>Quản lý tài khoản, tôn trọng sổ riêng</strong>
      <p>Bạn có thể xem thông tin đăng nhập và hoạt động, tạm dừng hoặc mở lại quyền dùng app. Danh sách này không có số dư, giao dịch, khoản nợ hay ngày sinh. Xem danh sách và đổi quyền đều có nhật ký. Chat và sổ chung vẫn cần quyền tham gia riêng.</p></div></aside>
    ${stats ? `<section class="admin-metrics" aria-label="Thống kê người dùng">${[
      ['Tổng tài khoản', stats.total, 'Gồm tài khoản quản trị'], ['Đang online', stats.online, '7 ngày: ' + stats.active7 + ' · 30 ngày: ' + stats.active30],
      ['Được phép dùng', stats.active, 'Có thể mở sổ của họ'], ['Tạm dừng', stats.suspended, 'Dữ liệu vẫn được giữ'],
    ].map(([title, value, note]) => `<article class="panel"><p>${title}</p><strong${title === 'Đang online' ? ' id="admin-online-count"' : ''}>${formatNumber(value)}</strong><small>${note}</small></article>`).join('')}</section>` : ''}
    <section class="panel admin-panel" aria-busy="${loading}"><header class="panel-head"><div><h2>Người dùng ứng dụng</h2><p>Thông tin quản trị tối thiểu, không theo dõi IP hay vị trí.</p></div></header>
      <form id="admin-filter-form" class="admin-filters"><label>Tìm người dùng<input type="search" name="search" maxlength="80" value="${safe(query.search)}" placeholder="Tên, email hoặc mã người dùng"></label>
        <label>Trạng thái<select name="status">${[['all', 'Tất cả'], ['active', 'Được phép dùng'], ['suspended', 'Tạm dừng']].map(([id, title]) => option(id, title, query.status)).join('')}</select></label>
        <button class="button button-primary" type="submit"${loading ? ' disabled' : ''}>${icon('filter', 16)} Lọc</button>
      </form>
      ${error ? `<div class="form-error" role="alert">${safe(error)}</div>` : ''}
      ${data?.discoveryPending ? '<p class="admin-privacy">Đang bổ sung mã người dùng từ các sổ cũ theo từng đợt nhỏ. Bấm Tải lại để tiếp tục; các con số có thể tăng khi hoàn tất bổ sung.</p>' : ''}
      ${loading ? '<p class="admin-loading" role="status">Đang tải danh sách…</p>' : ''}
      ${data ? `<p class="admin-result-count">${formatNumber(data.total)} người dùng khớp bộ lọc · Trang ${data.page}/${data.pages}</p>
      <div class="admin-table-frame"><table class="admin-table"><thead><tr><th>Người dùng</th><th>Online</th><th>Vai trò</th><th>Lần đầu ghi nhận</th><th>Hoạt động gần nhất</th><th>Trạng thái</th><th>Quyền dùng app</th></tr></thead><tbody>
        ${data.users.map(user => `<tr><td class="admin-user-cell"><strong>${safe(user.displayName || 'Chưa ghi nhận tên')}</strong><code>${adminRef(user.id)}</code>
          <span class="admin-email-mask">${safe(user.email || 'Chưa ghi nhận email')}</span></td>
          <td data-label="Kết nối"><span class="admin-online" data-id="${user.id}"><span class="online-status" data-online="${!!user.online}">${user.online ? 'Online' : 'Offline'}</span></span></td>
          <td data-label="Vai trò"><span class="admin-role${user.isAdmin ? ' admin-owner' : ''}">${user.isAdmin ? 'Quản trị' : 'Người dùng'}</span>${user.isSelf ? '<small class="admin-self">Bạn</small>' : ''}</td>
          <td data-label="Lần đầu ghi nhận">${adminTime(user.firstSeen)}</td><td data-label="Hoạt động gần nhất">${adminTime(user.lastSeen)}</td>
          <td data-label="Trạng thái"><span class="admin-status ${user.status === 'suspended' ? 'admin-suspended' : ''}">${user.status === 'suspended' ? 'Tạm dừng' : 'Được phép dùng'}</span></td>
          <td>${user.isAdmin || user.isSelf ? '<span class="admin-unknown">Tài khoản được bảo vệ</span>' : `<button class="button button-secondary" type="button" data-action="admin-access" data-id="${user.id}"${loading ? ' disabled' : ''}>${user.status === 'suspended' ? 'Mở lại' : 'Tạm dừng'}</button>`}</td></tr>`).join('') || '<tr><td colspan="7">Không tìm thấy người dùng phù hợp.</td></tr>'}
      </tbody></table></div>
      <div class="admin-pagination"><button type="button" class="button button-secondary" data-action="admin-page" data-page="${data.page - 1}"${loading || data.page <= 1 ? ' disabled' : ''}>Trang trước</button><span>${data.page} / ${data.pages}</span>
        <button type="button" class="button button-secondary" data-action="admin-page" data-page="${data.page + 1}"${loading || data.page >= data.pages ? ' disabled' : ''}>Trang sau</button></div>` : ''}
      <p class="budget-hint">Cập nhật: ${data ? adminTime(data.observedAt) : 'đang tải'}. Online dựa trên tín hiệu trong 90 giây gần đây, tự cập nhật mỗi 30 giây khi mở trang; có thể trễ khi đóng hoặc mất mạng. Hoạt động gần nhất được ghi nhận tối đa mỗi 5 phút. Với tài khoản đã có từ trước, tên/email và thời điểm sẽ bổ sung khi họ mở app trở lại; app không đoán lịch sử cũ.</p>
      <details class="birthday-method"><summary>Phạm vi bảo mật</summary><p>Quyền quản trị trong ứng dụng chỉ truy cập thông tin tài khoản nêu trên. Đây là cách phân quyền ở tầng ứng dụng; dữ liệu hiện chưa được mã hóa đầu cuối để ngăn cả người có quyền hạ tầng hoặc database.</p></details>
    </section>
    ${data ? `<section class="panel admin-panel"><header class="panel-head"><div><h2>Nhật ký quản trị</h2><p>30 thao tác gần nhất · Hệ thống giữ tối đa 1.000 mục gần nhất.</p></div></header>
      <ol class="admin-audit">${data.audit.map(event => `<li><div><strong>${safe({ view_users: 'Xem danh sách người dùng', reveal_email: 'Mở email người dùng', suspend_user: 'Tạm dừng quyền sử dụng', restore_user: 'Mở lại quyền sử dụng' }[event.action] || event.action)}</strong>
        <p>${event.mine ? 'Bạn' : 'Quản trị'}${event.subjectId ? ' · ' + adminRef(event.subjectId) : ''}${event.reason ? ' · ' + safe(event.reason) : ''}</p></div><time>${adminTime(event.occurredAt)}</time></li>`).join('')}</ol>
    </section>` : ''}`;
}

export function adminAccessDialog(user) {
  const suspend = user.status === 'active';
  return dialogHead(suspend ? 'Tạm dừng quyền dùng app' : 'Mở lại quyền dùng app', (user.displayName || adminRef(user.id)) + ' · ' + adminRef(user.id)) +
    `<form class="dialog-form" id="admin-access-form" novalidate><p>${suspend ? 'Người dùng này sẽ không mở hoặc sửa sổ trong ứng dụng cho đến khi bạn mở lại quyền.' : 'Người dùng này sẽ mở lại được sổ của họ.'} Dữ liệu tài chính được giữ nguyên.</p>
      <label>Lý do quản trị<textarea name="reason" rows="3" minlength="5" maxlength="200" required placeholder="Nhập lý do, không cần thông tin tài chính cá nhân"></textarea></label>
      <p class="budget-hint">Thao tác được ghi vào nhật ký và có thể đảo lại bằng nút ${suspend ? 'Mở lại' : 'Tạm dừng'}.</p>${dialogError}${dialogActions(suspend ? 'Tạm dừng quyền dùng' : 'Mở lại quyền dùng')}</form>`;
}

export function adminEmailDialog(email, id) {
  return dialogHead('Email đăng nhập', adminRef(id) + ' · Lần mở này đã được ghi nhật ký.') +
    `<div class="dialog-form"><p class="admin-revealed-email">${safe(email || 'Tài khoản chưa có email được ghi nhận.')}</p><p class="budget-hint">Dùng cho hỗ trợ và quản lý tài khoản. Không chia sẻ danh sách email cho người khác.</p><button type="button" class="button button-secondary" data-action="close-dialog">Đóng</button></div>`;
}

function dialogActions(label, destructive = false) {
  return `<div class="dialog-actions"><button class="button button-secondary" type="button" data-action="close-dialog">Hủy</button>
    <button class="button ${destructive ? 'button-danger' : 'button-primary'}" type="submit">${label}</button></div>`;
}

const dialogError = '<div class="form-error" id="dialog-error" role="alert" hidden></div>';

function dateInput(date, today, month) {
  const bounds = month ? monthBounds(month) : { from: '2000-01-01', to: today };
  return `<label>Ngày giao dịch <span class="required">*</span>${dateInputField('date', date, { min: bounds.from, max: bounds.to < today ? bounds.to : today, required: true, label: 'ngày giao dịch' })}</label>`;
}

export function entryDialog(entry, accounts, today, { fixedCostId, debt, salary, month } = {}) {
  const type = entry?.type ?? 'expense';
  const onlyAccount = accounts.length === 1 ? accounts[0].id : '';
  const optionGroup = option('', 'Chọn nguồn tiền', entry?.accountId ?? onlyAccount) +
    accounts.map(account => option(account.id, account.name, entry?.accountId ?? onlyAccount)).join('');
  const linked = fixedCostId || debt || salary;
  const title = fixedCostId ? 'Ghi chi cố định' : debt?.creditCardId ? 'Thanh toán thẻ tín dụng' : debt ? 'Ghi trả nợ' : salary ? 'Ghi lương' :
    !entry?.id && accounts.find(a => a.id === entry?.accountId)?.kind === 'credit' ? entry.categoryId === 'credit-interest' ? 'Ghi lãi / phí thẻ thực tế' : 'Ghi chi bằng thẻ tín dụng' :
    entry?.id ? 'Sửa giao dịch' : entry ? 'Dùng lại khoản chi' : 'Thêm giao dịch';
  return dialogHead(title, debt?.creditCardId ? 'Ghi khoản đã thanh toán từ ví nguồn; toàn bộ số tiền giảm dư nợ, không tính chi tiêu lần hai.' : debt ? 'Nhập khoản đã trả và phần tiền gốc để cập nhật nguồn chi và dư nợ.' : 'Số dư của nguồn tiền sẽ cập nhật khi bạn lưu.') +
    `<form id="entry-form" class="dialog-form" novalidate>
      ${linked ? `<input type="hidden" name="type" value="${type}"><input type="hidden" name="categoryId" value="${entry.categoryId}">` : `<fieldset class="type-toggle"><legend class="sr-only">Loại giao dịch</legend>
        <label><input type="radio" name="type" value="expense" ${type === 'expense' ? 'checked' : ''}><span>${icon('up', 17)} Chi tiêu</span></label>
        <label><input type="radio" name="type" value="income" ${type === 'income' ? 'checked' : ''}><span>${icon('down', 17)} Thu nhập</span></label>
      </fieldset>`}
      <label>${debt ? 'Số tiền đã trả' : 'Số tiền'} <span class="required">*</span>${moneyField('amount', entry?.amount ? formatNumber(entry.amount) : '')}</label>
      ${debt && !debt.creditCardId ? `<label>Phần trả gốc <span class="required">*</span>${moneyField('principal', entry.amount ? formatNumber(Math.min(entry.amount, debt.balance)) : '', 'VD 1.000.000')}
        <small>Chỉ phần này giảm dư nợ. Điền 0 ₫ nếu khoản thanh toán toàn bộ là lãi hoặc phí.</small></label>` : ''}
      <div class="form-grid">
        <label>Nguồn tiền <span class="required">*</span><select name="accountId" required>${optionGroup}</select></label>
        ${linked ? '' : `<label>Danh mục <span class="required">*</span><select name="categoryId" required>${option('', 'Chọn danh mục', entry?.categoryId ?? '')}${categoryOptions(entry?.categoryId ?? '', type)}</select></label>`}
      </div>
      <p class="credit-entry-hint" id="credit-entry-hint" hidden></p><label class="credit-confirm" id="credit-fee-confirm" hidden><input name="interestConfirmed" type="checkbox"><span>Tôi xác nhận đây là lãi/phí đã phát sinh thực tế; lưu sẽ cộng vào dư nợ và chi tiêu.</span></label>
      ${dateInput(entry?.date ?? today, today, month)}
      <label>Ghi chú <small>(không bắt buộc)</small><input type="text" name="note" maxlength="160" value="${safe(entry?.note)}" placeholder="VD Bữa trưa cùng đồng nghiệp" autocomplete="off"></label>
      ${dialogError}
      ${dialogActions(entry?.id ? 'Lưu thay đổi' : linked ? title : 'Lưu giao dịch')}
    </form>`;
}

export function changeCategoryOptions(select, type) {
  select.innerHTML = option('', 'Chọn danh mục', '') + categoryOptions('', type);
}

export function transferDialog({ spending, savings, walletId, amount, withdraw, date, today, month }) {
  const source = withdraw ? savings : spending;
  const destination = withdraw ? spending : savings;
  const choices = (accounts, preferred, showBalance) => {
    const selected = preferred ?? (accounts.length === 1 ? accounts[0].id : '');
    return option('', 'Chọn ví', selected) + accounts.map(account =>
      option(account.id, account.name + (showBalance ? ' · ' + formatMoney(account.balance) : ''), selected)).join('');
  };
  const title = withdraw ? 'Ghi tiền rút từ ví tiết kiệm' : 'Ghi tiết kiệm';
  return dialogHead(title, 'Ghi lại khoản đã chuyển giữa hai ví để cập nhật số dư trong sổ.') +
    `<form id="entry-form" class="dialog-form" novalidate>
      <label>Số tiền <span class="required">*</span>${moneyField('amount', amount ? formatNumber(amount) : '')}</label>
      <label>${withdraw ? 'Ví tiết kiệm' : 'Nguồn chi'} <span class="required">*</span><select name="accountId" required>${choices(source, withdraw ? walletId : undefined, true)}</select></label>
      <label>${withdraw ? 'Nguồn chi nhận tiền' : 'Ví tiết kiệm nhận tiền'} <span class="required">*</span><select name="toAccountId" required>${choices(destination, withdraw ? undefined : walletId, false)}</select></label>
      ${dateInput(date, today, month)}
      <label>Ghi chú <small>(không bắt buộc)</small><input name="note" type="text" maxlength="160" autocomplete="off"></label>
      ${dialogError}
      ${dialogActions(withdraw ? 'Ghi tiền rút' : 'Ghi vào ví tiết kiệm')}
    </form>`;
}

export function goalFields(type, values = {}) {
  const moneyValue = value => typeof value === 'string' ? value : value ? formatNumber(value) : '';
  if (type === 'emergency') return `<label>Chi phí sống mỗi tháng <span class="required">*</span>${moneyField('monthlyExpenses', moneyValue(values.monthlyExpenses), 'VD 10.000.000')}
      <small>Gợi ý ban đầu gồm chi cố định, sinh hoạt và trả nợ tối thiểu. Bạn chỉnh theo nhu cầu thực tế.</small></label>
    <label>Số tháng dự phòng <span class="required">*</span><input type="number" name="reserveMonths" min="1" max="120" value="${safe(values.reserveMonths ?? 12)}"></label>`;
  if (type === 'home') return `<label>Giá nhà dự kiến <span class="required">*</span>${moneyField('homePrice', moneyValue(values.homePrice), 'VD 3.000.000.000')}</label>
    <label>Tỷ lệ vốn muốn tự tích lũy (%) <span class="required">*</span><input type="number" name="ownPercent" min="1" max="100" value="${safe(values.ownPercent ?? 100)}">
      <small>Chọn 100% nếu tích lũy đủ giá nhà, hoặc nhập tỷ lệ vốn tự có bạn dự tính.</small></label>
    <label>Chi phí bổ sung dự kiến ${moneyField('extraCosts', moneyValue(values.extraCosts), 'VD 50.000.000')}<small>Nhập khoản dự tính cho thủ tục, chuyển nhà, sửa chữa và nội thất.</small></label>`;
  return `<label>Số tiền mục tiêu ${moneyField('target', moneyValue(values.target), 'VD 20.000.000')}<small>Có thể để trống nếu chưa đặt mục tiêu.</small></label>`;
}

export function savingsPoolDialog(pool) {
  return dialogHead(pool ? 'Sửa quỹ tổng' : 'Tạo quỹ tổng', 'Gom các sổ tiết kiệm nhỏ vào cùng một ngân hàng hoặc quỹ chung.') +
    `<form id="pool-form" class="dialog-form" novalidate>
      <label>Tên quỹ tổng <span class="required">*</span><input name="name" maxlength="60" required value="${safe(pool?.name)}" placeholder="VD Tiết kiệm Techcombank" autocomplete="off"></label>
      <label>Ngân hàng / nơi gửi <input name="institution" maxlength="80" value="${safe(pool?.institution)}" placeholder="VD Techcombank hoặc Quỹ dự phòng chung" autocomplete="off"></label>
      <p class="budget-hint">Số dư quỹ được cộng từ các sổ nhỏ. Tạo quỹ không ghi nhận thêm tài sản; bạn sẽ nhập tiền vào từng sổ hoặc dùng Ghi gửi chung.</p>
      ${dialogError}${dialogActions(pool ? 'Lưu quỹ tổng' : 'Tạo quỹ tổng')}
    </form>`;
}

export function poolDepositPreview(result, amount, sourceBalance) {
  if (!result) return '<p class="budget-hint">Nhập số tiền để xem cách phân bổ theo Priority trong quỹ này.</p>';
  return `<p class="budget-hint">Tổng gửi chung ${formatMoney(amount)} · Phân bổ theo Priority, sau đó loại mục tiêu và mốc muốn đạt.</p>
    <ul class="pool-books">${result.allocations.map(item => `<li><span>${safe(item.name)}</span><strong>${formatMoney(item.amount)}</strong></li>`).join('')}</ul>
    ${result.unallocated ? '<p class="negative">Còn ' + formatMoney(result.unallocated) + ' chưa có sổ nhận. Hãy thêm sổ nhỏ hoặc tăng mục tiêu trước khi ghi.</p>' : ''}
    ${sourceBalance !== null ? '<p class="' + (sourceBalance < amount ? 'negative' : 'budget-hint') + '">Nguồn chi còn ' + formatMoney(sourceBalance) + (sourceBalance < amount ? ' · Chưa đủ tiền cho khoản gửi này.' : ' · Sau khi gửi còn ' + formatMoney(sourceBalance - amount)) + '</p>' : ''}`;
}

export function poolDepositDialog({ pool, spending, amount, date, today, month }) {
  return dialogHead('Ghi gửi chung · ' + safe(pool.name), 'Một khoản gửi được chia vào các sổ nhỏ trong cùng quỹ. Kiểm tra phân bổ trước khi lưu.') +
    `<form id="pool-deposit-form" class="dialog-form" novalidate>
      <label>Tổng tiền gửi <span class="required">*</span>${moneyField('amount', amount ? formatNumber(amount) : '')}</label>
      <label>Nguồn chi <span class="required">*</span><select name="accountId">${option('', 'Chọn nguồn chi', '')}${spending.map(account => option(account.id, account.name + ' · ' + formatMoney(account.balance), spending.length === 1 ? account.id : '')).join('')}</select></label>
      ${dateInput(date, today, month)}
      <label>Ghi chú<input name="note" maxlength="160" value="${safe('Gửi chung · ' + pool.name)}" autocomplete="off"></label>
      <div class="pool-deposit-preview" id="pool-deposit-preview" aria-live="polite"></div>
      <p class="budget-hint">App chỉ ghi lại khoản đã gửi. Số tiền được trừ khỏi nguồn chi một lần theo tổng phân bổ, không làm tăng hoặc giảm tổng tài sản.</p>
      ${dialogError}${dialogActions('Ghi gửi chung')}
    </form>`;
}

export function accountDialog(account, firstForEntry, savings, defaults = {}) {
  const label = savings ? 'ví tiết kiệm' : 'nguồn tiền';
  const type = account?.goalType ?? defaults.goalType ?? 'custom';
  const data = account?.goalData ?? {};
  const goalValues = { monthlyExpenses: data.monthlyExpenses ?? defaults.monthlyExpenses, reserveMonths: data.months ?? 12,
    homePrice: data.price, ownPercent: data.ownPercent ?? 100, extraCosts: data.extraCosts, target: account?.target };
  const description = firstForEntry ? 'Tạo ' + label + ' rồi tiếp tục ghi giao dịch.' : 'Nhập tên và số dư khi bạn bắt đầu theo dõi ' + label + ' này.';
  return dialogHead((account ? 'Sửa ' : 'Thêm ') + label, description) +
    `<form id="account-form" class="dialog-form" novalidate>
      <label>Tên ${label} <span class="required">*</span><input type="text" name="name" maxlength="60" value="${safe(account?.name)}" placeholder="${savings ? 'VD Quỹ dự phòng' : 'VD Techcombank'}" autocomplete="off" required></label>
      ${savings ? `<input type="hidden" name="kind" value="savings">
        <label>Ngân hàng / quỹ tổng<select name="poolId">${option('', 'Theo dõi riêng', account?.poolId ?? defaults.poolId ?? '')}${(defaults.pools ?? []).map(pool => option(pool.id, pool.name + (pool.institution ? ' · ' + pool.institution : ''), account?.poolId ?? defaults.poolId ?? '')).join('')}</select>
          <small>Chọn để theo dõi như một sổ nhỏ trong quỹ. Đổi nhóm chỉ đổi cách tổng hợp, không ghi chuyển tiền.</small></label>
        <label>Mục đích <span class="required">*</span><input name="purpose" type="text" maxlength="120" value="${safe(account?.purpose ?? defaults.purpose)}" placeholder="VD Dự phòng 12 tháng sinh hoạt" autocomplete="off" required></label>
        <label>Cách đặt mục tiêu<select name="goalType">${GOAL_TYPES.map(goal => option(goal.id, goal.name, type)).join('')}</select></label>
        <div class="goal-fields" id="goal-fields">${goalFields(type, goalValues)}</div>
        <div class="goal-calculation"${type === 'custom' ? ' hidden' : ''}><span>Mục tiêu tính được</span><output data-goal-target aria-live="polite"></output></div>
        ${priorityField(account?.priority ?? 2)}
        <label>Tháng muốn đạt mục tiêu <input type="month" name="deadline" value="${safe(account?.deadline)}"><small>Có thể để trống nếu chưa có mốc thời gian.</small></label>` :
        `<label>Loại nguồn<select name="kind">${WALLET_TYPES.filter(type => type.id !== 'savings' && (defaults.allowCredit !== false && !account || type.id !== 'credit')).map(type => option(type.id, type.name, account?.kind ?? 'bank')).join('')}</select></label>`}
      <label>Số dư ban đầu ${moneyField('startingBalance', account ? formatNumber(account.startingBalance) : '', 'VD 2.500.000')}
        <small>${savings ? 'Nhập tiền đã có sẵn trong ví. Tiền chuyển từ một nguồn chi được ghi ở bước Ghi tiết kiệm.' : 'Để trống nếu số dư ban đầu bằng 0 ₫. Có thể nhập số âm.'}</small>
      </label>
      ${dialogError}
      ${dialogActions(account ? 'Lưu thay đổi' : 'Lưu ' + label)}
    </form>`;
}

export function fixedCostRow(item = {}) {
  return `<div class="fixed-cost-row" data-id="${safe(item.id)}">
    <label>Tên khoản<input type="text" name="fixedName" value="${safe(item.name)}" placeholder="VD Tiền nhà" maxlength="60" autocomplete="off"></label>
    <label>Mỗi tháng ${moneyField('fixedAmount', item.amount ? formatNumber(item.amount) : '', 'VD 5.000.000')}</label>
    <button class="icon-button delete-button" type="button" data-action="remove-fixed-cost" aria-label="Bỏ dòng chi phí" title="Bỏ dòng chi phí">${icon('trash', 17)}</button>
  </div>`;
}

export function recurringBudgetDialog({ month, essentials, items, inheritedTotal, historyMonths, addRow }) {
  return dialogHead('Chi phí cố định hằng tháng', 'Áp dụng từ ' + monthLabel(month).toLowerCase() + ' cho các tháng sau.') +
    `<form id="recurring-budget-form" class="dialog-form" novalidate>
      <fieldset class="fixed-cost-settings">
        <legend>Các khoản chi cố định</legend>
        <p class="budget-hint">Nhập tiền nhà, điện nước, internet và các khoản đều đặn ngoài trả nợ.</p>
        ${inheritedTotal ? '<p class="budget-hint">Dòng tổng cũ giữ số tiền bạn đã dự trù. Nếu tách số tiền đó thành từng khoản, hãy sửa hoặc bỏ dòng tổng trước khi lưu.</p>' : ''}
        ${historyMonths.length ? `<div class="fixed-cost-history">
          <label>Tháng lấy chi phí<select name="costHistoryMonth">${historyMonths.map(period => option(period, monthLabel(period), historyMonths[0])).join('')}</select></label>
          <button class="button button-secondary" type="button" data-action="use-fixed-history">Nạp từ lịch sử</button>
          <small>Nạp lại các dòng chi cố định theo tháng bạn chọn. Bạn có thể sửa trước khi lưu.</small>
        </div>` : ''}
        <div class="fixed-cost-items">${items.map(item => fixedCostRow(item)).join('')}</div>
        <button class="button button-secondary" type="button" data-action="add-fixed-cost" ${items.length >= MAX_FIXED_COSTS ? 'disabled' : ''}>${icon('plus', 16)} Thêm chi phí cố định</button>
        <div class="fixed-cost-total"><span>Tổng chi cố định mỗi tháng</span><output data-fixed-total aria-live="polite">${formatMoney(fixedCostTotal(items))}</output></div>
      </fieldset>
      <label>Tiền chừa cho sinh hoạt ${moneyField('essentials', essentials === null ? '' : formatNumber(essentials), 'VD 4.000.000')}<small>Ăn uống, đi lại và khoản thiết yếu ngoài danh sách. Điền 0 ₫ nếu đã tính đủ.</small></label>
      ${dialogError}
      ${addRow ? `<p class="budget-hint">Bước ghi chi tiếp theo mở cho khoản mới cuối cùng. Bạn có thể ghi các khoản còn lại từ danh sách.</p>
      <div class="dialog-actions">
        <button type="button" class="button button-secondary" data-action="close-dialog">Hủy</button>
        <button type="submit" class="button button-secondary">Lưu dự trù</button>
        <button type="submit" class="button button-primary" value="record">Lưu và ghi chi mới</button>
      </div>` : dialogActions('Lưu dự trù')}
    </form>`;
}

export function debtDialog(debt) {
  return dialogHead(debt ? 'Sửa khoản nợ' : 'Thêm khoản nợ', 'Nhập số còn nợ và số tiền cần trả theo sao kê hoặc lịch trả.') +
    `<form id="debt-form" class="dialog-form" novalidate>${!debt ? '<label>Loại khoản nợ<select name="debtKind"><option value="loan">Khoản vay / nợ khác</option><option value="credit">Thẻ tín dụng</option></select></label>' : '<button type="button" class="button button-secondary" data-action="link-credit" data-id="' + debt.id + '">Liên kết khoản nợ này với một thẻ tín dụng</button>'}
      <label>Tên khoản nợ <span class="required">*</span><input type="text" name="name" maxlength="60" value="${safe(debt?.name)}" placeholder="VD Trả góp điện thoại" autocomplete="off" required></label>
      <label>Dư nợ còn lại <span class="required">*</span>${moneyField('balance', debt ? formatNumber(debt.balance) : '', 'VD 12.000.000')}
        <small>Nhập 0 ₫ khi đã tất toán khoản nợ.</small>
      </label>
      <label>Tối thiểu phải trả mỗi tháng ${moneyField('minimum', debt ? formatNumber(debt.minimum) : '0', 'VD 1.500.000')}
        <small>Nhập 0 ₫ nếu khoản nợ chưa có mức trả tối thiểu cố định.</small>
      </label>
      ${priorityField(debt?.priority ?? 2)}
      <label>Lãi suất năm (%) <input type="text" inputmode="decimal" name="rate" value="${debt?.rateBps == null ? '' : String(debt.rateBps / 100).replace('.', ',')}" placeholder="VD 18,5" maxlength="8" autocomplete="off">
        <small>Điền lãi suất theo thông tin khoản vay. Có thể để trống nếu chưa biết.</small></label>
      ${dialogError}
      ${dialogActions(debt ? 'Lưu thay đổi' : 'Lưu khoản nợ')}
    </form>`;
}

export function advisor({ month, today, demo, advisorMessages }) {
  const prompts = ['Nên ưu tiên trả khoản nợ nào?', 'Nên tiết kiệm mục tiêu nào trước?', 'Quỹ dự phòng đủ sống 1 năm cần bao nhiêu?', 'Muốn mua nhà thì đặt mục tiêu thế nào?'];
  return heading({ eyebrow: 'HỎI ĐÁP VÀ TRA CỨU', title: 'Hỏi về kế hoạch', subtitle: 'Tính từ dữ liệu trong sổ và giải thích cách phân bổ tiền.', actions: monthPicker(month, today) }) +
    demoBanner(demo) + `<section class="panel advisor-panel">
      <p class="budget-hint">Câu trả lời dùng công thức và thứ tự ưu tiên của app, theo số liệu của tháng đang xem. Mức giá nhà và chi phí được lấy từ thông tin bạn nhập.</p>
      <div class="advisor-prompts">${prompts.map(question => `<button type="button" class="button button-secondary" data-action="ask-plan" data-question="${safe(question)}">${safe(question)}</button>`).join('')}</div>
      <div class="advisor-messages" role="log" aria-label="Trao đổi về kế hoạch" aria-live="polite">
        ${advisorMessages.length ? advisorMessages.map(message => `<article class="advisor-message">
          <p class="advisor-question">${safe(message.question)}</p><small>Tính khi hỏi · ${monthLabel(message.month)}</small>
          ${message.answer.paragraphs.map(paragraph => `<p>${safe(paragraph)}</p>`).join('')}
          ${message.answer.goalType ? `<button type="button" class="button button-primary" data-action="new-goal" data-type="${message.answer.goalType}">Lập mục tiêu ${message.answer.goalType === 'home' ? 'mua nhà' : 'quỹ dự phòng'}</button>` : ''}
        </article>`).join('') : '<p class="budget-estimate">Chọn câu hỏi gợi ý hoặc nhập nhu cầu về trả nợ, tiết kiệm, quỹ dự phòng hay mua nhà.</p>'}
      </div>
      <form id="advisor-form" class="advisor-form" novalidate>
        <label>Nhu cầu của bạn<textarea name="question" rows="3" maxlength="500" placeholder="VD Tôi cần quỹ dự phòng đủ sống 12 tháng"></textarea></label>
        <div class="form-error" role="alert" hidden></div>
        <button class="button button-primary" type="submit">${icon('sparkles', 17)} Hỏi kế hoạch</button>
      </form>
      <details class="advisor-sources"><summary>Nguồn tham khảo và cách tính</summary>
        <p>Quỹ dự phòng bằng chi phí sống mỗi tháng nhân số tháng muốn dự phòng. Vốn mua nhà bằng giá dự kiến nhân tỷ lệ tự tích lũy, cộng chi phí bổ sung.</p>
        <p><a href="https://www.consumerfinance.gov/an-essential-guide-to-building-an-emergency-fund/" target="_blank" rel="noopener noreferrer">CFPB · Lập quỹ dự phòng</a></p>
        <p><a href="https://www.consumerfinance.gov/owning-a-home/prepare/determine-your-down-payment/" target="_blank" rel="noopener noreferrer">CFPB · Chuẩn bị vốn mua nhà</a></p>
        <p><a href="https://files.consumerfinance.gov/f/documents/cfpb_your-money-your-goals_debt-action-plan_tool_2018-11.pdf" target="_blank" rel="noopener noreferrer">CFPB · Hai cách ưu tiên trả nợ</a></p>
      </details>
    </section>`;
}

export function deleteDialog({ kind, label, restoresDebt }) {
  if (kind === 'pool') return dialogHead('Xóa quỹ tổng?', `Quỹ “${safe(label)}” sẽ được bỏ khỏi danh sách. Chỉ xóa được quỹ không còn sổ nhỏ.`) +
    `<form id="delete-form" class="dialog-form">${dialogError}${dialogActions('Xóa quỹ tổng', true)}</form>`;
  if (kind === 'debt') {
    return dialogHead('Xóa khoản nợ?', `Khoản nợ “${safe(label)}” sẽ bị xóa khỏi danh sách.`) +
      `<form id="delete-form" class="dialog-form">${dialogError}${dialogActions('Xóa', true)}</form>`;
  }
  const isEntry = kind === 'entry';
  const title = isEntry ? 'Xóa giao dịch?' : 'Xóa nguồn tiền?';
  const description = isEntry
    ? `Giao dịch “${safe(label)}” sẽ bị xóa và ${restoresDebt ? 'số dư cùng dư nợ gốc' : 'số dư'} sẽ được tính lại.`
    : `Nguồn tiền “${safe(label)}” sẽ bị xóa khỏi sổ. Chỉ có thể xóa nguồn chưa có giao dịch.`;
  return dialogHead(title, description) + `<form id="delete-form" class="dialog-form">${dialogError}${dialogActions('Xóa', true)}</form>`;
}

export function monthDialog(month, today) {
  const currentYear = Number(today.slice(0, 4));
  const months = Array.from({ length: 12 }, (_, index) => day(index + 1));
  const years = Array.from({ length: currentYear - 1999 }, (_, index) => String(currentYear - index));
  return dialogHead('Chọn tháng', 'Xem lịch sử thu chi hoặc kế hoạch của tháng khác.') +
    `<form id="month-form" class="dialog-form">
      <div class="form-grid">
        <label>Tháng<select name="number">${months.map(number => option(number, 'Tháng ' + number, month.slice(-2))).join('')}</select></label>
        <label>Năm<select name="year">${years.map(year => option(year, year, month.slice(0, 4))).join('')}</select></label>
      </div>
      ${dialogError}
      ${dialogActions('Áp dụng')}
    </form>`;
}

export function defaultFilters(month) {
  if (!isMonth(month)) return {};
  const { from, to } = monthBounds(month);
  return { from, to };
}
