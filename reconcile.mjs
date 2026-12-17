// Compare the last mutually acknowledged ciphertext, never device clocks or plaintext amounts.
export const limit=950000;
export function encode(value){
  const {format,iv,salt,box}=value;
  const valid=(s,len)=>typeof s==='string' && (len?s.length===len:s.length>24) && /^[A-Za-z0-9+/]+=*$/.test(s);
  if(!['sct-gzip-1','sct-device-1'].includes(format) || !valid(iv,16) || !valid(salt,24) || !valid(box))throw Error('Bản đồng bộ không hợp lệ.');
  const result=JSON.stringify({format,iv,salt,box});
  if(result.length>limit)throw Error('Sổ vượt giới hạn đồng bộ. Hãy sao lưu bằng JSON.');
  return result;
}
export function decode(remote){
  if(!remote)return null;
  if(!Number.isSafeInteger(remote.revision) || remote.revision<1 || typeof remote.envelope!=='string' || remote.envelope.length>limit)throw Error('Phiên bản đồng bộ không hợp lệ.');
  const value=JSON.parse(remote.envelope);
  if(encode(value)!==remote.envelope)throw Error('Bản đồng bộ không đúng định dạng.');
  return value;
}
export async function fingerprint(value){
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(encode(value)));
  return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
}
export function direction(local,remote,base){
  if(!remote)return base?'conflict':'create';
  if(base && (remote.revision<base.revision || (remote.revision===base.revision && remote.hash!==base.hash)))return 'conflict';
  if(local===remote.hash)return 'same';
  if(!base)return 'conflict';
  if(local===base.hash)return 'pull';
  if(remote.hash===base.hash && base.revision===remote.revision)return 'push';
  return 'conflict';
}
export async function reconcile(io){
  const original=io.box(), downloaded=await io.read(), value=decode(downloaded);
  const remote=value && {revision:downloaded.revision,hash:await fingerprint(value)};
  const local=await fingerprint(original);
  const state=direction(local,remote,io.base());
  if(await io.stale() || io.box()!==original) return 'changed';
  if(state==='conflict')return state;
  if(state==='pull'){
    if(!io.available())return 'draft';
    await io.replace(value,original);
    io.mark(remote);
  }else if(state==='same')io.mark(remote);
  else {
    if(state==='create' && !io.approve())return 'cancel';
    const revision=(remote?.revision??0)+1;
    await io.write({revision,envelope:encode(original)},downloaded);
    io.mark({revision,hash:local});
  }
  return state;
}
