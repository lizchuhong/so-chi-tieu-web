import {wealthPlan} from './wealth-plan.mjs?r=ebff569f1788cda3f157';
import {fromOriginal,blankBook,change} from './ledger.mjs?r=ebff569f1788cda3f157';
import {unlock} from './vault.mjs?r=ebff569f1788cda3f157';

// The file name may have been changed by the browser. Only trust the validated contents.
export async function inspectFile(file){
  if(!file || !file.size || file.size>32*1024*1024)throw Error('Chọn tệp JSON có dữ liệu, tối đa 32 MB.');
  let data;
  try{data=JSON.parse((await file.text()).replace(/^\uFEFF/,''));}
  catch{throw Error('Không đọc được JSON. Hãy chọn lại tệp gốc đã tải về.');}
  if(['sct-gzip-1','sct-device-1'].includes(data?.format)){
    const {format,salt,iv,box}=data;
    if([salt,iv,box].some(v=>typeof v!=='string'||!v))throw Error('Bản sao mã hóa thiếu dữ liệu. Hãy chọn lại tệp gốc.');
    return {kind:'encrypted',value:{format,salt,iv,box}};
  }
  if(data?.format==null && Array.isArray(data?.accounts) && Array.isArray(data?.entries)){
    return {kind:'ledger',book:fromOriginal(data)};
  }
  if(data && data.format==null && !('accounts' in Object(data)) && !('entries' in Object(data)) && data.periods && data.selected){
    if(file.size>1000000)throw Error('Tệp kế hoạch vượt quá 1 MB.');
    const plan=wealthPlan.normalize(data);
    const [year,month]=plan.selected.split('-');
    return {kind:'plan',plan,period:month+'/'+year,count:Object.keys(plan.periods).length};
  }
  throw Error('Chưa nhận ra loại tệp. Hãy chọn JSON toàn sổ, dữ liệu v24 hoặc tệp kế hoạch đã xuất từ ứng dụng.');
}

export function startFromPlan(plan){
  return change(blankBook(),'wealth-plan','PUT',{plan,revision:0});
}

export async function forHistory(file,password){
  const item=await inspectFile(file);
  if(item.kind==='plan')return item;
  if(item.kind==='ledger')return item.book;
  if(!password)throw Error('Nhập mật khẩu của bản sao đã mã hóa.');
  return (await unlock(item.value,password)).book;
}
