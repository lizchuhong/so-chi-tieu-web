import {fingerprint} from './reconcile.mjs?r=31595cd3f1653949c962';
import {derive,seal,storage,unlock,readWithKey} from './vault.mjs?r=31595cd3f1653949c962';
import {blankBook,change} from './ledger.mjs?r=31595cd3f1653949c962';
import {todayInVietnam} from './finance.mjs?r=31595cd3f1653949c962';
import {supplement,summary} from './history.mjs?r=31595cd3f1653949c962';
import {historyDialog} from './history-dialog.mjs?r=31595cd3f1653949c962';
import {enabled,enableSync,receiveBook,provider} from './connection.mjs?r=31595cd3f1653949c962';

import {inspectFile,startFromPlan} from './import.mjs?r=31595cd3f1653949c962';

const $=q=>document.querySelector(q);
const gate=$('#device-gate'), status=$('#sync-status');
const archive='<details class="recovery"><summary>Chưa có tệp sao lưu?</summary><p>Nếu từng dùng Đồng bộ riêng, <a href="https://so-chi-tieu-dong-bo-rieng.diep-chu-6385.chatgpt.site/" rel="noopener noreferrer" target="_blank">lấy tệp JSON đã mã hóa trong kho cũ</a> một lần, rồi quay lại đây. Dùng mật khẩu lúc tạo bản sao.</p></details>';
const local='Đã lưu trên máy này';
let db,box,keys,book,view,working=false,sync,changes=0;
const stale=async()=> (await db.read())?.box!==box?.box;
const session={
  handle:'trên máy này',get revision(){return changes+1;},stale,
  previewPlan(plan){
    if(working || view.hasDraft())throw Error('Hãy lưu phần đang nhập trước khi mở kế hoạch.');
    view.closeDialog();
    view.showPlan(plan,book.wealth.revision);
  },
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
function backupFile(value){
  if(!value)throw Error('Chưa có bản lưu liền trước.');
  const name='So-Chi-Tieu-'+todayInVietnam()+'-'+value.iv.replace(/[^a-z0-9]/gi,'').slice(0,6)+'.json';
  return new File([JSON.stringify(value)],name,{type:'application/json'});
}
function download(value=box){
  const file=backupFile(value);
  const url=URL.createObjectURL(file);
  const a=document.createElement('a');a.href=url;a.download=file.name;
  a.click();setTimeout(()=>URL.revokeObjectURL(url),20000);
}
function pass(label,name='pass',fresh=false){
  return `<label for="p-${name}">${label}</label><div class="secret"><input type="password" required autocapitalize="none" spellcheck="false" minlength="10" maxlength="512" id="p-${name}" name="${name}" autocomplete="${fresh?'new':'current'}-password"><button type="button" aria-label="Hiện mật khẩu" data-reveal>Hiện</button></div>`;
}
function show(mode,received=null,item=null) {
  const existing=!!box,create=mode==='create',importing=mode==='restore',plan=item?.kind==='plan';
  const first=create||plan||item?.kind==='ledger';
  const title=received?'Nhận sổ từ '+provider:existing?'Mở sổ của bạn':create?'Tạo sổ trên máy':importing?'Nhập tệp JSON':'Mở Sổ Chi Tiêu';
  const file='<label>Chọn tệp JSON<input name="copy" type="file" accept=".json,application/json" required></label>';
  let note='Mật khẩu được dùng để mở sổ ngay trên thiết bị này.';
  if(existing)note='Sổ đã mã hóa trên trình duyệt này.';
  else if(mode==='choose')note='Nếu đã có sổ, hãy mở bản sao để giữ các giao dịch cũ.';
  else if(importing)note='Chọn bản sao toàn sổ, JSON cũ hoặc kế hoạch. Ứng dụng sẽ kiểm tra nội dung tệp trên máy.';
  else if(create)note='Dữ liệu sẽ được mã hóa ngay trên thiết bị này.';
  const detail=plan?'<strong>Kế hoạch tháng '+item.period+' · '+item.count+' kỳ</strong><p>Tệp này chỉ chứa kế hoạch. Để lấy ví và giao dịch cũ, hãy chọn tệp toàn sổ từ nút <b>Tải JSON</b> trên máy cũ.</p><p>Nếu tiếp tục, bạn sẽ tạo sổ mới chỉ có kế hoạch này. Có thể bổ sung giao dịch sau.</p>':
    item?.kind==='encrypted'?'<strong>Bản sao toàn sổ đã mã hóa</strong><p>Dùng mật khẩu khi tải bản sao.</p>':
    item?.kind==='ledger'?'<strong>Sổ cũ · '+item.book.ledger.accounts.length+' nguồn tiền · '+item.book.ledger.entries.length+' giao dịch</strong><p>Giao dịch gần nhất · '+summary(item.book.ledger).last+'</p><p>Đặt mật khẩu để mã hóa sổ trên máy này.</p>':'';
  const forms=mode==='choose'?`
    <button type="button" data-mode="restore" class="book-action">Mở tệp JSON</button>
    <p class="book-hint">Bản sao toàn sổ, dữ liệu cũ hoặc kế hoạch 20 tỷ</p>
    <button type="button" data-mode="create" class="book-action secondary">Tạo sổ mới</button>
    ${enabled?'<details class="recovery"><summary>Nhận sổ từ '+provider+'</summary><p>'+(provider==='thư mục'?'Chọn cùng thư mục riêng được đồng bộ trên hai máy. Đợi tệp tải xong trước khi nhận sổ. Nếu thiết bị không chọn được thư mục, hãy mở tệp JSON toàn sổ.':'Dùng cùng tài khoản với thiết bị đã đồng bộ.')+'</p><button type="button" id="receive" class="book-action">Nhận sổ từ '+provider+'</button></details>':''}${archive}`:`
    <form id="gate-form" method="post">
    ${importing&&!item?file:''}
    ${item?'<div class="file-note" role="status">'+detail+'<button class="text-action" type="button" data-mode="restore">Chọn tệp khác</button></div>':''}
    ${importing&&!item?'':pass(first?'Đặt mật khẩu sổ':item?'Mật khẩu của bản sao':'Mật khẩu sổ','pass',first)}
    ${first?pass('Nhập lại mật khẩu','repeat',true)+'<p class="book-hint">Tối thiểu 10 ký tự. Giữ mật khẩu và bản sao ở nơi riêng tư.</p>':''}
    ${importing&&!item?'':'<button class="book-action" type="submit">'+(plan?'Tạo sổ mới với kế hoạch này':item||received?'Kiểm tra bản nhập':create?'Tạo và mở sổ':'Mở sổ')+'</button>'}
    </form>${existing?'<p class="book-hint">Để bổ sung từ tệp khác, mở sổ rồi chọn <b>Cập nhật dữ liệu cũ</b>.</p>':'<button class="text-action" type="button" data-mode="choose">Quay lại</button>'}`;
  gate.innerHTML=`<div class="account-frame"><section class="account-art">
    <div class="brand-lockup"><img src="./icon.svg" width="43" height="43" alt="">Sổ Chi Tiêu</div>
    <img class="book-art" src="./art/three-blessings.png" width="220" alt="">
    <div class="account-copy"><span>TÍCH LŨY DÀI HẠN</span><h2>Kế hoạch 20 tỷ</h2><p>Theo dõi thu chi, tiền dành dụm và mức đầu tư từ lương mỗi tháng.</p></div>
    </section><section class="account-panel"><h1>${title}</h1><p class="account-sub">${note}</p>
    ${forms}<p class="login-error" role="alert"></p>
    <a class="goal-entry" href="#ke-hoach" id="open-goal">Xem thử kế hoạch 20 tỷ</a><p class="release-tag">Sổ Chi Tiêu · v32</p></section></div>`;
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
  if(form?.elements.copy)form.elements.copy.onchange=()=>submit(async()=>{
    const parsed=await inspectFile(form.elements.copy.files[0]);
    if(form.isConnected)show('restore',null,parsed);
  }).finally(()=>{if(form.isConnected)form.elements.copy.value='';});
  if(form)form.onsubmit=e=>{
    e.preventDefault();
    if(form.elements.copy)return;
    const fields=form.elements,pw=fields.pass.value;
    if(first && pw!==fields.repeat.value){error.textContent='Hai mật khẩu chưa khớp.';return;}
    return submit(async()=>{
      if(existing) ({keys,book}=await unlock(box,pw));
      else if(create)await save(blankBook(),await derive(pw));
      else {
        let next,access,encrypted;
        if(first){
          next=plan?startFromPlan(item.plan):item.book;
          access=await derive(pw);
        }else{
          encrypted=received?.value||item.value;
          const opened=await unlock(encrypted,pw);
          next=opened.book;access=opened.keys;
          encrypted={format:encrypted.format,iv:encrypted.iv,salt:encrypted.salt,box:encrypted.box};
        }
        const d=summary(next.ledger);
        if(plan){
          if(!confirm('Tạo sổ với kế hoạch '+item.period+'? Tệp này không có ví hoặc giao dịch cũ.'))return;
        }else if(!confirm('Mở '+d.accounts+' nguồn tiền, '+d.entries+' giao dịch, '+d.debts+' khoản nợ?\nNgày gần nhất  '+d.last+'\nSổ sẽ được lưu trên thiết bị này.'))return;
        await save(next,access,encrypted);
      }
      if(plan)history.replaceState(null,'','#ke-hoach');
      form.reset();await enter();
      if(received)await connect(received);
    });
  };
  $('#open-goal').onclick=e=>{e.preventDefault();void previewGoal(mode,received,item);};
}
async function previewGoal(mode,received,item){
  const {createWealthScreen}=await import('./wealth-screen.mjs?r=31595cd3f1653949c962');
  const sample=blankBook();
  const screen=createWealthScreen({request:async(path,method='GET')=>{
    if(method!=='GET')throw Error('Hãy mở sổ để lưu kế hoạch.');
    return sample.wealth;
  }});
  gate.innerHTML='<div class="trial"><button class="button button-primary" id="back-book">Mở sổ của tôi</button><p>Đang xem thử với số liệu trống. Thay đổi tại đây không được lưu vào sổ.</p><div id="trial-plan"></div></div>';
  $('#back-book').onclick=()=>{screen.clear();show(mode,received,item);};
  screen.open($('#trial-plan'),{...sample.ledger,today:todayInVietnam()});
  window.scrollTo(0,0);
}
function lock(){
  if(!working && confirm('Khóa sổ trên thiết bị này? Hãy lưu phần đang nhập trước.'))location.reload();
}
async function connect(received){
  try{
    if(sync && !sync.stopped){await sync.check(true);return;}
    sync=await enableSync({
      status,box:()=>box,stale,available:()=>!working && view.canRefresh(),
      async replace(value,expected){
        const next=await readWithKey(value,keys);
        if(box!==expected || working || !view.canRefresh())throw Error('Hoàn tất phần đang nhập rồi đồng bộ lại.');
        await save(next,keys,value,true);await view.refreshBookView();
      }
    },received);
  }catch(e){status.textContent=e.message;}
}
async function enter(){
  view=await import('./app.mjs?r=31595cd3f1653949c962');
  gate.hidden=true;gate.replaceChildren();$('.shell').hidden=false;
  status.textContent=local;
  $('#logout-now').onclick=lock;
  $('#update-history').onclick=()=>historyDialog(session,view,()=>download());
  $('#quick-backup').onclick=()=>download();
  $('#refresh-now').hidden=!enabled;
  const refresh=$('#refresh-now');
  refresh.textContent='Đồng bộ qua '+provider;
  refresh.onclick=async()=>{
    if(refresh.disabled)return;
    refresh.disabled=true;
    try{await connect();}finally{refresh.disabled=false;}
  };
  if(location.hash==='#ban-tren-may') menu(view.openDialog);
}
export function menu(open){
  const snapshot=box, stats=summary(book.ledger);
  open(`<header class="dialog-head"><h2 id="dialog-title">Sao lưu và chuyển máy</h2><button class="icon-button" data-action="close-dialog" aria-label="Đóng">×</button></header>
    <div class="dialog-form device-menu">
    <div class="transfer-summary"><strong>${stats.accounts} nguồn tiền · ${stats.entries} giao dịch</strong><br>Gần nhất · ${stats.last}<small id="copy-code"></small></div>
    <p><b>1. Trên máy này</b> · Tải và chuyển tệp đã mã hóa đến thiết bị của bạn. Tệp gồm cả kế hoạch đã lưu. Giữ riêng mật khẩu sổ.</p>
    <button class="button button-primary" id="backup">Tải JSON toàn sổ</button>
    <button class="button button-secondary" id="share-backup" hidden>Chia sẻ tệp đã mã hóa</button>
    <p><b>2. Trên máy kia</b> · Mở cùng trang Sổ Chi Tiêu. Chọn <b>Mở tệp JSON</b> và dùng mật khẩu của bản sao. Đối chiếu mã bản sao ở mục Chuyển máy trước khi sửa.</p>
    <p>Nếu máy nhận đã có sổ, hãy sao lưu trước rồi chọn <b>Cập nhật dữ liệu cũ</b>. Ứng dụng chỉ bổ sung mục còn thiếu, giữ kế hoạch đang có.</p>
    <button class="button button-secondary" id="menu-history">Cập nhật dữ liệu cũ</button>
    ${provider==='thư mục'?'<details><summary>Muốn tự đồng bộ?</summary><p>'+(enabled?'Chọn Đồng bộ qua thư mục trên máy có sổ. Trên máy trống, chọn Nhận sổ từ thư mục. Cả hai cần dùng cùng thư mục riêng đã được đồng bộ và chọn lại sau mỗi lần mở.':'Trình duyệt này chưa hỗ trợ chọn thư mục. Hãy chuyển tệp JSON mỗi khi cần cập nhật.')+'</p></details>':''}
    <button class="button button-secondary" id="previous">Tải bản lưu liền trước</button>
    <button class="button button-secondary" id="lock-book">Khóa sổ</button><p class="login-error" role="alert"></p></div>`,{kind:'local'},'#backup');
  const code=$('#copy-code'),error=$('.device-menu [role=alert]'),share=$('#share-backup');
  fingerprint(snapshot).then(hash=>{
    code.textContent='Mã bản sao · '+hash.slice(0,12).toUpperCase()+' · v32';
  }).catch(()=>{code.textContent='Đối chiếu số giao dịch và ngày gần nhất.';});
  function ready(){
    if(snapshot===box && !working)return true;
    error.textContent='Sổ đang thay đổi. Hãy mở lại mục Chuyển máy sau khi lưu.';
    return false;
  }
  $('#backup').onclick=()=>{if(ready())download(snapshot);};
  // Only a user gesture may open the OS share sheet. Pass the encrypted envelope alone.
  if(navigator.share && navigator.canShare){
    try{
      const payload={files:[backupFile(snapshot)]};
      if(navigator.canShare(payload)){
        share.hidden=false;
        share.onclick=async()=>{
          if(!ready())return;
          error.textContent='';
          try{await navigator.share(payload);}
          catch(e){if(e.name!=='AbortError')error.textContent='Máy chưa chia sẻ được tệp này. Chọn Tải JSON toàn sổ.';}
        };
      }
    }catch{ /* Keep download available on browsers with limited file support. */ }
  }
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
