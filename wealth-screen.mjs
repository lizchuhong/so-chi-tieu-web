import './wealth-view.mjs?r=250580d1b3d68ace0363';
import { wealthPlan } from './wealth-plan.mjs?r=250580d1b3d68ace0363';
import { balancesFor, fixedCostTotal, formatMoney, recurringBudgetForMonth, summarizeMonth } from './finance.mjs?r=250580d1b3d68ace0363';
import { ledgerFigures } from './investment.mjs?r=250580d1b3d68ace0363';

function startingPlan(ledger) {
  const selected = ledger.today.slice(0, 7);
  const recurring = recurringBudgetForMonth(ledger.recurringBudgets, selected);
  const accounts = balancesFor(ledger.accounts, ledger.entries.filter(entry => entry.date.slice(0, 7) < selected));
  const cards = ledger.creditCards ?? [];
  const payMonth = ledger.entries.filter(e => e.type === 'income' && e.categoryId === 'salary')
    .map(e => e.date.slice(0, 7)).sort().at(-1);
  const salary = payMonth ? summarizeMonth(ledger.entries, payMonth).salary : 0;
  const current = summarizeMonth(ledger.entries, selected);
  const openingCardDebt = cards.reduce((sum, card) => {
    const change = current.rows.filter(row => row.creditCardId === card.id)
      .reduce((amount, row) => amount + (row.creditKind === 'payment' ? row.amount : -row.amount), 0);
    return sum + Math.max(0, card.balance + change);
  }, 0);
  const plan = {
    salary: current.salary, fixed: fixedCostTotal(recurring?.items ?? []), essential: recurring?.essentials ?? 0,
    reserve: Math.max(0, accounts.filter(a => a.kind === 'savings' && a.goalType === 'emergency').reduce((n, a) => n + a.balance, 0)),
    card: openingCardDebt,
  };
  return wealthPlan.normalize({ version: 1, selected, goals: { regular: salary }, periods: { [selected]: { plan } } });
}

const shell = `
  <div class="wealth-actions">
    <button class="button button-primary" type="button" data-wealth="save">Lưu kế hoạch</button>
    <label class="button button-quiet file-action">Nhập kế hoạch JSON<input type="file" accept=".json,application/json" data-wealth="import"></label>
    <button class="button button-quiet" type="button" data-wealth="export">Tải riêng kế hoạch JSON</button>
    <button class="button button-quiet" type="button" data-wealth="reload" hidden>Nạp lại bản trên sổ</button>
    <p role="status" aria-live="polite"></p>
  </div>
  <so-chi-tieu-plan></so-chi-tieu-plan>
  <section class="panel wealth-reference">
    <h2>Đối chiếu với giao dịch trong sổ</h2><p data-wealth="reference"></p>
    <button class="button button-quiet" type="button" data-wealth="fill">Điền các ô thực tế còn trống từ sổ</button>
    <p>Ăn uống và đi lại tính vào thiết yếu. Góp dự phòng lấy từ giao dịch chuyển từ ví chi sang ví có mục tiêu dự phòng. Bạn tự đối chiếu phần trả nợ cũ, lãi, phí và đầu tư.</p>
  </section>`;

// Keep an unsaved draft in this signed-in session. The caller discards it on every identity change.
export function createWealthScreen({ request }) {
  let current;
  function draft(plan,revision){
    current={revision,draft:wealthPlan.normalize(plan),dirty:true,edited:true,imported:true,
      message:'Đang xem bản nháp. Chọn Lưu kế hoạch để thay kế hoạch hiện tại hoặc Nạp lại bản trên sổ để hủy.'};
  }
  function clear() { current = undefined; }
  function open(main, ledger) {
    const s = current ??= { revision: 0, draft: null, loading: null, saving: false, dirty: false, conflict: false, message: '' };
    const root = document.createElement('div');
    main.replaceChildren(root);
    s.root = root;
    s.ledger = ledger;
    function active() { return current === s && s.root === root && root.isConnected; }
    function setStatus() {
      const info = root.querySelector('[role="status"]');
      if (info) info.textContent = s.message;
      const save = root.querySelector('[data-wealth="save"]');
      if (save) save.disabled = s.saving || s.conflict || !s.dirty;
      const reload = root.querySelector('[data-wealth="reload"]');
      if (reload) reload.hidden = !s.conflict && !(s.imported && s.dirty);
    }
    function updateReference() {
      const { selected, periods } = s.draft;
      const { monthly, sums } = ledgerFigures(s.ledger, selected);
      root.querySelector('[data-wealth="reference"]').textContent = selected.slice(5) + '/' + selected.slice(0, 4) +
        ' · ' + monthly.rows.length + ' giao dịch · Thu ' + formatMoney(monthly.income) + ' · Chi thực tế ' + formatMoney(monthly.expense);
      root.querySelector('[data-wealth="fill"]').disabled = !Object.keys(sums).some(key => periods[selected].actual[key] === null);
    }
    function changed(value) {
      s.draft = value;
      s.dirty = true;
      s.edited = true;
      if (!s.conflict) s.message = 'Có thay đổi chưa lưu.';
      setStatus();
      updateReference();
    }
    async function save() {
      if (s.saving || s.conflict || !s.dirty) return;
      const snapshot = s.draft;
      s.saving = true;
      s.message = 'Đang lưu kế hoạch…';
      setStatus();
      try {
        const result = await request('wealth-plan', 'PUT', { plan: snapshot, revision: s.revision });
        if (current !== s) return;
        s.revision = result.revision;
        s.dirty = s.draft !== snapshot;
        s.message = s.dirty ? 'Đã lưu bản trước. Vẫn còn thay đổi mới chưa lưu.' : 'Đã lưu kế hoạch vào sổ cá nhân.';
      } catch (error) {
        if (current !== s) return;
        s.conflict = error.status === 409;
        s.message = s.conflict ? 'Kế hoạch trên sổ đã đổi. Bạn có thể tải bản nháp trước khi nạp lại bản trên sổ.' : error.message;
      } finally {
        s.saving = false;
        s.updateStatus?.();
      }
    }
    function show() {
      if (!active()) return;
      root.innerHTML = shell;
      const view = root.querySelector('so-chi-tieu-plan');
      view.ledger = s.ledger;
      view.value = s.draft;
      view.addEventListener('ke-hoach-change', e => changed(e.detail));
      const button = action => root.querySelector('[data-wealth="'+action+'"]');
      button('save').onclick = save;
      button('fill').onclick = () => {
        const next = view.value;
        const actual = next.periods[next.selected].actual;
        for (const [key, value] of Object.entries(ledgerFigures(s.ledger, next.selected).sums)) {
          if (actual[key] === null) actual[key] = value;
        }
        view.tab = 'actual';
        view.value = next;
        changed(view.value);
      };
      button('reload').onclick = () => {
        if (!window.confirm('Nạp lại kế hoạch trên sổ và bỏ các sửa đổi chưa lưu ở màn hình này?')) return;
        current = undefined;
        open(main, s.ledger);
      };
      button('import').onchange = async event => {
        const input = event.target;
        const file = input.files[0];
        if (!file) return;
        try {
          if (file.size > 1_000_000) throw new Error('Tệp quá lớn.');
          const parsed=JSON.parse((await file.text()).replace(/^\uFEFF/,''));
          if(parsed?.accounts || parsed?.box)throw Error('Đây là bản sao sổ. Chọn Cập nhật dữ liệu cũ để nhập ví và giao dịch.');
          const imported = wealthPlan.normalize(parsed);
          if (!active()) return;
          if (s.dirty && s.edited && !window.confirm('Mở kế hoạch từ tệp và thay bản nháp đang sửa?')) return;
          view.value = imported;
          s.imported = true; changed(view.value);
          s.message = 'Đã nhập bản nháp. Chọn Lưu kế hoạch để dùng trên sổ.'; setStatus();
        } catch (error) {
          if (active()) { s.message = error instanceof SyntaxError ? 'Tệp JSON không hợp lệ.' : error.message; setStatus(); }
        } finally { input.value = ''; }
      };
      button('export').onclick = () => {
        const url = URL.createObjectURL(new Blob([JSON.stringify(s.draft, null, 2)], { type: 'application/json' }));
        const link = document.createElement('a');
        link.href = url; link.download = 'Ke-hoach-' + s.draft.selected + '.json'; link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
      };
      setStatus(); updateReference();
    }
    s.updateStatus = () => { if (active()) setStatus(); };
    if (s.draft) { show(); return; }
    root.textContent = 'Đang mở kế hoạch cá nhân…';
    if (!s.loading) {
      s.loading = request('wealth-plan').then(saved => {
        if (current !== s) return;
        s.revision = saved.revision;
        s.draft = saved.plan ? wealthPlan.normalize(saved.plan) : startingPlan(s.ledger);
        s.dirty = !saved.plan;
        s.message = saved.plan ? '' : 'Kiểm tra chi phí, quỹ dự phòng và dư nợ trong Thiết lập trước khi lưu lần đầu.';
      }).finally(() => { s.loading = null; });
    }
    s.loading.then(show).catch(error => {
      if (!active()) return;
      root.textContent = error.message + ' ';
      const retry = document.createElement('button');
      retry.className = 'button'; retry.textContent = 'Thử lại'; retry.onclick = () => open(main, s.ledger); root.append(retry);
    });
  }
  return { open, clear, draft, hasDraft:()=>!!(current && (current.saving || current.dirty && current.edited)) };
}
