// Dates have already passed the ledger's calendar validation. Compare ISO dates
// against the same Vietnam day used for entering transactions.
export function latestDate(entries,today){
  let last='';
  for(const {date} of entries)if(date<=today && date>last)last=date;
  return last;
}

export const hasHistoryView=route=>route==='overview'||route==='transactions';

export function openingMonth(entries,today,route){
  const last=hasHistoryView(route) && latestDate(entries,today);
  return (last || today).slice(0,7);
}

export function historyStrip(entries,today,month,route){
  if(!entries.length || !hasHistoryView(route))return '';
  const last=latestDate(entries,today),recent=last.slice(0,7),current=today.slice(0,7);
  const label=period=>period.slice(5)+'/'+period.slice(0,4);
  const jump=(period,title)=>'<button type="button" data-action="book-month" data-period="'+period+'">'+title+'</button>';
  const info=last?' · Gần nhất '+last.split('-').reverse().join('/'):'';
  const goBack=recent && recent!==month?jump(recent,'Xem tháng '+label(recent)):'';
  const goNow=month===current?'':jump(current,'Tháng hiện tại');
  const count=entries.length+' giao dịch';
  return '<section class="book-history" aria-label="Dữ liệu toàn sổ"><div><strong>Toàn sổ · '+count+
    '</strong><span>'+info+'</span></div><div class="book-links">'+goBack+goNow+
    '<button type="button" data-action="book-transfer">Chuyển máy</button></div></section>';
}
