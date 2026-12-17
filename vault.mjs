import { validate } from './ledger.mjs?r=bf996c779779f445f63e';

const utf8=new TextEncoder();
const encode=bytes=>{
  let str='';
  for(let p=0;p<bytes.length;p+=8192) str+=String.fromCharCode(...bytes.subarray(p,p+8192));
  return btoa(str);
};
const decode=text=>Uint8Array.from(atob(text),c=>c.charCodeAt(0));
const saltSize=16;
const context=utf8.encode('so-chi-tieu/device-book/1');
const conflict='Bản lưu đã đổi ở tab khác. Tải lại để mở dữ liệu mới nhất.';
export async function derive(password,salt=encode(crypto.getRandomValues(new Uint8Array(saltSize)))) {
  if(typeof salt!=='string' || decode(salt).length!==saltSize || password.length<10) throw Error('Cần cụm mật khẩu ít nhất 10 ký tự.');
  const material=await crypto.subtle.importKey('raw',utf8.encode(password),'PBKDF2',false,['deriveKey']);
  const key=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:decode(salt),iterations:600000},
    material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  return {key,salt};
}
async function compress(bytes,stream) {
  const input=new Blob([bytes]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(input).arrayBuffer());
}
export async function seal(book,{key,salt}) {
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const snapshot={...book,stamp:crypto.randomUUID(),savedAt:new Date().toISOString()};
  const bytes=utf8.encode(JSON.stringify(snapshot));
  const zipped=typeof CompressionStream!=='undefined' && bytes.length>2048;
  const data=zipped?await compress(bytes,new CompressionStream('gzip')):bytes;
  const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:context},key,data);
  return {format:zipped?'sct-gzip-1':'sct-device-1',iv:encode(iv),salt,box:encode(new Uint8Array(cipher))};
}
export async function unlock(box,password) {
  if(box?.format==='sct-gzip-1' && typeof DecompressionStream==='undefined') {
    throw Error('Trình duyệt này chưa hỗ trợ giải nén sổ. Hãy cập nhật trình duyệt rồi mở lại. Giữ nguyên dữ liệu trang.');
  }
  try {
    if(!['sct-device-1','sct-gzip-1'].includes(box?.format) || !box.salt || decode(box.iv).length!==12) throw Error();
    const keys=await derive(password,box.salt);
    return {keys,book:await readWithKey(box,keys)};
  } catch { throw Error('Mật khẩu chưa khớp hoặc bản lưu bị hỏng. Kiểm tra chữ hoa, dấu và khoảng trắng. Sổ hiện tại vẫn được giữ.'); }
}
export async function readWithKey(box,keys) {
  if (box.salt!==keys.salt || !['sct-device-1','sct-gzip-1'].includes(box.format)) throw Error('Hãy đăng nhập lại để tải bản lưu này.');
  const contents=await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(box.iv),additionalData:context},keys.key,decode(box.box));
  return validate(JSON.parse(new TextDecoder().decode(box.format==='sct-gzip-1'?await compress(contents,new DecompressionStream('gzip')):contents)));
}

// A read and the conditional update run in the same IndexedDB transaction. Crypto runs before it.
export function storage() {
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open('so-chi-tieu:pages:v1',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('books');
    req.onerror=()=>reject(Error('Trình duyệt đang chặn lưu dữ liệu. Hãy kiểm tra cài đặt trang.'));
    req.onsuccess=()=>{
      const db=req.result;
      function run(next,expected) {
        return new Promise((ok,fail)=>{
          const tx=db.transaction('books',next?'readwrite':'readonly');
          const store=tx.objectStore('books'), read=store.get('main');
          let stale=false;
          read.onsuccess=()=>{
            if(!next) return;
            if(read.result?.box!==expected?.box) {stale=true;tx.abort();return;}
            if(read.result) store.put(read.result,'previous');
            store.put(next,'main');
          };
          tx.oncomplete=()=>ok(next??read.result);
          tx.onabort=()=>fail(Error(stale?conflict:'Không thể lưu trên thiết bị. Kiểm tra dung lượng rồi thử lại.'));
        });
      }
      resolve({read:()=>run(),write:(next,prev)=>run(next,prev),previous:()=>new Promise((ok,fail)=>{
        const read=db.transaction('books').objectStore('books').get('previous');
        read.onsuccess=()=>ok(read.result); read.onerror=()=>fail(read.error);
      })});
    };
  });
}
