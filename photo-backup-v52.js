/* Naldam V52: additive, non-destructive photo backup. Never deletes local photos. */
(()=>{'use strict';
const DB='naldam_meal_photos_v25',STORE='photos',BUCKET='naldam-photos';
let running=false,again=false,timer=null,lastUser=null;
const status=document.createElement('div');status.id='v52PhotoBackupStatus';status.setAttribute('role','status');status.style.cssText='font-size:12px;line-height:1.5;color:inherit;opacity:.8;text-align:center;margin:5px 10px;';
status.textContent='☁️ 사진 백업 준비 중';
const anchor=document.getElementById('cloudSyncStatus');if(anchor)anchor.insertAdjacentElement('afterend',status);
function show(t){status.textContent='☁️ '+t}
function localRecords(){try{const s=JSON.parse(localStorage.getItem('myliferpg_v03')||localStorage.getItem('myliferpg_v02')||'{}');return Array.isArray(s.records)?s.records:[]}catch{return []}}
function openDb(){return new Promise((ok,bad)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains(STORE))r.result.createObjectStore(STORE)};r.onsuccess=()=>ok(r.result);r.onerror=()=>bad(r.error)})}
function getPhoto(db,id){return new Promise((ok,bad)=>{const t=db.transaction(STORE,'readonly');const r=t.objectStore(STORE).get(id);r.onsuccess=()=>ok(r.result||null);r.onerror=()=>bad(r.error)})}
async function hash(blob){const data=await blob.arrayBuffer();const digest=await crypto.subtle.digest('SHA-256',data);return Array.from(new Uint8Array(digest)).map(x=>x.toString(16).padStart(2,'0')).join('')}
function ext(blob){const type=(blob.type||'').toLowerCase();return type==='image/png'?'png':type==='image/webp'?'webp':type==='image/gif'?'gif':type==='image/heic'?'heic':type==='image/heif'?'heif':'jpg'}
function putPhoto(db,id,blob){return new Promise((ok,bad)=>{const t=db.transaction(STORE,'readwrite');t.objectStore(STORE).put(blob,id);t.oncomplete=ok;t.onerror=()=>bad(t.error)})}
let restoring=false;
async function restore(){
 if(restoring||!navigator.onLine)return;
 const client=typeof authClient!=='undefined'?authClient:null,user=typeof authUser!=='undefined'?authUser:null;
 if(!client||!user)return;
 const uid=user.id,owner=localStorage.getItem('naldam_daily_owner_v20');
 if(owner&&owner!==uid)return;
 restoring=true;let db;
 try{
  // Read-only: never erase or replace an existing local photo.
  const {data:files,error}=await client.storage.from(BUCKET).list(uid+'/manifests',{limit:1000,sortBy:{column:'name',order:'desc'}});
  if(error)throw error;
  if(!files?.length)return;
  const map={};
  // Newest manifest wins; older snapshots fill gaps, without deleting anything.
  for(const f of files){
   if(!/\.json$/.test(f.name))continue;
   const {data,error:e}=await client.storage.from(BUCKET).download(uid+'/manifests/'+f.name);
   if(e||!data)continue;
   const m=JSON.parse(await data.text());
   if(m?.version!==1||!m.photos||typeof m.photos!=='object')continue;
   for(const [id,path] of Object.entries(m.photos)){
    if(typeof id==='string'&&typeof path==='string'&&path.startsWith(uid+'/')&&!Object.prototype.hasOwnProperty.call(map,id))map[id]=path;
   }
  }
  const ids=[...new Set(localRecords().map(r=>r?.photoLocalId).filter(id=>typeof id==='string'))];
  if(!ids.length)return;
  db=await openDb();let restored=0,failed=0;
  for(const id of ids){
   if(typeof authUser==='undefined'||authUser?.id!==uid)break;
   if(await getPhoto(db,id))continue;
   const path=map[id];if(!path)continue;
   const {data,error:e}=await client.storage.from(BUCKET).download(path);
   if(e||!(data instanceof Blob)||!data.type.startsWith('image/')){failed++;continue}
   // Avoid clobbering photos added during asynchronous download.
   if(!(await getPhoto(db,id))){await putPhoto(db,id,data);restored++}
  }
  if(restored){show('클라우드에서 사진 '+restored+'장 복원 완료');window.dispatchEvent(new Event('naldam-avatar-refresh'))}
  else if(failed)show('사진 일부 복원 대기 · 다음 연결 때 재시도');
 }catch(e){console.warn('날담 사진 복원:',e)}
 finally{if(db)db.close();restoring=false}
}
async function backup(){if(running){again=true;return}if(!navigator.onLine){show('오프라인 · 사진은 휴대폰에 안전하게 보관 중');return}
const client=typeof authClient!=='undefined'?authClient:null;const user=typeof authUser!=='undefined'?authUser:null;
if(!client||!user){show('로그인 후 사진 자동 백업');return}
const uid=user.id,owner=localStorage.getItem('naldam_daily_owner_v20');if(owner&&owner!==uid){show('다른 계정의 기기 기록이 있어 백업을 중단했어요');return}
running=true;let db=null;let uploaded=0,missing=0,failed=0;const manifest={version:1,createdAt:new Date().toISOString(),photos:{}};
try{
 const records=localRecords();const ids=[...new Set(records.map(r=>r?.photoLocalId).filter(x=>typeof x==='string'&&x.length))];
 if(!ids.length){show('백업할 식사 사진 없음');return}
 db=await openDb();
 for(const id of ids){if(typeof authUser==='undefined'||authUser?.id!==uid)break;
  const blob=await getPhoto(db,id);if(!(blob instanceof Blob)){missing++;continue}
  if(!blob.type.startsWith('image/')){failed++;continue}
  const digest=await hash(blob);const path=uid+'/'+digest+'.'+ext(blob);
  // Content-addressed names avoid overwrites and require INSERT + SELECT only.
  const {error}=await client.storage.from(BUCKET).upload(path,blob,{contentType:blob.type,upsert:false,cacheControl:'3600'});
  if(error&&!(/already exists|duplicate|409|resource already exists/i.test(error.message||''))){failed++;console.warn('날담 사진 백업:',error.message);continue}
  manifest.photos[id]=path;
  uploaded++;
 }
 if(Object.keys(manifest.photos).length){
  // Immutable manifest snapshots work with INSERT+SELECT policies (no UPDATE needed).
  const stamp=Date.now()+'-'+Math.random().toString(36).slice(2,8);
  const body=new Blob([JSON.stringify(manifest)],{type:'application/json'});
  const {error:manifestError}=await client.storage.from(BUCKET).upload(uid+'/manifests/'+stamp+'.json',body,{contentType:'application/json',upsert:false});
  if(manifestError){failed++;console.warn('날담 복원 목록 백업:',manifestError.message)}
 }
 if(failed)show('사진 백업 일부 실패 · '+failed+'장 재시도 예정 (기기 원본 유지)');
 else if(missing)show('사진 '+uploaded+'장 클라우드 확인 · 기기에서 찾지 못한 사진 '+missing+'장');
 else show('식사 사진 '+uploaded+'장 클라우드 백업 확인');
}catch(e){show('사진 백업 대기 · 휴대폰 원본 유지');console.warn('날담 사진 백업:',e)}
finally{if(db)db.close();running=false;if(again){again=false;queue()}}
}
function queue(){clearTimeout(timer);timer=setTimeout(async()=>{await restore();await backup()},1200)}
window.addEventListener('naldam-auth-changed',()=>{const uid=typeof authUser!=='undefined'?authUser?.id:null;if(uid!==lastUser){lastUser=uid;queue()}});
window.addEventListener('naldam-meal-saved',queue);window.addEventListener('online',queue);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)queue()});
window.addEventListener('naldam-cloud-refreshed',queue);
queue();
})();
