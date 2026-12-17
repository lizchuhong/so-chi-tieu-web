// VND amounts are whole integers. Group text without rounding or dropping bad input.
function moneyParts(value) {
 const text=String(value??'').trim().replace(/\s*(?:VNĐ|VND|₫|đ)\s*$/iu,'');
 const match=/^([−-]?)(.+)$/u.exec(text);
 if(!match)return null;
 const body=match[2].replace(/[\u00a0\u202f]/gu,' ');
 let digits;
 if(/^\d+k$/iu.test(body))digits=body.slice(0,-1)+'000';
 else if(/^(?:\d+|\d{1,3}([., ])\d{3}(?:\1\d{3})*)$/u.test(body))digits=body.replace(/[., ]/gu,'');
 else return null;
 digits=digits.replace(/^0+(?=\d)/u,'');
 return {digits,negative:!!match[1]&&digits!=='0'};
}
export function formatMoneyDraft(value) {
 const text=String(value??'');
 if(!text.trim())return '';
 const parts=moneyParts(text);
 if(!parts)return text;
 const groups=[];
 for(let end=parts.digits.length;end>0;end-=3)groups.push(parts.digits.slice(Math.max(0,end-3),end));
 return (parts.negative?'-':'')+groups.reverse().join('.');
}
export function parseMoneyInput(value,{signed=false,blankAsZero=false}={}) {
 if(!String(value??'').trim())return blankAsZero?0:null;
 const parts=moneyParts(value);
 if(!parts||parts.negative&&!signed)return null;
 const amount=Number(parts.digits);
 return Number.isSafeInteger(amount)?(parts.negative?-amount:amount):null;
}
const digitCount=text=>(text.match(/\d/gu)||[]).length;
const canonical=value=>value===''||/^-?(?:0|[1-9]\d{0,2}(?:\.\d{3})*)$/u.test(value);
function caretByDigits(value,digitsRight,originalPosition) {
 const left=digitCount(value)-digitsRight;
 if(left<=0)return value.startsWith('-')&&originalPosition>0?1:0;
 let seen=0;
 for(let i=0;i<value.length;i++)if(/\d/u.test(value[i])&&++seen===left)return i+1;
 return value.length;
}
export function formatMoneyEdit(value,start=value.length,end=start,edit={}) {
 const controlled=canonical(edit.previousValue??'')&&(
  edit.inputType?.startsWith('delete')||
  ['insertText','insertFromPaste'].includes(edit.inputType)&&/^(?:\d+|k)$/iu.test(edit.data??'')
 );
 // Only remove separators from a known, previously formatted integer during an edit.
 // Pasted fractions, letters and malformed grouping stay visible for correction.
 const candidate=controlled&&/^-?[\d.]*k?$/iu.test(value)?value.replace(/\./gu,''):value;
 const formatted=formatMoneyDraft(candidate);
 if(formatted===value)return {value,start,end};
 return {value:formatted,start:caretByDigits(formatted,digitCount(value.slice(start)),start),end:caretByDigits(formatted,digitCount(value.slice(end)),end)};
}
export function deleteMoneySeparator(value,caret,direction) {
 if(!canonical(value)||!['backward','forward'].includes(direction))return null;
 const separator=direction==='backward'?caret-1:caret;
 if(value[separator]!=='.')return null;
 let index=separator+(direction==='backward'?-1:1);
 while(index>=0&&index<value.length&&!/\d/u.test(value[index]))index+=direction==='backward'?-1:1;
 if(index<0||index>=value.length)return null;
 const edited=value.slice(0,index)+value.slice(index+1),position=direction==='backward'?index:caret;
 return formatMoneyEdit(edited,position,position,{previousValue:value,inputType:'deleteContentBackward'});
}
function validateField(field) {
 if(!field.value.trim()){field.setCustomValidity('');return;}
 const amount=parseMoneyInput(field.value,{signed:true});
 let message=amount===null?'Nhập số tiền nguyên hợp lệ, ví dụ 10.000 hoặc 1.500.000.':'';
 for(const [attribute,test,label] of [['min',(a,b)=>a<b,'tối thiểu'],['max',(a,b)=>a>b,'tối đa']]){
  const raw=field.getAttribute(attribute);
  if(!message&&raw!==null&&Number.isFinite(Number(raw))&&test(amount,Number(raw)))message='Số tiền '+label+' là '+formatMoneyDraft(raw)+'đ.';
 }
 const step=Number(field.getAttribute('step')),minimum=Number(field.getAttribute('min')||0);
 if(!message&&step>0&&(amount-minimum)%step!==0)message='Nhập số tiền theo bước '+formatMoneyDraft(String(step))+'đ.';
 field.setCustomValidity(message);
}
export function formatMoneyFields(root) {
 for(const field of root.querySelectorAll('input[data-money]')){
  field.value=formatMoneyDraft(field.value);field.spellcheck=false;validateField(field);
 }
}
const installed=new WeakSet();
export function installMoneyInputs(root=document) {
 if(installed.has(root))return;
 installed.add(root);formatMoneyFields(root);
 const before=new WeakMap(),pasted=new WeakMap(),composing=new WeakSet();
 const writable=field=>field?.matches?.('input[data-money]')&&!field.readOnly&&!field.disabled;
 function apply(field,event={}) {
  if(!writable(field)||composing.has(field)||event.isComposing)return;
  const next=formatMoneyEdit(field.value,field.selectionStart??field.value.length,field.selectionEnd??field.value.length,before.get(field));
  before.delete(field);pasted.delete(field);
  if(next.value!==field.value){field.value=next.value;field.setSelectionRange(next.start,next.end);}
  validateField(field);
 }
 root.addEventListener('paste',event=>{if(writable(event.target))pasted.set(event.target,event.clipboardData?.getData('text/plain')||'');},true);
 root.addEventListener('beforeinput',event=>{
  const field=event.target;if(!writable(field)||composing.has(field)||event.isComposing)return;
  before.set(field,{previousValue:field.value,inputType:event.inputType,data:event.inputType==='insertFromPaste'?pasted.get(field):event.data});
  if(field.selectionStart!==field.selectionEnd||!event.cancelable)return;
  const direction=event.inputType==='deleteContentBackward'?'backward':event.inputType==='deleteContentForward'?'forward':null;
  const next=direction&&deleteMoneySeparator(field.value,field.selectionStart,direction);
  if(!next)return;
  event.preventDefault();before.delete(field);field.value=next.value;field.setSelectionRange(next.start,next.end);
  field.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:event.inputType}));
 },true);
 root.addEventListener('input',event=>apply(event.target,event),true);
 root.addEventListener('focusout',event=>{const field=event.target;if(writable(field)){field.value=formatMoneyDraft(field.value);validateField(field);}},true);
 root.addEventListener('compositionstart',event=>{if(writable(event.target))composing.add(event.target);},true);
 root.addEventListener('compositionend',event=>{composing.delete(event.target);before.delete(event.target);apply(event.target);},true);
}
