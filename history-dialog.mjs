import {forHistory as readHistory} from './import.mjs?r=f66340658be19b560e30';

const title='<header class="dialog-head"><h2 id="dialog-title">Cập nhật dữ liệu cũ</h2><button type="button" class="icon-button" data-action="close-dialog" aria-label="Đóng">×</button></header>';
const close='<button type="button" class="button button-secondary" data-action="close-dialog">Hủy</button>';
const error='<p class="login-error" role="alert"></p>';
export function historyDialog(session,view,exportCurrent) {
  if(view.hasDraft()){view.notify('Hãy lưu phần đang nhập trước khi bổ sung dữ liệu.',true);return;}
  const modal=document.querySelector('#dialog');
  function draw(markup,focus) {
    view.openDialog(title+'<div class="dialog-form history-panel">'+markup+error+'</div>',{kind:'local'},focus);
    const panel=modal.querySelector('.history-panel');
    const buttons=panel.querySelectorAll('button,input');
    const message=panel.querySelector('[role=alert]');
    const alive=()=>modal.open && panel.isConnected;
    modal.addEventListener('close',()=>{if(panel.isConnected)panel.remove();},{once:true});
    async function run(task){
      for(const el of buttons) el.disabled=true;
      message.textContent='';
      try {await task(alive);}
      catch(e) {if(alive()) message.textContent=e.message;}
      finally {for(const el of buttons) el.disabled=false;}
    }
    panel.querySelector('[data-backup]').onclick=()=>run(exportCurrent);
    return {panel,run};
  }
  const backup='<button class="button button-quiet" type="button" data-backup>Tải bản sao JSON hiện tại</button>';
  function choose() {
    const {panel,run}=draw(`
      <p>Chỉ bổ sung phần còn thiếu. Bạn sẽ xem trước và xác nhận trước khi lưu vào sổ đang mở.</p>
      <form id="history-file" method="post">
        <label>Chọn JSON toàn sổ hoặc kế hoạch<input type="file" name="copy" accept=".json,application/json" required></label>
        <label>Mật khẩu bản sao (nếu đã mã hóa)<input type="password" name="old" maxlength="512" autocomplete="off" placeholder="Để trống với tệp JSON gốc"></label>
        <button class="button button-primary" type="submit">Kiểm tra tệp</button>
      </form>
      ${backup}${close}`,'#history-file input');
    function inspect(load){
      return run(async alive=>{
        const incoming=await load();
        if(!alive()) return;
        if(await session.stale()) throw Error('Có bản mới từ thiết bị khác. Mở lại sổ rồi kiểm tra lại.');
        if(!alive())return;
        if(incoming.kind==='plan'){
          const {panel,run:review}=draw('<h3>Kế hoạch tháng '+incoming.period+'</h3><p>Tệp chỉ có kế hoạch, gồm '+incoming.count+' kỳ. Ví và giao dịch vẫn được giữ nguyên. Bạn có thể xem trước. Chỉ khi chọn Lưu kế hoạch, kế hoạch hiện tại mới được thay thế.</p>'+backup+'<button class="button button-primary" id="preview-plan" type="button">Xem bản nháp kế hoạch</button>'+close,'#preview-plan');
          panel.querySelector('#preview-plan').onclick=()=>review(async active=>{
            if(await session.stale())throw Error('Sổ vừa thay đổi ở tab khác. Hãy mở lại sổ.');
            if(active())session.previewPlan(incoming.plan);
          });
        }else preview(session.prepareUpdate(incoming));
      });
    }

    const form=panel.querySelector('form');
    form.onsubmit=e=>{
      e.preventDefault();
      const {copy,old}=form.elements;
      const data=copy.files[0],password=old.value;
      old.value='';
      return inspect(()=>readHistory(data,password));
    };
  }
  function preview({report:r,apply}) {
    const row=(key,name)=>`<tr><th scope="row">${name}</th><td>${r.before[key]}</td><td>${r.source[key]}</td><td>${r.after[key]}</td></tr>`;
    const {panel,run}=draw(`
      <p id="update-destination"></p>
      <table><thead><tr><th>Mục</th><th>Hiện tại</th><th>Bản cũ</th><th>Sau nhập</th></tr></thead>
      <tbody>${row('accounts','Nguồn tiền')}${row('entries','Giao dịch')}${row('debts','Khoản nợ')}${row('last','Gần nhất')}</tbody></table>
      <p>${r.added?'Sẽ thêm '+r.added+' bản ghi, gồm '+(r.after.entries-r.before.entries)+' giao dịch.':'Không có bản ghi mới có thể thêm an toàn.'}</p>
      <p>Giữ lại dữ liệu hiện tại. Bỏ qua ${r.duplicates} giao dịch trùng mã, ${r.changedIds} giao dịch đã thay đổi và ${r.deleted} bản ghi đã xóa.</p>
      ${r.skipped?'<p class="history-warn">Có '+r.skipped+' mục cần đối chiếu riêng do trùng thông tin hoặc liên kết với ví, nợ hay thẻ đã có. Các mục này sẽ được bỏ qua. Hãy giữ tệp gốc.</p>':''}
      ${backup}
      ${r.added?'<button class="button button-primary" type="button" id="confirm-history">Xác nhận bổ sung</button>':''}
      <button class="button button-secondary" id="choose-again">Chọn lại</button>${close}`,'#choose-again');
    panel.querySelector('#update-destination').textContent='Đối chiếu với sổ trên máy này';
    panel.querySelector('#choose-again').onclick=choose;
    const confirm=panel.querySelector('#confirm-history');
    if(confirm) confirm.onclick=()=>run(async()=>{
      await apply();
      let verified=true;
      try {await session.verifyImport();} catch {verified=false;}
      view.closeDialog();
      await view.refreshBookView();
      const message=verified?'Đã bổ sung '+r.added+' bản ghi trên máy này.':'Mở lại sổ để kiểm tra thay đổi ở tab khác.';
      document.querySelector('#sync-status').textContent=message;
      view.notify(message,!verified);
    });
  }
  choose();
}
