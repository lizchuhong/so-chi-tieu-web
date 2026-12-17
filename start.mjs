// The old Pages bookmark has only one destination for daily use.
// Local storage stays on its own origin. Its encrypted copy can still be recovered there.
const main = 'https://so-chi-tieu-ca-nhan-diep.giving-earth-6889.chatgpt.site/';
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).catch(()=>{});
const gate = document.querySelector('#device-gate');
const home = '<a class="button button-primary" href="'+main+'" target="_top" rel="noreferrer">Đăng nhập Sổ Chi Tiêu</a>';
if(location.hash!=='#ban-tren-may' && navigator.onLine!==false) {
  gate.innerHTML='<h2>Đang mở Sổ Chi Tiêu…</h2>'+home;
  location.replace(main);
} else {
  void localBackup();
}
async function localBackup(){
  gate.innerHTML=`<header><img src="./icon.svg" width="44" height="44" alt="">Sổ Chi Tiêu</header>
    <div class="gate-grid" data-mode-view="open"><section class="gate-intro"><img src="./art/three-blessings.png" alt="" width="120">
    <h2>Đăng nhập để ghi chi tiêu</h2><p>Bản cũ trên trình duyệt này chỉ dùng để lấy lại dữ liệu. Dùng tên đăng nhập của sổ để xem và ghi giao dịch mới.</p>${home}</section>
    <section class="gate-form"><h2>Bản lưu trên máy</h2><p id="backup-status" role="status">Đang tìm bản lưu…</p></section></div>`;
  const status=document.querySelector('#backup-status');
  try{
    const {storage,unlock}=await import('./vault.mjs');
    const db=await storage(),box=await db.read();
    if(!box){status.textContent='Không thấy bản lưu cũ. Hãy mở trên thiết bị và trình duyệt bạn từng dùng để ghi chi tiêu.';return;}
    status.textContent='Nhập mật khẩu cũ để kiểm tra và tải bản sao đã mã hóa.';
    status.insertAdjacentHTML('afterend',`<form method="post"><label>Mật khẩu sổ trên máy<input name="pass" type="password" autocomplete="current-password" required maxlength="512"></label>
      <button class="button button-secondary" type="submit">Kiểm tra bản lưu</button>
    </form><button hidden class="button button-primary" id="recover">Tải bản sao đã mã hóa</button>`);
    const form=gate.querySelector('form');
    form.onsubmit=async e=>{
      e.preventDefault();
      const button=form.querySelector('button');
      button.disabled=true;
      try{
        const {book}=await unlock(box,form.elements.pass.value);
        form.reset();form.remove();
        const rows=book.ledger.entries;
        const date=rows.reduce((last,row)=>row.date>last?row.date:last,'');
        status.textContent=rows.length+' giao dịch.'+(date?' Ngày gần nhất '+date.split('-').reverse().join('/')+'.':'')+' Dữ liệu gốc vẫn giữ nguyên.';
        const recover=document.querySelector('#recover');
        recover.hidden=false;
        recover.onclick=()=>{
          const url=URL.createObjectURL(new Blob([JSON.stringify(box)],{type:'application/json'}));
          const a=document.createElement('a');
          a.href=url;a.download='So-Chi-Tieu-tren-may.json';a.click();
          setTimeout(()=>URL.revokeObjectURL(url),8000);
        };
      } catch(err){status.textContent=err.message;}finally{button.disabled=false;}
    };
  } catch {status.textContent='Chưa đọc được bộ nhớ trình duyệt. Vui lòng giữ nguyên dữ liệu trang.';}
}
