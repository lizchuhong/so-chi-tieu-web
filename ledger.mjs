import { balancesFor, categoriesById, isDate, isMoney, isMonth, MAX_MONEY, MAX_ENTRIES,
  MAX_ACCOUNTS, MAX_DEBTS, poolDepositAllocations, recurringBudgetForMonth, recurringItems, todayInVietnam, WALLET_TYPES } from './finance.mjs?r=250580d1b3d68ace0363';
import { wealthPlan } from './wealth-plan.mjs?r=250580d1b3d68ace0363';
import { creditCardSummary, creditDateError } from './credit-finance.mjs?r=250580d1b3d68ace0363';
import { validPalette } from './appearance.mjs?r=250580d1b3d68ace0363';

const lists = ['accounts','entries','debts','plans','recurringBudgets','savingsPools','creditCards','creditAdjustments'];
const byId = (list,id) => list.find(r => r.id === id);
const validId = id => typeof id === 'string' && /^[a-zA-Z0-9_-]{1,96}$/u.test(id);
const signed = n => Number.isSafeInteger(n) && Math.abs(n) <= MAX_MONEY;
function check(ok, message = 'Dữ liệu sổ không hợp lệ.', status = 422) {
  if (!ok) throw Object.assign(new Error(message), {status});
}
function revision(a,b) {
  check((a ?? 0) === (b ?? 0), 'Sổ đã thay đổi. Hãy tải lại trước khi lưu.',409);
}
export function blankBook() {
  return {format:1, ledger:{started:true, ...Object.fromEntries(lists.map(k=>[k,[]]))},
    wealth:{plan:null,revision:0}, removed:[], receipts:[]};
}

// Accept only the private ledger shape. Never import sessions, roles, users or server settings.
export function fromOriginal(state) {
  const book=blankBook();
  for(const key of lists) {
    if(state[key] !== undefined || lists.indexOf(key)<5) book.ledger[key]=structuredClone(state[key]);
  }
  if (state.appearance) book.ledger.appearance=structuredClone(state.appearance);
  return validate(book);
}
export function validate(book) {
  check(book?.format===1 && book.ledger?.started===true && Array.isArray(book.removed) && Array.isArray(book.receipts));
  const s=book.ledger;
  for (const k of lists) {
    const monthRows=['recurringBudgets','plans'].includes(k);
    check(Array.isArray(s[k]) && s[k].every(v=>v && (monthRows?isMonth(v.month):validId(v.id))));
    check(new Set(s[k].map(r=>monthRows?r.month:r.id)).size===s[k].length);
  }
  check(s.accounts.length<=MAX_ACCOUNTS && s.entries.length<=MAX_ENTRIES && s.debts.length<=MAX_DEBTS);
  // Check unescaped structural fields before passing the snapshot to the original rendering modules.
  for (const k of lists) for (const v of s[k]) {
    for(const [key,value] of Object.entries(v)) {
      if (value==null) continue;
      if (key.endsWith('Id')) check(validId(value));
      if (['priority','rateBps','balance','minimum','scheduledMinimum','startingBalance','amount','principal','revision','target','creditBalance','statementBalance','statementPaid','minimumPayment','interestDays','debtRevision','openingBalance','creditLimit','adjustmentTotal','debtTarget','debt','essentials','income','fixed'].includes(key)) check(Number.isSafeInteger(value));
      if (['name','note','reason','institution','purpose'].includes(key)) check(typeof value==='string' && value.length<2048);
    }
  }
  const wallets=new Map(s.accounts.map(a=>[a.id,a]));
  for(const a of s.accounts) {
    check(typeof a.name==='string' && signed(a.startingBalance) && WALLET_TYPES.some(w=>w.id===a.kind));
    if(a.poolId) check(byId(s.savingsPools,a.poolId));
    if(a.kind==='credit') check(byId(s.creditCards,a.id));
    if(a.deadline) check(isMonth(a.deadline));
    if(a.kind==='savings') check(['custom','home','emergency'].includes(a.goalType) && a.goalData && Object.values(a.goalData).every(n=>n==null||Number.isFinite(n)));
  }
  for(const d of s.debts) check(isMoney(d.balance) && isMoney(d.minimum));
  for(const c of s.creditCards) check(wallets.get(c.id)?.kind==='credit' && byId(s.debts,c.debtId)?.balance===c.balance
    && isMoney(c.balance) && isDate(c.openingDate) && (!c.statementDate||isDate(c.statementDate)) && (!c.dueDate||isDate(c.dueDate)));
  for(const b of s.recurringBudgets) check(Array.isArray(b.items) && b.items.every(i=>(!i.id||validId(i.id)) && isMoney(i.amount,1)));
  for(const e of s.entries) {
    check(wallets.has(e.accountId) && isMoney(e.amount,1) && isDate(e.date) && categoriesById.get(e.categoryId)?.type===e.type);
    if(e.type==='transfer') check(wallets.has(e.toAccountId) && e.accountId!==e.toAccountId);
    for(const k of ['debtId','fixedCostId','creditCardId']) if(e[k]) check(validId(e[k]));
  }
  if (s.appearance) check(validPalette(s.appearance.palette) && (!s.appearance.birthDate || isDate(s.appearance.birthDate) || /^\d{4}-\d{2}-\d{2}$/.test(s.appearance.birthDate)));
  check(Number.isSafeInteger(book.wealth?.revision) && book.wealth.revision>=0);
  if(book.wealth.plan) book.wealth.plan=wealthPlan.normalize(book.wealth.plan);
  return book;
}

function matchCard(s,c) {
  const d=byId(s.debts,c.debtId), a=byId(s.accounts,c.id);
  check(isMoney(c.balance) && (c.creditLimit==null || c.balance<=c.creditLimit),'Kiểm tra lại dư nợ và hạn mức thẻ.');
  Object.assign(a,{name:c.name,creditBalance:c.balance,creditDebtId:d.id});
  Object.assign(d,{name:c.name,creditCardId:c.id,balance:c.balance,minimum:Math.min(c.minimumPayment,c.balance),priority:c.priority,rateBps:c.rateBps});
  c.debtRevision=d.revision;
}
function changeCard(s,b,create) {
  const old=byId(s.creditCards,b.id);
  check(create?!old:old,'Thẻ đã thay đổi.',409);
  const debtId=old?.debtId || b.existingDebtId || crypto.randomUUID();
  const d=byId(s.debts,debtId);
  revision(old?.revision,b.revision);
  revision(d?.revision,b.debtRevision);
  check(!create || !s.creditCards.some(c=>c.debtId===debtId),'Nợ đã gắn với một thẻ.');
  check(!s.accounts.some(a=>a.id!==b.id && a.name.toLowerCase()===b.name.trim().toLowerCase()),'Nguồn tiền đã tồn tại.');
  const dateError=creditDateError(b); check(!dateError,dateError?.message);
  const c=old ?? {id:b.id,debtId,openingBalance:b.openingBalance,openingDate:b.openingDate,
    balance:b.openingBalance,adjustmentTotal:0,revision:0};
  if(!old) {
    if(d) check(d.balance===b.openingBalance);
    else s.debts.push({id:debtId,revision:0});
    s.accounts.push({id:b.id,kind:'credit',startingBalance:0,revision:1});
    s.creditCards.push(c);
  }
  for(const key of ['name','priority','rateBps','creditLimit','statementDate','dueDate','statementBalance','minimumPayment','interestMode','interestDays']) c[key]=b[key];
  c.statementPaid=s.entries.filter(e=>e.creditCardId===c.id && e.creditKind==='payment' && e.date>=c.statementDate).reduce((n,e)=>n+e.amount,0);
  c.revision++;
  byId(s.debts,debtId).revision++;
  matchCard(s,c);
}
function adjust(s,b) {
  const c=byId(s.creditCards,b.id);
  check(c && c.balance===b.expectedBalance && b.reason?.trim(),'Cần kiểm tra lại số dư thẻ.');
  revision(c.revision,b.revision); revision(c.debtRevision,b.debtRevision);
  const {statementRemaining,minimumRemaining}=creditCardSummary(c,s.entries);
  s.creditAdjustments.unshift({id:b.actionId,cardId:c.id,previousBalance:c.balance,balance:b.balance,
    previousStatementRemaining:statementRemaining,previousMinimumRemaining:minimumRemaining,
    reason:b.reason,date:todayInVietnam(),createdAt:new Date().toISOString()});
  c.adjustmentTotal+=b.balance-c.balance;
  c.statementBalance-=Math.max(0,statementRemaining-b.balance);
  c.minimumPayment-=Math.max(0,minimumRemaining-b.balance);
  c.balance=b.balance; c.revision++; byId(s.debts,c.debtId).revision++;
  matchCard(s,c);
}

function post(s,e,sign) {
  const src=byId(s.accounts,e.accountId);
  check(src && e.date<=todayInVietnam() && isMoney(e.amount,1),'Kiểm tra lại số tiền và ngày ghi sổ.');
  if(sign>0 && e.fixedCostId) {
    const month=e.date.slice(0,7);
    check(recurringItems(recurringBudgetForMonth(s.recurringBudgets,month)).some(i=>i.id===e.fixedCostId)
      && !s.entries.some(r=>r.fixedCostId===e.fixedCostId && r.date.startsWith(month)),'Khoản cố định không còn hoặc đã ghi tháng này.');
  }
  if(e.type==='transfer') {
    const other=byId(s.accounts,e.toAccountId);
    check(other && (src.kind==='savings')!==(other.kind==='savings') && ![src.kind,other.kind].includes('credit'));
    const source=sign>0?src:other;
    check(byId(balancesFor(s.accounts,s.entries), source.id).balance >= e.amount,'Nguồn chuyển không đủ tiền.');
  }
  const c=s.creditCards.find(x=>x.id===src.id || x.debtId===e.debtId);
  if(c) {
    const charge=src.id===c.id;
    check(e.type==='expense' && e.date>=c.openingDate && (charge ? !e.debtId && e.categoryId!=='debt' : e.principal===e.amount),'Kiểm tra giao dịch và ngày mở thẻ.');
    if(sign>0 && e.categoryId==='credit-interest') check(e.interestConfirmed,'Hãy xác nhận lãi, phí đã phát sinh.');
    e.creditCardId=c.id; e.creditKind=charge?'charge':'payment';
    c.balance+=sign*(charge?e.amount:-e.amount);
    c.revision++; byId(s.debts,c.debtId).revision++;
    matchCard(s,c);
  } else if(e.debtId) {
    const d=byId(s.debts,e.debtId);
    check(d && isMoney(e.principal) && e.principal<=e.amount && isMoney(d.balance-sign*e.principal),'Hãy kiểm tra lại dư nợ.');
    d.scheduledMinimum??=d.minimum;
    d.balance-=sign*e.principal; d.minimum=Math.min(d.scheduledMinimum,d.balance); d.revision++;
  }
}
function record(book,k,method,b) {
  const s=book.ledger, rows=s[k], old=byId(rows,b.id);
  check(validId(b.id) && !book.removed.includes(b.id),'Bản ghi không còn hiệu lực.',409);
  if(method==='POST' && old) {
    check(Object.keys(b).every(key=>key==='revision' || JSON.stringify(b[key])===JSON.stringify(old[key])),'Trùng mã bản ghi.',409);
    return;
  }
  check(method==='POST'||old,'Không tìm thấy bản ghi.',409);
  revision(old?.revision,b.revision);
  if(k==='accounts') check(old?.kind!=='credit','Hãy quản lý thẻ trong phần thẻ tín dụng.');
  if(method==='DELETE') {
    if(k==='accounts') check(!s.entries.some(e=>[e.accountId,e.toAccountId].includes(b.id)),'Nguồn tiền đã có giao dịch.');
    if(k==='debts') check(!old.creditCardId && !s.entries.some(e=>e.debtId===b.id),'Khoản nợ đang liên kết với thẻ hoặc giao dịch.');
    if(k==='savingsPools') check(!s.accounts.some(a=>a.poolId===b.id),'Quỹ vẫn có sổ nhỏ.');
    if(k==='entries') post(s,old,-1);
    rows.splice(rows.indexOf(old),1); book.removed.push(b.id);
    return;
  }
  const item={...b,revision:(old?.revision??0)+1};
  if(k==='entries') {
    if(old) {
      check(!old.fixedCostId && !old.debtId && !old.toAccountId,'Cần xóa và ghi lại giao dịch liên kết.');
      post(s,old,-1);
    }
    post(s,item,1);
  } else {
    check(item.name?.trim() && !rows.some(r=>r.id!==item.id && r.name.toLowerCase()===item.name.trim().toLowerCase()),'Tên đã có hoặc để trống.');
    if(old?.creditCardId) {
      const c=byId(s.creditCards,old.creditCardId);
      Object.assign(item,old,{priority:b.priority,revision:old.revision+1}); c.priority=b.priority; c.debtRevision=item.revision;
    }
  }
  if(old) rows[rows.indexOf(old)]=item; else if(k==='entries') rows.unshift(item); else rows.push(item);
  if(k==='entries') rows.sort((a,b)=>b.date.localeCompare(a.date));
}

export function change(current,path,method,input={}) {
  const book=structuredClone(current), s=book.ledger, b=structuredClone(input);
  const receipt=b.actionId || (path==='pool-deposits'?b.id:null);
  if(receipt && book.receipts.includes(receipt)) return book;
  if(path==='wealth-plan') {
    revision(book.wealth.revision,b.revision);
    book.wealth={plan:wealthPlan.normalize(b.plan),revision:b.revision+1};
  } else if(path==='appearance') {
    revision(s.appearance?.revision,b.revision);
    s.appearance={...b,revision:b.revision+1};
  } else if(['plans','debt-plan','recurring-budget'].includes(path)) {
    const fixed=path==='recurring-budget', rows=fixed?s.recurringBudgets:s.plans;
    const old=rows.find(r=>r.month===b.month);
    revision(old?.revision,b.revision);
    if(!old) rows.push(fixed?{...b,revision:1}:{income:0,fixed:0,debt:0,essentials:null,...b,revision:1});
    else Object.assign(old,b,{revision:b.revision+1});
  } else if(path==='pool-deposits') {
    const parts=poolDepositAllocations(balancesFor(s.accounts,s.entries),b.poolId,b.amount,b.date.slice(0,7));
    check(!parts.unallocated && JSON.stringify(parts.allocations.map(({accountId,amount,revision})=>({accountId,amount,revision})))===JSON.stringify(b.parts),'Phân bổ đã thay đổi.',409);
    for(const part of b.parts) record(book,'entries','POST',{id:crypto.randomUUID(),type:'transfer',categoryId:'savings-transfer',amount:part.amount,accountId:b.accountId,toAccountId:part.accountId,date:b.date,note:b.note});
  } else if(path==='credit-cards') changeCard(s,b,method==='POST');
  else if(path==='credit-reconciliations') adjust(s,b);
  else if(['accounts','savings-pools','entries','debts'].includes(path)) record(book,path==='savings-pools'?'savingsPools':path,method,b);
  else check(path==='start','Tính năng này cần mở sổ đồng bộ.');
  if(receipt) book.receipts.push(receipt);
  return validate(book);
}
