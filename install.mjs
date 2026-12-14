export function installPlatform(userAgent = '', touchPoints = 0) {
  if (/iPhone|iPad|iPod/u.test(userAgent) || /Macintosh/u.test(userAgent) && touchPoints > 1) return 'ios';
  return /Android/u.test(userAgent) ? 'android' : 'desktop';
}
export function installationDialog({ platform, installed = false, canPrompt = false, message = '' }) {
  const instructions = platform === 'ios'
    ? '<ol><li>Mở app này bằng <strong>Safari</strong>.</li><li>Bấm <strong>Chia sẻ</strong> → <strong>Thêm vào Màn hình chính</strong>.</li><li>Bật <strong>Mở như ứng dụng web</strong> nếu có, rồi bấm <strong>Thêm</strong>.</li></ol>'
    : platform === 'android'
      ? '<ol><li>Mở app này bằng <strong>Chrome</strong> trên điện thoại.</li><li>Bấm menu <strong>⋮</strong> → <strong>Thêm vào màn hình chính</strong> hoặc <strong>Cài đặt ứng dụng</strong>.</li><li>Chọn <strong>Cài đặt</strong> nếu trình duyệt đưa ra lựa chọn, rồi mở biểu tượng <strong>Sổ Chi Tiêu</strong>.</li></ol><p class="budget-hint">Nếu đang mở bên trong ChatGPT, Zalo hoặc Facebook, hãy chọn mở bằng Chrome trước. Nếu chỉ có Tạo lối tắt, thử tải lại trang trong Chrome và xem lại menu cài đặt.</p>'
      : '<p>Trên Chrome hoặc Edge, bấm biểu tượng cài đặt ở thanh địa chỉ, hoặc tìm <strong>Cài đặt ứng dụng</strong> trong menu trình duyệt.</p><p>Trên điện thoại Android: Chrome → ⋮ → Thêm vào màn hình chính → Cài đặt. Trên iPhone: Safari → Chia sẻ → Thêm vào Màn hình chính.</p>';
  return `<header class="dialog-head"><div><h2 id="dialog-title">Cài Sổ Chi Tiêu</h2><p>Mở bằng biểu tượng riêng trên màn hình điện thoại.</p></div><button type="button" class="icon-button" data-action="close-dialog" aria-label="Đóng">×</button></header><div class="dialog-form install-help"><img src="./icons/icon-192.png" width="64" height="64" alt=""><p>${installed ? 'Bạn đang mở app ở chế độ ứng dụng. Lần sau chỉ cần bấm biểu tượng Sổ Chi Tiêu.' : 'Cài một lần, những lần sau bấm biểu tượng để mở, không cần tìm lại đường link.'}</p>
    ${!installed && canPrompt ? '<button class="button button-primary" type="button" data-action="install-now">Cài đặt Sổ Chi Tiêu</button>' : ''}
    ${!installed ? instructions : ''}
    <p id="install-status" role="status">${message}</p>
    <p class="budget-hint">Sau lần mở đầu tiên, có thể dùng sổ trên máy khi mất mạng. Tải bản sao đã mã hóa trước khi đổi thiết bị.</p></div>`;
}
export function setupInstallation({ open, notify }) {
  let pending, installed = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const platform = installPlatform(navigator.userAgent, navigator.maxTouchPoints);
  const show = message => open(installationDialog({ platform, installed, canPrompt: !!pending, message }));
  const status = message => { const el = document.querySelector('#install-status'); if (el) el.textContent = message; };
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault(); pending = event;
    // Make an already-open help panel actionable without interrupting other forms.
    const el = document.querySelector('#install-status');
    if (el?.isConnected && document.querySelector('#dialog')?.open && !document.querySelector('[data-action="install-now"]')) show('Trình duyệt đã sẵn sàng cài app.');
  });
  window.addEventListener('appinstalled', () => {
    pending = undefined; installed = true;
    if (document.querySelector('#install-status') && document.querySelector('#dialog')?.open) show('Đã cài ứng dụng. Bạn có thể mở từ biểu tượng Sổ Chi Tiêu.');
    notify('Đã cài Sổ Chi Tiêu. Mở từ biểu tượng trên thiết bị.');
  });
  async function prompt() {
    if (!pending) { show(); return; }
    const event = pending; pending = undefined;
    const button = document.querySelector('[data-action="install-now"]');
    if (button) button.disabled = true;
    try {
      await event.prompt();
      const result = await event.userChoice;
      status(result.outcome === 'accepted' ? 'Thiết bị đang xử lý cài đặt. Khi hoàn tất, mở bằng biểu tượng Sổ Chi Tiêu.' : 'Bạn chưa cài app. Có thể mở lại mục Cài app hoặc dùng menu trình duyệt.');
    } catch { show('Chưa mở được hộp cài đặt. Hãy dùng menu trình duyệt theo hướng dẫn bên trên.'); }
  }
  return { click(action) {
    if (action === 'install-app') { show(); return true; }
    if (action === 'install-now') { void prompt(); return true; }
    return false;
  } };
}
