(()=>{'use strict';
const $=id=>document.getElementById(id), K='myliferpg_v03', fmt=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const CHAR_KEY='naldam_character_v29'; const CHARACTERS={sheep:{name:'별몽이',emoji:'🐑',desc:'별빛을 따라 모험하는 양'},cat:{name:'냥냥 우주인',emoji:'🐱',desc:'별 사이를 여행하는 고양이'},dragon:{name:'아기 드래곤',emoji:'🐉',desc:'달빛 숲을 지키는 아기 용'},penguin:{name:'펭귄 마법사',emoji:'🐧',desc:'밤하늘의 마법을 배우는 펭귄'}};
function currentCharacter(){let k=localStorage.getItem(CHAR_KEY)||state().avatarCharacter||'sheep';return CHARACTERS[k]?k:'sheep'}
function characterStage(){const s=state(),h=Number(s.height),w=Number(s.weight);if(!(h>0&&w>0))return 3;const bmi=w/(h/100)**2;return bmi>=30?5:bmi>=27?4:bmi>=24?3:bmi>=21?2:1}
function homeCharacterArt(k){return `./assets/story-home-${k}.webp`}
function characterArt(k,stage=characterStage()){return k==='sheep'?`./assets/starsheep-${stage}.png`:`./assets/fullbody-${k}-${stage}.webp`}
function applyCharacter(){const k=currentCharacter(),c=CHARACTERS[k],app=$('storyApp');if(!app)return;app.dataset.character=k;app.style.setProperty('--character-home',`url("${homeCharacterArt(k)}")`);const title=$('storyCharacterName');
 if(title)title.textContent='나와 함께하는 '+c.name;
 if(app.dataset.page==='sheep')$('seasonPageHeading').textContent=c.name;
 const avatar=$('storySheepImage');if(avatar){avatar.src=characterArt(k);avatar.alt=c.name}const navIcon=app.querySelector('.st-tabs button[data-tab="sheep"] .st-character-nav-icon');if(navIcon){const src=characterArt(k);if(navIcon.getAttribute('src')!==src)navIcon.src=src;navIcon.alt=c.name;}const v=state();
 const height=Number(v.height),weight=Number(v.weight);
 $('companionHeight').textContent=height>0?height+' cm':'—';
 $('companionWeight').textContent=weight>0?weight+' kg':'—';
 $('companionStage').textContent=height>0&&weight>0?characterStage()+'단계':'—';
}
function chooseCharacter(k){if(!CHARACTERS[k])return;localStorage.setItem(CHAR_KEY,k);const s=state();s.avatarCharacter=k;localStorage.setItem(K,JSON.stringify(s));$('storyCharacterDialog')?.close();applyCharacter();window.dispatchEvent(new Event('naldam-avatar-refresh'))}
const today=new Date();let active='home',viewDate=new Date(),monthDate=new Date(),mood='',photoUrls=[];
let calendarMode='memory',historyData=null,historyLoading=false;let memoryViewMode='calendar',albumPhotoUrl=null;
function state(){try{return JSON.parse(localStorage.getItem(K)||localStorage.getItem('myliferpg_v02')||'{}')||{}}catch{return {}}}
function records(date){return (state().records||[]).filter(r=>r.date===date).sort((a,b)=>(a.createdAt||0)-(b.createdAt||0))}
function manageEntries(date){
 const rs=records(date).filter(r=>['breakfast','lunch','dinner','snack','exercise'].includes(r.category));
 if(!rs.length)return '<p class="st-muted">아직 식사나 활동 기록이 없어요.</p>';
 const groups=[['breakfast','☀️ 아침'],['lunch','🍱 점심'],['dinner','🌙 저녁'],['snack','🍎 간식'],['exercise','🚶 활동']];
 return groups.map(([cat,title])=>{
  const items=rs.filter(r=>r.category===cat);
  if(!items.length)return '';
  const photos=items.filter(r=>r.photoLocalId);
  const tiles=items.map(r=>`<div class="st-diary-photo-tile${r.photoLocalId?' has-photo':' no-photo'}">${r.photoLocalId?`<img data-photo="${esc(r.photoLocalId)}" hidden alt="${esc(title)} 기록 사진">`:''}<p>${esc(r.memo||'사진으로 남긴 순간')}</p><div class="st-manage-actions"><button type="button" data-record-edit="${esc(r.id)}">수정</button><button type="button" data-record-delete="${esc(r.id)}">삭제</button></div></div>`).join('');
  return `<section class="st-diary-meal-group"><div class="st-diary-meal-heading"><strong>${title}</strong>${photos.length>1?`<small>📷 ${photos.length}장</small>`:''}</div><div class="st-diary-photo-grid${photos.length>1?' is-collage':''}${photos.length%2===1&&photos.length>1?' odd-count':''}">${tiles}</div></section>`;
 }).join('');
}
function updateEntry(id,remove){
 const ds=fmt(viewDate),s=state(),r=(s.records||[]).find(x=>x.id===id&&x.date===ds);
 if(!r)return;
 if(remove){if(!confirm('이 기록을 삭제할까요? 삭제한 내용은 되돌릴 수 없어요.'))return;
 // 사진 파일은 다른 기록이 참조할 수 있으므로 여기서는 삭제하지 않습니다.
 s.records=s.records.filter(x=>x!==r);
 }else if(r.category==='exercise'){openActivity(r.id);return;}else if(['breakfast','lunch','dinner','snack'].includes(r.category)&&window.naldamOpenMeal){window.naldamOpenMeal(r.category,ds,r.id);return;}else{const next=prompt('기록 내용을 수정해 주세요.',r.memo||'');if(next===null)return;if(!next.trim()){alert('내용을 입력해 주세요.');return}r.memo=next.trim();}
 localStorage.setItem(K,JSON.stringify(s));window.dispatchEvent(new Event('naldam-avatar-refresh'));window.dispatchEvent(new Event('storage'));render();
}
function saveRecord(category,memo,date=fmt(viewDate)){let s=state();s.records=Array.isArray(s.records)?s.records:[];s.records.push({id:'story-'+Date.now()+'-'+Math.random().toString(36).slice(2),date,category,memo,createdAt:Date.now()});localStorage.setItem(K,JSON.stringify(s));window.dispatchEvent(new Event('naldam-avatar-refresh'));window.dispatchEvent(new Event('storage'));render()}
function saveActivityPhoto(id,blob){return new Promise((resolve,reject)=>{const req=indexedDB.open('naldam_meal_photos_v25',1);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('photos'))req.result.createObjectStore('photos')};req.onerror=()=>reject(req.error);req.onsuccess=()=>{const db=req.result,tx=db.transaction('photos','readwrite');tx.objectStore('photos').put(blob,id);tx.oncomplete=()=>{db.close();resolve()};tx.onerror=()=>{db.close();reject(tx.error)}}})}
let activityEditId=null,activityFile=null,activityPreviewUrl=null;
async function openActivity(id=null){
 const dlg=$('storyActivityDialog'),ds=fmt(viewDate),r=id?(state().records||[]).find(x=>x.id===id&&x.date===ds&&x.category==='exercise'):null;
 if(id&&!r)return;
 activityEditId=id;activityFile=null;$('storyActivityFile').value='';$('storyActivityMemo').value=r?.memo||'';
 $('storyActivityHeading').textContent=r?'🚶 활동 기록 수정':'🚶 활동 기록';$('storyActivityDate').textContent='📅 '+ds;
 $('storyActivityStatus').textContent='사진은 선택 사항이며 이 기기에 저장돼요.';
 if(activityPreviewUrl)URL.revokeObjectURL(activityPreviewUrl);activityPreviewUrl=null;
 const img=$('storyActivityPreview');img.hidden=true;img.removeAttribute('src');
 dlg.showModal();
 if(r?.photoLocalId){const blob=await photo(r.photoLocalId);if(blob&&dlg.open&&activityEditId===id){activityPreviewUrl=URL.createObjectURL(blob);img.src=activityPreviewUrl;img.hidden=false}}
}
async function submitActivity(){
 const memo=$('storyActivityMemo').value.trim(),status=$('storyActivityStatus');if(!memo){status.textContent='활동 내용을 입력해 주세요.';return}
 const ds=fmt(viewDate),s=state();s.records=Array.isArray(s.records)?s.records:[];
 let r=activityEditId?s.records.find(x=>x.id===activityEditId&&x.date===ds&&x.category==='exercise'):null;
 if(activityEditId&&!r){status.textContent='수정할 기록을 찾지 못했어요.';return}
 const id=r?.id||('story-'+Date.now()+'-'+Math.random().toString(36).slice(2));
 if(activityFile){try{await saveActivityPhoto(id,activityFile)}catch(e){status.textContent='사진 저장에 실패했어요. 저장 공간을 확인해 주세요.';return}}
 if(r){r.memo=memo;if(activityFile)r.photoLocalId=id}else{s.records.push({id,date:ds,category:'exercise',memo,createdAt:Date.now(),...(activityFile?{photoLocalId:id}:{})})}
 try{localStorage.setItem(K,JSON.stringify(s))}catch(e){status.textContent='기록 저장에 실패했어요. 저장 공간을 확인해 주세요.';return}
 $('storyActivityDialog').close();window.naldamSaveToast?.('✓ 활동 기록이 저장되었습니다!');window.dispatchEvent(new Event('naldam-avatar-refresh'));window.dispatchEvent(new Event('storage'));render();
}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const label={breakfast:'☀️ 아침',lunch:'🍱 점심',dinner:'🌙 저녁',snack:'🍎 간식',exercise:'🚶 오늘의 활동',daily:'✍️ 하루 일기',mood:'💛 오늘의 기분'};
const MOODS=[['😄','행복해요'],['😁','기뻐요'],['😊','평온해요'],['😌','만족해요'],['😐','보통이에요'],['😟','걱정돼요'],['😣','지쳐요'],['😢','슬퍼요'],['😡','화나요'],['😰','불안해요'],['🥰','설레요'],['😴','졸려요'],['😊','좋음'],['😌','편안함'],['🥹','뭉클함'],['😴','피곤함'],['😔','속상함']];
function moodEmoji(r){return r.moodEmoji||MOODS.find(x=>x[1]===r.memo)?.[0]||'💛'}
function moodClock(r){if(r.moodTime)return r.moodTime;return r.createdAt?new Date(r.createdAt).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit',hour12:false}):'시간 미기록'}
function moodList(date){const items=records(date).filter(r=>r.category==='mood').sort((a,b)=>String(a.moodTime||'').localeCompare(String(b.moodTime||''))||(a.createdAt||0)-(b.createdAt||0));return items.length?items.map(r=>`<div class="st-mood-entry"><div class="st-mood-entry-main"><span class="st-mood-entry-emoji">${esc(moodEmoji(r))}</span><div><strong>${esc(r.memo)}</strong><small>🕒 ${esc(r.moodTime||'시간 미기록')}${r.moodNote?' · '+esc(r.moodNote):''}</small></div></div><div class="st-mood-actions"><button type="button" data-mood-edit="${esc(r.id)}" aria-label="기분 수정">✏️</button><button type="button" data-mood-delete="${esc(r.id)}" aria-label="기분 삭제">🗑️</button></div></div>`).join(''):'<p class="st-muted">아직 기분 기록이 없어요. 오늘의 감정을 남겨 보세요.</p>'}
let moodEditId=null,moodSelected='';
function openMood(id=null){const ds=fmt(viewDate),r=id?records(ds).find(x=>x.category==='mood'&&x.id===id):null;if(id&&!r)return;moodEditId=id;moodSelected=r?.memo||'';const now=new Date();$('storyMoodDialogTitle').textContent=id?'💛 기분 기록 수정':'💛 기분 기록 추가';$('storyMoodDialogDate').textContent='📅 '+ds;$('storyMoodTime').value=r?.moodTime||((ds===fmt(now))?now.toTimeString().slice(0,5):'12:00');$('storyMoodCustom').value=r&&!MOODS.some(x=>x[1]===r.memo)?r.memo:'';$('storyMoodNote').value=r?.moodNote||'';$('storyMoodStatus').textContent='';updateMoodChoices();$('storyMoodDialog').showModal()}
function updateMoodChoices(){document.querySelectorAll('#storyMoodChoices button').forEach(b=>{const active=b.dataset.moodName===moodSelected;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active))})}
function saveMood(){const ds=fmt(viewDate),custom=$('storyMoodCustom').value.trim(),name=custom||moodSelected,time=$('storyMoodTime').value,note=$('storyMoodNote').value.trim(),status=$('storyMoodStatus');if(!name){status.textContent='기분을 선택하거나 직접 입력해 주세요.';return}if(!time){status.textContent='시간을 선택해 주세요.';return}const s=state();s.records=Array.isArray(s.records)?s.records:[];let r=moodEditId?s.records.find(x=>x.category==='mood'&&x.id===moodEditId&&x.date===ds):null;if(moodEditId&&!r){status.textContent='수정할 기록을 찾을 수 없어요.';return}const icon=custom?'✏️':MOODS.find(x=>x[1]===name)?.[0]||'💛';if(r){r.memo=name;r.moodTime=time;r.moodNote=note;r.moodEmoji=icon}else{s.records.push({id:'mood-'+Date.now()+'-'+Math.random().toString(36).slice(2),date:ds,category:'mood',memo:name,moodTime:time,moodNote:note,moodEmoji:icon,createdAt:Date.now()})}try{localStorage.setItem(K,JSON.stringify(s))}catch(e){status.textContent='저장에 실패했어요. 저장 공간을 확인해 주세요.';return}$('storyMoodDialog').close();window.dispatchEvent(new Event('naldam-avatar-refresh'));window.dispatchEvent(new Event('storage'));render();$('storyMoodSaved').textContent='✓ 기분 기록이 저장됐어요.';window.naldamSaveToast?.('✓ 기분이 저장되었습니다!')}
function deleteMood(id){const ds=fmt(viewDate),s=state();const target=(s.records||[]).find(r=>r.category==='mood'&&r.date===ds&&String(r.id)===String(id));if(!target){alert('삭제할 기분 기록을 찾지 못했어요.');return}if(!confirm('이 기분 기록을 삭제할까요?'))return;const previous=localStorage.getItem(K);s.deletedRecordIds=[...new Set([...(Array.isArray(s.deletedRecordIds)?s.deletedRecordIds:[]).map(String),String(id)])];s.records=(s.records||[]).filter(r=>!(r.category==='mood'&&r.date===ds&&String(r.id)===String(id)));try{localStorage.setItem(K,JSON.stringify(s))}catch(e){alert('삭제 내용을 저장하지 못했어요.');return}window.dispatchEvent(new Event('naldam-avatar-refresh'));window.dispatchEvent(new Event('storage'));render();$('storyMoodSaved').textContent='✓ 기분 기록을 삭제했어요. 클라우드에도 삭제 내용이 동기화돼요.'}
function moodHistoryHtml(rs){const moods=rs.filter(r=>r.category==='mood').sort((a,b)=>String(a.moodTime||'').localeCompare(String(b.moodTime||'')));return moods.length?moods.map(r=>`<p class="st-mood-history-line">${esc(moodEmoji(r))} <strong>${esc(r.memo)}</strong> <span>${esc(r.moodTime||'시간 미기록')}</span>${r.moodNote?`<small>${esc(r.moodNote)}</small>`:''}</p>`).join(''):'<p class="st-page-blank">아직 오늘의 기분을 남기지 않았어요.</p>'}
function photo(id){return new Promise(resolve=>{if(!id||!indexedDB){resolve(null);return}const req=indexedDB.open('naldam_meal_photos_v25',1);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('photos'))req.result.createObjectStore('photos')};req.onerror=()=>resolve(null);req.onsuccess=()=>{let db=req.result,tx=db.transaction('photos','readonly'),q=tx.objectStore('photos').get(id);q.onsuccess=()=>{db.close();resolve(q.result||null)};q.onerror=()=>{db.close();resolve(null)}}})}
let photoPass=0;
async function photoFill(){const pass=++photoPass;photoUrls.forEach(x=>URL.revokeObjectURL(x));photoUrls=[];for(const img of document.querySelectorAll('#storyApp img[data-photo]')){if(!img.isConnected)continue;const blob=await photo(img.dataset.photo);if(pass!==photoPass)return;if(blob&&img.isConnected){const u=URL.createObjectURL(blob);photoUrls.push(u);img.src=u;img.hidden=false}}}
function journal(date){
 const rs=records(date),d=new Date(date+'T12:00:00'),weekday='일월화수목금토'[d.getDay()];
 const group=cat=>rs.filter(r=>r.category===cat);
 
 const diary=group('daily').map(r=>r.memo).filter(Boolean).join('\n\n');
 const activities=group('exercise');
 const meals=[['breakfast','☀️','아침'],['lunch','🍱','점심'],['dinner','🌙','저녁'],['snack','🍎','간식']];
 const hasContent=rs.length>0;
 const mealHtml=meals.map(([cat,icon,title])=>{const items=group(cat);return `<div class="st-page-meal${items.filter(r=>r.photoLocalId).length>1?' st-meal-collage':''}"><div class="st-page-meal-title">${icon} ${title}${items.filter(r=>r.photoLocalId).length>1?` <small class="st-photo-count">📷 ${items.filter(r=>r.photoLocalId).length}장</small>`:''}</div><div class="st-meal-items">${items.length?items.map(r=>`<div class="st-page-meal-item">${r.photoLocalId?`<img data-photo="${esc(r.photoLocalId)}" hidden alt="${title} 기록 사진">`:''}<p>${esc(r.memo||'사진으로 남긴 순간')}</p></div>`).join(''):'<span class="st-page-blank">아직 기록이 없어요</span>'}</div></div>`}).join('');
 return `<article class="st-one-page"><div class="st-page-kicker">MY DAILY STORY <span>☾</span></div><h3>${d.getFullYear()}년 ${d.getMonth()+1}월 ${d.getDate()}일, ${weekday}요일</h3><p class="st-page-subtitle">${hasContent?'평범하지만 소중했던 나의 하루':'기록하지 않은 하루도 소중해요.'}</p><div class="st-page-divider">✦ 오늘의 순간들 ✦</div><div class="st-page-meals">${mealHtml}</div><div class="st-page-section"><h4>💛 오늘의 마음</h4><p>${moodHistoryHtml(rs)}</p></div><div class="st-page-section"><h4>🚶 오늘의 발걸음</h4>${activities.length?activities.map(r=>`<p>${esc(r.memo)}</p>${r.photoLocalId?`<img data-photo="${esc(r.photoLocalId)}" hidden alt="활동 기록 사진" style="max-width:100%;max-height:220px;object-fit:cover;border-radius:12px;margin:6px 0 12px">`:''}`).join(''):'<p class="st-page-blank">오늘의 활동을 기록해 보세요.</p>'}</div><div class="st-page-section st-page-writing"><h4>✍️ 나의 오늘</h4>${diary?`<p>${esc(diary)}</p>`:'<p class="st-page-blank">오늘 기억하고 싶은 순간을 한 줄 남겨 보세요.</p>'}</div><div class="st-page-footer">🌙 오늘도 나의 하루 한 장이 쌓였어요.</div></article>`;
}
function memoryAlbum(date){
 const rs=records(date), d=new Date(date+'T12:00:00');
 if(!rs.length)return '<div class="st-memory-empty">✨ 아직 남겨진 추억이 없어요.<br><small>그날의 사진과 기록을 남기면 이곳에 모여요.</small></div>';
 const photos=rs.filter(r=>r.photoLocalId);
 const diary=rs.filter(r=>r.category==='daily'&&r.memo?.trim());
 const moodEntries=rs.filter(r=>r.category==='mood');
 const activities=rs.filter(r=>r.category==='exercise');
 const snippets=rs.filter(r=>['breakfast','lunch','dinner','snack'].includes(r.category)&&r.memo?.trim());
 return `<div class="st-memory-album">${photos.length?`<div class="st-memory-photos">${photos.map(r=>`<figure><img data-photo="${esc(r.photoLocalId)}" hidden alt="${esc(r.category)} 추억 사진"><figcaption>${esc((r.memo||label[r.category]||'오늘의 사진').slice(0,65))}</figcaption></figure>`).join('')}</div>`:'<div class="st-memory-photo-placeholder">📷 그날의 사진을 기다리고 있어요</div>'}<div class="st-memory-notes"><strong>✨ 그날의 순간들</strong>${moodEntries.map(r=>`<p>💛 ${esc(r.moodTime||'시간 미기록')} · ${esc(moodEmoji(r))} ${esc(r.memo)}${r.moodNote?' · '+esc(r.moodNote):''}</p>`).join('')}${snippets.slice(0,4).map(r=>`<p>${esc(label[r.category]||'🍽️ 식사')} · ${esc(r.memo.slice(0,95))}</p>`).join('')}${activities.slice(0,3).map(r=>`<p>🚶 ${esc(r.memo.slice(0,95))}</p>`).join('')}${diary.length?`<details class="st-memory-diary"><summary>📖 그날 쓴 일기 읽기 ›</summary>${diary.map(r=>`<p>${esc(r.memo)}</p>`).join('')}</details>`:''}</div></div>`;
}
function renderDiaryDateBar(){
 const input=$('storyDiaryDateInput'), label=$('storyDiaryDateLabel');if(!input||!label)return;
 const today=fmt(new Date()),ds=fmt(viewDate);
 input.max=today;input.value=ds;
 label.textContent=`${viewDate.getFullYear()}년 ${viewDate.getMonth()+1}월 ${viewDate.getDate()}일 (${['일','월','화','수','목','금','토'][viewDate.getDay()]})`;
 $('storyDiaryNextDay').disabled=ds>=today;
}
function setDiaryDate(d){
 if(!(d instanceof Date)||Number.isNaN(d.getTime())||fmt(d)>fmt(new Date()))return;
 viewDate=new Date(d.getFullYear(),d.getMonth(),d.getDate(),12);
 monthDate=new Date(d.getFullYear(),d.getMonth(),1);
 render();
}
function monthlyMoodSentence(value){
 const name=String(value||'').trim().replace(/[.!?。]+$/u,'');
 if(!name)return '';
 const last=name.charCodeAt(name.length-1),ending=name.endsWith('요')?'':last>=0xAC00&&last<=0xD7A3&&(last-0xAC00)%28===0?'예요':'이에요';
 return '가장 많이 남긴 기분은 '+name+ending+'.';
}
function monthlySelectedPhotos(photos,key){
 const limit=Math.min(4,photos.length),chosen=[],dates=new Set();
 try{const saved=JSON.parse(localStorage.getItem(key)||'null');if(Array.isArray(saved)){for(const id of saved){const r=photos.find(p=>String(p.photoLocalId)===String(id));if(r&&!chosen.includes(r)&&chosen.length<limit)chosen.push(r)}}}catch{}
 for(const r of chosen)dates.add(r.date);
 for(const r of photos){if(chosen.length>=limit)break;if(!dates.has(r.date)){chosen.push(r);dates.add(r.date)}}
 for(const r of photos){if(chosen.length>=limit)break;if(!chosen.includes(r))chosen.push(r)}
 return chosen;
}
function openMonthlyPicker(photos,chosen,key){
 const root=$('v171Picker'),limit=Math.min(4,photos.length);
 if(!root.hidden){root.hidden=true;root.replaceChildren();$('v171Choose').setAttribute('aria-expanded','false');return;}
 let selected=chosen.map(r=>String(r.photoLocalId));
 root.hidden=false;$('v171Choose').setAttribute('aria-expanded','true');
 root.innerHTML=`<p><strong>이 달의 대표 사진을 골라 주세요.</strong></p><p class="v171-picker-hint">선택 순서대로 표시돼요. 다른 사진으로 바꾸려면 기존 선택을 해제해 주세요.</p><p id="v171Count" role="status"></p><div class="v171-picker-grid">${photos.map((r,i)=>`<button type="button" data-v171-index="${i}" aria-pressed="false"><span class="v171-picker-img"><img alt="${esc(r.date)} 사진" hidden><span class="v171-order"></span></span><small>${esc(r.date.slice(5).replace('-','월 '))}일</small></button>`).join('')}</div><div class="v171-actions"><button type="button" id="v171Reset">자동 선택</button><button type="button" id="v171Cancel">취소</button><button type="button" id="v171Apply">선택 저장</button></div>`;
 const buttons=[...root.querySelectorAll('[data-v171-index]')],status=$('v171Count'),apply=$('v171Apply');
 function refresh(){buttons.forEach((b,i)=>{const pos=selected.indexOf(String(photos[i].photoLocalId));b.setAttribute('aria-pressed',String(pos>=0));b.querySelector('.v171-order').textContent=pos>=0?String(pos+1):''});status.textContent=`${selected.length} / ${limit}장 선택`;apply.disabled=selected.length!==limit}
 buttons.forEach((b,i)=>{const img=b.querySelector('img');photo(photos[i].photoLocalId).then(blob=>{if(!blob||!img.isConnected)return;const url=URL.createObjectURL(blob);img.onload=img.onerror=()=>URL.revokeObjectURL(url);img.src=url;img.hidden=false}).catch(()=>{});b.onclick=()=>{const id=String(photos[i].photoLocalId),pos=selected.indexOf(id);if(pos>=0)selected.splice(pos,1);else if(selected.length<limit)selected.push(id);else{status.textContent=`최대 ${limit}장까지 선택할 수 있어요. 먼저 한 장을 해제해 주세요.`;return}refresh()}});
 function finish(reset){const draft=$('v168Note').value;try{if(reset)localStorage.removeItem(key);else localStorage.setItem(key,JSON.stringify(selected))}catch{status.textContent='선택을 저장하지 못했어요.';return}render();$('v168Note').value=draft;$('v171Choose').focus({preventScroll:true});window.naldamSaveToast?.('✓ 대표 사진이 변경되었습니다!')}
 $('v171Reset').onclick=()=>finish(true);$('v171Apply').onclick=()=>{if(selected.length===limit)finish(false)};$('v171Cancel').onclick=()=>{root.hidden=true;root.replaceChildren();$('v171Choose').setAttribute('aria-expanded','false');$('v171Choose').focus()};refresh();
}
async function exportMonthlyImageLegacy(report,button){
 button.disabled=true;button.textContent='추억 앨범 만드는 중…';
 const loaded=[];
 try{
  for(const rec of report.chosenPhotos){const blob=await photo(rec.photoLocalId);if(!blob)throw Error('대표 사진을 불러오지 못했어요. 사진 백업·복원 상태를 확인해 주세요.');const u=URL.createObjectURL(blob);try{const img=new Image();img.src=u;await img.decode();loaded.push({img,rec,u})}catch(e){URL.revokeObjectURL(u);throw e}}
  const cv=document.createElement('canvas'),c=cv.getContext('2d');if(!c)throw Error('이미지 생성이 지원되지 않습니다.');
  let winterArt=null; if(Number(report.monthKey.split('-')[1])===12||[1,2].includes(Number(report.monthKey.split('-')[1]))){try{winterArt=new Image();winterArt.src='./assets/v176-winter-banner.webp';await winterArt.decode()}catch(e){console.warn('겨울 앨범 배경 로드 실패',e);winterArt=null}}
  cv.width=1080;
  const month=Number(report.monthKey.split('-')[1]);
  const season=month>=3&&month<=5?'spring':month>=6&&month<=8?'summer':month>=9&&month<=11?'autumn':'winter';
  const palette={spring:{paper:'#fff9f5',accent:'#bc7188',soft:'#f8e5e8',ink:'#594452',decor:'#e8a4b8'},summer:{paper:'#f8fcf4',accent:'#578c78',soft:'#e2f2e5',ink:'#345c50',decor:'#8ac9a3'},autumn:{paper:'#fff8ed',accent:'#a56c42',soft:'#f5e7d2',ink:'#624a37',decor:'#d6a56b'},winter:{paper:'#f9f6ee',accent:'#71879a',soft:'#e7eef0',ink:'#394b5b',decor:'#a9c5d2'}}[season];
  const ink=season==='winter'?'#4a2b23':palette.ink,accent=season==='winter'?'#c9953b':palette.accent;
  const font=(size,bold=false,serif=false)=>`${bold?'700':'400'} ${size}px ${serif?'Georgia, "Nanum Myeongjo", "Batang", serif':'"Malgun Gothic", "Apple SD Gothic Neo", sans-serif'}`;
  function wrap(str,size,width,bold=false){c.font=font(size,bold);const out=[];for(const p of String(str||'').split('\n')){let line='';for(const ch of Array.from(p)){if(line&&c.measureText(line+ch).width>width){out.push(line);line=ch}else line+=ch}out.push(line)}return out}
  const note=report.note||report.diary||'평범한 하루들이 모여 소중한 한 달이 되었어요.';
  const noteLines=wrap(note,30,790).slice(0,9),summaryLines=wrap(report.summary,27,820).slice(0,4);
  const photoHeight=loaded.length?(loaded.length===1?565:loaded.length<=2?480:680):195;
  const noteHeight=Math.max(235,125+noteLines.length*46);
  cv.height=440+photoHeight+255+240+noteHeight+160;
  function fill(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
  function rounded(x,y,w,h,r,color){c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill()}
  function text(t,x,y,size=28,bold=false,color=ink,align='left',serif=false){c.font=font(size,bold,serif);c.textAlign=align;c.fillStyle=color;c.fillText(String(t),x,y)}
  function line(x1,y1,x2,y2,color=accent,width=2){c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.lineWidth=width;c.strokeStyle=color;c.stroke()}
  function blossom(x,y,r,color){c.save();c.translate(x,y);c.fillStyle=color;for(let i=0;i<5;i++){c.rotate(Math.PI*2/5);c.beginPath();c.ellipse(0,-r*.7,r*.43,r*.7,0,0,Math.PI*2);c.fill()}c.beginPath();c.arc(0,0,r*.22,0,Math.PI*2);c.fillStyle='#eac779';c.fill();c.restore()}
  function leaf(x,y,r,color,rot=0){c.save();c.translate(x,y);c.rotate(rot);c.fillStyle=color;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-r,-r,r*.4,-r*1.8);c.quadraticCurveTo(r*1.2,-r*.5,0,0);c.fill();c.restore()}
  function snow(x,y,r){c.save();c.translate(x,y);for(let i=0;i<3;i++){c.rotate(Math.PI/3);line(-r,0,r,0,palette.decor,2)}c.restore()}
  function seasonal(x,y,i){if(season==='winter')snow(x,y,8+i%3*4);else if(season==='spring')blossom(x,y,9+i%3*3,palette.decor);else if(season==='autumn')leaf(x,y,19,palette.decor,i*.85);else{leaf(x,y,16,palette.decor,i*.8);c.beginPath();c.arc(x+13,y-10,3,0,7);c.fillStyle='#f2cf83';c.fill()}}
  // Paper texture, soft vignette and restrained seasonal decoration.
  fill(0,0,1080,cv.height,palette.paper);
  for(let i=0;i<200;i++){const x=(i*271+89)%1080,y=(i*617+37)%cv.height;c.fillStyle=i%2?'rgba(119,93,67,.035)':'rgba(255,255,255,.45)';c.fillRect(x,y,3,3)}
  rounded(26,26,1028,cv.height-52,35,'#ffffff');rounded(39,39,1002,cv.height-78,30,palette.paper);
  // The same real winter penguin artwork used by the in-app album is painted into the PNG.
  if(winterArt){c.save();c.beginPath();c.roundRect(40,40,1000,320,[28,28,0,0]);c.clip();c.drawImage(winterArt,40,40,1000,320);c.restore()}
  if(season==='winter'){try{const art=new Image();art.src='./assets/v179-penguin.webp';await art.decode();c.drawImage(art,740,38,300,280)}catch(e){console.warn('V179 illustration',e)}}
  for(let i=0;i<19;i++){const x=80+(i*193)%925;const y=i%2?cv.height-105-(i%4)*14:95+(i%4)*20;seasonal(x,y,i)}
  text('날담  ·  MONTHLY MEMORIES',370,115,22,true,ink,'center');
  line(230,160,560,160,palette.decor,2);
  text(report.title,370,192,48,true,ink,'center',true);
  text(({spring:'꽃피는 계절, 마음에 남은 우리의 날들',summer:'햇살처럼 반짝인 우리의 날들',autumn:'차곡차곡 물든 우리의 날들',winter:'포근하게 쌓인 우리의 날들'})[season],370,243,23,false,accent,'center');
  let y=290;
  summaryLines.forEach((t,i)=>text(t,370,y+i*34,25,false,ink,'center'));
  y=445;
  // A large hero Polaroid and up to three smaller keepsakes. The original image pixels are used.
  function polaroid(item,x,yy,w,h,angle=0){
   c.save();c.translate(x+w/2,yy+h/2);c.rotate(angle);const left=-w/2,top=-h/2;
   c.shadowColor='rgba(66,48,30,.20)';c.shadowBlur=21;c.shadowOffsetY=12;rounded(left,top,w,h,9,'#fffdf9');c.shadowColor='transparent';
   const pad=17,photoH=h-78;
   c.save();c.beginPath();c.rect(left+pad,top+pad,w-2*pad,photoH);c.clip();const img=item.img,ww=w-2*pad,hh=photoH,scale=Math.max(ww/img.naturalWidth,hh/img.naturalHeight),sw=ww/scale,sh=hh/scale;c.drawImage(img,(img.naturalWidth-sw)/2,(img.naturalHeight-sh)/2,sw,sh,left+pad,top+pad,ww,hh);c.restore();
   rounded(-89,top+h-58,178,44,20,'#fff0d6');text('♡ '+item.rec.date.slice(5).replace('-','월 ')+'일',0,top+h-29,22,true,'#604631','center');
   c.save();c.globalAlpha=.7;rounded(-42,top-12,84,30,3,'#e9d5ae');c.restore();c.restore();
  }
  if(loaded.length===1){polaroid(loaded[0],170,y+8,740,515,-.012)}
  else if(loaded.length){
   // Four equal keepsake photos like the approved scrapbook reference.
   const w=415,h=loaded.length<=2?420:295;
   loaded.slice(0,4).forEach((item,i)=>{const x=i%2?552:112,yy=y+Math.floor(i/2)*(h+22)+10;polaroid(item,x,yy,w,h,i%2?.025:-.025)});
  }
  else{rounded(100,y+20,880,145,25,palette.soft);text('📷 이 달에 남긴 사진이 아직 없어요.',540,y+102,29,false,ink,'center')}
  y+=photoHeight+20;
  // V179: approved design proportions, coordinated with the live scrapbook cards.
  const stats=[[report.days+'일','기록한 날'],[report.photoCount+'장','남긴 사진'],[report.moodCount+'개','감정 기록']];
  stats.forEach(([num,label],i)=>{const x=80+i*313;c.shadowColor='rgba(134,98,49,.15)';c.shadowBlur=15;c.shadowOffsetY=6;rounded(x,y,295,150,28,'#fff7e7');c.shadowColor='transparent';c.strokeStyle='#e8bd69';c.lineWidth=3;c.beginPath();c.roundRect(x+5,y+5,285,140,24);c.stroke();text(['▦','▧','♡'][i],x+147,y+39,33,true,'#d79521','center');text(num,x+147,y+94,46,true,'#4a261d','center',true);text(label,x+147,y+130,24,true,'#50352c','center')});
  y+=181;
  c.shadowColor='rgba(122,78,41,.13)';c.shadowBlur=14;c.shadowOffsetY=6;rounded(80,y,450,186,34,'#fffaf0');rounded(550,y,450,186,34,'#fffaf0');c.shadowColor='transparent';
  c.strokeStyle='#edd9bb';c.lineWidth=2;for(const xx of [80,550]){c.beginPath();c.roundRect(xx+4,y+4,442,178,30);c.stroke()}
  text('♡  이번 달의 마음',105,y+47,31,true,'#4b3026');text('▤  이번 달의 일상',575,y+47,31,true,'#4b3026');
  rounded(109,y+71,78,78,39,'#ffdc70');text('☺',148,y+128,60,true,'#95671e','center');
  const mood=report.topMood?String(report.topMood[0]):'기록 없음';
  text(mood,211,y+112,Math.min(30,Math.max(22,380/(mood.length||1)*2)),true,'#654021');text(report.topMood?`(${report.topMood[1]}회 기록)`:'',211,y+145,22,false,'#745743');
  text(`일기 ${report.diaryCount}편 · 식사 ${report.mealCount}회`,575,y+95,24,true,'#4d3329');text(`활동 ${report.activityCount}회`,575,y+132,24,false,'#5c4636');
  y+=218;
  c.shadowColor='rgba(97,65,40,.19)';c.shadowBlur=20;c.shadowOffsetY=10;rounded(126,y,828,noteHeight,8,'#fff9ee');c.shadowColor='transparent';for(let j=1;j<Math.floor(noteHeight/44);j++)line(160,y+90+j*44,916,y+90+j*44,'#ead9cc',1);
  c.save();c.translate(150,y-12);c.rotate(-.13);rounded(0,0,138,30,3,'#e9d3a8');c.restore();
  text('♡   한 달의 한마디',540,y+61,36,true,'#56362b','center');
  let ny=y+118;noteLines.forEach(t=>{text(t,180,ny,30,false,ink);ny+=46});
  y+=noteHeight+70;
  line(390,y,690,y,palette.decor,2);y+=42;
  text('날담  ·  우리의 평범하고 소중한 날들',540,y,25,false,accent,'center');
  const blob=await new Promise(resolve=>cv.toBlob(resolve,'image/png'));if(!blob)throw Error('이미지 생성에 실패했어요.');
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`날담_추억앨범_${report.monthKey}.png`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);window.naldamSaveToast?.('✓ 추억 앨범 이미지 저장을 시작했어요!');
 }catch(e){alert(e.message||'이미지 저장에 실패했어요. 다시 시도해 주세요.')}finally{for(const item of loaded)URL.revokeObjectURL(item.u);button.disabled=false;button.textContent='⬇ 이미지 저장'}
}


// V184 — one canvas is the live month album AND the exported PNG.
// The approved painting is used as the actual background, not approximated CSS cards.
const V184_TEMPLATE='./assets/v184-approved-clean.png';
const V184_QUADS=[
 [[117,322],[480,290],[500,535],[136,549]],
 [[548,305],[921,330],[903,561],[527,533]],
 [[108,602],[481,577],[492,815],[126,832]],
 [[543,584],[920,605],[900,836],[523,814]]
];
const v184LoadImage=url=>new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(Error('이미지 배경을 불러오지 못했어요.'));im.src=url;});
function v184Rounded(ctx,x,y,w,h,r,fill){ctx.fillStyle=fill;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()}
function v184Type(ctx,str,x,y,size=29,weight=600,color='#3b251e',align='center',family='"Malgun Gothic","Apple SD Gothic Neo",sans-serif',max=Infinity){
 ctx.save();ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='alphabetic';ctx.font=`${weight} ${size}px ${family}`;
 if(max!==Infinity&&ctx.measureText(String(str)).width>max)ctx.font=`${weight} ${Math.max(16,size*max/ctx.measureText(String(str)).width)}px ${family}`;
 ctx.fillText(String(str),x,y);ctx.restore();
}
function v184Wrap(ctx,text,maxWidth,font){ctx.font=font;const lines=[];for(const para of String(text||'').replace(/\r/g,'').split('\n')){let row='';for(const ch of Array.from(para)){if(row&&ctx.measureText(row+ch).width>maxWidth){lines.push(row);row=ch;}else row+=ch}lines.push(row);}return lines}
function v184DrawPhoto(ctx,img,quad){
 const [a,b,c,d]=quad,ww=Math.hypot(b[0]-a[0],b[1]-a[1]),hh=Math.hypot(d[0]-a[0],d[1]-a[1]);
 ctx.save();ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.lineTo(...c);ctx.lineTo(...d);ctx.closePath();ctx.clip();
 ctx.transform((b[0]-a[0])/ww,(b[1]-a[1])/ww,(d[0]-a[0])/hh,(d[1]-a[1])/hh,a[0],a[1]);
 if(img){const iw=img.naturalWidth,ih=img.naturalHeight,aspect=ww/hh;let sw=iw,sh=ih,sx=0,sy=0;if(iw/ih>aspect){sw=ih*aspect;sx=(iw-sw)/2}else{sh=iw/aspect;sy=(ih-sh)/2}ctx.drawImage(img,sx,sy,sw,sh,0,0,ww,hh)}
 else {v184Rounded(ctx,0,0,ww,hh,0,'#f4e9d8');v184Type(ctx,'♡  사진을 기다리고 있어요',ww/2,hh/2,21,500,'#a48c7b')}
 ctx.restore();
}
function v184DrawPill(ctx,rec,i){
 const specs=[[227,548,-.055],[806,548,.055],[244,815,-.04],[796,818,.045]];
 const [x,y,rot]=specs[i];ctx.save();ctx.translate(x,y);ctx.rotate(rot);
 ctx.shadowColor='rgba(96,62,27,.20)';ctx.shadowBlur=6;ctx.shadowOffsetY=3;
 v184Rounded(ctx,-82,-27,164,49,24,'#fff4d9');ctx.shadowColor='transparent';ctx.strokeStyle='#e6d3b7';ctx.lineWidth=1;ctx.stroke();
 const date=rec?.date ? rec.date.slice(5).replace('-','월 ')+'일' : '추억 사진';
 v184Type(ctx,['♡','♧','▤','♧'][i],-55,9,25,600,'#c18a35');v184Type(ctx,date,18,9,22,500,'#3d291e','center','"Malgun Gothic",sans-serif',112);ctx.restore();
}
async function drawMonthlyPoster(report,canvas){
 if(!canvas?.isConnected)return;
 canvas.dataset.ready='0';canvas.width=1024;canvas.height=1536;
 const c=canvas.getContext('2d',{alpha:false});
 if(!c)return;
 let art;try{art=await v184LoadImage(V184_TEMPLATE)}catch(e){console.error(e);return}
 if(!canvas.isConnected)return;
 try{if(document.fonts?.ready)await document.fonts.ready}catch{}
 c.drawImage(art,0,0,1024,1536);
 // These positions follow the user-approved reference painting (1024 × 1536).
 v184Type(c,report.title,490,145,52,700,'#48281d','center','"UnPen","Nanum Myeongjo","Batang",serif',590);
 v184Type(c,report.summary,508,229,23,500,'#29251f','center','"Malgun Gothic",sans-serif',610);
 if(report.moodLine)v184Type(c,report.moodLine,508,263,23,500,'#29251f','center','"Malgun Gothic",sans-serif',610);
 const imgs=[];
 for(let i=0;i<4;i++){
  const rec=report.chosenPhotos[i];let img=null;
  if(rec){let u=null;try{const blob=await photo(rec.photoLocalId);if(blob){u=URL.createObjectURL(blob);img=await v184LoadImage(u)}}catch(err){console.warn('사진을 불러오지 못했어요.',err)}finally{if(u)URL.revokeObjectURL(u)}}
  if(!canvas.isConnected)return;
  v184DrawPhoto(c,img,V184_QUADS[i]);v184DrawPill(c,rec,i);
 }
 const ink='#43251b';
 v184Type(c,`${report.days}일`,229,960,39,700,ink);v184Type(c,`${report.photoCount}장`,511,960,39,700,ink);v184Type(c,`${report.moodCount}개`,798,960,39,700,ink);
 const mood=report.topMood?String(report.topMood[0]):'기록 없음';
 v184Type(c,mood,326,1134,30,700,ink,'center','"Malgun Gothic",sans-serif',210);
 v184Type(c,report.topMood?`(${report.topMood[1]}회 기록)`:'',296,1173,21,500,ink);
 v184Type(c,`일기 ${report.diaryCount}편 · 식사 ${report.mealCount}회 · 활동 ${report.activityCount}회`,721,1127,22,500,ink,'center','"Malgun Gothic",sans-serif',364);
 v184Type(c,`지난달 기록한 날 ${report.prevDays}일  →  이번 달 ${report.days}일`,720,1172,19,400,'#655147','center','"Malgun Gothic",sans-serif',350);
 const note=String(report.note||'').trim();
 c.save();const noteSize=25;const font=`500 ${noteSize}px "UnPen", "Malgun Gothic", sans-serif`;const lines=v184Wrap(c,note||'이 달의 소중한 이야기를 남겨 보세요.',455,font);
 const maxLines=4,shown=lines.slice(0,maxLines);if(lines.length>maxLines)shown[maxLines-1]=shown[maxLines-1].slice(0,-2)+'…';
 shown.forEach((line,i)=>v184Type(c,line,287,1341+i*39,noteSize,500,note?'#422c22':'#9d8a7f','left','"UnPen", "Malgun Gothic", sans-serif',475));c.restore();
 canvas.dataset.ready='1';
}
async function exportMonthlyImage(report,button){
 const cv=document.getElementById('v184Canvas');
 if(!cv||cv.dataset.ready!=='1'){alert('앨범 사진을 불러오는 중이에요. 사진이 표시된 후 다시 저장해 주세요.');return}
 button.disabled=true;const previous=button.textContent;button.textContent='이미지 저장 중…';
 try{const blob=await new Promise(resolve=>cv.toBlob(resolve,'image/png'));if(!blob)throw Error('이미지를 만들지 못했어요.');const u=URL.createObjectURL(blob);const a=document.createElement('a');a.href=u;a.download=`날담_한달의이야기_${report.monthKey}.png`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),12000);window.naldamSaveToast?.('✓ 화면과 동일한 앨범이 저장되었어요!')}
 catch(e){alert(e.message||'이미지 저장에 실패했어요.')}
 finally{button.disabled=false;button.textContent=previous}
}

function showMemoryDay(dt){
 viewDate=new Date(dt.getFullYear(),dt.getMonth(),dt.getDate(),12);
 const dialog=$('memoryDayDialog');
 dialog.showModal();
 render();
 dialog.scrollTop=0;
}
function render(){const d=viewDate,ds=fmt(d),rs=records(ds);$('storyDate').textContent=`${d.getFullYear()}년 ${d.getMonth()+1}월 ${d.getDate()}일 · ${'일월화수목금토'[d.getDay()]}요일`;renderDiaryDateBar();$('storyDiaryDate').textContent=`${d.getMonth()+1}월 ${d.getDate()}일의 한 페이지`;$('storyManageEntries').innerHTML=manageEntries(ds);$('storyDiaryText').value=rs.filter(r=>r.category==='daily').map(r=>r.memo).join('\n\n');$('storyMoodEntries').innerHTML=moodList(ds);$('storyMoodSaved').textContent='';$('storyDiaryStatus').textContent='';$('storyCalendarTitle').textContent=`${monthDate.getFullYear()}년 ${monthDate.getMonth()+1}월`;
const grid=$('storyCalendarGrid');grid.replaceChildren();const first=new Date(monthDate.getFullYear(),monthDate.getMonth(),1).getDay(),last=new Date(monthDate.getFullYear(),monthDate.getMonth()+1,0).getDate(),all=state().records||[];
grid.style.setProperty('--weeks',Math.ceil((first+last)/7));
const now=fmt(new Date());
for(let i=0;i<first;i++){const sp=document.createElement('span');grid.append(sp)}for(let i=1;i<=last;i++){const dt=new Date(monthDate.getFullYear(),monthDate.getMonth(),i),k=fmt(dt),day=all.filter(r=>r.date===k),b=document.createElement('button');b.type='button';b.className=(day.length?'marked ':'')+(k===ds?'selected':'');b.innerHTML=`<b>${i}</b>${day.some(r=>r.photoLocalId)?`<img class="st-day-photo" data-photo="${esc(day.find(r=>r.photoLocalId).photoLocalId)}" alt="${i}일 사진" hidden>`:`<small>${day.some(r=>r.category==='daily')?'📖':day.length?'🌙':' '}</small>`}`;b.setAttribute('aria-label',`${i}일 ${day.length}개 기록`);b.dataset.date=k;
 b.setAttribute('aria-haspopup','dialog');
 if(k===now)b.setAttribute('aria-current','date');
 if(day.some(r=>r.photoLocalId))b.classList.add('has-picture');
 b.onclick=()=>showMemoryDay(dt);grid.append(b)
}
if($('memoryDayDialog').open){
 $('storySelectedDate').textContent=`${d.getMonth()+1}월 ${d.getDate()}일의 추억`;
 $('storyCalendarJournal').innerHTML=rs.length?journal(ds):memoryAlbum(ds);
 const yearAgo=`${d.getFullYear()-1}-${ds.slice(5)}`;
 $('storyOnThisDay').innerHTML=records(yearAgo).length?`<h3>💌 1년 전 이날</h3>${journal(yearAgo)}`:'';
}
const monthKey=`${monthDate.getFullYear()}-${String(monthDate.getMonth()+1).padStart(2,'0')}`;
const monthRs=all.filter(r=>typeof r.date==='string'&&r.date.startsWith(monthKey));
const prevMonth=new Date(monthDate.getFullYear(),monthDate.getMonth()-1,1);
const prevKey=`${prevMonth.getFullYear()}-${String(prevMonth.getMonth()+1).padStart(2,'0')}`;
const prevDays=new Set(all.filter(r=>typeof r.date==='string'&&r.date.startsWith(prevKey)).map(r=>r.date)).size;
const days=new Set(monthRs.map(r=>r.date));
const photos=monthRs.filter(r=>r.photoLocalId).sort((a,b)=>String(a.date).localeCompare(String(b.date)));
const selectionKey='naldam-monthly-photos-v171-'+(localStorage.getItem('naldam_daily_owner_v20')||'local')+'-'+monthKey;
const candidates=[...new Map(photos.map(r=>[String(r.photoLocalId),r])).values()];
const chosenPhotos=monthlySelectedPhotos(candidates,selectionKey);
const moods=monthRs.filter(r=>r.category==='mood'&&r.memo);
const moodCounts={};moods.forEach(r=>{const name=String(r.memo).trim();moodCounts[name]=(moodCounts[name]||0)+1});
const topMood=Object.entries(moodCounts).sort((a,b)=>b[1]-a[1])[0];
const diaries=monthRs.filter(r=>r.category==='daily'&&r.memo?.trim());
const mealCount=monthRs.filter(r=>['breakfast','lunch','dinner','snack'].includes(r.category)).length;
const activityCount=monthRs.filter(r=>r.category==='exercise').length;
const noteKey='naldam-monthly-note-v168-'+monthKey;
let note='';try{note=localStorage.getItem(noteKey)||''}catch(e){}
const summary=days.size?`${monthDate.getMonth()+1}월에는 ${days.size}일의 기록과 ${photos.length}장의 사진이 남았어요.`:'아직 이 달에 남긴 기록이 없어요. 기록이 생기면 이곳에 모아 보여드릴게요.';
const moodLine=topMood?monthlyMoodSentence(topMood[0]):'';
$('memoryMonthLine').textContent=days.size
 ?`기록 ${days.size}일  ·  사진 ${photos.length}장  ·  마음 ${moods.length}개`
 :`${monthDate.getMonth()+1}월의 추억을 한 장에 모아 보세요`;
if($('memoryMonthDialog').open){
$('memoryMonthDialog').scrollTop=0;
const v184IsWinter=[12,1,2].includes(monthDate.getMonth()+1);
$('storyMonthSummary').innerHTML=v184IsWinter?`<div class="v184-monthly" data-season="${[12,1,2].includes(monthDate.getMonth()+1)?'winter':[3,4,5].includes(monthDate.getMonth()+1)?'spring':[6,7,8].includes(monthDate.getMonth()+1)?'summer':'autumn'}"><div class="v184-top-tools"><button type="button" id="v168Prev" aria-label="이전 달">‹</button><label for="v169MonthPicker">🗓️ <input id="v169MonthPicker" type="month" value="${monthKey}" aria-label="조회할 연도와 월 선택"></label><button type="button" id="v168Next" aria-label="다음 달">›</button></div><div class="v184-art"><canvas id="v184Canvas" width="1024" height="1536" role="img" aria-label="${esc(monthDate.getFullYear()+'년 '+(monthDate.getMonth()+1)+'월의 이야기')} 겨울 추억 앨범"></canvas></div><div class="v184-buttons"><button type="button" id="v171Choose" aria-expanded="false" aria-controls="v171Picker" ${candidates.length?'':'disabled'}>🖼 대표 사진 변경</button><button type="button" id="v171Export">⬇ 이미지 저장</button><button type="button" id="v180EditNote" aria-expanded="false">✎ 한마디 ${note?'수정':'작성'}</button></div><div id="v171Picker" class="v171-picker" hidden></div><div class="v184-note-editor" id="v180NoteEditor" hidden><label for="v168Note">💌 이달의 한마디</label><textarea id="v168Note" maxlength="500" placeholder="이 달을 떠올리며 남기고 싶은 한마디를 적어 보세요.">${esc(note)}</textarea><button type="button" id="v168Save">💛 한마디 저장</button><p id="v168Status" role="status" aria-live="polite"></p></div></div>`:`<div class="v168-report v173-seasonal v183-album" data-season="${[12,1,2].includes(monthDate.getMonth()+1)?'winter':[3,4,5].includes(monthDate.getMonth()+1)?'spring':[6,7,8].includes(monthDate.getMonth()+1)?'summer':'autumn'}"><div class="v173-illustration" aria-hidden="true"></div><div class="v168-head"><button type="button" id="v168Prev" aria-label="이전 달">‹</button><div><small>🌷 MONTHLY MEMORIES</small><h3>${monthDate.getFullYear()}년 ${monthDate.getMonth()+1}월의 이야기</h3></div><button type="button" id="v168Next" aria-label="다음 달">›</button></div><div class="v169-month-select"><label for="v169MonthPicker">📅 원하는 달 바로 선택</label><input type="month" id="v169MonthPicker" value="${monthKey}" aria-label="조회할 연도와 월 선택"></div><p class="v168-intro">${esc(summary)}${moodLine?`<br><span class="v171-mood-line">${esc(moodLine)}</span>`: ''}</p><div class="v168-photos">${chosenPhotos.length?chosenPhotos.map(r=>`<figure><img data-photo="${esc(r.photoLocalId)}" alt="${esc(r.date)}의 추억 사진" hidden><figcaption>♡ ${esc(r.date.slice(5).replace('-','월 '))}일</figcaption></figure>`).join(''):'<div class="v168-empty">📷 이 달에 저장한 사진이 없어요.<br><small>다른 달의 사진은 대신 표시하지 않아요.</small></div>'}</div><div class="v171-actions"><button type="button" id="v171Choose" aria-expanded="false" aria-controls="v171Picker" ${candidates.length?'':'disabled'}>🖼️ 대표 사진 변경</button><button type="button" id="v171Export">⬇ 이미지 저장</button></div><div id="v171Picker" class="v171-picker" hidden></div><div class="v168-stats v179-stats"><div><span class="v177-stat-icon">▦</span><strong>${days.size}일</strong><small>기록한 날</small></div><div><span class="v177-stat-icon">▧</span><strong>${photos.length}장</strong><small>남긴 사진</small></div><div><span class="v177-stat-icon">♡</span><strong>${moods.length}개</strong><small>감정 기록</small></div></div><div class="v178-paired"><section class="v178-mood"><h4>💛 이번 달의 마음</h4><p>${topMood?`<span class="v177-mood-face">☺</span> <b>${esc(topMood[0])}</b> <small>(${topMood[1]}회 기록)</small>`:'이 달에 기록된 감정이 아직 없어요.'}</p></section><section class="v178-life"><h4>📋 이번 달의 일상</h4><p>일기 ${diaries.length}편 · 식사 ${mealCount}회 · 활동 ${activityCount}회</p>${diaries.length?`<blockquote>${esc(diaries[diaries.length-1].memo.slice(0,130))}</blockquote>`:''}<small>지난달 기록한 날 ${prevDays}일 · 이번 달 ${days.size}일</small></section></div><section class="v178-letter"><h4>♡ 한 달의 한마디</h4><div class="v180-note-preview" id="v180NotePreview"></div><button type="button" id="v180EditNote" class="v180-edit-note">✎ 한마디 ${note?'수정':'작성'}</button><div class="v180-note-editor" id="v180NoteEditor" hidden><textarea id="v168Note" maxlength="500" placeholder="이 달을 떠올리며 남기고 싶은 한마디를 적어 보세요.">${esc(note)}</textarea><button type="button" id="v168Save" class="st-primary">💛 한마디 저장</button><p id="v168Status" role="status" aria-live="polite"></p></div></section></div>`;
$('v168Prev').onclick=()=>{monthDate=new Date(monthDate.getFullYear(),monthDate.getMonth()-1,1);render()};
$('v168Next').onclick=()=>{monthDate=new Date(monthDate.getFullYear(),monthDate.getMonth()+1,1);render()};
$('v169MonthPicker').onchange=e=>{if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(e.target.value))return;const [y,m]=e.target.value.split('-').map(Number);monthDate=new Date(y,m-1,1);render()};
$('v171Choose').onclick=()=>{
 openMonthlyPicker(candidates,chosenPhotos,selectionKey);
 if(!$('v171Picker').hidden)$('v171Picker').scrollIntoView({block:'start'});
};
const posterReport={monthKey,title:`${monthDate.getFullYear()}년 ${monthDate.getMonth()+1}월의 이야기`,summary,moodLine,chosenPhotos,days:days.size,photoCount:photos.length,moodCount:moods.length,topMood,diaryCount:diaries.length,mealCount,activityCount,prevDays,note};
if(v184IsWinter)void drawMonthlyPoster(posterReport,$('v184Canvas'));
$('v171Export').onclick=()=>v184IsWinter?exportMonthlyImage(posterReport,$('v171Export')):exportMonthlyImageLegacy({...posterReport,diary:diaries.length?diaries[diaries.length-1].memo.slice(0,130):''},$('v171Export'));
const noteEditor=$('v180NoteEditor'),noteEdit=$('v180EditNote');
const notePreview=$('v180NotePreview');
const updateOldNote=()=>{if(notePreview){const v=$('v168Note').value.trim();notePreview.textContent=v||'이 달의 소중한 이야기를 남겨보세요.';notePreview.classList.toggle('is-empty',!v)}};updateOldNote();
noteEdit.onclick=()=>{noteEditor.hidden=!noteEditor.hidden;noteEdit.setAttribute('aria-expanded',String(!noteEditor.hidden));if(!noteEditor.hidden){$('v168Note').focus();noteEditor.scrollIntoView({block:'nearest'})}};
$('v168Save').onclick=()=>{try{const v=$('v168Note').value.trim();localStorage.setItem(noteKey,v);posterReport.note=v;if(v184IsWinter)void drawMonthlyPoster(posterReport,$('v184Canvas'));else updateOldNote();noteEditor.hidden=true;noteEdit.textContent=v?'✎ 한마디 수정':'✎ 한마디 작성';noteEdit.setAttribute('aria-expanded','false');$('v168Status').textContent='✓ 이 달의 한마디가 저장되었습니다.';window.naldamSaveToast?.('✓ 한 달의 한마디가 저장되었습니다!')}catch(e){$('v168Status').textContent='저장에 실패했어요. 저장 공간을 확인해 주세요.'}};
}
renderHistoryCalendar();if(memoryViewMode!=='album'||calendarMode!=='memory')photoFill();}

function renderMemoryAlbum(){
 const title=$('storyAlbumTitle'),grid=$('storyAlbumGrid'),summary=$('storyAlbumSummary');if(!title||!grid||!summary)return;
 const y=monthDate.getFullYear(),m=monthDate.getMonth(),prefix=`${y}-${String(m+1).padStart(2,'0')}`;
 const rs=(state().records||[]).filter(r=>r.date?.startsWith(prefix));
 const pics=rs.filter(r=>r.photoLocalId).sort((a,b)=>String(a.date).localeCompare(String(b.date))||(a.createdAt||0)-(b.createdAt||0));
 const days=new Set(rs.map(r=>r.date));const moods=rs.filter(r=>r.category==='mood');
 const freq=new Map();moods.forEach(r=>{const name=(r.moodName||r.memo||'').trim();if(name)freq.set(name,(freq.get(name)||0)+1)});
 const top=[...freq].sort((a,b)=>b[1]-a[1])[0]?.[0];
 title.textContent=`${y}년 ${m+1}월의 사진 앨범`;
 summary.innerHTML=`<span>📅 기록한 날 <b>${days.size}일</b></span><span>📷 사진 <b>${pics.length}장</b></span><span>💛 대표 감정 <b>${top?esc(top):'기록 없음'}</b></span>`;
 grid.innerHTML=pics.length?pics.map((r,i)=>`<button type="button" class="st-album-photo" data-album-index="${i}" aria-label="${esc(r.date)} 사진 확대"><span class="st-album-img-wrap"><img data-photo="${esc(r.photoLocalId)}" alt="${esc(r.date)} 추억 사진" hidden></span><strong>${esc(r.date.slice(5).replace('-','월 '))}일</strong><small>${esc((r.memo||({breakfast:'아침',lunch:'점심',dinner:'저녁',snack:'간식',exercise:'활동'}[r.category])||'소중한 순간').slice(0,36))}</small></button>`).join(''):'<div class="st-album-empty">📸 아직 이 달에 등록한 사진이 없어요.<br><small>일기장에 사진을 남기면 이곳에 자동으로 모여요.</small></div>';
 grid.onclick=e=>{const btn=e.target.closest('[data-album-index]');if(btn)openAlbumPhoto(pics[Number(btn.dataset.albumIndex)])};
}
async function openAlbumPhoto(record){if(!record)return;const dlg=$('storyAlbumDialog'),img=$('storyAlbumLargePhoto');if(albumPhotoUrl){URL.revokeObjectURL(albumPhotoUrl);albumPhotoUrl=null}img.removeAttribute('src');img.alt='사진 불러오는 중';$('storyAlbumCaption').textContent=`${record.date} · ${record.memo||'소중한 순간'}`;const blob=await photo(record.photoLocalId);if(!blob){$('storyAlbumCaption').textContent='사진을 불러오지 못했어요. 이 기기의 사진 백업·복원 상태를 확인해 주세요.';return}albumPhotoUrl=URL.createObjectURL(blob);img.src=albumPhotoUrl;img.alt=`${record.date} 추억 사진`;const go=$('storyAlbumGoDate');go.onclick=()=>{dlg.close();viewDate=new Date(record.date+'T12:00:00');monthDate=new Date(viewDate.getFullYear(),viewDate.getMonth(),1);memoryViewMode='calendar';showMemoryDay(viewDate)};dlg.showModal()}
function setMemoryView(mode){
 memoryViewMode=mode;
 const album=mode==='album';
 $('storyMemoryCalendarContent').hidden=album;
 $('storyMemoryAlbumContent').hidden=!album;
 if(album){renderMemoryAlbum();photoFill()}
 else $('storyAlbumGrid').replaceChildren();
}
function historyLunar(date){
 const iso=`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
 const item=historyLunarMap?.[iso];
 return Array.isArray(item)?item:null;
}
let historyLunarMap=null;
function historyEvents(date){
 if(!historyData)return {korea:[],world:[],lunar:null};
 const solarKey=`${date.getMonth()+1}-${date.getDate()}`;
 const lunarDay=historyLunar(date);
 const lunarKey=lunarDay?`${lunarDay[0]}-${lunarDay[1]}`:null;
 // Leap-month events must not be repeated on the corresponding ordinary month.
 const lunarEvents=lunarKey?(historyData.korea_lunar?.[lunarKey]||[]).filter(e=>Boolean(e.lunar_leap)===Boolean(lunarDay[2])):[];
 return {korea:[...(historyData.korea?.[solarKey]||[]),...lunarEvents],world:historyData.world?.[solarKey]||[],lunar:lunarDay};
}
function historyDateLabel(ev){return ev.date_type==='음력'?`음력 ${ev.lunar_month}월 ${ev.lunar_day}일`:ev.date_type==='기념일'?'양력 기념일 (사건 발생일과 다를 수 있음)':'양력 기준'}
function historySourceHtml(ev){return ev.source_url&&/^https:\/\//.test(ev.source_url)?`<small>출처: <a href="${esc(ev.source_url)}" target="_blank" rel="noopener noreferrer">${esc(ev.source_name||'공식 기록')}</a></small>`:''}

function renderHistoryCalendar(){
 const mem=$('storyMemoryCalendar'),hist=$('storyHistoryCalendar');if(!mem||!hist)return;
 const isHistory=calendarMode==='history';mem.hidden=isHistory;hist.hidden=!isHistory;if(!isHistory)setMemoryView(memoryViewMode);
 if(active==='calendar')$('seasonPageSubtitle').textContent=isHistory?'역사 속 오늘을 만나보세요.':memoryViewMode==='album'?'사진으로 돌아보는 나의 하루':'날짜를 눌러 그날의 추억을 만나보세요.';
 const current=isHistory?'storyHistoryTab':memoryViewMode==='album'?'storyMemoryAlbumView':'storyMemoryTab';
 for(const id of ['storyMemoryTab','storyMemoryAlbumView','storyHistoryTab']){
  $(id).classList.toggle('active',id===current);
  $(id).setAttribute('aria-pressed',String(id===current));
 }
 if(!isHistory)return;
 $('historyMonthTitle').textContent=`${monthDate.getFullYear()}년 ${monthDate.getMonth()+1}월`;
 const grid=$('historyGrid');grid.replaceChildren();const first=new Date(monthDate.getFullYear(),monthDate.getMonth(),1).getDay(),last=new Date(monthDate.getFullYear(),monthDate.getMonth()+1,0).getDate();
 for(let i=0;i<first;i++)grid.append(document.createElement('span'));
 for(let i=1;i<=last;i++){
  const dt=new Date(monthDate.getFullYear(),monthDate.getMonth(),i),events=historyEvents(dt),b=document.createElement('button');b.type='button';
  b.className=fmt(dt)===fmt(viewDate)?'selected':'';
  b.innerHTML=`<b>${i}</b><small>${events.korea.length?'🏛️':''}${events.world.length?'🌍':''}</small>`;
  b.setAttribute('aria-label',`${i}일 한국사 ${events.korea.length}건, 세계사 ${events.world.length}건`);
  b.onclick=()=>{viewDate=dt;render()};grid.append(b);
 }
 const d=viewDate,events=historyEvents(d);$('historySelectedTitle').textContent=`📜 ${d.getMonth()+1}월 ${d.getDate()}일의 역사${events.lunar?' · 음력 '+events.lunar[0]+'월 '+events.lunar[1]+'일'+(events.lunar[2]?'(윤달)':''):''}`;
 if(!historyData){$('historySelectedEvents').innerHTML='<p class="st-muted">역사 자료를 불러오는 중이에요.</p>';return}
 const eventCard=(ev,kind,idx)=>`<article class="st-history-event st-v165-event"><div class="st-v165-event-head"><strong>${ev.record_kind==='commemoration'?'기념일':esc(String(ev.year||'연도 미상'))+'년'} · ${esc(ev.title||'제목 없음')}</strong><button type="button" class="st-v165-detail-open" data-history-kind="${kind}" data-history-idx="${idx}">자세히 알아보기 ›</button></div><p class="st-v165-summary">${esc(ev.description||'이 사건의 설명을 준비하고 있어요.')}</p></article>`;
 $('historySelectedEvents').innerHTML=[['🇰🇷 한국사',events.korea],['🌍 세계사',events.world]].map(([title,items])=>`<section class="st-history-section"><h3>${title}</h3>${items.length?items.map((ev,i)=>eventCard(ev,title.startsWith('🇰🇷')?'korea':'world',i)).join(''):'<p class="st-muted">이 날짜에 등록된 역사 이야기가 없어요.</p>'}</section>`).join('')+'<p class="st-history-source">자료: 날담에 포함된 역사 데이터(data.json). 사건별 추가 출처 검증은 추후 진행할 예정이에요.</p>';
 $('historySelectedEvents').querySelectorAll('[data-history-kind]').forEach(btn=>btn.addEventListener('click',()=>openHistoryStoryModal(btn.dataset.historyKind,Number(btn.dataset.historyIdx))));
}
function openHistoryStoryModal(kind,idx){
 const ev=(historyEvents(viewDate)[kind]||[])[idx];if(!ev)return;
 const backdrop=document.createElement('div');backdrop.className='st-v165-backdrop';backdrop.setAttribute('role','presentation');
 const modal=document.createElement('section');modal.className='st-v165-modal';modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-label','역사 자세히 보기');
 const head=document.createElement('div');head.className='st-v165-modal-head';const h=document.createElement('h2');h.textContent=kind==='korea'?'🇰🇷 한국의 역사':'🌍 세계의 역사';
 const close=document.createElement('button');close.type='button';close.className='st-v165-close';close.textContent='✕ 닫기';head.append(h,close);modal.append(head);
 const article=document.createElement('article');article.className='st-v162-article';const title=document.createElement('h2');title.textContent=(ev.year?ev.year+'년 · ':'')+(ev.title||'역사 이야기');article.append(title);
 storyMeta(article,[ev.country,ev.category,historyDateLabel(ev)].filter(Boolean).join(' · '));
 storySection(article,'무슨 일이 있었나요?',ev.detail||ev.description||'상세 설명을 준비하고 있습니다.');
 if(ev.background)storySection(article,'왜 이런 일이 일어났나요?',ev.background);
 if(ev.aftermath)storySection(article,'그 후 어떻게 되었나요?',ev.aftermath);
 if(ev.why&&!/공식 기관의 날짜|날짜별 역사 자료|사료 또는 국가별 외교사/.test(ev.why))storySection(article,'역사적으로 왜 중요한가요?',ev.why);
 if(kind==='world'&&ev.year===1968&&/아폴로 8호/.test(ev.title||'')){
 storySection(article,'왜 이런 일이 일어났나요?','미국은 사람을 달에 착륙시키기 전에 달까지의 비행과 귀환이 가능한지 확인해야 했습니다. 아폴로 8호는 미국과 소련의 우주개발 경쟁 속에서 달 궤도 비행을 목표로 했습니다.');
 storySection(article,'그 후 어떻게 되었나요?','1968년 12월 24일 달 궤도에 진입해 달을 열 바퀴 돌았습니다. 승무원들은 달에서 바라본 지구의 모습을 촬영했고 12월 27일 지구로 무사히 귀환했습니다.');
 storySection(article,'역사적으로 왜 중요한가요?','사람이 탑승한 우주선이 처음으로 다른 천체의 궤도를 비행한 임무였습니다. 이 경험은 이듬해 아폴로 11호의 달 착륙에 중요한 기반이 됐습니다.');
 }
 if(!ev.background&&!ev.aftermath&&!(kind==='world'&&ev.year===1968&&/아폴로 8호/.test(ev.title||''))){const note=document.createElement('small');note.className='st-v162-caveat';note.textContent='검증된 배경·후속 경과 자료는 아직 준비 중입니다.';article.append(note)}
 storyLink(article,ev);modal.append(article);backdrop.append(modal);document.body.append(backdrop);
 const prev=document.activeElement;const onKey=e=>{if(e.key==='Escape')dismiss()};const dismiss=()=>{document.removeEventListener('keydown',onKey);backdrop.remove();prev?.focus?.()};
 close.addEventListener('click',dismiss);backdrop.addEventListener('click',e=>{if(e.target===backdrop)dismiss()});document.addEventListener('keydown',onKey);close.focus();
}
async function loadHistoryData(){if(historyData||historyLoading)return;historyLoading=true;try{const res=await fetch('./data.json');if(!res.ok)throw Error('history fetch');const data=await res.json();historyData={korea:data.korea||{},korea_lunar:data.korea_lunar||{},world:data.world||{}}}catch(e){historyData={korea:{},world:{}};$('historySelectedEvents')?.replaceChildren()}finally{historyLoading=false;renderHistoryCalendar();discovery();renderHome()}}
fetch('./lunar.json').then(r=>r.ok?r.json():null).then(x=>{historyLunarMap=x;renderHistoryCalendar();if(active==='discover')discovery()}).catch(()=>{});

function switchPage(name){$('storyApp').dataset.page=name;applyCharacter();const heading=$('seasonPageHeading');if(heading)heading.textContent=({diary:'일기장',calendar:'추억달력',discover:'오늘의 이야기',sheep:CHARACTERS[currentCharacter()].name})[name]||'';const subtitle=$('seasonPageSubtitle');if(subtitle)subtitle.textContent=({diary:'하루의 기록을 담다',calendar:'날짜를 눌러 그날의 추억을 만나보세요.',discover:'오늘, 세상에서는 어떤 일이 있었을까?',sheep:'나만의 동반자'})[name]||'';active=name;document.querySelectorAll('#storyApp .st-view').forEach(x=>x.hidden=x.dataset.view!==name);document.querySelectorAll('#storyApp .st-tabs button').forEach(x=>x.classList.toggle('active',x.dataset.tab===name));$('storyApp').scrollTo({top:0,behavior:'instant'});render();if(name==='discover'||name==='home')discovery();if(name==='home')renderHome();if(name==='sheep')renderSheep()}
function textOf(id){return document.getElementById(id)?.textContent?.trim()||''}
const sections=[['quote','⭐ 오늘의 명언','quote','quoteBy','quoteCard'],['creative','🌍 오늘의 영어','creativeQuote','creativeBy','creativeCard'],['literature','📖 오늘의 명작','literature','litBy','literatureCard'],['korea','🇰🇷 한국의 역사','korea','',''],['world','🌍 세계의 역사','world','',''],['nature','🍁 자연의 달력','natureTitle','natureText',''],['sky','🌙 오늘의 하늘','skyMoon','skyDescription',''],['stars','🌌 오늘의 별하늘','starSky','',''],['anniv','🎂 기념일 · 24절기','anniversaries','','']];
// V95: personal saved passages; independent of diary data and layout.
const FAV_KEY='naldam-favorite-passages-v1';
function favoriteItems(){try{const a=JSON.parse(localStorage.getItem(FAV_KEY)||'[]');return Array.isArray(a)?a:[]}catch{return []}}
function favoriteCurrent(key){const item=sections.find(x=>x[0]===key);if(!item)return null;const text=textOf(item[2]),by=textOf(item[3]);if(!text)return null;return {id:key+':'+text,kind:key,title:item[1],text,by,savedAt:Date.now()}}
function toggleFavorite(key){const item=favoriteCurrent(key);if(!item)return;let list=favoriteItems();list=list.some(x=>x.id===item.id)?list.filter(x=>x.id!==item.id):[item,...list];try{localStorage.setItem(FAV_KEY,JSON.stringify(list))}catch{alert('저장 공간이 부족해 문장을 담지 못했어요.');return}discovery()}
function openFavorites(){const dlg=$('storyContentDialog');$('storyContentTitle').textContent='♡ 마음에 담은 문장';const body=$('storyContentBody');body.replaceChildren();const tabs=document.createElement('div');tabs.className='st-fav-tabs';const content=document.createElement('div');let filter='all';function paint(){const items=favoriteItems().filter(x=>filter==='all'||x.kind===filter);tabs.querySelectorAll('button').forEach(b=>{b.classList.toggle('selected',b.dataset.filter===filter);b.setAttribute('aria-pressed',String(b.dataset.filter===filter))});content.replaceChildren();if(!items.length){const empty=document.createElement('p');empty.className='st-muted';empty.textContent='아직 담아둔 문장이 없어요.';content.append(empty);return}items.forEach(item=>{const card=document.createElement('article');card.className='st-fav-entry';const h=document.createElement('strong');h.textContent=item.title;const q=document.createElement('p');q.textContent=item.text;const by=document.createElement('small');by.textContent=item.by;const remove=document.createElement('button');remove.type='button';remove.className='st-fav-remove';remove.textContent='♥ 담았어요 · 해제';remove.onclick=()=>{const next=favoriteItems().filter(x=>x.id!==item.id);localStorage.setItem(FAV_KEY,JSON.stringify(next));paint();discovery()};card.append(h,q,by,remove);content.append(card)})} [['all','전체'],['quote','명언'],['creative','오늘의 영어'],['literature','명작']].forEach(([key,label])=>{const b=document.createElement('button');b.type='button';b.dataset.filter=key;b.textContent=label;b.onclick=()=>{filter=key;paint()};tabs.append(b)});body.append(tabs,content);paint();dlg.showModal()}
function koreaPreview(){
 const dated=historyEvents((typeof selected!=='undefined'&&selected instanceof Date)?selected:new Date()).korea; if(dated.length)return dated.map(e=>e.record_kind==='commemoration'?`기념일 · ${e.title}`:`${e.year}년 · ${e.title}`).join(' / ').slice(0,115);
 const raw=textOf('korea');
 const line=raw.split(/\n+/).map(x=>x.trim()).find(Boolean)||'오늘의 역사 자료를 준비하고 있어요.';
 return line.length>105?line.slice(0,102).trim()+'…':line;
}
function koreaDetailedView(body){
 // Prefer the existing dated event records, preserving the original source wording.
 const date=(typeof selected!=='undefined' && selected instanceof Date)?selected:new Date();
 const key=`${date.getMonth()+1}-${date.getDate()}`;
 const entries=historyEvents(date).korea;
 const intro=document.createElement('p');intro.className='st-story-intro';
 intro.textContent=`${date.getMonth()+1}월 ${date.getDate()}일에 기록된 한국의 역사`;
 body.append(intro);
 if(!entries.length){const p=document.createElement('p');p.textContent='오늘 날짜에 연결된 한국사 사건은 아직 없어요. 날짜가 확인된 사건부터 차례로 추가하고 있어요.';body.append(p);return}
 entries.forEach(ev=>{
  const article=document.createElement('article');article.className='st-story-history-detail';
  const heading=document.createElement('h3');heading.textContent=ev.record_kind==='commemoration'?`기념일 · ${ev.title}`:`${ev.year||'연도 미상'}년 · ${ev.title||'역사 이야기'}`;
  const label=document.createElement('strong');label.textContent='무슨 일이 있었나요?';
  const desc=document.createElement('p');desc.textContent=ev.detail||[ev.description,ev.why].filter(Boolean).join('\n\n')||'이 사건의 자세한 설명은 아직 준비되지 않았어요.';
  article.append(heading,label,desc);
  if(ev.date_type){const note=document.createElement('small');note.textContent=`날짜 기준: ${historyDateLabel(ev)}`;article.append(note)}if(ev.source_url){const link=document.createElement('a');link.href=ev.source_url;link.target='_blank';link.rel='noopener noreferrer';link.textContent='📚 출처: '+(ev.source_name||'공식 기록');article.append(link)}
  body.append(article);
 });
 const note=document.createElement('small');note.className='st-muted';note.textContent='날담에 수록된 역사 자료를 바탕으로 표시합니다. 사건별 원전 검증과 상세 해설은 계속 보완할 예정이에요.';body.append(note);
}
// V163: concise discovery cards. Full detail remains available only in the modal.
function conciseStoryPreview(key,main,sub){
 const date=selected instanceof Date?selected:new Date();
 const fallback='오늘의 이야기를 준비하고 있어요.';
 if(key==='korea'||key==='world'){
  const events=historyEvents(date)[key]||[];
  if(!events.length)return {title:'이 날짜의 역사 기록이 없어요',subtitle:''};
  const first=events[0];
  return {title:(first.year?first.year+'년 · ':'')+(first.title||'역사 이야기'),subtitle:events.length>1?'외 '+(events.length-1)+'건의 역사 이야기':''};
 }
 if(key==='nature'){
  const title=textOf('natureTitle')||'계절의 이야기';
  return {title,subtitle:textOf('natureSeason')||''};
 }
 if(key==='sky')return {title:textOf('skyMoon')||'오늘의 달',subtitle:''};
 if(key==='stars'){
  const d=date,k=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  const star=window.__v162SkyData?.[k]?.season_constellation;
  return {title:star?star.season+'철 대표 별자리 · '+star.name:'오늘의 별하늘',subtitle:''};
 }
 if(key==='anniv'){
  const d=date,m=d.getMonth()+1,day=d.getDate(),x=window.__v162ExtraData||{};
  const items=[...(x.terms||[]),...(x.anniversaries||[])].filter(e=>e.month===m&&e.day===day);
  return {title:items.length?items[0].name:'오늘의 기념일·절기',subtitle:items.length>1?'외 '+(items.length-1)+'건':''};
 }
 return {title:textOf(main)||fallback,subtitle:textOf(sub).slice(0,70)};
}
// V188: all nine daily themes in one screen; concise previews use the original dated data.
// Favorites remain a separate, prominent banner, not a duplicate menu tile.
function storyV188Snippet(text,max=86){
 const clean=String(text||'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').replace(/^[\s“”"']+|[\s“”"']+$/g,'').trim();
 if(clean.length<=max)return clean;
 const first=clean.slice(0,max).replace(/\s+\S{1,10}$/,'').trim();return (first||clean.slice(0,max))+'…';
}
function storyV188Preview(key){
 const source=sections.find(x=>x[0]===key);
 const data=conciseStoryPreview(key,source?.[2],source?.[3]);
 let line=data.title||'오늘의 이야기를 준비하고 있어요.';
 let sub=data.subtitle||'';
 if(key==='korea'||key==='world'){
  const date=selected instanceof Date?selected:new Date();
  const events=(historyEvents(date)[key]||[]);
  if(events.length){
   const e=events[0];
   line=(e.year?e.year+'년 · ':'')+(e.title||'역사 이야기');
   // A genuine excerpt of the verified record; do not generate a fictional event.
   sub=storyV188Snippet(e.description||e.detail||e.why||'',75);
   if(!sub&&events.length>1)sub='오늘의 사건 '+events.length+'건';
  }
 }else if(key==='literature')sub=storyV188Snippet(textOf('litBy')||'',48);
 else if(key==='nature')sub=storyV188Snippet(textOf('natureText')||textOf('natureSeason'),55);
 else if(key==='sky')sub=storyV188Snippet(textOf('skyDescription')||'',55);
 else if(key==='anniv')sub=storyV188Snippet(data.subtitle,55);
 return {title:storyV188Snippet(line,96),subtitle:storyV188Snippet(sub,80)};
}
function discovery(){
 const host=$('storyDiscoverCards');if(!host)return;
 const tiles=[
  ['quote','⭐','오늘의 명언'],['creative','🌍','오늘의 영어'],['literature','📖','오늘의 명작'],
  ['korea','🏛️','오늘의 한국사'],['world','🌐','오늘의 세계사'],['nature','🌱','자연의 달력'],
  ['sky','🌙','오늘의 하늘'],['stars','✨','오늘의 별하늘'],['anniv','🎂','기념일·24절기']
 ];
 const saved=favoriteItems();
 const favorite=saved.length?saved[0].text:'마음에 담은 문장을 이곳에서 다시 만나보세요.';
 host.innerHTML=`<div class="st-v188-first">
  <button type="button" class="st-v188-favorite" aria-label="마음에 담은 문장 목록 열기">
   <span class="st-v188-fav-art" aria-hidden="true"></span>
   <span class="st-v188-fav-copy"><strong>♡ 마음에 담은 문장 <span aria-hidden="true">›</span></strong><span class="st-v188-fav-preview">${esc(storyV188Snippet(favorite,85))}</span></span>
  </button>
  <div class="st-v188-grid">${tiles.map(([key,icon,title])=>{
   return `<button type="button" class="st-v188-tile st-v188-${key}" data-content="${key}" aria-label="${title} 자세히 보기">
    <span class="st-v188-title"><span class="st-v188-title-icon" aria-hidden="true">${icon}</span><strong>${title}</strong><span class="st-v188-arrow" aria-hidden="true">›</span></span>
    <span class="st-v188-art" aria-hidden="true"></span>
   </button>`;
  }).join('')}</div>
 </div>`;
 host.querySelectorAll('[data-content]').forEach(b=>b.onclick=()=>showContent(b.dataset.content));
 host.querySelector('.st-v188-favorite').onclick=openFavorites;
}
function explainStory(key){
 const plain=(id)=>textOf(id).replace(/\s+/g,' ').trim();
 if(key==='quote'){
  const meaning=plain('quoteMeaning');return {heading:'💬 이 명언은 무슨 뜻일까요?',parts:[['쉽게 풀어보면',meaning&&meaning!=='원본 명언 해설 자료가 없습니다.'?meaning:'오늘의 문장을 내 경험에 비춰 읽어보세요. 사람마다 와닿는 의미가 조금씩 다를 수 있어요.']]};
 }
 if(key==='literature'){
  const meaning=plain('litMeaning');return {heading:'📖 작품을 쉽게 이해해요',parts:[['작품이 들려주는 이야기',meaning&&meaning!=='작품 자료가 없습니다.'?meaning:'이 작품의 자세한 해설은 아직 준비되지 않았어요.']]};
 }
 if(key==='korea'||key==='world'){
  const body=plain(key);const isKr=key==='korea';return {heading:isKr?'🇰🇷 한국사 쉽게 알아보기':'🌍 세계사 쉽게 알아보기',parts:[['무슨 일이 있었나요?',body||'이 날짜의 역사 자료가 아직 없어요.'],['이렇게 읽어보세요','누가 등장하고, 어디에서 어떤 일이 일어났는지 살펴보세요. 사건이 일어난 배경과 이후의 변화도 함께 알아보면 이해하기 쉬워요.'],['한 가지 생각해 보기','그 시대를 살던 사람들은 이 사건을 어떻게 느꼈을까요?']]};
 }
 return null;
}
// V162: full-detail stories. Only show facts supported by stored data or a specifically authored editorial note.
function storySection(host,title,content){if(!content)return;const section=document.createElement('section');section.className='st-v162-section';const h=document.createElement('h3');h.textContent=title;const p=document.createElement('p');p.textContent=content;section.append(h,p);host.append(section)}
function storyMeta(host,text){if(!text)return;const el=document.createElement('div');el.className='st-v162-meta';el.textContent=text;host.append(el)}
function storyLink(host,ev){if(!ev.source_url)return;try{const u=new URL(ev.source_url);if(!['https:','http:'].includes(u.protocol))return;const a=document.createElement('a');a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';a.className='st-v162-source';a.textContent='📚 원문 확인 · '+(ev.source_name||'자료 출처');host.append(a)}catch{}}
function storyHistoryDetail(host,key){const date=selected instanceof Date?selected:new Date();const entries=historyEvents(date)[key]||[];if(!entries.length){storySection(host,'오늘의 역사','이 날짜에 등록된 사건이 아직 없어요. 날짜와 출처를 확인한 자료부터 추가하고 있습니다.');return}entries.forEach(ev=>{const card=document.createElement('article');card.className='st-v162-article';const title=document.createElement('h2');title.textContent=(ev.year?ev.year+'년 · ':'')+(ev.title||'역사 이야기');card.append(title);storyMeta(card,[ev.country,ev.category,historyDateLabel(ev)].filter(Boolean).join(' · '));storySection(card,'무슨 일이 있었나요?',ev.detail||ev.description||'이 사건의 설명은 아직 준비되지 않았습니다.');if(ev.background)storySection(card,'왜 이런 일이 일어났나요?',ev.background);if(ev.aftermath)storySection(card,'그 후 어떻게 되었나요?',ev.aftermath);if(ev.why&&!/공식 기관의 날짜|날짜별 역사 자료|사료 또는 국가별 외교사/.test(ev.why))storySection(card,'역사적으로 왜 중요한가요?',ev.why);
 // A specifically verified editorial example; not an autogenerated story for unrelated events.
 if(key==='world'&&ev.year===1968&&/아폴로 8호/.test(ev.title||'')){
 storySection(card,'왜 이런 일이 일어났나요?','미국은 사람을 달에 착륙시키기 전에 달까지의 비행과 귀환이 가능한지 확인해야 했습니다. 아폴로 8호는 미국과 소련의 우주개발 경쟁 속에서 달 궤도 비행을 목표로 했습니다.');
 storySection(card,'그 후 어떻게 되었나요?','1968년 12월 24일 달 궤도에 진입해 달을 열 바퀴 돌았습니다. 승무원들은 달에서 바라본 지구의 모습을 촬영했고 12월 27일 지구로 무사히 귀환했습니다.');
 storySection(card,'역사적으로 왜 중요한가요?','사람이 탑승한 우주선이 처음으로 다른 천체의 궤도를 비행한 임무였습니다. 이 경험은 이듬해 아폴로 11호의 달 착륙에 중요한 기반이 됐습니다.');
 }
 if(!ev.background&&!ev.aftermath&&!(key==='world'&&ev.year===1968&&/아폴로 8호/.test(ev.title||''))){const note=document.createElement('small');note.className='st-v162-caveat';note.textContent='배경과 후속 경과는 아직 검증된 상세 자료가 없어 표시하지 않았어요.';card.append(note)}storyLink(card,ev);host.append(card)})}
function storyNatureDetail(host){const date=selected instanceof Date?selected:new Date();const part=date.getDate()<11?'early':date.getDate()<21?'mid':'late';const month=date.getMonth()+1;const season=window.__v162NatureData?.[month+'-'+part];const title=season?.title||textOf('natureTitle');storyMeta(host,month+'월 · '+(season?.season||'계절의 이야기'));storySection(host,'이 무렵 자연에서는 어떤 일이 일어나나요?',title+(season?.landscape?'\n'+season.landscape:''));[['flowers','🌸 꽃과 식물'],['fruits','🍎 제철 과일'],['fields','🌾 들판과 농작물'],['animals','🦋 동물과 자연']].forEach(([k,label])=>{if(season?.[k]?.length)storySection(host,label,season[k].join('\n'))});storySection(host,'관찰해 보세요','같은 계절이라도 지역과 그해 날씨에 따라 꽃이 피는 시기와 동물의 활동은 달라질 수 있어요. 주변에서 실제로 보이는 변화를 기록해 보세요.');storyMeta(host,'계절 안내는 일반적인 경향이며 지역별 실시간 관측 정보가 아닙니다.')}
function storySkyDetail(host,stars){
 const d=selected instanceof Date?selected:new Date();
 const k=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
 const info=window.__v162SkyData?.[k];
 if(stars){
  const c=info?.season_constellation;
  if(!c){storySection(host,'오늘의 별하늘','이 날짜에 연결된 별자리 상세 자료가 아직 없습니다.');return;}
  if(c.name==='오리온자리'){
   const figure=document.createElement('figure');figure.className='st-constellation-figure';
   const img=document.createElement('img');img.src='./assets/orion-myth-constellation.webp';img.alt='신화 속 사냥꾼의 모습과 밝은 별들을 선으로 연결해 표현한 오리온자리 예술 그림';img.loading='lazy';
   const cap=document.createElement('figcaption');cap.textContent='오리온자리의 신화적 모습을 표현한 창작 일러스트 · 실제 천문 관측용 성도는 아닙니다.';
   figure.append(img,cap);host.append(figure);
   storySection(host,'오리온자리는 어떤 별자리일까요?','오리온자리는 겨울철 밤하늘에서 쉽게 알아볼 수 있는 대표적인 별자리입니다. 가운데 나란히 늘어선 세 별이 오리온의 허리띠처럼 보여 특히 유명합니다. 고대 그리스 신화 속 사냥꾼 오리온의 모습을 본떠 이름 붙였습니다.');
   storySection(host,'대표적인 별들','⭐ 베텔게우스: 오리온의 어깨 부근에서 붉은빛을 띠는 적색초거성입니다.\n⭐ 리겔: 오리온의 발 부근에서 푸른빛으로 빛나는 밝은 별입니다.\n⭐ 삼태성: 알니타크·알닐람·민타카, 세 별이 오리온의 허리띠를 이룹니다.');
   storySection(host,'별이 태어나는 오리온 성운','오리온의 허리띠 아래쪽에는 오리온 성운(M42)이 있습니다. 가스와 먼지가 모여 새로운 별들이 형성되는 곳으로, 별의 탄생을 연구하는 데 중요한 천체입니다.');
   storySection(host,'신화 속 사냥꾼 오리온','그리스 신화에서 오리온은 뛰어난 사냥꾼으로 등장합니다. 그의 죽음과 별자리가 된 사연은 여러 가지 전승으로 전해지며, 하나의 이야기로만 정해져 있지는 않습니다.');
   storyMeta(host,'참고: NASA의 오리온 성운 자료 및 국제천문연맹(IAU)의 별자리 체계. 그림은 신화적 상상도를 표현한 것으로 실제 별의 위치·밝기·연결 관계와 다를 수 있습니다.');
  }else{
   storySection(host,c.name+'는 어떤 별자리일까요?',c.description||c.season+'철 밤하늘을 대표하는 별자리입니다.');
   if(c.bright_star)storySection(host,'대표적인 밝은 별',c.bright_star);
   storySection(host,'별자리 이야기','별자리는 지구에서 바라볼 때 별들이 일정한 모양을 이루는 것처럼 보여 이름을 붙인 하늘의 영역입니다. 같은 별자리의 별들도 실제로는 서로 다른 거리에 있을 수 있습니다.');
   storyMeta(host,'별자리별 신화와 천문학 해설은 출처를 확인하면서 계속 보강할 예정입니다.');
  }
 }else{
  const moon=info?.moon;
  storySection(host,'오늘 달은 어떤 모습인가요?',moon?`${moon.icon} ${moon.name}\n${moon.description}`:textOf('skyMoon')+'\n'+textOf('skyDescription'));
  if(info)storySection(host,'달의 변화',`달의 밝기 약 ${Math.round(info.illumination)}%\n다음 보름달까지 약 ${Math.round(info.full_moon_days)}일\n다음 신월까지 약 ${Math.round(info.new_moon_days)}일`);
  storySection(host,'달은 왜 모양이 바뀔까요?','달이 지구 주위를 공전하면서 태양빛을 받은 면 가운데 지구에서 보이는 부분이 달라지기 때문입니다. 달 자체가 빛을 내는 것은 아닙니다.');
  storyMeta(host,'천문 수치는 계산상 근삿값입니다. 관측 지역·시각에 따라 달라질 수 있습니다.');
 }
}
function storyAnniversaryDetail(host){const d=selected instanceof Date?selected:new Date();const items=(window.__v162ExtraData?.terms||[]).filter(x=>x.month===d.getMonth()+1&&x.day===d.getDate()).map(x=>({...x,term:true})).concat((window.__v162ExtraData?.anniversaries||[]).filter(x=>x.month===d.getMonth()+1&&x.day===d.getDate()));if(!items.length){storySection(host,'오늘의 기념일과 절기','이 날짜에 등록된 기념일이나 24절기 자료가 없어요.');return}items.forEach(x=>{const card=document.createElement('article');card.className='st-v162-article';const h=document.createElement('h2');h.textContent=(x.emoji||'🎗️')+' '+x.name;card.append(h);storyMeta(card,x.term?'24절기':x.category||'기념일');storySection(card,x.term?'어떤 절기인가요?':'무엇을 기념하는 날인가요?',x.description);if(x.story)storySection(card,'조금 더 알아보기',x.story);if(x.term)storySection(card,'계절을 관찰해 보세요','절기는 태양의 움직임을 기준으로 나눈 계절의 이정표입니다. 실제 기온과 날씨는 해마다 달라집니다.');if(!x.story&&!x.term)storyMeta(card,'추가 역사적 배경은 출처 검증 후 보강할 예정입니다.');card&&host.append(card)})}
function showContent(key){const item=sections.find(x=>x[0]===key);if(!item)return;const [,title,main,sub]=item;const dlg=$('storyContentDialog');$('storyContentTitle').textContent=title;const body=$('storyContentBody');body.replaceChildren();if(key==='korea'||key==='world')storyHistoryDetail(body,key);else if(key==='nature')storyNatureDetail(body);else if(key==='sky'||key==='stars')storySkyDetail(body,key==='stars');else if(key==='anniv')storyAnniversaryDetail(body);else{const intro=document.createElement('div');intro.className='st-story-intro';intro.textContent=[textOf(main),textOf(sub)].filter(Boolean).join('\n\n')||'이 날짜에 표시할 이야기가 아직 없어요.';body.append(intro);const guide=explainStory(key);if(guide)guide.parts.forEach(([heading,content])=>storySection(body,heading,content))}dlg.showModal()}
// Load read-only source data independently. Never modify diary or personal records.
Promise.all([fetch('./data.json').then(r=>r.ok?r.json():null),fetch('./sky.json').then(r=>r.ok?r.json():null),fetch('./calendar-extra.json').then(r=>r.ok?r.json():null)]).then(([data,sky,extra])=>{window.__v162NatureData=data?.nature||{};window.__v162SkyData=sky||{};window.__v162ExtraData=extra||{};}).catch(()=>{});
function renderHome(){const host=$('storyHomeCards');if(!host)return;const home=[['quote','⭐ 오늘의 명언','quote','quoteBy'],['korea','🏛️ 오늘의 역사','korea',''],['nature','🍁 오늘의 자연 이야기','natureTitle','natureText'],['diary','📖 나의 오늘','','']];host.innerHTML=home.map(([key,title,id,sub])=>{const val=key==='diary'?(records(fmt(new Date())).findLast(r=>r.category==='daily')?.memo||'오늘의 이야기를 한 줄 남겨볼까요?'):(textOf(id)||'오늘의 이야기를 준비하고 있어요.');return `<button class="st-home-tile" data-home="${key}"><span class="st-tile-icon">${key==='quote'?'🌼':key==='korea'?'🏛️':key==='nature'?'🍂':'📔'}</span><span class="st-tile-text"><strong>${title}</strong><small>${esc(val).slice(0,95)}</small>${sub?`<small>${esc(textOf(sub)).slice(0,70)}</small>`:''}</span><span class="st-tile-arrow">›</span></button>`}).join('');host.querySelectorAll('[data-home]').forEach(b=>b.onclick=()=>{if(b.dataset.home==='diary')switchPage('diary');else{switchPage('discover');showContent(b.dataset.home)}})}
function renderSheep(){applyCharacter()}

// V60: read-only mood report. Never changes stored diary records.
let reportMode='month',reportAnchor=new Date();
const reportPos=['행복해요','기뻐요','평온해요','만족해요','설레요','좋음','편안함'];
function reportRange(){const d=new Date(reportAnchor),y=d.getFullYear(),m=d.getMonth();let start,end,label;if(reportMode==='year'){start=new Date(y,0,1);end=new Date(y+1,0,1);label=y+'년'}else if(reportMode==='week'){const wd=d.getDay();start=new Date(y,m,d.getDate()-wd);end=new Date(start);end.setDate(end.getDate()+7);label=fmt(start)+' ~ '+fmt(new Date(end-86400000))}else{start=new Date(y,m,1);end=new Date(y,m+1,1);label=y+'년 '+(m+1)+'월'}return {start:fmt(start),end:fmt(end),label}}
function reportRecords(){const {start,end}=reportRange();return (state().records||[]).filter(r=>r.category==='mood'&&r.date>=start&&r.date<end)}
// V60.3: messages reflect the most frequently recorded mood; no stored data is modified.
const reportMoodMessages={
 '행복해요':['행복한 순간이 많이 쌓였네요! 마음에 남은 좋은 기억을 오래 간직해 보세요. 💛','웃을 일이 많았던 시간이었네요. 그 소중한 순간들을 기억해 주세요. 🌷'],
 '기뻐요':['기쁜 일이 많았던 기간이네요! 작은 기쁨도 오래 기억해 두면 좋겠어요. 🎈'],
 '평온해요':['편안한 순간이 많았네요. 일상 속 여유가 오래 이어지길 바라요. 🍃'],
 '만족해요':['뿌듯하고 만족스러운 순간이 많았군요. 스스로에게 칭찬 한마디 건네 보세요. ✨'],
 '보통이에요':['특별하지 않은 하루도 소중한 기록이에요. 평범한 순간 속 작은 즐거움을 찾아보세요. 🌼'],
 '걱정돼요':['걱정이 머물렀던 순간이 많았네요. 마음을 가볍게 할 작은 쉼을 챙겨보세요. 🌿'],
 '지쳐요':['지친 순간이 많았나 봐요. 잠깐 멈춰 쉬어가는 시간도 중요해요. 🌙'],
 '슬퍼요':['슬픈 마음이 기록된 날들이 있었네요. 그 감정도 소중하게 보듬어 주세요. 💙'],
 '화나요':['속상하거나 화가 났던 순간이 많았네요. 마음을 편하게 해 주는 시간을 가져보세요. 🍀'],
 '불안해요':['불안한 순간이 많았군요. 모든 걸 한 번에 해결하지 않아도 괜찮아요. 🌷'],
 '설레요':['두근거리는 순간이 많았네요! 기대했던 일들이 좋은 추억으로 이어지길 바라요. ✨'],
 '졸려요':['졸음이 찾아온 순간이 많았네요. 바쁜 일상 속에서도 충분한 휴식을 챙겨보세요. 😴'],
 '좋음':['기분 좋은 순간이 많이 기록됐네요! 그 기억들이 오래 남기를 바라요. 💛'],
 '편안함':['편안한 순간이 많았네요. 그 여유가 일상에 오래 머물기를 바라요. 🍃'],
 '뭉클함':['마음이 뭉클해지는 순간이 많았네요. 그때의 따뜻함을 오래 간직해 보세요. 🥹'],
 '피곤함':['피곤함을 자주 느꼈군요. 몸과 마음이 쉴 수 있는 시간을 마련해 보세요. ☕'],
 '속상함':['속상한 순간이 많았나 봐요. 마음을 달래는 작은 위로가 함께하길 바라요. 💙']
};
function reportMessage(top,rs,label){
 if(!top)return '기분 기록이 쌓이면 나만의 마음 이야기를 볼 수 있어요. 💛';
 const name=top[0],messages=reportMoodMessages[name];
 // Same period and mood always selects the same variant, even after reopening.
 const seed=[...label+name].reduce((a,ch)=>a+ch.charCodeAt(0),0);
 const message=messages?messages[seed%messages.length]:`'${name}'이라는 마음이 가장 자주 찾아왔네요. 그때의 생각과 느낌도 함께 돌아보세요. 💛`;
 return `이 기간에는 '${name}' 감정을 가장 많이 기록했어요. ${message}`;
}
function reportRender(){const root=$('storyReportDialog');if(!root)return;const {label}=reportRange(),rs=reportRecords(),counts=new Map(),days=new Set(),hours=[0,0,0,0],positives=[0,0,0,0];rs.forEach(r=>{const name=String(r.memo||'기분 미기록');counts.set(name,(counts.get(name)||0)+1);days.add(r.date);if(/^\d\d:\d\d$/.test(r.moodTime||'')){const h=Number(r.moodTime.slice(0,2)),i=h<6?0:h<12?1:h<18?2:3;hours[i]++;if(reportPos.includes(name))positives[i]++}});const rank=[...counts].sort((a,b)=>b[1]-a[1]),top=rank[0],max=top?.[1]||1,known=hours.reduce((a,b)=>a+b,0),char=CHARACTERS[currentCharacter()];$('storyReportPeriod').textContent=label;$('storyReportCharacter').textContent=char.emoji+' '+char.name+'와 함께 돌아보는 나의 마음';$('storyReportStats').innerHTML=`<div><small>가장 많이 느낀 감정</small><strong>${top?esc(top[0]):'아직 기록 없음'}</strong><small>${top?top[1]+'회 · '+Math.round(top[1]/rs.length*100)+'%':'기분을 기록해 보세요'}</small></div><div><small>감정 기록</small><strong>${rs.length}회</strong><small>선택한 기간</small></div><div><small>기록한 날</small><strong>${days.size}일</strong><small>기록한 날짜 기준</small></div>`;$('storyReportBars').innerHTML=rank.length?rank.map(([n,c])=>`<div class="st-report-bar"><span>${esc(MOODS.find(x=>x[1]===n)?.[0]||'💛')} ${esc(n)}</span><div><i style="width:${Math.max(3,c/max*100)}%"></i></div><b>${c}회</b></div>`).join(''):'<p class="st-report-empty">이 기간에는 아직 기분 기록이 없어요.</p>';$('storyReportTimes').innerHTML=['새벽 00~06시','오전 06~12시','오후 12~18시','저녁 18~24시'].map((name,i)=>`<div class="st-report-time"><span>${name}</span><strong>${hours[i]}회</strong><small>${hours[i]?`긍정 감정 ${positives[i]}회`:'기록 없음'}</small></div>`).join('');$('storyReportNote').textContent=reportMessage(top,rs,label);const cal=$('storyReportCalendar');
const {start,end}=reportRange();
const perDay={};rs.forEach(r=>(perDay[r.date]??=[]).push(r));
const representative=entries=>{if(!entries.length)return null;const grouped=new Map();entries.forEach((r,i)=>{const name=String(r.memo||'기분 미기록'),prev=grouped.get(name)||{count:0,last:-1,record:r};prev.count++;prev.last=i;prev.record=r;grouped.set(name,prev)});return [...grouped.values()].sort((a,b)=>b.count-a.count||b.last-a.last)[0].record};
const moodIcon=r=>r?(r.moodEmoji||MOODS.find(x=>x[1]===r.memo)?.[0]||'💛'):'·';
const weekDays=['일','월','화','수','목','금','토'];
if(reportMode==='year'){
  cal.classList.add('st-report-calendar-year');
  const y=reportAnchor.getFullYear();
  cal.innerHTML=Array.from({length:12},(_,i)=>{const monthRecords=rs.filter(r=>Number(r.date.slice(5,7))===i+1),top=representative(monthRecords);return `<div class="st-report-month" title="${i+1}월 · ${monthRecords.length}회 기록"><strong>${i+1}월</strong><span>${esc(moodIcon(top))}</span><small>${top?esc(top.memo||'기분 미기록'):'기록 없음'}</small></div>`}).join('');
}else{
  cal.classList.remove('st-report-calendar-year');
  const dates=[];
  if(reportMode==='week'){const [sy,sm,sd]=start.split('-').map(Number);for(let i=0;i<7;i++)dates.push(new Date(sy,sm-1,sd+i))}
  else{const y=reportAnchor.getFullYear(),m=reportAnchor.getMonth(),n=new Date(y,m+1,0).getDate();for(let i=1;i<=n;i++)dates.push(new Date(y,m,i))}
  const offset=reportMode==='month'?dates[0].getDay():0;
  cal.innerHTML=weekDays.map(x=>`<span class="st-report-weekday">${x}</span>`).join('')+Array.from({length:offset},()=>'<span></span>').join('')+dates.map(d=>{const key=fmt(d),entries=perDay[key]||[],top=representative(entries);return `<div class="st-report-day" title="${esc(key)} · ${entries.length}회"><small>${d.getDate()}</small><span>${esc(moodIcon(top))}</span></div>`}).join('');
}
}
function reportOpen(){reportAnchor=new Date(viewDate);reportMode='month';$('storyReportDialog').showModal();reportRender()}
function reportShift(n){const d=new Date(reportAnchor);if(reportMode==='year')d.setFullYear(d.getFullYear()+n);else if(reportMode==='week')d.setDate(d.getDate()+n*7);else d.setMonth(d.getMonth()+n);reportAnchor=d;reportRender()}


// V194: Compact one-screen diary. Move existing nodes, never replace functional IDs.
function mountV194Diary(app){
 const view=app.querySelector('.st-view[data-view="diary"]'); if(!view)return;
 view.classList.add('st-v194-diary');
 const media=view.querySelector('.st-diary-card');
 if(media){
  const multi=document.createElement('div');multi.className='st-v194-multi';
  media.appendChild(multi); // V195: full-width photo batch action after all 5 tiles
  media.querySelectorAll('[data-meal], #storyActivity').forEach(b=>b.setAttribute('aria-label',b.textContent.trim()));
 }
 const mood=view.querySelector('.st-mood-panel');
 if(mood){
  const add=mood.querySelector('#storyMoodAdd'); if(add)mood.appendChild(add);
  const timeline=mood.querySelector('#storyMoodEntries');
  if(timeline){
   const details=document.createElement('details');details.className='st-v194-mood-history';
   const summary=document.createElement('summary');summary.textContent='💗 지난 기분 보기 ▾';details.append(summary);
   timeline.parentNode.insertBefore(details,timeline);details.append(timeline);
   const sync=()=>{const count=timeline.querySelectorAll('.st-mood-entry').length;summary.textContent=count?`💗 기분 기록 ${count}건 보기 ▾`:'💗 기분 기록 보기 ▾'};
   new MutationObserver(sync).observe(timeline,{childList:true});sync();
  }
 }
 const diary=view.querySelector('#storyDiaryText')?.closest('.st-card');if(diary)diary.classList.add('st-v194-writing');
 const manage=view.querySelector('.st-record-manage');
 if(manage){
  const fold=document.createElement('details');fold.className='st-v194-manage-fold';
  const summary=document.createElement('summary');summary.textContent='📚 저장한 식사·활동 기록 보기  ▾';fold.append(summary);
  while(manage.firstChild)fold.append(manage.firstChild);
  manage.append(fold);
 }
}

function init(){const app=document.createElement('div');app.id='storyApp';app.innerHTML=`<header class="st-top"><div class="season-header-copy"><div class="season-logo">날담 🌙</div><h1 id="seasonPageHeading"></h1><p id="seasonPageSubtitle"></p></div><div class="st-brand"><span>날담 🌙</span><button id="storyLegacy">기존 화면 보기 ↗</button></div><img class="st-sheep" src="./assets/starsheep-3.png" alt="별몽이"><div class="st-date" id="storyDate"></div><p>잘한 하루가 아니어도 괜찮아요.<br>오늘의 작은 순간을 기억해요.</p></header><div class="st-content"><section class="st-view" data-view="home"><div class="st-home-cards" id="storyHomeCards"></div><p class="st-home-foot">🌙 평범한 하루도 소중한 이야기가 됩니다.</p></section><section class="st-view" data-view="diary" hidden><div class="st-card st-diary-date-card" id="storyDiaryDatePicker"><div class="st-diary-date-bar"><button type="button" id="storyDiaryPrevDay" aria-label="하루 전">‹</button><label class="st-diary-date-label" for="storyDiaryDateInput"><span>📅</span><strong id="storyDiaryDateLabel"></strong><span class="st-diary-date-caret">▾</span><input type="date" id="storyDiaryDateInput" aria-label="기록할 날짜 선택"></label><button type="button" id="storyDiaryNextDay" aria-label="하루 후">›</button></div><p class="st-diary-date-hint">날짜를 누르면 원하는 날의 기록을 작성할 수 있어요.</p></div><div class="st-card st-diary-card"><h2 id="storyDiaryDate"></h2><p class="st-muted">오늘 먹은 음식, 걸었던 길, 마음에 남은 순간을 담아 보세요.</p><div class="st-grid"><button data-meal="breakfast"><span>☀️</span>아침 사진</button><button data-meal="lunch"><span>🍱</span>점심 사진</button><button data-meal="dinner"><span>🌙</span>저녁 사진</button></div><div class="st-row" style="margin-top:12px"><button class="st-soft" data-meal="snack">🍎 간식 추가</button><button class="st-soft" id="storyActivity">🚶 활동 기록</button></div></div><div class="st-card st-mood-panel"><div class="st-mood-heading"><h2>💛 오늘의 기분</h2><button type="button" class="st-soft" id="storyMoodAdd">＋ 기분 기록 추가</button></div><p class="st-muted">하루의 감정을 시간과 함께 기록해 보세요.</p><div id="storyMoodEntries" class="st-mood-timeline"></div><p id="storyMoodSaved" class="st-mood-saved" role="status" aria-live="polite"></p></div><div class="st-card"><h2>✍️ 나의 오늘</h2><textarea id="storyDiaryText" placeholder="오늘 기억하고 싶은 일이 있었나요? 한 줄도 좋아요."></textarea><div class="st-row"><span class="st-muted">내가 쓴 말 그대로 남겨요.</span><button class="st-primary" id="storySaveDiary">일기 저장</button></div><div class="st-status" id="storyDiaryStatus"></div></div><div class="st-card st-record-manage"><h2>📝 저장한 식사·활동 기록</h2><p class="st-muted">잘못 적은 내용은 수정하거나 삭제할 수 있어요. 사진은 현재 기기에만 저장돼요.</p><div id="storyManageEntries"></div></div></section><section class="st-view" data-view="calendar" hidden><div class="st-history-tabs" role="group" aria-label="달력 보기 방식">
<button type="button" id="storyMemoryTab" class="active" aria-pressed="true"><svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-13 4h1m3 0h1m3 0h1m-9 3h1m3 0h1"/></svg>나의 추억</button>
<button type="button" id="storyMemoryAlbumView" aria-pressed="false"><svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m4 18 5-4 3 2 5-6 4 5"/></svg>사진 앨범</button>
<button type="button" id="storyHistoryTab" aria-pressed="false"><svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M2 20h20M4 17h16M6 10v7m6-7v7m6-7v7M2 8l10-5 10 5Z"/></svg>역사 달력</button>
</div><div id="storyMemoryCalendar"><div id="storyMemoryCalendarContent"><div class="st-card st-calendar-card"><div class="st-month-nav"><button type="button" id="storyPrev" aria-label="이전 달">‹</button><h2 id="storyCalendarTitle"></h2><button type="button" id="storyNext" aria-label="다음 달">›</button></div><div class="st-week">${['일','월','화','수','목','금','토'].map(x=>`<span>${x}</span>`).join('')}</div><div class="st-calendar" id="storyCalendarGrid"></div><p class="st-note"><span>📷 사진</span><span>📖 일기</span><span>🌙 기록</span></p></div>
<button id="memoryMonthOpen" type="button" aria-haspopup="dialog" aria-controls="memoryMonthDialog">
<strong><svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1v14"/></svg>한 달의 이야기 <span aria-hidden="true">›</span></strong>
<span id="memoryMonthLine"></span></button>
</div><div id="storyMemoryAlbumContent" hidden><div class="st-card st-album-card"><div class="st-month-nav"><button type="button" id="storyAlbumPrev" aria-label="이전 달">‹</button><h2 id="storyAlbumTitle">월간 추억 앨범</h2><button type="button" id="storyAlbumNext" aria-label="다음 달">›</button></div><p class="st-muted">사진을 누르면 크게 감상하고 그날의 추억으로 이동할 수 있어요.</p><div id="storyAlbumSummary" class="st-album-summary"></div><div id="storyAlbumGrid" class="st-album-grid"></div></div></div></div><div id="storyHistoryCalendar" hidden><div class="st-card st-calendar-card"><div class="st-month-nav"><button type="button" id="historyPrev" aria-label="이전 달">‹</button><h2 id="historyMonthTitle"></h2><button type="button" id="historyNext" aria-label="다음 달">›</button></div><div class="st-week">${['일','월','화','수','목','금','토'].map(x=>`<span>${x}</span>`).join('')}</div><div class="st-calendar st-history-grid" id="historyGrid"></div><p class="st-note">🏛️ 한국사 · 🌍 세계사 · 자료가 등록된 날만 표시</p></div><div class="st-card st-history-events"><h2 id="historySelectedTitle">오늘의 역사</h2><div id="historySelectedEvents" aria-live="polite"></div></div></div>
<dialog id="memoryDayDialog" class="memory-reader" aria-labelledby="storySelectedDate">
 <div class="memory-reader-bar"><h2 id="storySelectedDate"></h2><button type="button" data-reader-close aria-label="추억 닫기" autofocus>×</button></div>
 <div id="storyMemoryDetail">
  <div id="storyCalendarJournal"></div>
  <button type="button" id="storyWriteSelected">✎ 이날 기록 작성·수정하기</button>
  <div id="storyOnThisDay"></div>
 </div>
</dialog>
<dialog id="memoryMonthDialog" class="memory-reader" aria-labelledby="memoryMonthHeading">
 <div class="memory-reader-bar"><h2 id="memoryMonthHeading">한 달의 이야기</h2><button type="button" data-reader-close aria-label="한 달의 이야기 닫기" autofocus>×</button></div>
 <div class="st-storybook" id="storyMonthSummary"></div>
</dialog>
</section><section class="st-view" data-view="discover" hidden><div class="st-card st-discover-card"><h2>✨ 오늘의 이야기</h2><p class="st-muted">세상 이야기와 나의 하루가 나란히 놓이는 공간이에요.</p><div id="storyDiscoverCards"></div></div><div class="st-card"><h2>🌙 나의 오늘</h2><div id="storyDiscoverDiary" class="st-muted">내가 남긴 하루의 기록을 다시 만나 보세요.</div><button class="st-soft" id="storyGoDiary">일기장 열기</button></div></section><section class="st-view" data-view="sheep" hidden>
 <section class="companion-scene" aria-labelledby="storyCharacterName">
  <h2 id="storyCharacterName"></h2>
  <div class="companion-art"><img id="storySheepImage" alt=""></div>
  <button type="button" id="storyChangeCharacter" aria-haspopup="dialog" aria-controls="storyCharacterDialog"><svg aria-hidden="true" viewBox="0 0 24 24" fill="#704222"><ellipse cx="4" cy="10" rx="2.4" ry="3.2" transform="rotate(-24 4 10)"/><ellipse cx="9" cy="5.5" rx="2.4" ry="3.4"/><ellipse cx="15" cy="5.5" rx="2.4" ry="3.4"/><ellipse cx="20" cy="10" rx="2.4" ry="3.2" transform="rotate(24 20 10)"/><path d="M12 10c-3.7 0-8.3 6.1-7.6 9.2.9 4.5 5.3 1.5 7.6 1.5s6.7 3 7.6-1.5C20.3 16 15.7 10 12 10Z"/></svg>캐릭터 변경하기</button>
 </section>
 <section class="companion-profile" aria-labelledby="companionProfileName">
  <h2 id="companionProfileName"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v18m-5 0h10M3 7l9-2 9 2M5 7l-4 9h8zm14 0-4 9h8z"/><path d="M1 16q4 5 8 0m6 0q4 5 8 0" fill="currentColor"/><circle cx="12" cy="5" r="1.4" fill="currentColor"/></svg> 나의 키와 체중</h2>
  <dl id="storySheepInfo" aria-live="polite">
   <div><dt>키</dt><dd id="companionHeight">—</dd></div>
   <div><dt>체중</dt><dd id="companionWeight">—</dd></div>
   <div><dt>체형 연출</dt><dd id="companionStage">—</dd></div>
  </dl>
  <button type="button" id="storyEditWeight" data-weight-edit aria-haspopup="dialog" aria-controls="weightQuickDialog"><span aria-hidden="true">✏️</span>키·체중 기록하기</button>
  <p>체형은 재미를 위한 표현이며 건강 상태를 평가하지 않아요.</p>
 </section>
</section></div><nav class="st-tabs" aria-label="날담 이야기 메뉴"><button data-tab="home" class="active"><span>🏠</span>홈</button><button data-tab="discover"><span>✨</span>오늘의 이야기</button><button data-tab="diary"><span>📖</span>일기장</button><button data-tab="calendar"><span>🗓️</span>추억 달력</button><button data-tab="sheep"><span class="st-character-nav-wrap"><img class="st-character-nav-icon" src="./assets/starsheep-3.png" alt="별몽이"></span>내 캐릭터</button></nav><dialog id="storyCharacterDialog" class="st-dialog st-character-dialog"><h2>🌙 날담에서 함께할 친구를 골라주세요</h2><p>선택한 친구가 홈 화면에 나타나요. 나중에도 변경할 수 있어요.</p><div id="storyCharacterChoices" class="st-character-grid"></div><button type="button" id="storyCharacterCancel" class="st-soft">나중에 선택</button></dialog><dialog id="storyActivityDialog" class="st-dialog"><h2 id="storyActivityHeading">🚶 활동 기록</h2><p id="storyActivityDate" class="st-muted"></p><label for="storyActivityMemo">오늘의 활동</label><textarea id="storyActivityMemo" maxlength="500" placeholder="예: 저녁 산책 30분" style="width:100%;min-height:95px;box-sizing:border-box;margin:8px 0 14px"></textarea><label for="storyActivityFile">📷 사진 촬영 또는 앨범에서 선택 (선택)</label><input id="storyActivityFile" type="file" accept="image/*" style="display:block;width:100%;margin:10px 0"><img id="storyActivityPreview" hidden alt="활동 사진 미리보기" style="max-width:100%;max-height:250px;object-fit:contain;border-radius:12px;margin:8px 0"><p id="storyActivityStatus" class="st-muted"></p><div class="st-row"><button type="button" id="storyActivitySave" class="st-primary">💛 활동 저장</button><button type="button" id="storyActivityCancel" class="st-soft">닫기</button></div></dialog><dialog id="storyMoodDialog" class="st-dialog st-mood-dialog"><h2 id="storyMoodDialogTitle">💛 기분 기록 추가</h2><p id="storyMoodDialogDate" class="st-muted"></p><h3>1. 기분 선택</h3><div class="st-mood-choices" id="storyMoodChoices">${MOODS.slice(0,12).map(([emoji,name])=>`<button type="button" data-mood-name="${name}" aria-pressed="false"><span>${emoji}</span><small>${name}</small></button>`).join('')}</div><label for="storyMoodCustom">✏️ 직접 입력 (선택)</label><input id="storyMoodCustom" maxlength="40" placeholder="예: 시원섭섭해요" autocomplete="off"><p class="st-muted">직접 입력하면 선택한 기분 대신 저장돼요.</p><label for="storyMoodTime">2. 시간</label><input id="storyMoodTime" type="time" required><label for="storyMoodNote">3. 메모 (선택)</label><textarea id="storyMoodNote" maxlength="200" placeholder="왜 그런 기분이었나요?"></textarea><p id="storyMoodStatus" role="status" aria-live="polite"></p><div class="st-row"><button type="button" id="storyMoodCancel" class="st-soft">취소</button><button type="button" id="storyMoodSave" class="st-primary">✓ 저장하기</button></div></dialog><dialog id="storyContentDialog" class="st-dialog"><button id="storyContentClose" type="button">✕ 닫기</button><h2 id="storyContentTitle"></h2><div id="storyContentBody"></div></dialog>`;app.insertAdjacentHTML('beforeend',`<dialog id="storyAlbumDialog" class="st-album-dialog"><button type="button" id="storyAlbumClose" class="st-album-close" aria-label="사진 닫기">✕</button><img id="storyAlbumLargePhoto" alt="추억 사진 크게 보기"><p id="storyAlbumCaption"></p><button type="button" id="storyAlbumGoDate" class="st-primary">📖 이날의 추억 보기 ›</button></dialog>`);app.insertAdjacentHTML('beforeend',`<dialog id="storyReportDialog" class="st-report-dialog"><div class="st-report-head"><h2>📊 나의 마음 리포트</h2><button type="button" id="storyReportClose" aria-label="닫기">✕</button></div><p id="storyReportCharacter" class="st-report-character"></p><div class="st-report-modes"><button data-report-mode="week">주간</button><button data-report-mode="month">월간</button><button data-report-mode="year">연간</button></div><div class="st-report-period"><button id="storyReportPrev" aria-label="이전 기간">❮</button><strong id="storyReportPeriod"></strong><button id="storyReportNext" aria-label="다음 기간">❯</button></div><div id="storyReportStats" class="st-report-stats"></div><section class="st-report-section"><h3>📊 감정 분포</h3><div id="storyReportBars"></div></section><section class="st-report-section"><h3>🕒 시간대별 기록</h3><p class="st-report-help">시간이 기록된 감정만 집계해요. 긍정 감정 횟수는 참고용이에요.</p><div id="storyReportTimes"></div></section><section class="st-report-section"><h3>📅 감정 달력</h3><p class="st-report-help">하루에 여러 번 기록했다면 마지막 감정을 표시해요.</p><div id="storyReportCalendar" class="st-report-calendar"></div></section><section class="st-report-section"><h3>✨ 이 기간의 한마디</h3><p id="storyReportNote"></p></section><p class="st-report-help">기록된 감정을 바탕으로 계산한 통계이며 건강 상태를 판단하지 않아요.</p></dialog>`);document.body.append(app);mountV194Diary(app);const moodSection=$('storyMoodAdd')?.closest('.st-card');if(moodSection){const reportButton=document.createElement('button');reportButton.id='storyReportOpen';reportButton.type='button';reportButton.className='st-report-open';reportButton.textContent='📊 나의 마음 리포트 보기 ›';moodSection.append(reportButton);reportButton.onclick=reportOpen}const reportDlg=$('storyReportDialog');$('storyReportClose').onclick=()=>reportDlg.close();$('storyReportPrev').onclick=()=>reportShift(-1);$('storyReportNext').onclick=()=>reportShift(1);reportDlg.querySelectorAll('[data-report-mode]').forEach(b=>b.onclick=()=>{reportMode=b.dataset.reportMode;reportRender();reportDlg.querySelectorAll('[data-report-mode]').forEach(x=>x.classList.toggle('active',x===b))});reportDlg.querySelector('[data-report-mode="month"]').classList.add('active');
// v30.2: The current Story app is the real home. Move the existing date atlas
// into its Home tab; do not alter the legacy screen or stored records.
const atlas=document.getElementById('todayAtlas');
const storyHome=app.querySelector('.st-view[data-view="home"]');
if(atlas&&storyHome){
  storyHome.prepend(atlas);
  atlas.querySelectorAll('[data-premium-jump]').forEach(btn=>btn.addEventListener('click',e=>{
    e.preventDefault();e.stopImmediatePropagation();
    switchPage(btn.dataset.premiumJump==='calendar'?'calendar':'diary');
  },true));
}
const characterChoices=$('storyCharacterChoices');characterChoices.innerHTML=Object.entries(CHARACTERS).map(([k,c])=>`<button type="button" data-character-choice="${k}"><img src="${k==='sheep'?'./assets/selection-sheep-v75.webp?v=76':characterArt(k,3)}" alt="${c.name}"><strong>${c.emoji} ${c.name}</strong><small>${c.desc}</small></button>`).join('');characterChoices.querySelectorAll('button').forEach(b=>b.onclick=()=>chooseCharacter(b.dataset.characterChoice));$('storyCharacterCancel').onclick=()=>$('storyCharacterDialog').close();
window.addEventListener('naldam-meal-saved',()=>render());
$('storyManageEntries').addEventListener('click',e=>{const b=e.target.closest('button[data-record-edit],button[data-record-delete]');if(!b)return;updateEntry(b.dataset.recordEdit||b.dataset.recordDelete,b.hasAttribute('data-record-delete'))});
for(const dialog of app.querySelectorAll('.memory-reader')){
 dialog.querySelector('[data-reader-close]').onclick=()=>dialog.close();
 dialog.addEventListener('close',()=>{
  if(dialog.open)return;
  const daily=dialog.id==='memoryDayDialog';
  if(daily){$('storyCalendarJournal').replaceChildren();$('storyOnThisDay').replaceChildren()}
  else $('storyMonthSummary').replaceChildren();
  if(active==='calendar'&&!app.querySelector('.memory-reader[open]')){
   const target=daily?$('storyCalendarGrid').querySelector('.selected'):$('memoryMonthOpen');
   target?.focus({preventScroll:true});
  }
 });
}
$('memoryMonthOpen').onclick=()=>{
 const dialog=$('memoryMonthDialog');
 dialog.showModal();render();dialog.scrollTop=0;
};
$('storyMemoryAlbumView').onclick=()=>{calendarMode='memory';memoryViewMode='album';render()};
$('storyAlbumPrev').onclick=()=>{monthDate=new Date(monthDate.getFullYear(),monthDate.getMonth()-1,1);render()};$('storyAlbumNext').onclick=()=>{monthDate=new Date(monthDate.getFullYear(),monthDate.getMonth()+1,1);render()};$('storyAlbumClose').onclick=()=>$('storyAlbumDialog').close();$('storyAlbumDialog').addEventListener('close',()=>{if(albumPhotoUrl){URL.revokeObjectURL(albumPhotoUrl);albumPhotoUrl=null}$('storyAlbumLargePhoto').removeAttribute('src')});$('storyMemoryTab').onclick=()=>{calendarMode='memory';memoryViewMode='calendar';render()};$('storyHistoryTab').onclick=()=>{
 calendarMode='history';
 if(fmt(viewDate).slice(0,7)!==fmt(monthDate).slice(0,7))viewDate=new Date(monthDate.getFullYear(),monthDate.getMonth(),1,12);
 loadHistoryData();renderHistoryCalendar()
};$('historyPrev').onclick=()=>{monthDate=new Date(monthDate.getFullYear(),monthDate.getMonth()-1,1);viewDate=new Date(monthDate.getFullYear(),monthDate.getMonth(),1);render()};$('historyNext').onclick=()=>{monthDate=new Date(monthDate.getFullYear(),monthDate.getMonth()+1,1);viewDate=new Date(monthDate.getFullYear(),monthDate.getMonth(),1);render()};
app.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>switchPage(b.dataset.tab));app.querySelectorAll('[data-meal]').forEach(b=>b.onclick=()=>{const d=$('meal25Dialog');if(!d){alert('식사 사진 기능을 불러오지 못했어요.');return}if(window.naldamOpenMeal)window.naldamOpenMeal(b.dataset.meal,fmt(viewDate));else alert('식사 기록 기능을 불러오지 못했어요.')});$('storyActivity').onclick=()=>openActivity();$('storyActivityCancel').onclick=()=>$('storyActivityDialog').close();$('storyActivitySave').onclick=submitActivity;$('storyActivityFile').onchange=()=>{const f=$('storyActivityFile').files?.[0];if(!f)return;if(!f.type.startsWith('image/')){$('storyActivityStatus').textContent='이미지 파일을 선택해 주세요.';return}if(f.size>12*1024*1024){$('storyActivityStatus').textContent='12MB 이하 사진을 선택해 주세요.';return}activityFile=f;if(activityPreviewUrl)URL.revokeObjectURL(activityPreviewUrl);activityPreviewUrl=URL.createObjectURL(f);$('storyActivityPreview').src=activityPreviewUrl;$('storyActivityPreview').hidden=false;$('storyActivityStatus').textContent='사진을 선택했어요.'};$('storyMoodAdd').onclick=()=>openMood();$('storyMoodEntries').onclick=e=>{const b=e.target.closest('button[data-mood-edit],button[data-mood-delete]');if(!b)return;if(b.dataset.moodEdit)openMood(b.dataset.moodEdit);else deleteMood(b.dataset.moodDelete)};$('storyMoodChoices').onclick=e=>{const b=e.target.closest('button[data-mood-name]');if(!b)return;moodSelected=b.dataset.moodName;$('storyMoodCustom').value='';updateMoodChoices()};$('storyMoodCustom').oninput=()=>{if($('storyMoodCustom').value.trim()){moodSelected='';updateMoodChoices()}};$('storyMoodSave').onclick=saveMood;$('storyMoodCancel').onclick=()=>$('storyMoodDialog').close();$('storySaveDiary').onclick=()=>{const memo=$('storyDiaryText').value.trim();if(!memo){$('storyDiaryStatus').textContent='한 줄이라도 적어 주세요.';return}const s=state(),ds=fmt(viewDate);s.records=Array.isArray(s.records)?s.records:[];s.records=s.records.filter(r=>!(r.date===ds&&r.category==='daily'));s.records.push({id:'diary-'+Date.now(),date:ds,category:'daily',memo,createdAt:Date.now()});localStorage.setItem(K,JSON.stringify(s));window.dispatchEvent(new Event('naldam-avatar-refresh'));window.dispatchEvent(new Event('storage'));render();$('storyDiaryStatus').textContent='오늘의 일기를 저장했어요 💛';window.naldamSaveToast?.('✓ 일기가 저장되었습니다!')};$('storyDiaryPrevDay').onclick=()=>{const d=new Date(viewDate);d.setDate(d.getDate()-1);setDiaryDate(d)};$('storyDiaryNextDay').onclick=()=>{const d=new Date(viewDate);d.setDate(d.getDate()+1);setDiaryDate(d)};$('storyDiaryDateInput').onchange=e=>{if(!e.target.value)return;setDiaryDate(new Date(e.target.value+'T12:00:00'))};$('storyPrev').onclick=()=>{monthDate=new Date(monthDate.getFullYear(),monthDate.getMonth()-1,1);render()};$('storyNext').onclick=()=>{monthDate=new Date(monthDate.getFullYear(),monthDate.getMonth()+1,1);render()};$('storyWriteSelected').onclick=()=>{$('memoryDayDialog').close();switchPage('diary')};$('storyGoDiary').onclick=()=>switchPage('diary');$('storyContentClose').onclick=()=>$('storyContentDialog').close();$('storyChangeCharacter').onclick=()=>$('storyCharacterDialog').showModal();$('storyLegacy').onclick=()=>{app.hidden=true;const b=document.createElement('button');b.id='storyReturn';b.textContent='🌙 새로운 날담으로 돌아가기';Object.assign(b.style,{position:'fixed',top:'10px',right:'10px',zIndex:2000,padding:'10px',borderRadius:'12px',background:'#f6e1b9',color:'#27344b',border:'1px solid #9b825c'});b.onclick=()=>{app.hidden=false;b.remove();render()};document.body.append(b)};
window.addEventListener('naldam-avatar-refresh',()=>setTimeout(()=>{render();applyCharacter()},100));window.addEventListener('storage',()=>setTimeout(render,100));document.getElementById('meal25Dialog')?.addEventListener('close',()=>setTimeout(render,150));switchPage('home');loadHistoryData(); applyCharacter();if(!localStorage.getItem(CHAR_KEY)&&!state().avatarCharacter)setTimeout(()=>$('storyCharacterDialog').showModal(),250)}
window.addEventListener('naldam-character-selection-updated',()=>{applyCharacter();});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
