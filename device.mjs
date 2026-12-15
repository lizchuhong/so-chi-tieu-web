import {privateSync,syncUrl} from './mode.mjs';
import {blankBook,change,fromOriginal} from './ledger.mjs';
import {derive,seal,storage as deviceStorage,unlock} from './vault.mjs';
import {todayInVietnam} from './finance.mjs';

const archiveURL='https://so-chi-tieu-ca-nhan-diep.giving-earth-6889.chatgpt.site/du-lieu-cu';
const openSync='<a class="button button-secondary sync-link" href="'+syncUrl+'" rel="noreferrer">Mở sổ mã hóa đồng bộ</a>';
const archiveLink='<a href="'+archiveURL+'" target="_blank" rel="noopener noreferrer">Tải dữ liệu sổ cũ</a>';
const legacyHelp='<details><summary>Chép dữ liệu từ sổ cũ</summary><p>'+archiveLink+' bằng tài khoản ChatGPT đã dùng trước đây. Chọn tệp JSON bên dưới để kiểm tra số ví và giao dịch trước khi nhập.</p><p>Tệp chỉ chứa sổ cá nhân và chưa mã hóa. Giữ tệp trên máy riêng, kiểm tra số dư sau khi nhập rồi xóa tệp.</p></details>';
const backupInput='<label>Chọn bản sao<input name="copy" required type="file" accept=".json,application/json"></label>';
const pass=(title,newKey=false)=>'<label>'+title+'<input type="password" required minlength="10" maxlength="512" autocomplete="'+(newKey?'new':'current')+'-password" name="pass"></label>';
const newPass=pass('Đặt mật khẩu cho sổ của bạn',true)+'<label>Nhập lại mật khẩu<input type="password" name="repeat" minlength="10" maxlength="512" autocomplete="new-password" required></label><small>Từ 10 ký tự. Hãy ghi nhớ vì ứng dụng không thể khôi phục mật khẩu.</small>';
const warning='<p role="alert" class="device-error"></p>';
let db, box, book, keys, writing=false;
const shell=document.querySelector('.shell');
const gate=document.querySelector('#device-gate');
function busy(form,value) { for(const el of form.elements) el.disabled=value; }
async function readFile(field) {
  const file=field.files[0];
  if(!file || file.size>32*1024*1024) throw Error('Chọn tệp sổ dưới 32 MB.');
  try {return JSON.parse(await file.text());}
  catch {throw Error('Tệp không phải bản sao JSON hợp lệ.');}
}
function preview(next) {
  const d=next.ledger, date=next.savedAt?new Date(next.savedAt).toLocaleString('vi-VN'):'';
  return window.confirm('Nhập '+d.accounts.length+' nguồn tiền, '+d.entries.length+' giao dịch, '+d.debts.length+' khoản nợ'+(next.wealth.plan?' và kế hoạch':'')+(date?' từ '+date:'')+'?'+(box?' Bản nhập sẽ thay sổ đang dùng. Hãy tải bản sao trước khi thay.':'')+' Sổ cũ trên ChatGPT vẫn giữ nguyên.');
}
async function persist(next,access=keys) {
  if(writing) throw Error('Đang lưu thay đổi khác. Hãy thử lại.');
  writing=true;
  try {
    const nextBox=await seal(next,access);
    await db.write(nextBox,box);
    box=nextBox; keys=access; book=next;
  } finally { writing=false; }
}
function exportBook(content) {
  const url=URL.createObjectURL(new Blob([JSON.stringify(content)],{type:'application/json'}));
  const a=document.createElement('a');
  a.href=url; a.download='So-Chi-Tieu-'+todayInVietnam()+'-'+content.iv.replace(/[^a-z0-9]/gi,'').slice(0,5)+'.json';a.click();
  setTimeout(()=>URL.revokeObjectURL(url),5000);
}
function showGate(mode) {
  const existing=!!box;
  const start=mode==='create', restore=mode==='restore', copy=mode==='original';
  const title=copy?'Chép từ sổ cũ':restore?'Mở bản sao':(start?'Tạo ':'Mở ')+(privateSync?'sổ đồng bộ':'sổ trên máy');
  const note=copy?'Bản cũ đã ngừng ghi. Bạn có thể chuyển sổ cá nhân sang đây. Dữ liệu chỉ được chép sau khi bạn xác nhận.':privateSync?'Sổ được mã hóa trước khi gửi. Dùng cùng tài khoản ChatGPT và mật khẩu sổ trên máy tính và điện thoại.':(existing?'Dữ liệu được mã hóa trên trình duyệt này.':'Sổ riêng trên trình duyệt này có kế hoạch 20 tỷ và gợi ý đầu tư. Bản lưu trên máy tách riêng với sổ đồng bộ.');
  const cloudInfo=privateSync&&existing?'<h2>Sổ của bạn</h2><p>Mở sổ để xem bản mới nhất. Bạn có thể tải bản sao hoặc nhập dữ liệu cũ trong mục Sao lưu.</p>':privateSync?'<h2>Chuyển sổ sang đây</h2><p>Chọn bản sao đã mã hóa từ máy hoặc chép dữ liệu sổ cũ một lần. Sau đó dùng trang này trên các thiết bị.</p>':'<h2>Dùng trên nhiều thiết bị</h2><p>Lưu bản mã hóa riêng tư qua tài khoản ChatGPT. Khi đổi máy, mở cùng đường dẫn để xem bản mới nhất.</p>'+openSync;
  const body=restore?backupInput+pass('Mật khẩu của bản sao'):copy?legacyHelp.replace('<details>','<details open>')+backupInput+newPass:start?newPass:pass('Mật khẩu của sổ');
  gate.innerHTML='<header><img src="./icon.svg" width="44" height="44" alt="">Sổ Chi Tiêu</header>'+
    '<div class="gate-grid"><section class="gate-intro"><img src="./art/three-blessings.png" alt="" width="138">'+
    '<p class="eyebrow">SỔ CÁ NHÂN</p><h1>Tiền ơi,<br>về nhà!</h1>'+
    '<p>Ghi lại chi tiêu, theo dõi khoản nợ và tính số tiền có thể đầu tư từ lương tháng này.</p>'+
    '<div class="gate-cloud">'+cloudInfo+'</div></section>'+
    '<section class="gate-form"><h2>'+title+'</h2><p>'+note+'</p>'+
    '<form id="gate-form">'+body+warning+'<button class="button button-primary">'+(start?'Tạo và mở sổ':copy?'Kiểm tra bản nhập':restore?'Kiểm tra bản sao':'Mở sổ')+'</button></form>'+
    '<div class="gate-links">'+(existing?'':restore||copy?'<button data-mode="'+(existing?'open':'create')+'">'+(copy?'Tạo sổ mới hoặc mở bản sao':'Quay lại')+'</button>':'<button data-mode="restore">Mở bản sao đã mã hóa</button>'+(!existing?'<button data-mode="original">Chép từ sổ cũ</button>':''))+'</div>'+
    '<small>'+(privateSync?'Dữ liệu sổ cũ chỉ được chép khi bạn chọn nhập.':'Lưu bản sao trước khi xóa dữ liệu trình duyệt hoặc đổi máy.')+'</small></section></div>';
  for(const el of gate.querySelectorAll('[data-mode]')) el.onclick=()=>showGate(el.dataset.mode);
  const form=gate.querySelector('form');
  form.onsubmit=async event=>{
    event.preventDefault();
    const f=form.elements, pw=f.pass.value, error=form.querySelector('[role=alert]');
    error.textContent='';
    if(f.repeat && f.repeat.value!==pw){error.textContent='Hai mật khẩu chưa khớp.';return;}
    busy(form,true);
    for(const b of gate.querySelectorAll('button')) b.disabled=true;
    try {
      if(start||copy) {
        const next=copy?fromOriginal(await readFile(f.copy)):blankBook();
        if(copy&&!preview(next)) return;
        await persist(next,await derive(pw));
      } else if(restore) {
        const value=await unlock(await readFile(f.copy),pw);
        if(!preview(value.book)) return;
        await persist(value.book,value.keys);
      } else ({keys,book}=await unlock(box,pw));
      form.reset();gate.hidden=true;gate.replaceChildren();shell.hidden=false;
      await import('./app.mjs');
      if(privateSync) watchChanges();
    } catch(e) {error.textContent=e.message;}
    finally {busy(form,false);for(const b of gate.querySelectorAll('button')) b.disabled=false;}
  };
}
export function menu(open) {
  open('<header class="dialog-head"><h2 id="dialog-title">'+(privateSync?'Sổ đồng bộ':'Sổ trên máy')+'</h2><button type="button" class="icon-button" data-action="close-dialog" aria-label="Đóng">×</button></header>'+
    '<div class="dialog-form device-menu"><p>'+(privateSync?'Mỗi lần lưu thành công sẽ cập nhật bản mã hóa trên máy chủ. Tải lại để xem thay đổi từ máy khác.':'Bản lưu trên trình duyệt này độc lập với sổ đồng bộ. Tải bản sao toàn sổ để chuyển sang máy khác.')+'</p>'+
    '<button class="button button-primary" id="backup">Tải bản sao đã mã hóa</button>'+
    '<button class="button button-secondary" id="lock-book">Khóa sổ</button>'+
    '<details><summary>Nhập bản sao từ thiết bị khác</summary><form id="restore-book">'+backupInput+pass('Mật khẩu của bản sao')+
    '<button class="button button-secondary">Kiểm tra trước khi nhập</button></form></details>'+
    '<details><summary>Nhập từ sổ cũ trên ChatGPT</summary>'+legacyHelp.replace('<details>','<details open>')+'<form id="copy-book">'+backupInput+'<button class="button button-secondary">Kiểm tra sổ cũ</button></form></details>'+
    '<details><summary>Khôi phục lần lưu liền trước</summary><button type="button" class="button button-secondary" id="last-copy">Tải bản trước</button></details>'+
    '<hr>'+(privateSync?'':'<h3>Chuyển sang sổ đồng bộ</h3><p>Tải bản sao toàn sổ rồi mở sổ đồng bộ và chọn Mở bản sao đã mã hóa. Hai bản lưu độc lập.</p>'+openSync)+warning+'</div>',{kind:'local'},'#backup');
  const error=document.querySelector('.device-menu [role=alert]');
  document.querySelector('#backup').onclick=()=>exportBook(box);
  document.querySelector('#last-copy').onclick=async()=>{
    let prev; try {prev=await db.previous();} catch(e){error.textContent=e.message;return;}
    if(prev) exportBook(prev);
    else error.textContent='Chưa có bản lưu trước.';
  };
  document.querySelector('#lock-book').onclick=()=>{if(!writing && confirm('Khóa sổ? Hãy lưu các thay đổi đang nhập trước khi khóa.')) location.reload();};
  const original=document.querySelector('#copy-book');
  original.onsubmit=async e=>{
    e.preventDefault();busy(original,true);
    try {
      const data=fromOriginal(await readFile(original.elements.copy));
      data.wealth=book.wealth;
      if(!preview(data)) return;
      await persist(data); location.reload();
    } catch(err){error.textContent=err.message;} finally {busy(original,false);}
  };
  const form=document.querySelector('#restore-book');
  form.onsubmit=async e=>{
    e.preventDefault();busy(form,true);
    try {
      const data=await unlock(await readFile(form.elements.copy),form.elements.pass.value);
      if(!preview(data.book)) return;
      await persist(data.book,data.keys); location.reload();
    } catch(err) {error.textContent=err.message;} finally {busy(form,false);}
  };
}
export async function deviceRequest(path,method='GET',body) {
  if(path==='session') return {signedIn:true,userId:'device',suspended:false,isAdmin:false};
  if(method!=='GET') {
    const status=document.querySelector('#sync-status');
    const next=change(book,path,method,body);
    if(privateSync) status.textContent='Đang đồng bộ…';
    try {await persist(next);}
    catch(e){if(privateSync) status.textContent='Chưa lưu · Kiểm tra lại';throw e;}
    if(privateSync) status.textContent='Sổ đồng bộ · Đã lưu';
  }
  if(path==='wealth-plan') return structuredClone(book.wealth);
  return {...structuredClone(book.ledger),today:todayInVietnam()};
}

function watchChanges(){
  const status=document.querySelector('#sync-status');
  let checking=false;
  async function check(){
    if(checking||writing||document.hidden) return;
    checking=true;
    try {
      const newer=await db.stale();
      if(!writing) status.textContent=newer?'Có bản mới · Tải lại để xem':'Sổ đồng bộ · Đã cập nhật';
    } catch {status.textContent='Chưa kết nối · Kiểm tra mạng';}
    finally {checking=false;}
  }
  document.addEventListener('visibilitychange',check);
  window.addEventListener('online',check);
  window.addEventListener('offline',check);
  setInterval(check,60000);
}
export async function start() {
  const cloud=document.querySelector('#open-cloud');
  cloud.href=privateSync?archiveURL:syncUrl;
  cloud.textContent=privateSync?'Tải dữ liệu sổ cũ':'Mở sổ đồng bộ';
  try {
    if(!crypto.subtle) throw Error('Cần mở trang qua HTTPS.');
    db=await deviceStorage(); box=await db.read();
    const fromOldSite=!privateSync && location.hash==='#so-cu';
    if(fromOldSite) history.replaceState(null,'',location.pathname+location.search);
    showGate(box?'open':fromOldSite?'original':'create');
  } catch(e) {
    gate.innerHTML='<h2>Không thể mở sổ</h2><p role="alert"></p>'+archiveLink;
    gate.querySelector('p').textContent=e.message;
    const button=document.createElement('button');button.className='button button-primary';button.textContent='Thử lại';button.onclick=()=>location.reload();gate.append(button);
  }
}
