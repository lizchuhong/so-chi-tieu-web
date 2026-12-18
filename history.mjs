import {fromOriginal,validate} from './ledger.mjs?r=31595cd3f1653949c962';
import {unlock} from './vault.mjs?r=31595cd3f1653949c962';

export async function readHistory(file,password) {
  if(!file || file.size>32*1024*1024) throw Error('Chọn tệp JSON của sổ, tối đa 32 MB.');
  let data;
  try { data=JSON.parse((await file.text()).replace(/^\uFEFF/,'')); }
  catch { throw Error('Không đọc được tệp JSON. Hãy kiểm tra lại bản sao.'); }
  if(['sct-device-1','sct-gzip-1'].includes(data?.format)) {
    if(!password) throw Error('Nhập mật khẩu của bản sao đã mã hóa.');
    return (await unlock(data,password)).book;
  }
  if(!data || data.format!=null || !Array.isArray(data.accounts) || !Array.isArray(data.entries))
    throw Error('Hãy chọn JSON toàn sổ hoặc dữ liệu sổ cá nhân cũ.');
  return fromOriginal(data);
}

const label=x=>x.name?.normalize('NFC').trim().toLowerCase();
const txn=x=>JSON.stringify([x.accountId,x.toAccountId||'',x.type,x.date,x.amount,x.categoryId,x.debtId||'',x.fixedCostId||'',x.principal??0,(x.note??'').trim()]);
const fixed=x=>x.fixedCostId && x.date.slice(0,7)+'/'+x.fixedCostId;
export function summary({entries,accounts,debts}) {
  const date=entries.reduce((d,e)=>e.date>d?e.date:d,'');
  return {accounts:accounts.length, entries:entries.length, debts:debts.length, last:date?date.split('-').reverse().join('/'):'Chưa có'};
}

// Build an additive proposal only. Never replay postings against a stored debt balance.
export function supplement(current,source) {
  const next=structuredClone(current), target=next.ledger, old=validate(structuredClone(source)).ledger;
  const removed=new Set(current.removed);
  const report={before:summary(target),source:summary(old),skipped:0,duplicates:0,added:0,changedIds:0,deleted:0};
  const skip=()=>{report.skipped++;};
  function insert(key,row){target[key].push(row);report.added++;}
  function missing(key,row) {
    if(removed.has(row.id)){report.deleted++;return false;}
    if(target[key].some(r=>r.id===row.id)) return false;
    if(!label(row) || target[key].some(r=>label(r)===label(row))){skip();return false;}
    return true;
  }
  for(const pool of old.savingsPools) if(missing('savingsPools',pool)) insert('savingsPools',pool);
  const usable=new Set();
  for(const wallet of old.accounts) {
    if(wallet.kind==='credit') continue;
    const same=target.accounts.find(w=>w.id===wallet.id);
    if(same) {
      if(same.kind===wallet.kind && !removed.has(wallet.id)) usable.add(wallet.id);
      else skip();
      continue;
    }
    if(!missing('accounts',wallet)) continue;
    if(wallet.poolId && !target.savingsPools.some(p=>p.id===wallet.poolId)){skip();continue;}
    insert('accounts',wallet);
    usable.add(wallet.id);
  }
  for(const key of ['plans','recurringBudgets']) {
    const months=new Set(target[key].map(r=>r.month));
    for(const row of old[key]) if(!months.has(row.month)) insert(key,row);
  }
  const ids=new Map(target.entries.map(e=>[e.id,e]));
  const existing=new Set(target.entries.map(txn));
  const fixedCosts=new Set(target.entries.map(fixed).filter(Boolean));
  const newDebts=new Set(),newCards=new Set();
  // Only bring in a new liability together with its complete, consistent history.
  for(const debt of old.debts) {
    if(!missing('debts',debt)) continue;
    const card=old.creditCards.find(c=>c.debtId===debt.id);
    const account=card && old.accounts.find(a=>a.id===card.id);
    if(card && (!account || account.kind!=='credit' || !missing('accounts',account))) {skip();continue;}
    if(debt.creditCardId && debt.creditCardId!==card?.id){skip();continue;}
    const linked=old.entries.filter(e=>e.debtId===debt.id || (card && (e.creditCardId===card.id || e.accountId===card.id)));
    const adjustments=card?old.creditAdjustments.filter(a=>a.cardId===card.id):[];
    if(linked.some(e=>removed.has(e.id)||ids.has(e.id)||existing.has(txn(e))||fixedCosts.has(fixed(e))
        || (!usable.has(e.accountId) && e.accountId!==card?.id) || (e.creditCardId && e.creditCardId!==card?.id)
        || (e.debtId && e.debtId!==debt.id) || e.toAccountId)
        || adjustments.some(a=>removed.has(a.id)||target.creditAdjustments.some(b=>b.id===a.id))) {skip();continue;}
    insert('debts',debt);newDebts.add(debt.id);
    if(card){
      insert('accounts',account);insert('creditCards',card);newCards.add(card.id);
      for(const a of adjustments) insert('creditAdjustments',a);
    }
  }
  for(const e of old.entries) {
    if(removed.has(e.id)){report.deleted++;continue;}
    const match=ids.get(e.id);
    if(match){
      if(txn(match)===txn(e)) report.duplicates++;
      else report.changedIds++;
      continue;
    }
    if(!usable.has(e.accountId) && !newCards.has(e.accountId) ||
       e.toAccountId && !usable.has(e.toAccountId) ||
       e.debtId && !newDebts.has(e.debtId) ||
       e.creditCardId && !newCards.has(e.creditCardId) ||
       existing.has(txn(e)) || fixedCosts.has(fixed(e))) {skip();continue;}
    insert('entries',e);
    if(e.fixedCostId) fixedCosts.add(fixed(e));
  }
  if(!next.wealth.plan && source.wealth.plan){
    next.wealth=structuredClone(source.wealth);report.added++;
  }
  target.entries.sort((a,b)=>b.date.localeCompare(a.date));
  report.after=summary(target);
  return {next:validate(next),report};
}
