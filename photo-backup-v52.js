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
async function backup(){if(running){again=true;return}if(!navigator.onLine){show('오프라인 · 사진은 휴대폰에 안전하게 보관 중');return}
const client=typeof authClient!=='undefined'?authClient:null;const user=typeof authUser!=='undefined'?authUser:null;
if(!client||!user){show('로그인 후 사진 자동 백업');return}
const uid=user.id,owner=localStorage.getItem('naldam_daily_owner_v20');if(owner&&owner!==uid){show('다른 계정의 기기 기록이 있어 백업을 중단했어요');return}
running=true;let db=null;let uploaded=0,missing=0,failed=0;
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
  uploaded++;
 }
 if(failed)show('사진 백업 일부 실패 · '+failed+'장 재시도 예정 (기기 원본 유지)');
 else if(missing)show('사진 '+uploaded+'장 클라우드 확인 · 기기에서 찾지 못한 사진 '+missing+'장');
 else show('식사 사진 '+uploaded+'장 클라우드 백업 확인');
}catch(e){show('사진 백업 대기 · 휴대폰 원본 유지');console.warn('날담 사진 백업:',e)}
finally{if(db)db.close();running=false;if(again){again=false;queue()}}
}
function queue(){clearTimeout(timer);timer=setTimeout(backup,1200)}
window.addEventListener('naldam-auth-changed',()=>{const uid=typeof authUser!=='undefined'?authUser?.id:null;if(uid!==lastUser){lastUser=uid;queue()}});
window.addEventListener('naldam-meal-saved',queue);window.addEventListener('online',queue);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)queue()});
window.addEventListener('naldam-cloud-refreshed',queue);
queue();
})();
