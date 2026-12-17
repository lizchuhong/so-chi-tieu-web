import { wealthPlan } from './wealth-plan.mjs?r=250580d1b3d68ace0363';
import { investmentPanel, refreshInvestment } from './investment-view.mjs?r=250580d1b3d68ace0363';

const { budgetFields, goalFields, interestModes, actualFields, life, fundTarget, cash, budget,
  paydays, goal, monthPattern, period, normalize, actualBalance } = wealthPlan;

const fmt=new Intl.NumberFormat('vi-VN',{maximumFractionDigits:0});
const dec=new Intl.NumberFormat('vi-VN',{maximumFractionDigits:1});
const money=v=>v==null?'—':fmt.format(v)+' ₫';
const row=(title,values)=>'<tr><th scope="row">'+title+'</th>'+values.map(v=>'<td>'+v+'</td>').join('')+'</tr>';
const table=(head,body)=>'<div class="scroll"><table><thead><tr>'+head.map(h=>'<th scope="col">'+h+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table></div>';
const monthLabel=id=>id.slice(5)+'/'+id.slice(0,4);
function following(id) {const [y,m]=id.split('-').map(Number);return m===12?(y+1)+'-01':y+'-'+String(m+1).padStart(2,'0');}
const metric=(label,value)=>'<div class="metric"><span>'+label+'</span><strong>'+value+'</strong></div>';
function inputs(fields, data, group) {
  return fields.map(f=>'<label>'+f.label+'<input type="number" inputmode="decimal" min="0" max="'+f.max+'" step="'+(f.key.endsWith('Pct')?'any':'1')+'" data-group="'+group+'" data-key="'+f.key+'" value="'+(data[f.key]??'')+'"></label>').join('');
}
class SoChiTieuPlan extends HTMLElement {
  constructor() {
    super(); this.attachShadow({mode:'open'}); this.tab='goal';
    this.shadowRoot.addEventListener('click',e=>{
      const btn=e.target.closest('[data-tab]');
      if(btn){this.tab=btn.dataset.tab;this.render();this.shadowRoot.querySelector('[aria-pressed="true"]')?.focus();}
    });
    this.shadowRoot.addEventListener('input', event => {
      const field = event.target;
      if (field.type === 'number' && field.validity.valid) this.change(field);
    });
    this.shadowRoot.addEventListener('change', event => this.change(event.target));
  }
  set value(value) {this.data=normalize(value);this.render();}
  get value() {return this.data?structuredClone(this.data):null;}
  connectedCallback(){this.render();}
  change(el) {
    if(!el.dataset || !this.data)return;
    const d=this.data;
    if(el.dataset.group==='month') {
      if(!monthPattern.test(el.value)){el.value=d.selected;return;}
      if(!d.periods[el.value]){
        // A new period must start with independently verified debt and fund balances.
        const previous=d.periods[d.selected].plan;
        if(Object.keys(d.periods).length>=600){el.value=d.selected;this.notice='Đã đạt giới hạn 600 kỳ.';this.render();return;}
        d.periods[el.value]=period({plan:{...previous,card:0,reserve:0,debt:0,due:null,mode:'unknown',fees1:0,fees2:0}});
        d.periods[el.value].plan.salary=d.goals.regular;
        if(this.tab !== 'invest') this.tab='settings';
        this.notice='Kỳ mới đã mở. Kiểm tra lương, số dư đầu kỳ và nợ trong Thiết lập.';
      }
      d.selected=el.value;
    } else {
      const {group,key}=el.dataset;
      if(!['plan','actual','goals'].includes(group))return;
      const obj=group==='goals'?d.goals:d.periods[d.selected][group];
      if(!Object.hasOwn(obj,key))return;
      if(el.type==='number'&&!el.checkValidity()){el.reportValidity();el.value=obj[key]??'';return;}
      const value = key === 'mode' ? el.value : el.value === ''
        ? (group === 'actual' || key === 'due' ? null : 0)
        : Number(el.value);
      if (obj[key] === value) return;
      obj[key] = value;
    }
    if(el.dataset.group==='goals' && el.dataset.key==='target') this.shadowRoot.querySelector('h2').textContent='Kế hoạch '+(d.goals.target===20000000000?'20 tỷ':money(d.goals.target)); if(el.dataset.group==='month') this.render();
    else if(this.tab==='invest') refreshInvestment(this.shadowRoot, this.ledger, d);
    if(el.dataset.group==='actual'){
      const {plan,actual}=d.periods[d.selected],planned={...plan,...budget(plan)},key=el.dataset.key;
      el.closest('tr').lastElementChild.textContent=money(actual[key]===null?null:actual[key]-planned[key]);
      this.shadowRoot.querySelector('[data-remaining]').textContent=money(actualBalance(actual));
    }
    this.dispatchEvent(new CustomEvent('ke-hoach-change',{detail:this.value,bubbles:true,composed:true}));
  }
  render() {
    const root=this.shadowRoot;
    if(!this.data){root.textContent='Chưa có kế hoạch cho sổ đang mở.';return;}
    const d=this.data,{plan:p,actual:a}=d.periods[d.selected],g=d.goals,b=budget(p),r=goal(p,g);
    const tabs={goal:'Mục tiêu',invest:'Đầu tư theo lương',budget:'Ngân sách',pay:'Hai kỳ lương',actual:'Thực tế',settings:'Thiết lập'};
    let content='';
    if(this.tab==='invest'){
      content=investmentPanel(this.ledger, d);
    } else if(this.tab==='budget'){
      const essentialCosts = p.fixed + p.essential;
      const reserveInfo = '<p>Mốc dự phòng 3 tháng: <b>' + money(essentialCosts * 3) +
        '</b>. Quỹ cuối kỳ dự kiến: <b>' + money(p.reserve + b.reserveAdd) +
        '</b>. Còn thiếu <b>' + money(Math.max(0, fundTarget(p) - p.reserve - b.reserveAdd)) + '</b> để đầy quỹ.</p>';
      const rows=[['Thu dự kiến',p.salary+p.other],['Chi cho đời sống và công việc',life(p)],['Tiền giữ lại',p.buffer],['Còn để trả nợ và tích lũy',cash(p)],...actualFields.slice(6).map(f=>[f.label,b[f.key]]),['Tạm giữ chờ sao kê',b.held],['Dư sau phân bổ và khoản giữ lại',b.freeAfter]];
      content='<p>Dự toán dùng cả thu khác và phân bổ toàn bộ phần dư theo Thiết lập. Xem Đầu tư để tính mức góp thêm từ lương thực nhận sau khi đã trừ các khoản đã góp.</p><div class="metrics">'+metric('Dư nợ thẻ đầu kỳ',money(p.card))+metric('Quỹ dự phòng đầu kỳ',money(p.reserve))+metric('Mục tiêu quỹ '+p.months+' tháng',money(fundTarget(p)))+'</div>'+reserveInfo+'<p role="status">'+b.status+'</p>'+table(['Khoản mục','Kế hoạch'],rows.map(([k,v])=>row(k,[money(v)])).join(''));
    } else if(this.tab==='pay') {
      const result=paydays(p,g);
      const fields=[['income','Thu nhập dự kiến'],['free','Sau chi tiêu và tiền đệm'],['scheduled','Hoàn nợ tiết kiệm theo lịch'],['cardPay','Trả thẻ trong kỳ'],['card','Dư nợ thẻ cuối kỳ'],['reserveAdd','Góp quỹ dự phòng'],['reserve','Quỹ dự phòng cuối kỳ'],['extraDebt','Hoàn thêm nợ tiết kiệm']];
      content='<p>Đây là dự tính cho hai kỳ lương. Khi có sao kê, đối chiếu số phải trả và lãi, phí thực tế.</p>'+table(['Khoản mục',monthLabel(d.selected),monthLabel(following(d.selected))],fields.map(([k,label])=>row(label,result.map(x=>money(x[k])))).join(''));
    } else if(this.tab==='goal') {
      content='<p>Đã tích lũy <b>'+money(g.capital)+'</b> vốn dài hạn. Còn thiếu <b>'+money(Math.max(0,g.target-g.capital))+'</b>. Lợi suất giả định '+dec.format(g.returnPct)+'%/năm.</p><progress aria-label="Tiến độ mục tiêu" value="'+Math.min(g.capital,g.target)+'" max="'+Math.max(1,g.target)+'"></progress><p><button data-tab="settings">Chỉnh vốn và mục tiêu</button> <button data-tab="invest">Tính mức góp từ lương</button></p><div class="metrics">'+metric('Tổng mục tiêu',money(g.target))+metric('Danh mục sau khi mua nhà và trừ dự phòng',money(r.portfolio))+metric('Mức rút dự tính mỗi tháng năm đầu',money(r.draw))+'</div><p>'+(r.portfolio<0?'Chi mua nhà và dự phòng đang vượt tổng mục tiêu. ':'')+'Sau khi xử lý nợ và đủ quỹ, mức góp dự kiến là <b>'+money(r.deposit)+'/tháng</b>. Thời gian tích lũy theo giả định hiện tại: <b>'+(r.years==null?'chưa đạt':dec.format(r.years)+' năm')+'</b>.</p>'+table(['Thời hạn','Cần góp/tháng','Cần thu ròng/tháng','Cần tăng thu/tháng'],r.scenarios.map(s=>row(s.span+' năm',[money(s.needed),money(s.income),money(s.extra)])).join(''))+'<p>Nếu đạt mục tiêu thu thêm '+money(g.extraGoal)+'/tháng, mức góp dự kiến là '+money(r.withExtra)+'/tháng. Các số tiền là đồng danh nghĩa, giả định góp cuối tháng và lợi suất ròng đều.</p>';
    } else if(this.tab==='actual') {
      const plan={...p,...b};
      const balance=actualBalance(a);
      content='<p>Nhập số thực nhận hoặc thực chi. Để trống khi chưa ghi nhận, điền 0 khi chốt khoản không phát sinh. Ghi chi thẻ lúc mua và chỉ ghi phần trả nợ cũ vào mục trả thẻ.</p>'+table(['Khoản mục','Kế hoạch','Thực tế (đồng)','Chênh lệch'],actualFields.map(f=>row(f.label,[money(plan[f.key]),'<input aria-label="'+f.label+' thực tế" type="number" min="0" max="'+f.max+'" step="1" data-group="actual" data-key="'+f.key+'" value="'+(a[f.key]??'')+'">',money(a[f.key]==null?null:a[f.key]-plan[f.key])])).join(''))+'<p>Còn lại sau các khoản phân bổ: <b data-remaining>'+money(balance)+'</b></p>';
    } else {
      content='<h3>Ngân sách và số dư · '+monthLabel(d.selected)+'</h3><div class="fields">'+inputs(budgetFields,p,'plan')+'<label>Tình trạng lãi thẻ<select data-group="plan" data-key="mode">'+Object.entries(interestModes).map(([key,label])=>'<option value="'+key+'" '+(p.mode===key?'selected':'')+'>'+label+'</option>').join('')+'</select></label></div><h3>Giả định chung cho mục tiêu dài hạn</h3><div class="fields">'+inputs(goalFields,g,'goals')+'</div>';
    }
    // Keep the focused control and the scroll position while editing on mobile.
    const focus=root.activeElement?.dataset, group=focus?.group, key=focus?.key;
    root.innerHTML='<link rel="stylesheet" href="./wealth-plan.css?r=250580d1b3d68ace0363"><section><header><h2>Kế hoạch '+(g.target===20000000000?'20 tỷ':money(g.target))+'</h2><label>Kỳ ngân sách <input type="month" data-group="month" value="'+d.selected+'"></label></header><nav aria-label="Các phần kế hoạch">'+Object.entries(tabs).map(([id,label])=>'<button data-tab="'+id+'" aria-pressed="'+(id===this.tab)+'">'+label+'</button>').join('')+'</nav>'+(this.notice?'<p class="notice" role="status">'+this.notice+'</p>':'')+(this.tab==='invest'?'':'<h3>'+tabs[this.tab]+'</h3>')+content+'</section>';
    this.notice='';
    if(group)root.querySelector('[data-group="'+group+'"]'+(key?'[data-key="'+key+'"]':''))?.focus({preventScroll:true});
  }
}
customElements.define('so-chi-tieu-plan', SoChiTieuPlan);
