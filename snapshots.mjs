import {encode,decode,fingerprint,reconcile,limit} from './reconcile.mjs?r=f66340658be19b560e30';

// Each write is a new, independently recoverable encrypted JSON file. Never update or delete
// another device's file. A branch, missing parent, unreadable file or failed recheck stops writes.
const format=/^sct1-([1-9]\d*)-([a-f0-9]{64})-(root|[a-f0-9]{64})\.json$/;
const conflict='Có hai phiên bản khác nhau. Đã dừng đồng bộ. Hãy tải JSON toàn sổ trên mỗi máy để đối chiếu.';
export function tip(items){
  const versions=new Map();
  for(const file of items){
    if(!file.name.startsWith('sct1-'))continue;
    const m=format.exec(file.name);
    if(!m || !Number.isSafeInteger(+m[1]))throw Error('Tên tệp đồng bộ đã thay đổi. Hãy kiểm tra thư mục.');
    const revision=+m[1],hash=m[2],parent=m[3];
    const prev=versions.get(revision);
    if(prev && (prev.hash!==hash || prev.parent!==parent))throw Error(conflict);
    versions.set(revision,{file,hash,parent,revision});
  }
  if(!versions.size)return null;
  let parent='root';
  for(let i=1;i<=versions.size;i++){
    const row=versions.get(i);
    if(!row || row.parent!==parent)throw Error('Các tệp chưa đủ hoặc xung đột. Chờ tải xong rồi thử lại.');
    parent=row.hash;
  }
  return versions.get(versions.size);
}

export function snapshots(storage){
  const latest=async()=>tip(await storage.list());
  async function read(){
    const row=await latest();
    if(!row)return null;
    const envelope=await storage.read(row.file);
    if(envelope.length>limit)throw Error('Bản sao vượt giới hạn đồng bộ.');
    const record={...row,envelope};
    const check=await fingerprint(decode(record));
    if(check!==row.hash)throw Error('Bản sao chưa tải xong hoặc tệp đã thay đổi.');
    return record;
  }
  async function write(next,prior){
    const parent=prior?.hash??'root';
    const hash=await fingerprint(decode(next));
    const name='sct1-'+next.revision+'-'+hash+'-'+parent+'.json';
    const head=await latest();
    if(head?.file.name!==prior?.file.name)throw Error(conflict);
    await storage.add(name,next.envelope);
    const result=await read();
    if(result?.file.name!==name)throw Error('Chưa xác nhận được bản đã lưu. Hãy đồng bộ lại.');
  }
  return {read,write};
}

export async function folder(){
  let handle;
  try{handle=await window.showDirectoryPicker({id:'so-chi-tieu',mode:'readwrite'});}
  catch(e){throw Error(e.name==='AbortError'?'Đã hủy chọn thư mục.':'Không mở được thư mục. Kiểm tra quyền hoặc chuyển bằng JSON toàn sổ.');}
  const list=async()=>{
    const rows=[];
    for await(const file of handle.values()){
      if(file.kind==='file' && file.name.startsWith('sct1-'))rows.push(file);
    }
    return rows;
  };
  const read=async file=>{
    const copy=await file.getFile();
    if(copy.size>limit)throw Error('Bản sao vượt giới hạn đồng bộ.');
    return copy.text();
  };
  const add=async(name,body)=>{
    const file=await handle.getFileHandle(name,{create:true});
    if((await file.getFile()).size)throw Error('Tệp đã có trên máy khác. Hãy đồng bộ lại.');
    const stream=await file.createWritable();
    try{await stream.write(body);await stream.close();}
    catch(e){try{await stream.abort();}catch{}throw e;}
  };
  return {storage:{list,read,add},label:'thư mục '+handle.name,
    confirm:()=>window.confirm('Lưu sổ mã hóa trong “'+handle.name+'”? Hãy chọn thư mục riêng được đồng bộ trên cả hai thiết bị. Mỗi lần lưu tạo thêm một tệp để tránh ghi đè.')};
}

export function connector(open){
  async function connect(receive){
    const info=await open(receive);
    const store=snapshots(info.storage);
    return {...info,...store};
  }
  async function receiveBook(){
    const connection=await connect(true);
    const record=await connection.read();
    if(!record)throw Error('Chưa có sổ ở đây. Trên máy có dữ liệu, hãy mở sổ và bật đồng bộ trước.');
    return {connection,value:decode(record),record};
  }
  async function enableSync(local,received){
    const conn=received?.connection??await connect(false);
    const markerKey='sct:shared:v1:'+local.box().salt;
    const status=t=>{local.status.textContent=t;};
    let timer,waiting=false,busy=false,stopped=false,lastVisible=0;
    const marker=()=>JSON.parse(localStorage.getItem(markerKey)||'null');
    const mark=value=>localStorage.setItem(markerKey,JSON.stringify(value));
    const syncIO={...local,read:conn.read,write:conn.write,approve:conn.confirm,base:marker,mark};
    if(received && encode(local.box())===received.record.envelope){
      mark({hash:received.record.hash,revision:received.record.revision});
    }
    const schedule=()=>{if(stopped)return;clearTimeout(timer);timer=setTimeout(()=>check(false),550);};
    async function check(manual=true){
      if(stopped || document.hidden)return;
      if(busy){waiting=true;return;}
      busy=true;
      try{
        const result=await reconcile(syncIO);
        if(result==='cancel'){stopped=true;status('Đã hủy · Chỉ lưu trên máy này');return;}
        if(result==='conflict'){status(conflict);return;}
        if(result==='draft'){status('Có bản mới. Hãy lưu hoặc đóng phần đang nhập rồi kiểm tra lại.');return;}
        if(result==='changed'){status('Sổ vừa thay đổi. Kiểm tra tab khác trước khi đồng bộ.');return;}
        lastVisible=Date.now();
        status('Đã đối chiếu với '+conn.label+' · Bản '+marker().revision);
      }catch(e){
        if(e.reconnect || e.name==='NotAllowedError')stopped=true;
        status(e.name==='Error'?e.message:'Chưa đồng bộ được. Bản trên máy vẫn được giữ.');
      }finally{
        busy=false;
        if(waiting){waiting=false;schedule();}
      }
    }
    await check();
    if(!stopped){
      const resume=()=>{if(!document.hidden && Date.now()-lastVisible>1500)schedule();};
      document.addEventListener('visibilitychange',resume);
      window.addEventListener('focus',resume);
      window.addEventListener('online',schedule);
      const interval=setInterval(()=>{
        if(stopped)clearInterval(interval);
        else if(!document.hidden && !busy)void check(false);
      },30000);
    }
    return {check,schedule,get stopped(){return stopped;}};
  }
  return {enableSync,receiveBook};
}
