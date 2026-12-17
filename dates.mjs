// Human entry is always day/month/year; API and stored values remain ISO dates.
export function parseDateInput(value) {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  if (!text) return '';
  let year, month, day;
  let match = /^(\d{4})-(\d{2})-(\d{2})$/u.exec(text);
  if (match) [, year, month, day] = match;
  else {
    match = /^(\d{1,2})([/.\-])(\d{1,2})\2(\d{4})$/u.exec(text);
    if (match) [, day, , month, year] = match;
    else { match = /^(\d{2})(\d{2})(\d{4})$/u.exec(text); if (match) [, day, month, year] = match; else return null; }
  }
  const y = Number(year), m = Number(month), d = Number(day);
  if (y < 1000 || y > 9999 || m < 1 || m > 12 || d < 1 || d > new Date(Date.UTC(y, m, 0)).getUTCDate()) return null;
  return year + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
}
export function displayDateInput(value) {
  const date = parseDateInput(value);
  return date ? date.slice(8, 10) + '/' + date.slice(5, 7) + '/' + date.slice(0, 4) : value ?? '';
}
const dateEscape = value => String(value ?? '').replace(/[&<>"']/gu, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export function dateInputField(name, value, { min = '', max = '', required = false, label = 'ngày', describedby = '' } = {}) {
  const iso = parseDateInput(value) || '';
  return `<span class="date-field"><input type="text" name="${dateEscape(name)}" data-date aria-label="${dateEscape(label.charAt(0).toUpperCase() + label.slice(1))}" inputmode="numeric" maxlength="10" autocomplete="off" placeholder="dd/mm/yyyy" value="${dateEscape(displayDateInput(value))}"${required ? ' required' : ''}${describedby ? ` aria-describedby="${dateEscape(describedby)}"` : ''}>
    <button type="button" class="date-calendar-button" data-action="pick-date" aria-label="Chọn ${dateEscape(label)} trên lịch" title="Chọn ngày trên lịch"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/></svg></button>
    <input type="date" data-date-native tabindex="-1" aria-hidden="true" value="${dateEscape(iso)}"${min ? ` min="${dateEscape(min)}"` : ''}${max ? ` max="${dateEscape(max)}"` : ''}></span>`;
}
export function formatDateField(field) {
  if (!field.matches?.('input[data-date]')) return;
  const iso = parseDateInput(field.value);
  if (iso) field.value = displayDateInput(iso);
  const native = field.closest('.date-field')?.querySelector('[data-date-native]');
  if (native) native.value = iso || '';
}
export function syncPickedDate(native) {
  if (!native.matches?.('[data-date-native]')) return false;
  const field = native.closest('.date-field').querySelector('input[data-date]');
  field.value = displayDateInput(native.value);
  field.dispatchEvent(new Event('input', { bubbles: true }));
  field.dispatchEvent(new Event('change', { bubbles: true }));
  return true;
}
export function openDatePicker(button) {
  const wrapper = button.closest('.date-field');
  const field = wrapper.querySelector('input[data-date]'), native = wrapper.querySelector('[data-date-native]');
  native.value = parseDateInput(field.value) || '';
  try { if (native.showPicker) native.showPicker(); else { native.focus(); native.click(); } }
  catch { field.focus(); }
}
