import {privateSync,syncUrl} from './mode.mjs';
import {blankBook,change,fromOriginal} from './ledger.mjs';
import {derive,seal,storage as deviceStorage,unlock} from './vault.mjs';
import {todayInVietnam} from './finance.mjs';

const archiveURL='https://so-chi-tieu-ca-nhan-diep.giving-earth-6889.chatgpt.site/du-lieu-cu';
const openSync='<a class="button button-secondary sync-link" href="'+syncUrl+'" target="_top" rel="noreferrer">Mở sổ đã đồng bộ</a>';
const archiveLink='<a href="'+archiveURL+'" target="_blank" rel="noopener noreferrer">Tải dữ liệu sổ cũ</a>';
const legacyHelp='<details><summary>Chép dữ liệu từ sổ cũ</summary><p>'+archiveLink+' bằng tài khoản ChatGPT đã dùng trước đây. Chọn tệp JSON bên dưới để kiểm tra số ví và giao dịch trước khi nhập.</p><p>Tệp chỉ chứa sổ cá nhân và chưa mã hóa. Giữ tệp trên máy riêng, kiểm tra số dư sau khi nhập rồi xóa tệp.</p></details>';
const backupInput='<label>Chọn bản sao<input name="copy" required type="file" accept=".json,application/json"></label>';
function pass(title, newKey=false, name='pass') {
  return '<div class="book-password"><label for="book-'+name+'">'+title+'</label>'+
    '<div><input id="book-'+name+'" type="password" required minlength="10" maxlength="512" '+
    'autocapitalize="none" autocorrect="off" spellcheck="false" autocomplete="'+(newKey?'new':'current')+'-password" name="'+name+'">'+
    '<button type="button" data-reveal aria-controls="book-'+name+'" aria-label="Hiện mật khẩu">Hiện</button></div></div>';
}
const newPass=pass('Đặt mật khẩu cho sổ của bạn',true)+pass('Nhập lại mật khẩu',true,'repeat')+'<small>Từ 10 ký tự. Hãy ghi nhớ vì ứng dụng không thể khôi phục mật khẩu.</small>';
const unlockHelp='<details class="unlock-help"><summary>Vì sao cần nhập lại mật khẩu?</summary>'+
  '<p>Mỗi lần tải lại trang, sổ tự khóa để bảo vệ dữ liệu. Mật khẩu này do bạn đặt khi tạo hoặc chép sổ, tách riêng với đăng nhập ChatGPT.</p>'+
  '<p>Nếu đã nhập bản sao mã hóa, dùng mật khẩu của bản sao. Bạn có thể kiểm tra mật khẩu đã lưu trên thiết bị dùng để tạo sổ.</p>'+
  '<p>Nếu chưa mở được, hãy giữ nguyên dữ liệu trình duyệt và bản sao cũ.</p></details>';
const warning='<p role="alert" class="device-error"></p>';
let db, box, book, keys, writing=false;
const shell=document.querySelector('.shell');
const gate=document.querySelector('#device-gate');
function busy(form,value) { for(const el of form.elements) el.disabled=value; }
function setupPasswords(root) {
  for (const button of root.querySelectorAll('[data-reveal]')) {
    const input = button.previousElementSibling;
    const display = visible => {
      input.type = visible ? 'text' : 'password';
      button.textContent = visible ? 'Ẩn' : 'Hiện';
      button.setAttribute('aria-label', button.textContent + ' mật khẩu');
    };
    button.onclick = () => display(input.type === 'password');
    input.oninput = () => input.setCustomValidity('');
    input.oninvalid = () => {
      if (input.validity.valueMissing) input.setCustomValidity('Hãy nhập mật khẩu của sổ.');
      else if (input.validity.tooShort) input.setCustomValidity('Mật khẩu sổ có ít nhất 10 ký tự.');
    };
    input.form.addEventListener('submit', () => display(false));
  }
}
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
function syncPanel() {
  if (privateSync) {
    if (box) return '<h2>Sổ đồng bộ</h2><p>Bạn đã đăng nhập ChatGPT. Sổ được mã hóa bằng mật khẩu riêng của bạn.</p>';
    return '<h2>Kiểm tra tài khoản</h2><p>Tài khoản ChatGPT đang dùng chưa có sổ đồng bộ. Nếu đã chuyển sổ, hãy kiểm tra lại tài khoản trước khi tạo mới.</p>';
  }
  return `<h2>Sổ đồng bộ</h2>
    <p>Dùng đúng tài khoản ChatGPT và mật khẩu sổ. Bạn không cần chọn tệp khi mở sổ đã đồng bộ.</p>
    ${openSync}
    <details class="login-help"><summary>Điện thoại cứ yêu cầu đăng nhập?</summary>
      <p>Mở link trong Chrome trên Android hoặc Safari trên iPhone. Chọn <strong>Continue with ChatGPT</strong> nếu được hỏi, rồi dùng mật khẩu riêng của sổ.</p>
      <button type="button" class="button button-secondary" id="copy-sync-link">Sao chép link đồng bộ</button>
      <input aria-label="Link đồng bộ" readonly hidden value="${syncUrl}">
      <p role="status"></p>
    </details>`;
}

function setupCopyLink() {
  const button = gate.querySelector('#copy-sync-link');
  if (!button) return;
  button.onclick = async () => {
    const help = button.closest('details');
    const status = help.querySelector('[role=status]');
    try {
      await navigator.clipboard.writeText(syncUrl);
      status.textContent = 'Đã sao chép. Dán link vào thanh địa chỉ của trình duyệt.';
    } catch {
      const field = help.querySelector('input');
      field.hidden = false;
      field.focus();
      field.select();
      status.textContent = 'Nhấn giữ đường dẫn để sao chép.';
    }
  };
}

function gateContent(mode) {
  const name = privateSync ? 'sổ đồng bộ' : 'sổ trên máy';
  switch (mode) {
    case 'choose':
      return {
        title: privateSync ? 'Chưa tìm thấy sổ đồng bộ' : 'Sổ trên máy',
        note: privateSync
          ? 'Nếu đã đồng bộ trên thiết bị khác, hãy kiểm tra tài khoản ChatGPT trước khi tạo hoặc nhập sổ.'
          : 'Trình duyệt này chưa có sổ trên máy. Nếu chỉ chép sổ trên một thiết bị, hãy mở lại bằng trình duyệt đã dùng trên thiết bị đó.',
        actions: `<div class="book-choices">
          ${privateSync ? '<button class="button button-primary" data-check-book>Kiểm tra lại sổ đồng bộ</button>' : ''}
          <details><summary>Nhập dữ liệu từ tệp</summary>
            <p>Chỉ dùng khi chuyển sổ lần đầu hoặc khôi phục từ bản sao.</p>
            <button class="button button-secondary" data-mode="restore">Nhập bản sao đã mã hóa</button>
            <button class="button button-secondary" data-mode="original">Chép từ sổ cũ</button>
          </details>
          <button class="button button-quiet" data-mode="create">${privateSync ? 'Tạo sổ đồng bộ mới' : 'Tạo sổ mới trên máy'}</button>
        </div>`,
      };
    case 'open':
      return {
        title: 'Mở ' + name,
        note: (privateSync ? 'Đã tìm thấy sổ đồng bộ. ' : 'Đã tìm thấy sổ trong trình duyệt này. ') +
          'Dùng mật khẩu đã đặt khi tạo hoặc chép sổ. Nếu đã nhập bản sao mã hóa, dùng mật khẩu của bản sao.',
        fields: pass('Mật khẩu của sổ'), submit: 'Mở sổ',
      };
    case 'original':
      return {
        title: 'Chép từ sổ cũ',
        note: 'Chỉ cần chép một lần. Nếu đã có tệp JSON cá nhân, chọn ngay tệp bên dưới.',
        fields: legacyHelp + backupInput + newPass, submit: 'Kiểm tra bản nhập',
      };
    case 'restore':
      return {
        title: 'Nhập bản sao từ tệp',
        note: 'Chọn tệp đã mã hóa và dùng mật khẩu của bản sao để nhập vào ' + name + '.',
        fields: backupInput + pass('Mật khẩu của bản sao'), submit: 'Kiểm tra bản sao',
      };
    case 'create':
      return {
        title: 'Tạo ' + name,
        note: privateSync ? 'Sổ được mã hóa trước khi lưu vào tài khoản của bạn.' : 'Sổ này được mã hóa và lưu riêng trên trình duyệt này.',
        fields: newPass, submit: 'Tạo và mở sổ',
      };
  }
}

function showGate(mode) {
  const content = gateContent(mode);
  const actions = content.actions ?? `<form id="gate-form">${content.fields}${warning}
    <button class="button button-primary">${content.submit}</button></form>`;
  const back = box || mode === 'choose' ? '' : '<div class="gate-links"><button data-mode="choose">Quay lại</button></div>';
  const exitImport = mode !== 'restore' && mode !== 'original' ? '' :
    '<div class="exit-import"><strong>Đã đồng bộ rồi?</strong> Không cần chọn tệp.' +
      (privateSync ? '<button type="button" class="button button-secondary" data-check-book>Kiểm tra lại sổ đồng bộ</button>' : openSync) + '</div>';
  gate.innerHTML = `<header><img src="./icon.svg" width="44" height="44" alt="">Sổ Chi Tiêu</header>
    <div class="gate-grid" data-mode-view="${mode}">
      <section class="gate-intro">
        <img src="./art/three-blessings.png" alt="" width="138">
        <p class="eyebrow">SỔ CÁ NHÂN</p><h1>Tiền ơi,<br>về nhà!</h1>
        <div class="gate-cloud">${syncPanel()}</div>
      </section>
      <section class="gate-form">
        <h2 tabindex="-1">${content.title}</h2><p>${content.note}</p>
        ${exitImport}${actions}${back}
        ${mode==='open' ? unlockHelp : '<small>'+(privateSync ? 'Dữ liệu sổ cũ chỉ được chép khi bạn chọn nhập.' : 'Lưu bản sao trước khi xóa dữ liệu trình duyệt hoặc đổi máy.')+'</small>'}
      </section>
    </div>`;
  setupCopyLink();
  setupPasswords(gate);
  for (const button of gate.querySelectorAll('[data-check-book]')) button.onclick=()=>location.reload();
  for (const trigger of gate.querySelectorAll('[data-mode]')) {
    trigger.onclick = () => {
      showGate(trigger.dataset.mode);
      gate.querySelector('.gate-form h2').focus();
    };
  }
  const form=gate.querySelector('form');
  if (!form) return;
  form.onsubmit=async event=>{
    event.preventDefault();
    const f=form.elements, pw=f.pass.value, error=form.querySelector('[role=alert]');
    error.textContent='';
    if(f.repeat && f.repeat.value!==pw){error.textContent='Hai mật khẩu chưa khớp.';return;}
    const submit = form.querySelector('.button-primary');
    submit.textContent = mode==='open' ? 'Đang mở sổ…' : 'Đang kiểm tra…';
    busy(form,true);
    for(const b of gate.querySelectorAll('button')) b.disabled=true;
    try {
      if(mode==='create'||mode==='original') {
        const next=mode==='original'?fromOriginal(await readFile(f.copy)):blankBook();
        if(mode==='original'&&!preview(next)) return;
        await persist(next,await derive(pw));
      } else if(mode==='restore') {
        const value=await unlock(await readFile(f.copy),pw);
        if(!preview(value.book)) return;
        await persist(value.book,value.keys);
      } else ({keys,book}=await unlock(box,pw));
      try { await import('./app.mjs'); }
      catch {
        // The book was already unlocked or saved. Never offer to import it a second time.
        form.reset();
        gate.innerHTML='<h2>Chưa tải được giao diện</h2><p>Đã mở khóa sổ. Hãy kiểm tra kết nối rồi tải lại trang. Bạn không cần nhập lại dữ liệu.</p><button class="button button-primary">Tải lại trang</button>';
        gate.querySelector('button').onclick=()=>location.reload();
        return;
      }
      form.reset();
      gate.hidden=true;gate.replaceChildren();shell.hidden=false;
      if(privateSync) watchChanges();
    } catch(e) {error.textContent=e.message;}
    finally {submit.textContent=content.submit;busy(form,false);for(const b of gate.querySelectorAll('button')) b.disabled=false;}
  };
}
export function menu(open, refreshBook) {
  open('<header class="dialog-head"><h2 id="dialog-title">'+(privateSync?'Sổ đồng bộ':'Sổ trên máy')+'</h2><button type="button" class="icon-button" data-action="close-dialog" aria-label="Đóng">×</button></header>'+
    '<div class="dialog-form device-menu"><p>'+(privateSync?'Mỗi lần lưu thành công sẽ cập nhật bản mã hóa trên máy chủ. Tải lại để xem thay đổi từ máy khác.':'Bản lưu trên trình duyệt này độc lập với sổ đồng bộ. Tải bản sao toàn sổ để chuyển sang máy khác.')+'</p>'+
    '<button class="button button-primary" id="backup">Tải bản sao đã mã hóa</button>'+
    '<button class="button button-secondary" id="lock-book">Khóa sổ</button>'+
    '<details><summary>Nhập bản sao từ thiết bị khác</summary><form id="restore-book">'+backupInput+pass('Mật khẩu của bản sao')+
    '<button class="button button-secondary">Kiểm tra trước khi nhập</button></form></details>'+
    '<details><summary>Nhập từ sổ cũ trên ChatGPT</summary>'+legacyHelp+'<form id="copy-book">'+backupInput+'<button class="button button-secondary">Kiểm tra sổ cũ</button></form></details>'+
    '<details><summary>Khôi phục lần lưu liền trước</summary><button type="button" class="button button-secondary" id="last-copy">Tải bản trước</button></details>'+
    '<hr>'+(privateSync?'':'<h3>Chuyển sang sổ đồng bộ</h3><p>Nếu đã đồng bộ, mở sổ trực tiếp. Khi chuyển lần đầu, tải bản sao toàn sổ rồi chọn Mở bản sao đã mã hóa ở sổ đồng bộ. Hai bản lưu độc lập.</p>'+openSync.replace('target="_top"','target="_blank"'))+warning+'</div>',{kind:'local'},'#backup');
  const error=document.querySelector('.device-menu [role=alert]');
  setupPasswords(document);
  document.querySelector('#backup').onclick=()=>exportBook(box);
  document.querySelector('#last-copy').onclick=async()=>{
    let prev; try {prev=await db.previous();} catch(e){error.textContent=e.message;return;}
    if(prev) exportBook(prev);
    else error.textContent='Chưa có bản lưu trước.';
  };
  document.querySelector('#lock-book').onclick=()=>{if(!writing && confirm('Khóa sổ? Hãy lưu các thay đổi đang nhập trước khi khóa.')) location.reload();};
  const original=document.querySelector('#copy-book');
  original.onsubmit=async e=>{
    e.preventDefault();error.textContent='';busy(original,true);
    try {
      const data=fromOriginal(await readFile(original.elements.copy));
      data.wealth=book.wealth;
      if(!preview(data)) return;
      await persist(data);
      await refreshBook();
    } catch(err){error.textContent=err.message;} finally {busy(original,false);}
  };
  const form=document.querySelector('#restore-book');
  form.onsubmit=async e=>{
    e.preventDefault();error.textContent='';busy(form,true);
    try {
      const data=await unlock(await readFile(form.elements.copy),form.elements.pass.value);
      if(!preview(data.book)) return;
      await persist(data.book,data.keys);
      await refreshBook();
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
    } catch(e) {status.textContent=e.status===401?'Cần đăng nhập lại ChatGPT để đồng bộ':'Chưa kết nối · Kiểm tra mạng';}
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
    // The old shortcut knows nothing about local storage or a completed sync.
    if (!privateSync && location.hash === '#so-cu') {
      try { history.replaceState(null, '', location.pathname + location.search); }
      catch { /* Some embedded browsers restrict history updates. */ }
    }
    showGate(box ? 'open' : 'choose');
  } catch(e) {
    const recovery = privateSync
      ? (e.status === 401 ? '<a class="button button-primary" target="_top" href="./signin-with-chatgpt?return_to=%2F">Đăng nhập bằng ChatGPT</a>' : '')
      : '<div class="gate-cloud">' + syncPanel() + '</div>';
    gate.innerHTML = '<h2>Chưa mở được ' + (privateSync ? 'sổ đồng bộ' : 'sổ trên máy') + '</h2><p role="alert"></p>' + recovery;
    gate.querySelector('[role=alert]').textContent = e.message;
    setupCopyLink();
    const button=document.createElement('button');button.className='button button-primary';button.textContent='Thử lại';button.onclick=()=>location.reload();gate.append(button);
  }
}
