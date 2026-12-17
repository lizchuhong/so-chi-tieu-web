import {derive,seal,storage,unlock,readWithKey} from './vault.mjs?r=bf996c779779f445f63e';
import {blankBook,change} from './ledger.mjs?r=bf996c779779f445f63e';
import {todayInVietnam} from './finance.mjs?r=bf996c779779f445f63e';
import {readHistory,supplement,summary} from './history.mjs?r=bf996c779779f445f63e';
import {historyDialog} from './history-dialog.mjs?r=bf996c779779f445f63e';
import {enabled,enableSync,receiveBook} from './firebase.mjs?r=bf996c779779f445f63e';

const $=q=>document.querySelector(q);
const gate=$('#device-gate'), status=$('#sync-status');
const archive='<details class="recovery"><summary>Chưa có tệp sao lưu?</summary><p>Nếu từng dùng Đồng bộ riêng, <a href="https://so-chi-tieu-dong-bo-rieng.diep-chu-6385.chatgpt.site/" rel="noopener noreferrer" target="_blank">lấy tệp JSON đã mã hóa trong kho cũ</a> một lần, rồi quay lại đây. Dùng mật khẩu lúc tạo bản sao.</p></details>';
const local='Đã lưu trên máy này';
let db,box,keys,book,view,working=false,sync,changes=0;
const stale=async()=> (await db.read())?.box!==box?.box;
const session={
  handle:'trên máy này',get revision(){return changes+1;},stale,
  prepareUpdate(incoming){
    const before=box,{report,next}=supplement(book,incoming);
    return {report,async apply(){
      if(working || before!==box || !report.added)throw Error('Hãy kiểm tra lại bản nhập trước khi lưu.');
      await save(next);
    }};
  },
  async verifyImport(){if(await stale())throw Error('Sổ ở tab khác đã thay đổi.');}
};
async function save(next,access=keys,encrypted=null,fromCloud=false){
  if(working)throw Error('Đang lưu. Hãy thử lại sau.');
  working=true;
  try {
    const value=encrypted||await seal(next,access);
    await db.write(value,box);
    box=value;keys=access;book=next;changes++;
    status.textContent=local;
  }finally{working=false;}
  if(sync && !fromCloud)sync.schedule();
}
function download(value=box){
  if(!value)throw Error('Chưa có bản lưu liền trước.');
  const url=URL.createObjectURL(new Blob([JSON.stringify(value)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;
  a.download='So-Chi-Tieu-'+todayInVietnam()+'-'+value.iv.replace(/[^a-z0-9]/gi,'').slice(0,6)+'.json';
  a.click();setTimeout(()=>URL.revokeObjectURL(url),20000);
}
function pass(label,name='pass',fresh=false){
  return `<label for="p-${name}">${label}</label><div class="secret"><input type="password" required autocapitalize="none" spellcheck="false" minlength="10" maxlength="512" id="p-${name}" name="${name}" autocomplete="${fresh?'new':'current'}-password"><button type="button" aria-label="Hiện mật khẩu" data-reveal>Hiện</button></div>`;
}
function show(mode,received=null) {
  const existing=!!box,create=mode==='create',backup=mode==='restore',raw=mode==='original',first=create||raw;
  const title=received?'Nhận sổ từ Google':existing?'Mở sổ của bạn':create?'Tạo sổ trên máy':backup?'Nhập bản sao đã mã hóa':raw?'Nhập dữ liệu JSON cũ':'Mở Sổ Chi Tiêu';
  const file='<label>Chọn tệp JSON<input name="copy" type="file" accept=".json,application/json" required></label>';
  const forms=mode==='choose'?`
    ${enabled?'<button type="button" id="receive" class="book-action">Nhận sổ từ Google</button>':''}
    <button type="button" data-mode="restore" class="book-action">Mở bản sao đã mã hóa</button>
    <button type="button" data-mode="original" class="book-action secondary">Nhập JSON cũ chưa mã hóa</button>
    <button type="button" data-mode="create" class="text-action">Tạo sổ mới</button>${archive}`:`
    <form id="gate-form" method="post">
    ${backup||raw?file:''}
    ${pass(first?'Đặt mật khẩu sổ':backup?'Mật khẩu của bản sao':'Mật khẩu sổ','pass',first)}
    ${first?pass('Nhập lại mật khẩu','repeat',true)+'<p class="book-hint">Tối thiểu 10 ký tự. Hãy giữ mật khẩu và bản sao ở nơi riêng tư.</p>':''}
    <button class="book-action" type="submit">${backup||raw||received?'Kiểm tra bản nhập':create?'Tạo và mở sổ':'Mở sổ'}</button>
    </form>${existing?'<p class="book-hint">Để bổ sung từ tệp khác, mở sổ rồi chọn <b>Cập nhật dữ liệu cũ</b>.</p>':'<button class="text-action" type="button" data-mode="choose">Quay lại</button>'}`;
  gate.innerHTML=`<div class="account-frame"><section class="account-art">
    <div class="brand-lockup"><img src="./icon.svg" width="43" height="43" alt="">Sổ Chi Tiêu</div>
    <img class="book-art" src="./art/three-blessings.png" width="220" alt="">
    <div class="account-copy"><span>TÍCH LŨY DÀI HẠN</span><h2>Kế hoạch 20 tỷ</h2><p>Theo dõi thu chi, tiền dành dụm và mức đầu tư từ lương mỗi tháng.</p></div>
    </section><section class="account-panel"><h1>${title}</h1><p class="account-sub">${existing?'Sổ đã mã hóa trên trình duyệt này.':mode==='choose'?'Nếu đã có sổ, hãy mở bản sao để giữ các giao dịch cũ.':raw?'Chọn tệp JSON sổ cá nhân v24. Tệp sẽ được mã hóa trước khi lưu.':first?'Dữ liệu sẽ được mã hóa ngay trên thiết bị này.':'Mật khẩu được dùng để mở sổ ngay trên thiết bị này.'}</p>
    ${forms}<p class="login-error" role="alert"></p>
    <a class="goal-entry" href="#ke-hoach" id="open-goal">Xem thử kế hoạch 20 tỷ</a></section></div>`;
  const error=gate.querySelector('[role=alert]');
  for(const b of gate.querySelectorAll('[data-mode]')) b.onclick=()=>show(b.dataset.mode);
  for(const b of gate.querySelectorAll('[data-reveal]')) b.onclick=()=>{
    const input=b.previousElementSibling;
    input.type=input.type==='password'?'text':'password';
    b.textContent=input.type==='password'?'Hiện':'Ẩn';
    b.setAttribute('aria-label',b.textContent+' mật khẩu');
  };
  const form=$('#gate-form');
  async function submit(task){
    for(const e of gate.querySelectorAll('button,input'))e.disabled=true;
    error.textContent='';
    try{await task();}catch(e){error.textContent=e.message;}
    finally{for(const e of gate.querySelectorAll('button,input')) e.disabled=false;}
  }
  if($('#receive'))$('#receive').onclick=()=>submit(async()=>show('received',await receiveBook()));
  if(form)form.onsubmit=e=>{
    e.preventDefault();
    const fields=form.elements,pw=fields.pass.value;
    if(first && pw!==fields.repeat.value){error.textContent='Hai mật khẩu chưa khớp.';return;}
    return submit(async()=>{
      if(existing) ({keys,book}=await unlock(box,pw));
      else if(create)await save(blankBook(),await derive(pw));
      else {
        let next,access,encrypted;
        if(raw){
          next=await readHistory(fields.copy.files[0],'');
          access=await derive(pw);
        }else{
          const input=fields.copy?.files[0];
          if(!received && (!input || input.size>32*1024*1024))throw Error('Chọn tệp JSON tối đa 32 MB.');
          try{encrypted=received?.value||JSON.parse(await input.text());}catch{throw Error('Tệp JSON không hợp lệ.');}
          if(!['sct-gzip-1','sct-device-1'].includes(encrypted?.format))throw Error('Nếu là tệp gốc v24, quay lại và chọn Nhập JSON cũ chưa mã hóa.');
          const opened=await unlock(encrypted,pw);
          next=opened.book;access=opened.keys;
          encrypted={format:encrypted.format,iv:encrypted.iv,salt:encrypted.salt,box:encrypted.box};
        }
        const d=summary(next.ledger);
        if(!confirm('Mở '+d.accounts+' nguồn tiền, '+d.entries+' giao dịch, '+d.debts+' khoản nợ?\nNgày gần nhất  '+d.last+'\nSổ sẽ được lưu trên thiết bị này.'))return;
        await save(next,access,encrypted);
      }
      form.reset();await enter();
      if(received)await connect(received);
    });
  };
  $('#open-goal').onclick=e=>{e.preventDefault();void previewGoal(mode,received);};
}
async function previewGoal(mode,received){
  const {createWealthScreen}=await import('./wealth-screen.mjs?r=bf996c779779f445f63e');
  const sample=blankBook();
  const screen=createWealthScreen({request:async(path,method='GET')=>{
    if(method!=='GET')throw Error('Hãy mở sổ để lưu kế hoạch.');
    return sample.wealth;
  }});
  gate.innerHTML='<div class="trial"><button class="button button-primary" id="back-book">Mở sổ của tôi</button><p>Đang xem thử với số liệu trống. Thay đổi tại đây không được lưu vào sổ.</p><div id="trial-plan"></div></div>';
  $('#back-book').onclick=()=>{screen.clear();show(mode,received);};
  screen.open($('#trial-plan'),{...sample.ledger,today:todayInVietnam()});
  window.scrollTo(0,0);
}
function lock(){
  if(!working && confirm('Khóa sổ trên thiết bị này? Hãy lưu phần đang nhập trước.'))location.reload();
}
async function connect(received){
  try{
    if(sync){await sync.check(true);return;}
    sync=await enableSync({
      status,box:()=>box,stale,available:()=>!working && view.canRefresh(),
      async replace(value){
        const next=await readWithKey(value,keys);
        if(working || !view.canRefresh())throw Error('Hoàn tất phần đang nhập rồi đồng bộ lại.');
        await save(next,keys,value,true);await view.refreshBookView();
      }
    },received);
  }catch(e){status.textContent=e.message;}
}
async function enter(){
  view=await import('./app.mjs?r=bf996c779779f445f63e');
  gate.hidden=true;gate.replaceChildren();$('.shell').hidden=false;
  status.textContent=local;
  $('#logout-now').onclick=lock;
  $('#update-history').onclick=()=>historyDialog(session,view,()=>download());
  $('#quick-backup').onclick=()=>download();
  $('#refresh-now').hidden=!enabled;
  $('#refresh-now').onclick=()=>connect();
  if(location.hash==='#ban-tren-may') menu(view.openDialog);
}
export function menu(open){
  open(`<header class="dialog-head"><h2 id="dialog-title">Sao lưu và chuyển máy</h2><button class="icon-button" data-action="close-dialog" aria-label="Đóng">×</button></header>
    <div class="dialog-form device-menu"><p>Bản sao JSON chứa toàn bộ sổ và kế hoạch đã lưu. Giữ tệp cùng mật khẩu ở nơi an toàn trước khi xóa dữ liệu trình duyệt.</p>
    <button class="button button-primary" id="backup">Tải bản sao JSON đã mã hóa</button>
    <button class="button button-secondary" id="menu-history">Cập nhật dữ liệu cũ</button>
    <button class="button button-secondary" id="previous">Tải bản lưu liền trước</button>
    <button class="button button-secondary" id="lock-book">Khóa sổ</button><p class="login-error" role="alert"></p></div>`,{kind:'local'},'#backup');
  $('#backup').onclick=()=>download();
  $('#previous').onclick=async()=>{try{download(await db.previous());}catch(e){$('.device-menu [role=alert]').textContent=e.message;}};
  $('#menu-history').onclick=()=>$('#update-history').click();
  $('#lock-book').onclick=lock;
}
export async function deviceRequest(path,method='GET',body){
  if(!book) throw Error('Hãy mở sổ trước.');
  if(path==='session')return {signedIn:true,userId:'device',suspended:false,isAdmin:false};
  if(method!=='GET')await save(change(book,path,method,body));
  if(path==='wealth-plan')return structuredClone(book.wealth);
  return {...structuredClone(book.ledger),today:todayInVietnam()};
}
export const goalData=()=>book?.wealth.plan?.goals;
export async function start(){
  try{
    if(!crypto.subtle)throw Error('Mở trang bằng kết nối HTTPS.');
    db=await storage();box=await db.read();
    show(box?'open':'choose');
    if(!box && location.hash==='#ke-hoach')await previewGoal('choose',null);
    window.addEventListener('pagehide',e=>{if(e.persisted){document.body.hidden=true;book=keys=null;}});
    window.addEventListener('pageshow',e=>{if(e.persisted && document.body.hidden)location.reload();});
  }catch(e){gate.innerHTML='<p role="alert"></p>';gate.querySelector('p').textContent=e.message;}
}
