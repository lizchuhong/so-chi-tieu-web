// The ledger already validates ISO dates. Use the same Vietnam date as the entry form.
export function latestDate(entries,today){
  let last='';
  for(const {date} of entries)if(date<=today && date>last)last=date;
  return last;
}

export const hasHistoryView=route=>route==='overview'||route==='transactions';

// This is a browser preference only. Never create a transaction or alter the
// encrypted book (or its previous backup) when changing a view.
const key='sct:pages:follow-current:v1';
let sessionOnly=false;
export function followsCalendar(){
  try{return sessionOnly || localStorage.getItem(key)==='1';}
  catch{return sessionOnly;}
}
export function rememberCalendar(){
  sessionOnly=true;
  try{localStorage.setItem(key,'1');return true;}
  catch{return false;}
}

export function openingMonth(entries,today,route,follow=false){
  const last=!follow && hasHistoryView(route) && latestDate(entries,today);
  return (last || today).slice(0,7);
}

const label=period=>period.slice(5,7)+'/'+period.slice(0,4);
export function monthMessage(entries,period,remembered){
  const count=entries.filter(e=>e.date.slice(0,7)===period).length;
  return 'Đã mở từ 01/'+label(period)+' · '+(count?'Đã giữ '+count+' giao dịch trong tháng.':'Chưa có giao dịch trong tháng.')+
    (remembered?'':' Chỉ nhớ trong lần mở này.');
}

export function historyStrip(entries,today,month,route){
  if(!hasHistoryView(route))return '';
  const last=latestDate(entries,today),recent=last.slice(0,7);
  const info=last?' · Gần nhất '+last.split('-').reverse().join('/'):'';
  const goBack=recent && recent!==month?'<button type="button" data-action="book-month" data-period="'+recent+'">Xem tháng '+label(recent)+'</button>':'';
  return '<section class="book-history" aria-label="Dữ liệu toàn sổ"><div class="book-stats"><strong>Toàn sổ · '+entries.length+
    ' giao dịch</strong><span>'+info+'</span><div class="book-links">'+goBack+
    '<button type="button" data-action="book-transfer">Chuyển máy</button></div></div>'+
    '<button type="button" class="start-month" data-action="start-month"><strong>Bắt đầu tháng mới</strong>'+
    '<span>Từ 01/'+label(today)+'</span></button></section>';
}
