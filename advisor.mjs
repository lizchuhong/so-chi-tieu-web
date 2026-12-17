import { debtPaymentPlan, debtPaymentsByLoan, formatMoney, rankDebts, savingsGoalTarget } from './finance.mjs?r=250580d1b3d68ace0363';

function debtExplanation(context) {
  const { debtRows, debtValues, debtTotals } = context;
  if (!debtTotals.balance) return ['Sổ hiện chưa có khoản nợ còn dư. Thêm khoản nợ, mức tối thiểu và mức ưu tiên để lập thứ tự trả.'];
  const ordered = rankDebts(debtRows, debtValues?.debtStrategy);
  const paragraphs = ['Thứ tự nhận phần trả thêm hiện tại là ' + ordered.map((debt, index) => (index + 1) + '. ' + debt.name).join(', ') + '. Mức tối thiểu của tất cả các khoản được chừa trước.'];
  if (debtRows.some(d => d.kind === 'credit')) paragraphs.push('Chi bằng thẻ tự tăng dư nợ. Thanh toán thẻ giảm ví tiền thật và dư nợ nhưng không cộng lại vào chi tiêu. Với cách Thẻ đến hạn & lãi cao, app giữ Priority bạn đặt, chừa mức tối thiểu của tất cả khoản trước, rồi xét sao kê quá hạn hoặc đến hạn trong 7 ngày và lãi suất đã nhập. Lãi ước tính không tự cộng vào dư nợ; chỉ ghi lãi/phí đã phát sinh thực tế.');
  if (!debtValues) {
    paragraphs.push('Ghi giao dịch Lương của tháng đang xem và kiểm tra ngân sách ở Trả nợ để tính số tiền cho từng khoản.');
    return paragraphs;
  }
  if (debtValues.essentials === null) {
    paragraphs.push('Hãy nhập tiền chừa cho sinh hoạt để tính phần có thể trả theo ngân sách.');
    return paragraphs;
  }
  const plan = debtPaymentPlan(debtValues, debtTotals);
  if (plan.shortfall) {
    paragraphs.push('Có thể dành thêm ' + formatMoney(plan.payment) + ' nhưng còn thiếu ' + formatMoney(plan.shortfall) + ' so với tổng mức tối thiểu. Ngân sách hiện tại cần được cân lại trước khi tăng tiết kiệm.');
  } else {
    const allocation = debtPaymentsByLoan(debtRows, plan, debtValues.debtStrategy);
    paragraphs.push('Số gợi ý còn trả trong tháng là ' + allocation.map(debt => debt.name + ' ' + formatMoney(debt.payment)).join(', ') + '.');
  }
  if (debtValues.debtStrategy === 'interest' && ordered.some(debt => debt.rateBps == null)) {
    paragraphs.push('Một số khoản chưa có lãi suất. App tạm dùng dư nợ nhỏ trước trong cùng mức ưu tiên, bạn có thể bổ sung lãi suất ở Sửa khoản nợ.');
  }
  return paragraphs;
}

function savingsExplanation(context) {
  const { goalAllocations, savingRemaining, planValues, debtValues } = context;
  const paragraphs = [];
  if (!planValues) paragraphs.push('Ghi giao dịch Lương và kiểm tra ngân sách tháng để tính số tiền có thể để dành.');
  else paragraphs.push('Còn ' + formatMoney(savingRemaining) + ' so với đề xuất tiết kiệm của tháng, sau phần trả nợ dự trù và tiền đã gửi ròng.');
  if (debtValues?.essentials === null) paragraphs.push('Tiền sinh hoạt đang chưa có số dự trù. Hãy bổ sung để hoàn chỉnh phép tính.');
  if (goalAllocations.length) {
    paragraphs.push('Thứ tự mục tiêu hiện tại là ' + goalAllocations.map((goal, index) => (index + 1) + '. ' + goal.name).join(', ') + '.');
    if (savingRemaining > 0) paragraphs.push('Phân bổ lần này gồm ' + goalAllocations.filter(goal => goal.payment > 0).map(goal => goal.name + ' ' + formatMoney(goal.payment)).join(', ') + '.');
    paragraphs.push('Bạn tự gán Priority cho từng ví theo Critical → High → Medium → Low. Trong cùng mức, app xếp quỹ dự phòng, mốc gần hơn và số tiền còn thiếu nhỏ hơn.');
  } else {
    paragraphs.push('Thêm mục tiêu và số tiền cần đạt, hoặc mở mục tiêu đã có để cập nhật. Mục tiêu đã đủ tiền được tính hoàn thành.');
  }
  const forecast = context.forecast;
  if (forecast?.status === 'ready') {
    const goal = forecast.goals.find(goal => goal.id === context.selectedForecastGoal) ?? forecast.goals[0];
    if (goal && !goal.completed) {
      const describe = scenario => scenario.months === null ? 'chưa có phần dư để đạt mục tiêu'
        : scenario.months === 0 ? 'có thể đủ ngay trong tháng đang xem'
          : 'dự kiến sau ' + scenario.months + ' tháng' + (scenario.endMonth ? ' (' + scenario.endMonth + ')' : '');
      paragraphs.push('Với ' + goal.name + ', vừa mức sống là ' + formatMoney(goal.comfortable.monthly) + ' / tháng khi đến lượt, ' + describe(goal.comfortable) +
        '. Mức tối đa là ' + formatMoney(goal.maximum.monthly) + ' / tháng, ' + describe(goal.maximum) + '.');
      paragraphs.push('Ước tính đã tính số dư hiện có, phần ngân sách tháng còn lại và các mục tiêu ưu tiên trước. Giữ nguyên lương, sinh hoạt và khoản trả nợ của tháng đang xem; chưa tính lãi tiết kiệm. Xem Bao lâu đạt mục tiêu? trong Tiết kiệm để chọn mục tiêu khác.');
    }
  }
  return paragraphs;
}

export function answerPlanQuestion(question, context) {
  const text = question.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/đ/gu, 'd');
  if (/\b(mua nha|can nha|gia nha|von mua nha)\b/u.test(text)) {
    const goal = context.accounts.filter(account => account.kind === 'savings' && account.goalType === 'home')
      .sort((left, right) => left.priority - right.priority)[0];
    const paragraphs = ['Mục tiêu vốn mua nhà được tính bằng giá nhà dự kiến × tỷ lệ vốn muốn tự tích lũy + chi phí bổ sung. Bạn nhập giá dự kiến theo căn nhà và khu vực bạn đang cân nhắc.'];
    if (goal) paragraphs.push('Mục tiêu ' + goal.name + ' hiện là ' + formatMoney(goal.target) + ', đang có ' + formatMoney(goal.balance) + ', còn thiếu ' + formatMoney(Math.max(0, goal.target - goal.balance)) + '.');
    else paragraphs.push('Chọn Lập mục tiêu mua nhà, nhập giá dự kiến, tỷ lệ tự tích lũy và khoản chi bổ sung. Chọn 100% để tích lũy đủ giá nhà, hoặc đặt tỷ lệ vốn tự có bạn mong muốn.');
    paragraphs.push('Thêm tháng muốn đạt để xem mức cần dành mỗi tháng. Phần vốn dự tính vay cần được đánh giá thêm theo lãi suất, thời hạn và khả năng trả hằng tháng.');
    return { paragraphs, goalType: 'home' };
  }
  if (/\b(du phong|du song|quy khan cap)\b/u.test(text)) {
    const years = /\b(\d+(?:[.,]\d+)?)\s*nam\b/u.exec(text);
    const months = /\b(\d+(?:[.,]\d+)?)\s*thang\b/u.exec(text);
    const period = years ? Number(years[1].replace(',', '.')) * 12 : months ? Number(months[1].replace(',', '.')) : 12;
    const paragraphs = [];
    const savedGoal = context.accounts.filter(account => account.kind === 'savings' && account.goalType === 'emergency' && account.goalData?.months === period)
      .sort((left, right) => (left.priority ?? 2) - (right.priority ?? 2))[0];
    if (savedGoal) paragraphs.push('Mục tiêu ' + savedGoal.name + ' đang dùng mức sống ' + formatMoney(savedGoal.goalData.monthlyExpenses) +
      ' / tháng cho ' + period + ' tháng, tương ứng ' + formatMoney(savedGoal.target) + '. Đang có ' + formatMoney(savedGoal.balance) +
      ', còn thiếu ' + formatMoney(Math.max(0, savedGoal.target - savedGoal.balance)) + '.');
    if (!context.monthlyNeedKnown || context.monthlyNeed <= 0) {
      paragraphs.push('Để tính quỹ đủ sống, hãy nhập chi phí cố định, tiền sinh hoạt và các khoản trả nợ tối thiểu, hoặc tự điền tổng chi phí sống mỗi tháng trong mục tiêu.');
    } else {
      try {
        const target = savingsGoalTarget('emergency', { monthlyExpenses: context.monthlyNeed, months: period });
        paragraphs.push('Chi phí sống dự trù từ sổ là ' + formatMoney(context.monthlyNeed) + ' / tháng. Quỹ dự phòng ' + period + ' tháng tương ứng ' + formatMoney(target) + '.');
      } catch (error) {
        paragraphs.push(error.message);
      }
    }
    paragraphs.push('Bạn có thể chỉnh mức sống và số tháng trong biểu mẫu. Số tiền mục tiêu đã lưu dùng mức sống bạn chọn, phần còn thiếu được tính từ số dư ví.');
    return { paragraphs, goalType: 'emergency' };
  }
  if (/\b(no|lai suat|khoan vay|the tin dung|sao ke|tin dung)\b/u.test(text)) {
    const paragraphs = debtExplanation(context);
    if (/\b(tiet kiem|muc tieu)\b/u.test(text)) paragraphs.push(...savingsExplanation(context));
    return { paragraphs };
  }
  if (/\b(tiet kiem|uu tien|muc tieu|de danh)\b/u.test(text)) return { paragraphs: savingsExplanation(context) };
  return { paragraphs: [
    'Mình có thể tính và giải thích về thứ tự trả nợ, phân bổ tiết kiệm, quỹ dự phòng và vốn mua nhà từ dữ liệu trong sổ.',
    'Bạn thử hỏi “Tôi cần quỹ dự phòng đủ sống 1 năm” hoặc “Nên ưu tiên trả khoản nợ nào?”. Dùng các biểu mẫu mục tiêu để lưu giá trị và nhu cầu mới vào kế hoạch.',
  ] };
}
