import { parseDateInput } from './dates.mjs?r=f66340658be19b560e30';
import { parseMoney } from './finance.mjs?r=f66340658be19b560e30';
import { chatMessages, communityDeleteDialog, communityExpenseDialog, communityInviteDialog, communitySettlementDialog, communityView, sharedSplitPreview } from './community-view.mjs?r=f66340658be19b560e30';

export function createCommunityController(hooks) {
  const initial = () => ({ data: null, loading: false, error: '', tab: 'friends', friend: '', group: '', before: null, history: 1, drafts: { code: '', message: {} } });
  let state = initial(), sequence = 0, mutationBusy = false, presenceBusy = false, modal = null, groupDraft = null;
  const messageDrafts = new Map();
  const ready = () => hooks.identity() && !document.hidden;
  const visible = () => ready() && hooks.route() === 'community';
  const redraw = () => { if (hooks.route() === 'community' && hooks.identity()) hooks.render(); };
  function preserveRender(quiet) {
    const pane = document.querySelector('#community-messages');
    const atBottom = !pane || pane.scrollHeight - pane.scrollTop - pane.clientHeight < 60;
    const scroll = pane?.scrollTop ?? 0;
    if (quiet && state.data) {
      const online = new Map(state.data.friends.map(f => [f.user.id, f.user.online]));
      for (const member of state.data.group?.members || []) online.set(member.id, member.online);
      for (const badge of document.querySelectorAll('.community [data-presence-id]')) {
        if (!online.has(badge.dataset.presenceId)) continue;
        const value = online.get(badge.dataset.presenceId);
        badge.dataset.online = String(value); badge.textContent = value ? 'Online' : 'Offline';
      }
    }
    const focusedForm = document.activeElement?.closest('form[id^="community-"]');
    if (quiet && (focusedForm || document.querySelector('#dialog')?.open)) {
      if (pane && state.data.chat) {
        const html = chatMessages(state.data.chat);
        if (pane.innerHTML !== html) pane.innerHTML = html;
        pane.scrollTop = atBottom ? pane.scrollHeight : scroll;
      }
      return;
    }
    redraw();
    const next = document.querySelector('#community-messages');
    if (next) next.scrollTop = atBottom ? next.scrollHeight : scroll;
  }
  async function markRead(data) {
    if (state.tab !== 'chat' || state.before || !visible() || !data.chat?.messages.length) return;
    const seq = data.chat.messages.at(-1).seq;
    const item = data.friends.find(f => f.user.id === data.chat.friend.id);
    if (!item?.unread) return;
    try {
      await hooks.request('social/read', 'POST', { friend: data.chat.friend.id, seq });
      item.unread = 0;
    } catch { /* A later visible poll retries. */ }
  }
  async function load(quiet = false) {
    if (!hooks.identity() || state.loading) return;
    const ticket = ++sequence;
    state.loading = true; state.error = '';
    if (!quiet) redraw();
    const params = new URLSearchParams();
    if (state.tab === 'chat' && state.friend) { params.set('friend', state.friend); if (state.before) params.set('before', state.before); }
    if (state.tab === 'groups' && state.group) { params.set('group', state.group); params.set('history', state.history); }
    try {
      const data = await hooks.request('social/state' + (params.size ? '?' + params : ''));
      if (ticket !== sequence || !hooks.identity()) return;
      state.data = data;
      void markRead(data);
    } catch (error) {
      if (ticket !== sequence || !hooks.identity()) return;
      state.error = error.message;
      if (error.status === 403 || error.status === 404) { state.friend = ''; state.group = ''; }
    } finally {
      if (ticket === sequence) { state.loading = false; preserveRender(quiet); }
    }
  }
  function invalidate() { sequence += 1; state.loading = false; }
  async function presence() {
    if (!ready() || presenceBusy) return;
    presenceBusy = true;
    try { await hooks.request('social/presence', 'POST', {}); if (hooks.identity()) await hooks.presenceUpdated(); }
    catch { /* Presence expires automatically when disconnected. */ }
    finally { presenceBusy = false; }
  }
  async function mutate(path, body, form, message, after) {
    if (mutationBusy || !hooks.identity()) return;
    mutationBusy = true; invalidate();
    if (form) hooks.busy(form, true);
    let succeeded = false;
    try {
      await hooks.request('social/' + path, 'POST', body);
      succeeded = true;
      if (modal) { hooks.close(); modal = null; }
      after?.();
      hooks.notify(message);
    } catch (error) {
      if (!hooks.identity()) return;
      if (form?.isConnected) hooks.error(form, error.message);
      else hooks.notify(error.message, true);
      if (error.status === 409) {
        if (modal) { hooks.close(); modal = null; hooks.notify(error.message + ' Mở lại thao tác để xem số mới.', true); }
        invalidate(); await load(true);
      }
    } finally {
      mutationBusy = false;
      if (form) hooks.busy(form, false);
    }
    if (succeeded) { invalidate(); await load(); }
  }
  async function click(action, button) {
    if (mutationBusy || !hooks.identity()) return;
    if (action === 'open') { hooks.close(); hooks.navigate(); return; }
    if (action === 'close') { hooks.close(); modal = null; return; }
    if (action === 'refresh') { invalidate(); await load(); return; }
    if (action === 'tab') {
      state.tab = button.dataset.tab;
      if (state.tab === 'chat' && !state.friend) state.friend = state.data?.friends.find(f => f.status === 'accepted' && f.available)?.user.id || '';
      invalidate(); await load(); return;
    }
    if (action === 'copy-code') {
      try { await navigator.clipboard.writeText('BAN-' + state.data.profile.id.toUpperCase()); hooks.notify('Đã sao chép mã kết bạn.'); }
      catch { hooks.notify('Chưa sao chép được. Bạn có thể chọn mã và sao chép thủ công.', true); }
      return;
    }
    if (action === 'chat') {
      state.tab = 'chat'; state.friend = button.dataset.id; state.before = null;
      if (state.data) delete state.data.chat;
      invalidate(); await load(); return;
    }
    if (action === 'older' || action === 'latest') {
      state.before = action === 'older' ? state.data.chat.messages[0]?.seq : null;
      invalidate(); await load(); return;
    }
    if (action.startsWith('friend-')) {
      const item = state.data?.friends.find(f => f.id === button.dataset.id);
      if (!item) return;
      const cancel = action === 'friend-cancel';
      await mutate(cancel ? 'friend-cancel' : 'friend-response', { id: item.id, revision: item.revision, status: action === 'friend-accept' ? 'accepted' : 'declined' }, null,
        action === 'friend-accept' ? 'Đã kết bạn. Bạn có thể nhắn tin và mời vào sổ chung.' : 'Đã cập nhật lời mời.');
      return;
    }
    if (action === 'group-accept' || action === 'group-decline') {
      const item = state.data?.groups.find(g => g.id === button.dataset.id);
      if (!item) return;
      await mutate('group-response', { group: item.id, revision: item.membershipRevision, status: action === 'group-accept' ? 'active' : 'declined' }, null,
        action === 'group-accept' ? 'Đã tham gia sổ chung.' : 'Đã từ chối lời mời.', () => { if (action === 'group-accept') state.group = item.id; });
      return;
    }
    const group = state.data?.group;
    if (!group) return;
    if (action === 'history') { state.history = Number(button.dataset.page); invalidate(); await load(); return; }
    if (action === 'invite') { modal = { kind: 'invite', group: group.id }; hooks.open(communityInviteDialog(state.data), 'select'); }
    if (action === 'expense') { modal = { kind: 'expense', id: crypto.randomUUID(), group: group.id, revision: group.revision, snapshot: group }; hooks.open(communityExpenseDialog(group), '[name="description"]'); }
    if (action === 'settle') {
      const payment = group.payments[Number(button.dataset.index)];
      if (!payment?.isMine) return;
      modal = { kind: 'settlement', id: crypto.randomUUID(), group: group.id, revision: group.revision, payment };
      hooks.open(communitySettlementDialog(group, payment), '[name="amount"]');
    }
    if (action === 'delete-expense') {
      const expense = group.expenses.find(e => e.id === button.dataset.id && e.isMine && !e.removed);
      if (!expense) return;
      modal = { kind: 'delete', group: group.id, expense }; hooks.open(communityDeleteDialog(expense), '[type="submit"]');
    }
  }
  async function submit(form) {
    if (mutationBusy || !hooks.identity()) return;
    const f = form.elements;
    if (form.id === 'community-profile') return mutate('profile', { name: f.name.value, showOnline: f.showOnline.checked, revision: state.data.profile.revision }, form, 'Đã lưu hồ sơ kết bạn.');
    if (form.id === 'community-friend') return mutate('friend-request', { code: f.code.value }, form, 'Đã gửi lời mời hoặc lời mời đã tồn tại.', () => { state.drafts.code = ''; });
    if (form.id === 'community-message') {
      const text = f.text.value.trim();
      if (!text) return hooks.error(form, 'Hãy viết tin nhắn trước khi gửi.');
      const key = state.friend + '\n' + text;
      if (!messageDrafts.has(key)) messageDrafts.set(key, crypto.randomUUID());
      const friend = state.friend;
      return mutate('message', { id: messageDrafts.get(key), friend, text }, form, 'Đã gửi tin nhắn.', () => { state.drafts.message[friend] = ''; messageDrafts.delete(key); state.before = null; });
    }
    if (form.id === 'community-group-create') {
      const name = f.name.value.trim();
      if (groupDraft?.name !== name) groupDraft = { name, id: crypto.randomUUID() };
      const draft = groupDraft;
      return mutate('group-create', draft, form, 'Đã tạo sổ chung. Mời bạn bè vào để cùng ghi chi.', () => { state.group = draft.id; state.history = 1; groupDraft = null; });
    }
    if (!modal) return;
    if (['community-expense', 'community-settlement'].includes(form.id) && !parseDateInput(f.date.value)) return hooks.error(form, 'Nhập ngày hợp lệ theo ngày/tháng/năm, ví dụ 12/11/2026.', f.date);
    if (form.id === 'community-invite' && modal.kind === 'invite') return mutate('group-invite', { group: modal.group, friend: f.friend.value }, form, 'Đã gửi lời mời vào sổ.');
    if (form.id === 'community-expense' && modal.kind === 'expense') {
      return mutate('shared-expense', { id: modal.id, group: modal.group, groupRevision: modal.revision, amount: parseMoney(f.amount.value), date: parseDateInput(f.date.value),
        description: f.description.value, participants: [...form.querySelectorAll('[name="participant"]:checked')].map(el => el.value) }, form, 'Đã chia khoản chi. Ví cá nhân không thay đổi.');
    }
    if (form.id === 'community-settlement' && modal.kind === 'settlement') {
      const amount = parseMoney(f.amount.value);
      if (!amount || amount > modal.payment.amount) return hooks.error(form, 'Số tiền phải lớn hơn 0 và không vượt mức gợi ý đang xác nhận.');
      return mutate('settlement', { id: modal.id, group: modal.group, groupRevision: modal.revision, to: modal.payment.to, amount, date: parseDateInput(f.date.value) }, form, 'Đã ghi nhận hoàn trả trong sổ chung.');
    }
    if (form.id === 'community-delete' && modal.kind === 'delete') return mutate('shared-delete', { group: modal.group, id: modal.expense.id, revision: modal.expense.revision }, form, 'Đã hủy khoản chi và tính lại phần chia.');
  }
  function input(field) {
    if (field.form?.id === 'community-message') state.drafts.message[state.friend] = field.value;
    if (field.form?.id === 'community-friend') state.drafts.code = field.value;
    if (field.form?.id === 'community-expense' && modal?.kind === 'expense') {
      document.querySelector('#community-split-preview').innerHTML = sharedSplitPreview(field.form, modal.snapshot);
    }
  }
  function change(field) {
    if (field.id === 'community-group-select') { state.group = field.value; state.history = 1; invalidate(); void load(); return true; }
    if (field.form?.id.startsWith('community-')) { input(field); return true; }
    return false;
  }
  document.addEventListener('keydown', event => {
    if (!event.target.matches?.('.community-tabs [role="tab"]') || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    const tabs = [...document.querySelectorAll('.community-tabs [role="tab"]')];
    const current = tabs.indexOf(event.target);
    const index = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (current + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
    event.preventDefault(); tabs[index].focus(); tabs[index].click();
  });
  setInterval(() => void presence(), 30_000);
  setInterval(() => {
    if (visible() && !mutationBusy && !document.querySelector('#dialog')?.open && !state.before && !state.error) void load(true);
  }, 8_000);
  document.addEventListener('visibilitychange', () => { if (ready()) { void presence(); if (visible() && !state.before) void load(true); } });
  return {
    view: () => communityView(state), click, submit, input, change, onSession: () => void presence(),
    ensureLoaded: () => { if (!state.data && !state.loading && !state.error) void load(); },
    clear: () => { invalidate(); state = initial(); modal = null; groupDraft = null; messageDrafts.clear(); },
  };
}
