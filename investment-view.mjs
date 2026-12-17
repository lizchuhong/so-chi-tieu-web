import { investmentForMonth } from './investment.mjs?r=ebff569f1788cda3f157';
import { formatMoney } from './finance.mjs?r=ebff569f1788cda3f157';

const decimal = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 });
const monthLabel = month => month.slice(5) + '/' + month.slice(0, 4);
const guidance = {
  salary: 'Ghi giao dịch Lương trong tháng hoặc nhập Lương thực nhận ở Thực tế. Bạn có thể thử lương dự kiến trong Thiết lập.',
  living: 'Hãy nhập chi phí sinh hoạt thiết yếu trong Thiết lập để tính số tiền cần giữ lại.',
  reserveSetup: 'Hãy nhập chi phí và số tháng dự phòng trong Thiết lập để tính mức quỹ cần giữ.',
  interest: 'Ưu tiên xử lý nợ thẻ đang tính lãi hoặc khoản vay lãi từ 8%/năm. Cập nhật số dư sau khi trả rồi xem lại mức góp.',
  statement: 'Kiểm tra sao kê, hạn trả và tình trạng lãi trong Nguồn tiền hoặc Thiết lập trước khi đầu tư.',
  rate: 'Bổ sung lãi suất khoản vay trong Trả nợ để đối chiếu chi phí vay. Nếu vay miễn lãi, hãy nhập 0%.',
  cash: 'Lương tháng này đã dành hết cho các khoản cần trả hoặc đã phân bổ. Kiểm tra chi tiết bên dưới.',
  reserve: 'Ưu tiên bổ sung quỹ dự phòng trong tài khoản dễ rút. Phần còn dư tháng này chưa vượt khoảng thiếu của quỹ.',
  limit: 'Tháng này bạn đã chạm mức góp đã đặt. Xem lại trần góp và số đã đầu tư trong Thực tế.',
};

function item(label, amount) {
  return '<div class="inv-row"><dt>' + label + '</dt><dd>' + formatMoney(amount) + '</dd></div>';
}

function instructions(result, plan) {
  if (result.reason) return guidance[result.reason];
  if (result.forecast) return 'Đây là kịch bản dự kiến. Khi nhận lương, ghi lại số thực nhận để cập nhật mức có thể góp.';
  if (!result.current) return 'Đây là ước tính cho kỳ đã qua, dựa trên nhật ký và số liệu kế hoạch của kỳ đó.';
  let message = result.topUp ? 'Dành ' + formatMoney(result.topUp) + ' cho quỹ dự phòng trước. ' : '';
  message += plan.horizon <= 5
    ? 'Bạn sẽ cần tiền trong vòng 5 năm. Ưu tiên tiền gửi dễ rút hoặc có kỳ hạn khớp ngày cần dùng.'
    : 'Mức góp thêm được giới hạn theo lương và phần dư sau khi chừa các khoản cần chi.';
  return message;
}

function direction(result, plan) {
  if (!result.amount) return '';
  const short = plan.horizon <= 5;
  const cautious = !result.equityPercent;
  const explain = short ? 'Kỳ hạn đến 5 năm ưu tiên giữ vốn, kể cả khi bạn chọn mức chịu biến động cao.'
    : cautious ? 'Với mức thận trọng, có thể chia tiền gửi thành nhiều kỳ hạn để linh hoạt khi cần rút.'
    : 'Có thể tìm hiểu quỹ chỉ số hoặc ETF theo thị trường rộng. So sánh phí và mức biến động. Giá trị quỹ có thể giảm, kể cả trong nhiều năm.';
  return `<div class="inv-block">
    <h4>Phân bổ tham khảo</h4>
    <dl>
      ${item('Tiền gửi · ' + (100 - result.equityPercent) + '%', result.liquid)}
      ${cautious ? '' : item('Quỹ cổ phiếu đa dạng · ' + result.equityPercent + '%', result.equity)}
    </dl>
    <p>${explain}</p>
  </div>`;
}

function goalCard(result, goals, plan) {
  const gap = result.gap > 0
    ? 'Còn thiếu ' + formatMoney(result.gap) + ' so với mức góp đều. Có thể kéo dài thời hạn hoặc điều chỉnh mục tiêu.'
    : 'Mức góp của kỳ này đáp ứng kịch bản đã chọn.';
  return `<div class="inv-block">
    <h4>Mục tiêu ${formatMoney(goals.target)}</h4>
    <dl>
      ${item('Vốn hiện có', goals.capital)}
      ${item('Cần góp mỗi tháng trong ' + plan.horizon + ' năm', result.target)}
    </dl>
    <p>${gap}</p>
    <p>Giả định lợi suất ròng ${decimal.format(goals.returnPct)}%/năm, góp cuối tháng. Lợi suất thực tế có thể thấp hơn. Mức so sánh tính cả phần dài hạn đã góp, loại phần BTC đã ghi.</p>
    <button type="button" data-tab="goal">So sánh các kỳ hạn</button>
  </div>`;
}

function summary(result, data) {
  const period = data.periods[data.selected];
  const plan = period.plan;
  const sourceName = { ledger: 'Lương từ nhật ký', actual: 'Lương nhập ở Thực tế', forecast: 'Lương dự kiến' };
  const title = result.forecast ? 'Mức góp dự kiến' : result.current ? 'Có thể góp thêm' : 'Mức góp ước tính';
  const share = result.salary ? decimal.format(result.amount / result.salary * 100) + '% lương' : 'Chưa có lương';
  const sourceNote = result.source === 'ledger' && period.actual.salary != null && period.actual.salary !== result.salary
    ? '<p>Lương nhập tay khác nhật ký. Mức góp đang dùng tổng giao dịch Lương của tháng này.</p>' : '';
  return `<div class="inv-lead">
    <div class="inv-head"><span>${title} · ${monthLabel(result.month)}</span><strong>${share}</strong></div>
    <div class="inv-sum">${formatMoney(result.amount)}</div>
    <p>${instructions(result, plan)}</p>
    ${result.forecast && result.salary > 0 ? '<p>Mức góp ngay khi chưa đến kỳ hoặc chưa xác nhận lương là ' + formatMoney(result.amountNow) + '.</p>' : ''}
    <div class="inv-stats">
      <div><span>${sourceName[result.source]}</span><b>${formatMoney(result.salary)}</b></div>
      <div><span>Còn dư sau dự phòng</span><b>${formatMoney(result.remainder)}</b></div>
      <div><span>Đã đầu tư trong kỳ</span><b>${formatMoney(result.committed)}</b></div>
    </div>
  </div>
  ${sourceNote}
  <details class="inv-breakdown">
    <summary>Xem cách tính từ lương tháng này</summary>
    <dl>
      ${item(sourceName[result.source], result.salary)}
      ${result.cashShortfall ? item('Phần lương đã bù thiếu hụt trong ví', result.cashShortfall) : ''}
      ${item('Chi cố định', result.fixed)}
      ${item('Sinh hoạt thiết yếu', result.essential)}
      ${item('Linh hoạt, y tế và học tập', result.flexible + result.learning)}
      ${item('Tiền giữ lại trong tài khoản', plan.buffer)}
      ${item('Nợ đã trả và cần chừa', result.debt)}
      ${item('Đã gửi tiết kiệm', result.savedThisMonth)}
      ${item('Đã đầu tư dài hạn và BTC', result.committed)}
      ${item('Phần dư trước dự phòng', result.beforeReserve)}
      ${item('Cần trích thêm cho dự phòng kỳ này', result.topUp)}
      ${item('Trần góp cả tháng · ' + plan.investLimit + '%', result.limit)}
    </dl>
    <p>Quỹ dự phòng ${result.reserveFromLedger ? 'từ ví dự phòng' : 'theo kế hoạch và số thực góp'} đạt ${formatMoney(result.reserve)} trên ${formatMoney(result.reserveTarget)} cho ${plan.months} tháng.</p>
    <p>Chỉ tính lương. Mỗi nhóm chi lấy mức cao hơn giữa dự trù và thực tế. Số có thể góp thêm lấy mức thấp hơn giữa phần dư và trần góp còn lại. Đối chiếu tiền rút được trong ví trước khi góp.</p>
  </details>
  <div class="inv-columns">${direction(result, plan)}${goalCard(result, data.goals, plan)}</div>`;
}

export function investmentPanel(ledger, data) {
  const { plan } = data.periods[data.selected];
  const result = investmentForMonth(ledger, data);
  const options = ['Thận trọng', 'Cân bằng', 'Tăng trưởng'].map((label, index) =>
    '<option value="' + index + '"' + (plan.risk === index ? ' selected' : '') + '>' + label + '</option>').join('');
  return `<div class="inv">
    <div class="inv-controls">
      <label>Trần góp từ lương (%)
        <input data-group="plan" data-key="investLimit" type="number" min="0" max="100" step="1" required value="${plan.investLimit}">
      </label>
      <label>Số năm đến khi cần tiền
        <input data-group="plan" data-key="horizon" type="number" min="1" max="60" step="1" required value="${plan.horizon}">
      </label>
      <label>Mức chịu biến động
        <select data-group="plan" data-key="risk">${options}</select>
      </label>
    </div>
    <div data-investment-results aria-live="polite">${summary(result, data)}</div>
    <div class="inv-links">
      <button data-tab="actual" type="button">Nhập lương và số đã góp</button>
      <button data-tab="settings" type="button">Chỉnh chi phí và mục tiêu</button>
    </div>
    <details><summary>Giả định và nguồn tham khảo</summary>
      <p>Trần 10% ban đầu là ví dụ có thể sửa theo từng kỳ. Với kỳ hạn trên 5 năm, tỷ trọng quỹ cổ phiếu minh họa lần lượt là 0%, 40% và 70%. Phần còn lại là tiền gửi. Các tỷ trọng do ứng dụng đặt để so sánh.</p>
      <p>Ứng dụng tạm dừng gợi ý góp khi còn nợ thẻ chịu lãi hoặc khoản vay từ 8%/năm. Đây là ngưỡng tham khảo, chưa xét ưu đãi riêng của từng khoản vay.</p>
      <p><a target="_blank" rel="noopener noreferrer" href="https://www.investor.gov/introduction-investing/investing-basics/save-and-invest/pay-credit-cards-or-other-high-interest">Investor.gov · Nợ lãi cao</a> ·
      <a target="_blank" rel="noopener noreferrer" href="https://www.investor.gov/introduction-investing/getting-started/asset-allocation">Phân bổ tài sản</a> ·
      <a target="_blank" rel="noopener noreferrer" href="https://www.investor.gov/introduction-investing/investing-basics/save-and-invest/gauge-your-risk-tolerance">Kỳ hạn và rủi ro</a> ·
      <a target="_blank" rel="noopener noreferrer" href="https://www.consumerfinance.gov/an-essential-guide-to-building-an-emergency-fund/">CFPB · Quỹ dự phòng</a></p>
    </details>
  </div>`;
}

export function refreshInvestment(root, ledger, data) {
  const results = root.querySelector('[data-investment-results]');
  const expanded = results.querySelector('details').open;
  results.innerHTML = summary(investmentForMonth(ledger, data), data);
  results.querySelector('details').open = expanded;
}
