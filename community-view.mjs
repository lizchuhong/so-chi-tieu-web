import { dateInputField } from './dates.mjs?r=ebff569f1788cda3f157';
import { safe, icon } from './view.mjs?r=ebff569f1788cda3f157';
import { formatMoney, formatNumber, parseMoney, todayInVietnam } from './finance.mjs?r=ebff569f1788cda3f157';
import { splitSharedAmount } from './shared-finance.mjs?r=ebff569f1788cda3f157';

export const communityNavItem = ['community', 'Bạn bè & sổ chung', 'share'];
const btn = (action, label, extra = '', primary = false) => `<button type="button" class="button ${primary ? 'button-primary' : 'button-secondary'}" data-action="community-${action}" ${extra}>${label}</button>`;
export const onlineBadge = (online, extra = '') => `<span class="online-status" data-online="${!!online}" ${extra}>${online ? 'Online' : 'Offline'}</span>`;
const empty = text => `<p class="community-empty">${safe(text)}</p>`;
const err = '<div class="form-error" role="alert" hidden></div>';
const dateLabel = value => safe(value.split('-').reverse().join('/'));
const timeLabel = value => safe(new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'short', timeStyle: 'short' }).format(new Date(value)));
const actions = label => `<div class="dialog-actions">${btn('close', 'Hủy')}<button class="button button-primary" type="submit">${label}</button></div>`;
const dialogHead = (title, subtitle) => `<header class="dialog-head"><div><h2 id="dialog-title">${safe(title)}</h2><p>${safe(subtitle)}</p></div><button type="button" class="icon-button" data-action="close-dialog" aria-label="Đóng">${icon('close')}</button></header>`;

export function communityView(state) {
  const { data, loading, error, tab } = state;
  return `<div class="community"><header class="page-heading"><div><p class="eyebrow">CÙNG NHAU RÕ RÀNG HƠN</p><h1>Bạn bè & sổ chung</h1><p class="page-subtitle">Kết nối, trò chuyện và chia khoản chi — mỗi người vẫn giữ sổ riêng.</p></div>${btn('refresh', icon('arrows', 16) + ' Tải lại', loading ? 'disabled' : '')}</header>
    <p class="community-notice">${icon('lock', 18)} Chỉ kết nối khi đồng ý lời mời. Bạn bè không thấy email, ví, lương hay nợ cá nhân. Quản trị ứng dụng không tự có quyền mở chat hoặc sổ chung.</p>
    <div class="community-tabs" role="tablist" aria-label="Bạn bè và sổ chung">${[['friends', 'Bạn bè'], ['chat', 'Tin nhắn' + (data?.friends.some(f => f.unread) ? ' •' : '')], ['groups', 'Sổ chi chung']].map(([id, title]) => `<button role="tab" type="button" aria-selected="${id === tab}" data-action="community-tab" data-tab="${id}">${title}</button>`).join('')}</div>
    ${error ? `<p class="form-error" role="alert">${safe(error)}</p>` : ''}
    ${!data ? empty(loading ? 'Đang mở kết nối của bạn…' : 'Bấm Tải lại để mở kết nối.') : tab === 'friends' ? friendsView(state) : tab === 'chat' ? chatView(state) : groupsView(state)}
  </div>`;
}
function friendsView({ data, drafts }) {
  const profile = data.profile;
  const accepted = data.friends.filter(f => f.status === 'accepted');
  const pending = data.friends.filter(f => f.status === 'pending');
  return `<div class="community-columns"><section class="panel community-panel"><p class="eyebrow">DANH THIẾP CỦA BẠN</p><h2>Để bạn bè nhận ra bạn</h2>
    <form id="community-profile" class="community-form"><label>Tên hiển thị<input name="name" value="${safe(profile.name)}" minlength="2" maxlength="80" required autocomplete="nickname"></label>
      <label class="community-check"><input type="checkbox" name="showOnline"${profile.showOnline ? ' checked' : ''}><span>Cho bạn bè thấy trạng thái online của tôi</span></label>
      <small class="budget-hint">Quản trị vẫn thấy trạng thái hoạt động để vận hành ứng dụng. Online là tín hiệu gần đây, có thể trễ đến 90 giây.</small>${err}<button class="button button-primary" type="submit">Lưu hồ sơ</button></form>
    <div class="community-code"><small>MÃ KẾT BẠN CỦA BẠN</small><code>BAN-${profile.id.toUpperCase()}</code>${btn('copy-code', icon('copy', 15) + ' Sao chép mã')}</div>
    <form id="community-friend" class="community-form"><label>Mã kết bạn của người kia<input name="code" value="${safe(drafts.code)}" placeholder="BAN-…" maxlength="36" required autocapitalize="characters" spellcheck="false"></label>${err}<button class="button button-secondary" type="submit">Gửi lời mời kết bạn</button></form>
    <p class="budget-hint">Gửi mã riêng cho người bạn muốn kết nối. Ứng dụng không cung cấp danh bạ email công khai.</p>
    </section><div><section class="panel community-panel"><h2>Bạn bè <span class="community-count">${accepted.length}</span></h2>
    <div class="community-people">${accepted.map(f => `<article class="community-person"><div><strong>${safe(f.user.name)}</strong>${onlineBadge(f.user.online, `data-presence-id="${f.user.id}"`)}${!f.available ? '<small>Tài khoản đang tạm dừng</small>' : ''}</div>${btn('chat', 'Nhắn tin', `data-id="${f.user.id}"${!f.available ? ' disabled' : ''}`)}</article>`).join('') || empty('Chưa có bạn bè. Dùng mã kết bạn để gửi lời mời đầu tiên.')}</div></section>
    <section class="panel community-panel"><h2>Lời mời <span class="community-count">${pending.length}</span></h2>${pending.map(f => `<article class="community-person"><div><strong>${safe(f.user.name)}</strong><small>${f.incoming ? 'Muốn kết bạn với bạn' : 'Đang chờ đồng ý'}</small></div><div class="community-buttons">${f.incoming ? btn('friend-accept', 'Đồng ý', `data-id="${f.id}"`, true) + btn('friend-decline', 'Từ chối', `data-id="${f.id}"`) : btn('friend-cancel', 'Hủy lời mời', `data-id="${f.id}"`)}</div></article>`).join('') || empty('Không có lời mời đang chờ.')}</section></div></div>`;
}
export function chatMessages(chat) {
  return chat.messages.map(m => `<article class="community-message${m.mine ? ' mine' : ''}" data-seq="${m.seq}"><p>${safe(m.body)}</p><time>${timeLabel(m.createdAt)}</time></article>`).join('') || empty('Bắt đầu cuộc trò chuyện với một lời chào.');
}
function chatView({ data, drafts, friend }) {
  const friends = data.friends.filter(f => f.status === 'accepted');
  const chat = data.chat;
  return `<div class="community-chat-layout"><section class="panel community-panel community-chat-list"><h2>Cuộc trò chuyện</h2>${friends.map(f => `<button type="button" class="community-chat-person${friend === f.user.id ? ' selected' : ''}" data-action="community-chat" data-id="${f.user.id}"${!f.available ? ' disabled' : ''}><strong>${safe(f.user.name)}</strong>${onlineBadge(f.user.online, `data-presence-id="${f.user.id}"`)}${f.unread ? `<span class="community-unread">${f.unread} chưa đọc</span>` : ''}</button>`).join('') || empty('Hãy kết bạn trước để trò chuyện.')}</section>
    <section class="panel community-chat"><header class="community-chat-head"><div><h2>${safe(chat?.friend.name || 'Tin nhắn riêng')}</h2>${chat ? onlineBadge(chat.friend.online, `data-presence-id="${chat.friend.id}"`) : ''}</div><span class="budget-hint">Tự cập nhật mỗi 8 giây</span></header>
    ${chat ? `<div class="community-history-actions">${chat.hasOlder ? btn('older', 'Tin trước đó') : ''}${chat.before ? btn('latest', 'Về tin mới nhất') : ''}</div><div class="community-messages" id="community-messages" aria-label="Nội dung trò chuyện">${chatMessages(chat)}</div>
      <form id="community-message" class="community-composer"><label class="sr-only" for="community-message-text">Tin nhắn</label><textarea id="community-message-text" name="text" maxlength="2000" rows="2" required placeholder="Viết tin nhắn…">${safe(drafts.message[friend] || '')}</textarea><button type="submit" class="button button-primary">Gửi tin</button>${err}</form>` : empty('Chọn một người bạn để mở lịch sử trò chuyện.')}
      <p class="community-chat-note">Tin được lưu trên máy chủ; chưa mã hóa đầu cuối. Chỉ hai tài khoản trong cuộc trò chuyện được mở tin qua ứng dụng. Chưa có thông báo đẩy.</p></section></div>`;
}
function groupsView({ data }) {
  const active = data.groups.filter(g => g.status === 'active'), pending = data.groups.filter(g => g.status === 'pending');
  const group = data.group;
  const names = new Map(group?.members.map(m => [m.id, m.name]) || []);
  const name = id => safe(names.get(id) || 'Thành viên');
  return `<div class="community-group-tools"><label>Chọn sổ chung<select id="community-group-select"><option value="">Chọn một sổ…</option>${active.map(g => `<option value="${g.id}"${g.id === group?.id ? ' selected' : ''}>${safe(g.name)}</option>`).join('')}</select></label>
    <form id="community-group-create" class="community-inline-form"><label>Tạo sổ mới<input name="name" minlength="2" maxlength="80" required placeholder="Ví dụ: Tiền nhà cùng nhau"></label><button type="submit" class="button button-primary">Tạo sổ</button>${err}</form></div>
    ${pending.map(g => `<div class="panel community-person community-panel"><div><strong>${safe(g.name)}</strong><small>${safe(g.creatorName)} mời bạn vào sổ</small></div><div class="community-buttons">${btn('group-accept', 'Tham gia', `data-id="${g.id}"`, true)}${btn('group-decline', 'Từ chối', `data-id="${g.id}"`)}</div></div>`).join('')}
    ${!group ? `<section class="panel community-panel">${empty('Tạo hoặc chọn sổ để chia tiền ăn, du lịch, tiền nhà… Người được mời phải đồng ý trước khi xem sổ.')}</section>` : `
    <section class="panel community-panel"><header class="panel-head"><div><p class="eyebrow">SỔ CHUNG</p><h2>${safe(group.name)}</h2><p>Đã chi chung ${formatMoney(group.total)}</p></div><div class="community-buttons">${group.role === 'admin' ? btn('invite', 'Mời bạn') : ''}${btn('expense', icon('plus', 16) + ' Ghi khoản chi', '', true)}</div></header>
      <p class="community-notice">Sổ chung theo dõi phần chia và hoàn trả. Các thao tác ở đây không tự trừ/cộng ví cá nhân, không chuyển tiền ngân hàng.</p>
      <div class="community-balances">${group.members.map(m => `<article><strong>${safe(m.name)}${m.isMe ? ' · Bạn' : ''}</strong>${onlineBadge(m.online, `data-presence-id="${m.id}"`)}<b class="${m.net < 0 ? 'negative' : 'positive'}">${formatMoney(Math.abs(m.net))}</b><small>${m.net < 0 ? 'Cần hoàn lại' : m.net > 0 ? 'Cần nhận lại' : 'Đã cân bằng'}</small></article>`).join('')}</div>
      <h3>Gợi ý hoàn trả</h3>${group.payments.map((p, i) => `<div class="community-person"><p><strong>${name(p.from)}</strong> → <strong>${name(p.to)}</strong><small>${formatMoney(p.amount)}</small></p>${p.isMine ? btn('settle', 'Ghi đã hoàn trả', `data-index="${i}"`) : ''}</div>`).join('') || empty('Không có khoản cần hoàn trả. Mọi người đã cân bằng.')}
    </section>
    <div class="community-columns"><section class="panel community-panel"><h2>Khoản chi chung</h2>${group.expenses.map(e => `<article class="community-expense${e.removed ? ' removed' : ''}"><div class="community-person"><div><strong>${safe(e.description)}</strong><small>${dateLabel(e.date)} · ${name(e.paidBy)} trả trước</small></div><b>${formatMoney(e.amount)}</b></div>
      ${e.removed ? '<p class="budget-hint">Đã hủy · Giữ lại lịch sử</p>' : `<details><summary>Phần chia cho ${e.splits.length} người</summary>${e.splits.map(s => `<p>${name(s.id)} <b>${formatMoney(s.amount)}</b></p>`).join('')}</details>${e.isMine ? btn('delete-expense', 'Hủy khoản chi', `data-id="${e.id}"`) : ''}`}</article>`).join('') || empty('Chưa có khoản chi trong trang này.')}</section>
      <section class="panel community-panel"><h2>Lịch sử hoàn trả</h2>${group.settlements.map(s => `<article class="community-expense"><strong>${name(s.from)} → ${name(s.to)}</strong><p>${formatMoney(s.amount)}</p><small>${dateLabel(s.date)} · Đã ghi nhận thủ công</small></article>`).join('') || empty('Chưa có khoản hoàn trả trong trang này.')}</section></div>
    <div class="community-pagination">${btn('history', 'Trang trước', `data-page="${group.historyPage - 1}"${group.historyPage <= 1 ? ' disabled' : ''}`)}<span>Lịch sử ${group.historyPage}/${group.historyPages}</span>${btn('history', 'Trang sau', `data-page="${group.historyPage + 1}"${group.historyPage >= group.historyPages ? ' disabled' : ''}`)}</div>`}`;
}
export function sharedSplitPreview(form, group) {
  const amount = parseMoney(form.elements.amount.value);
  const participants = [...form.querySelectorAll('[name="participant"]:checked')].map(input => input.value);
  if (!amount || !participants.length) return '<p class="budget-hint">Nhập số tiền và chọn ít nhất một người để xem phần chia.</p>';
  try { return splitSharedAmount(amount, participants).map(s => `<p><span>${safe(group.members.find(m => m.id === s.owner)?.name)}</span><strong>${formatMoney(s.amount)}</strong></p>`).join('') + `<p class="community-split-total">Tổng ${formatMoney(amount)} · Chia chính xác từng đồng</p>`; }
  catch { return '<p class="budget-hint">Số tiền hoặc thành viên chưa hợp lệ.</p>'; }
}
export function communityExpenseDialog(group) {
  return dialogHead('Ghi khoản chi chung', 'Bạn là người trả trước. Chọn những người cùng chịu khoản chi này.') + `<form id="community-expense" class="dialog-form" novalidate>
    <label>Nội dung<input name="description" maxlength="160" required placeholder="Ví dụ: Bữa tối thứ sáu"></label><div class="form-grid"><label>Số tiền (VNĐ)<input name="amount" data-money inputmode="numeric" required placeholder="0"></label><label>Ngày chi${dateInputField('date', todayInVietnam(), { min: '2000-01-01', max: todayInVietnam(), required: true, label: 'ngày chi' })}</label></div>
    <fieldset class="community-participants"><legend>Chia đều cho</legend>${group.members.map(m => `<label class="community-check"><input type="checkbox" name="participant" value="${m.id}" checked><span>${safe(m.name)}${m.isMe ? ' · Bạn' : ''}</span></label>`).join('')}</fieldset><div id="community-split-preview" class="community-split-preview"><p>Nhập số tiền để xem phần chia.</p></div>
    <p class="budget-hint">Khoản này chỉ cập nhật sổ chung. Hãy ghi chi ở sổ cá nhân nếu bạn cũng muốn theo dõi dòng tiền trong ví.</p>${err}${actions('Lưu khoản chi')}</form>`;
}
export function communityInviteDialog(data) {
  const available = data.friends.filter(f => f.status === 'accepted' && f.available && !data.group.members.some(m => m.id === f.user.id));
  return dialogHead('Mời bạn vào sổ', 'Chỉ bạn bè đã kết nối mới nhận được lời mời. Họ cần bấm Tham gia.') + `<form id="community-invite" class="dialog-form"><label>Chọn bạn<select name="friend" required><option value="">Chọn người nhận…</option>${available.map(f => `<option value="${f.user.id}">${safe(f.user.name)}</option>`).join('')}</select></label>${!available.length ? empty('Hãy kết bạn với người mới trước khi mời vào sổ.') : ''}${err}${actions('Gửi lời mời vào sổ')}</form>`;
}
export function communitySettlementDialog(group, payment) {
  return dialogHead('Ghi đã hoàn trả', 'Chỉ bấm lưu sau khi bạn thực sự đã đưa tiền hoặc chuyển tiền cho người nhận.') + `<form id="community-settlement" class="dialog-form" novalidate><p>Người nhận: <strong>${safe(group.members.find(m => m.id === payment.to)?.name)}</strong></p><label>Số đã hoàn trả (VNĐ)<input name="amount" value="${formatNumber(payment.amount)}" data-money inputmode="numeric" required></label><label>Ngày hoàn trả${dateInputField('date', todayInVietnam(), { min: '2000-01-01', max: todayInVietnam(), required: true, label: 'ngày hoàn trả' })}</label><p class="budget-hint">Tối đa theo gợi ý này: ${formatMoney(payment.amount)}. Bạn có thể ghi trả một phần. Ứng dụng không chuyển tiền hoặc sửa ví cá nhân.</p>${err}${actions('Xác nhận đã hoàn trả')}</form>`;
}
export function communityDeleteDialog(expense) {
  return dialogHead('Hủy khoản chi chung', expense.description) + `<form id="community-delete" class="dialog-form"><p>Khoản ${formatMoney(expense.amount)} sẽ ngừng tính vào phần chia. Lịch sử khoản chi và các lần đã hoàn trả vẫn được giữ. Nếu đã hoàn tiền trước đó, sổ có thể phát sinh phần cần trả lại.</p>${err}${actions('Hủy khoản chi')}</form>`;
}
