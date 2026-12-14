// Monetary values are whole VND. Rates are percentages, entered as 0–100.
export const wealthPlan = (() => {
  const field = (key, label, value = 0, max = 1e15) => ({ key, label, value, max });
  const budgetFields = [
    field('salary', 'Lương dự kiến'), field('other', 'Thu khác'), field('fixed', 'Chi cố định'),
    field('essential', 'Sinh hoạt thiết yếu'), field('flexible', 'Chi linh hoạt, y tế'),
    field('learning', 'Học và thử việc tăng thu'), field('buffer', 'Tiền giữ lại trong tài khoản'),
    field('reserve', 'Quỹ dự phòng đầu kỳ'), field('card', 'Dư nợ thẻ đầu kỳ'),
    field('debt', 'Nợ tiền tiết kiệm đầu kỳ'), field('installment', 'Hoàn nợ tiết kiệm theo lịch'),
    field('due', 'Sao kê còn phải trả (để trống nếu chưa có)', null),
    field('cardFloor', 'Muốn trả thẻ ít nhất kỳ đầu'), field('months', 'Số tháng dự phòng', 6, 120),
    field('btcPct', 'Tỷ lệ BTC trong tiền đầu tư (%)', 0, 100),
    field('fees1', 'Chi thẻ mới, lãi và phí kỳ 1'), field('fees2', 'Chi thẻ mới, lãi và phí kỳ 2')
  ];
  const goalFields = [
    field('target', 'Tổng tài sản mục tiêu', 20000000000), field('home', 'Chi phí mua nhà trọn gói'),
    field('retirementCash', 'Tiền dự phòng lúc nghỉ hưu'), field('withdrawPct', 'Tỷ lệ rút năm đầu (%)', 3, 100),
    field('capital', 'Vốn dài hạn hiện có, ngoài quỹ dự phòng'), field('returnPct', 'Lợi suất ròng giả định (%/năm)', 6, 100),
    field('regular', 'Thu nhập ròng thường xuyên mỗi tháng'), field('extraGoal', 'Mục tiêu tăng thu ròng mỗi tháng')
  ];
  const interestModes = {unknown:'Chưa rõ', grace:'Còn miễn lãi', accruing:'Đang tính lãi'};
  const investmentFields = [
    field('investLimit', 'Trần góp từ lương (%)', 10, 100),
    field('horizon', 'Số năm đến khi cần tiền', 20, 60),
    field('risk', 'Mức chịu biến động', 0, 2),
  ];
  const actualFields = [
    field('salary', 'Lương thực nhận'), field('other', 'Thu khác'),
    ...budgetFields.slice(2, 6),
    field('scheduled','Hoàn nợ tiết kiệm theo lịch'), field('cardPay','Trả nợ thẻ cũ'),
    field('reserveAdd','Bổ sung quỹ dự phòng'), field('extraDebt','Hoàn thêm nợ tiết kiệm'),
    field('longTerm','Đầu tư dài hạn cho nhà và hưu trí'), field('btc','BTC mua bằng tiền có sẵn')
  ];
  const pos = n => Math.max(0, n);
  const life = p => p.fixed + p.essential + p.flexible + p.learning;
  const fundTarget = p => (p.fixed + p.essential) * p.months;
  const cash = p => p.salary + p.other - life(p) - p.buffer;
  function budget(p) {
    const free = cash(p), due = p.due ?? 0, gap = pos(fundTarget(p) - p.reserve);
    const scheduled = Math.min(pos(free - Math.min(p.card, due)), p.debt, p.installment);
    const available = pos(free - scheduled);
    const uncertain = p.card > 0 && (p.due === null || p.mode === 'unknown' || due > p.card);
    const wanted = uncertain ? due : p.mode === 'accruing' ? available : Math.max(due, p.cardFloor, available - gap);
    const cardPay = Math.min(available, p.card, wanted);
    const held = uncertain ? available - cardPay : 0;
    const reserveAdd = Math.min(gap, pos(available - cardPay - held));
    const extraDebt = Math.min(p.debt - scheduled, pos(available - held - cardPay - reserveAdd));
    const invest = pos(available - held - cardPay - reserveAdd - extraDebt);
    const btc = Math.round(invest * p.btcPct / 100);
    const status = p.card > 0 && p.due === null ? 'Chưa nhập sao kê'
      : due > p.card ? 'Rà lại dư nợ với sao kê' : cardPay < due ? 'Thiếu tiền trả thẻ'
      : uncertain ? 'Kiểm tra lãi thẻ' : scheduled < Math.min(p.debt,p.installment) ? 'Thiếu tiền trả nợ khác' : 'Đủ mức đã nhập';
    return {scheduled, cardPay, held, reserveAdd, extraDebt, longTerm:invest-btc, btc, status,
      freeAfter:free-scheduled-cardPay-held-reserveAdd-extraDebt-invest};
  }
  function paydays(p, g) {
    let card=p.card, reserve=p.reserve, debt=p.debt;
    return [p.salary+p.other,g.regular].map((income, i) => {
      const free=income-life(p)-p.buffer;
      const scheduled=i===0 ? budget(p).scheduled : Math.min(pos(free),debt,p.installment);
      const available=pos(free-scheduled), gap=pos(fundTarget(p)-reserve);
      const startCard=card+(i===0?p.fees1:p.fees2);
      const desired=i===0 && p.mode!=='accruing' ? Math.max(p.cardFloor,p.due??0,available-gap) : available;
      const cardPay=Math.min(startCard,available,desired);
      const reserveAdd=Math.min(gap,available-cardPay);
      const extraDebt=Math.min(debt-scheduled,available-cardPay-reserveAdd);
      card=startCard-cardPay; reserve+=reserveAdd; debt-=scheduled+extraDebt;
      return {income,free,scheduled,cardPay,card,reserveAdd,reserve,extraDebt};
    });
  }
  function monthlyTarget(g, span) {
    const rate = Math.expm1(Math.log1p(g.returnPct / 100) / 12);
    const months = span * 12;
    if (rate === 0) return pos((g.target - g.capital) / months);
    const growth = Math.expm1(months * Math.log1p(rate));
    return pos((g.target - g.capital * (1 + growth)) * rate / growth);
  }
  function goal(p,g) {
    const cost=life(p)+p.buffer, deposit=pos(g.regular-cost);
    const rate=Math.expm1(Math.log1p(g.returnPct/100)/12);
    let years=null;
    if(g.capital>=g.target) years=0;
    else if(rate===0 && deposit>0) years=(g.target-g.capital)/deposit/12;
    else if(rate>0 && (deposit>0 || g.capital>0))
      years=Math.log1p((g.target-g.capital)*rate/(g.capital*rate+deposit))/Math.log1p(rate)/12;
    const scenarios=[10,15,20,25].map(span=>{
      const needed=monthlyTarget(g,span);
      return {span,needed,income:needed+cost,extra:pos(needed+cost-g.regular)};
    });
    const portfolio=g.target-g.home-g.retirementCash;
    return {portfolio,draw:portfolio<0?null:portfolio*g.withdrawPct/1200,deposit,years,scenarios,withExtra:pos(g.regular+g.extraGoal-cost)};
  }
  const monthPattern=/^\d{4}-(0[1-9]|1[0-2])$/;
  function numbers(fields, input, actual=false) {
    if (input != null && (typeof input !== 'object' || Array.isArray(input))) throw new Error('Số liệu không hợp lệ.');
    const result={};
    for(const f of fields) {
      const value=input?.[f.key] ?? (actual?null:f.value);
      if(value===null) { result[f.key]=null; continue; }
      if(typeof value!=='number' || !Number.isFinite(value) || value<0 || value>f.max || (!f.key.endsWith('Pct') && !Number.isSafeInteger(value)))
        throw new Error('Giá trị không hợp lệ ở mục '+f.label);
      result[f.key]=value;
    }
    return result;
  }
  function period(input={}) {
    const plan=numbers(budgetFields,input.plan);
    Object.assign(plan, numbers(investmentFields, input.plan));
    if (plan.horizon < 1) throw new Error('Thời hạn đầu tư cần từ 1 đến 60 năm.');
    plan.mode=input.plan?.mode??'unknown';
    if(typeof plan.mode!=='string' || !Object.hasOwn(interestModes,plan.mode)) throw new Error('Tình trạng lãi thẻ không hợp lệ.');
    return {plan,actual:numbers(actualFields,input.actual,true)};
  }
  function normalize(input) {
    if(input?.version!==1 || typeof input.selected!=='string' || !monthPattern.test(input.selected) ||
      !input.periods || typeof input.periods!=='object' || Array.isArray(input.periods) ||
      Object.keys(input.periods).length>600 || !Object.hasOwn(input.periods,input.selected))
      throw new Error('Tệp kế hoạch không đúng định dạng.');
    const periods={};
    for(const [key,value] of Object.entries(input.periods)) {
      if(!monthPattern.test(key) || !value || typeof value!=='object' || Array.isArray(value)) throw new Error('Kỳ theo dõi không hợp lệ.');
      periods[key]=period(value);
    }
    return {version:1,selected:input.selected,goals:numbers(goalFields,input.goals),periods};
  }
  function actualBalance(a){
    if(actualFields.some(f=>a[f.key]===null)) return null;
    return a.salary+a.other-actualFields.slice(2).reduce((sum,f)=>sum+a[f.key],0);
  }
  return { budgetFields, goalFields, interestModes, actualFields, life, fundTarget, cash, budget,
    paydays, goal, monthlyTarget, monthPattern, period, normalize, actualBalance };
})();
