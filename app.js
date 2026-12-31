import{CUSTOM_DATE_TYPE,templates,packTemplates,PACK_TYPES,isPackType,seasonPacks,SEASON_TYPES,isSeasonType,shownSeasons,seasonDate,seasonPlans,defaultList,localDay,dateParts,dayNumber,addDays,daysIn,together,occasions,milestone,ANNIVERSARY_TYPE,occasionChoices,cleanOccasion,copyPlan,widgetDates,applyWidgetChecks,picnicOptions,missingPicnicItems,reminders,emptyState,normalizeState,backupJson,readBackup,restoreBackup,backupData,isPhoto,isPhotoFile,moveInlinePhotos,photoFiles,PHOTO_LIMIT}from'./model.js';
import{isNativeApp,platform,loadState,saveState,initPhotos,storePhoto,prunePhotos,photoUrl,shareBackup,syncReminders,enableNotifications,notificationPermission,onReminderTap,setTogetherNotice,setWidgetDates,getWidgetChecks,savesSettled,onWidgetOpen,onBackButton,onResume,appVersion,noteStatus,readPlainNote,savePlainNote,deletePlainNote,readLockedNote,deleteLockedNote,setPrivateScreen,openUrl,setBarStyle}from'./native.js';
import{canOpenLockedNotes,openLockedNote,noteDigest,WrongPassword}from'./note-lock.js';
import{TODAY_NOTE_LIMIT,cleanTodayNote,todayNoteOver,keepInNote}from'./today-note.js';
import{readTodayNote,saveTodayNote,deleteTodayNote}from'./native.js';
import{driveAvailable,driveNative,readDriveLink,saveDriveLink,readUndo,saveUndo,deleteUndo}from'./native.js';
import{createDriveBackup,counts,hasRecords,errorCode}from'./drive-backup.js';
import{applyBackup}from'./model.js';
import{wheelHtml,mountWheels,stepTime,timeText,WHEELS}from'./time-wheel.js';
import{PUSH_SERVER,readPush,pushOn,pushLate,pushPermission,mayOfferPush,pushOffered,turnOnPush,turnOffPush}from'./web-push.js';
import{iosPlace,watchPictures,watchUpdate,findUpdate,useUpdate}from'./web-app.js';
import{readBackupMark,saveBackupMark,shareCalendar}from'./native.js';
import{RECEIVER,MAIL,KINDS,TEXT_LIMIT,senderInfo,inquiryProblem,sendInquiry,readPosts,mailLink,mailText}from'./web-inquiry.js';
import{comingPlans,comingOccasions,calendarEvents,icsText,shortHash}from'./calendar.js';
// False in the web app. What only a phone app can do (reminders, the lock screen) is then not shown. The choices already in the
// records stay as they are, so a backup keeps them for Android.
const NATIVE=isNativeApp();
// Reminders: always in the phone app; in the web app once its server is set up (web-push.js) and they are turned on here.
if(!NATIVE)await readPush();
const reminding=()=>NATIVE||pushOn();
// Where the web app runs on an iPhone: 'app' (home screen), 'safari', 'other' (a browser inside another app); null elsewhere.
const IOS=NATIVE?null:iosPlace(),IN_BROWSER=IOS==='safari'||IOS==='other';
// Shown in Settings only when it is set.
const SUPPORT_EMAIL='';
// The privacy policy and the terms ship with the app (www/privacy.html, www/terms.html, the same files as docs/legal/), so they
// open without a network or a sign-in. Same text as the public pages. Read only: web and mail links open outside the app, and the
// one between them opens the other document here.
const LEGAL={privacy:'개인정보 처리방침',terms:'서비스 이용약관'};
const legalDocs={};
async function loadLegal(doc){
 try{
  const page=new DOMParser().parseFromString(await (await fetch(`./${doc}.html`)).text(),'text/html'),main=page.querySelector('main');
  if(!main)throw new Error('no document');
  main.querySelectorAll('script,style,iframe,img,h1').forEach(e=>e.remove());
  main.querySelectorAll('a').forEach(a=>{const b=document.createElement('button');b.type='button';b.className='policy-link';b.dataset.action='policy-link';b.dataset.value=a.getAttribute('href')??'';b.textContent=a.textContent;a.replaceWith(b)});
  legalDocs[doc]={html:`<div class="policy-doc">${main.innerHTML}</div>`};
 }catch{legalDocs[doc]={failed:true}}
 if(modal?.kind==='legal'&&modal.data.doc===doc)renderSheet();
}
const openLegal=doc=>openSheet('legal',{doc,back:modal?{kind:modal.kind,data:modal.data}:null});
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paths={home:'m3 10 9-7 9 7 M5 9v12h5v-7h4v7h5V9',check:'m5 12 4 4L19 6',circle:'M21 12a9 9 0 1 1-5-8 M8 11l4 4L22 4',calendar:'M4 5h16v16H4z M4 9h16 M8 3v4 M16 3v4 M8 13h1 M12 13h1 M16 13h1 M8 17h1 M12 17h1',celebration:'m4 20 4-13 9 9-13 4 M10 3l1 3 M17 3l-3 5 M21 8l-4 3 M18 19l3 1 M4 4l2 2',park:'m12 2-7 9h3l-4 6h6v5h4v-5h6l-4-6h3L12 2z',movie:'M3 8h18v13H3z M3 8V3h18v5 M7 3l3 5 M14 3l3 5',car:'m5 5-3 7v8h3v-3h14v3h3v-8l-3-7H5z M3 12h18 M6 14h1 M17 14h1 M6 5l-2 7 M18 5l2 7',explore:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M15 8l-2 5-5 3 3-6 4-2z',luggage:'M6 6h12v14H6z M9 6V3h6v3 M9 9v8 M15 9v8 M8 20v2 M16 20v2',edit:'m4 16 11-11 4 4-11 11-5 1 1-5z M13 7l4 4',note:'M4 4h12 M4 8h12 M4 12h7 M13 20l7-7 2 2-7 7h-2v-2',clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M12 7v6l4 2',close:'m6 6 12 12 M18 6 6 18',down:'m6 9 6 6 6-6',up:'m6 15 6-6 6 6',left:'m15 6-6 6 6 6',right:'m9 6 6 6-6 6',moon:'M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12',sun:'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M12 1v3 M12 20v3 M1 12h3 M20 12h3 M4 4l2 2 M18 18l2 2 M4 20l2-2 M18 6l2-2',double:'m2 12 4 4L16 6 M11 14l2 2L23 6',star:'m12 3 3 6 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1 3-6z'};
paths.more='M12 4h.01 M12 12h.01 M12 20h.01';
function icon(name,cls=''){return `<svg viewBox="0 0 24 24" aria-hidden="true" class="${cls}"><path d="${paths[name]||paths.check}"/></svg>`}
paths.album='M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2 M3 16l5-5 4 4 3-3 6 6 M16 8h.01';
paths.settings='M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7 M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z';
paths.share='M12 15V3 M8 6.5 12 3l4 3.5 M8.5 10H6v11h12V10h-2.5';paths.addHome='M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2 M12 8v8 M8 12h8';
paths.plus='M12 5v14 M5 12h14';
paths.heart='M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.2a4.2 4.2 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z';
paths.cake='M4 21h16 M5 21v-8h14v8 M5 16.5c2.3 1.4 4.7 1.4 7 0s4.7-1.4 7 0 M12 13V9.5 M12 7c-1.2-1-1.2-2.3 0-4 1.2 1.7 1.2 3 0 4';
paths.bell='M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z M10 21h4';paths.lock='M6 11h12v10H6z M8.5 11V8a3.5 3.5 0 0 1 7 0v3 M12 15v2';
paths.mail='M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1 M3.5 6.5 12 13l8.5-6.5';
// 문의 is in the web app only.
const icons=['home','circle','celebration','album',...(NATIVE?[]:['mail'])];
const labels=['홈','데이트 준비','기념일','함께한 날',...(NATIVE?[]:['문의'])];
const historyPage=labels.indexOf('함께한 날');
let openedFromHistory=false;
const typeInfo=[['만나는 날','일정 없이 가볍게','calendar'],['피크닉','햇살 아래 느긋하게','park'],['영화관','함께 보는 한 편','movie'],['드라이브','좋아하는 길을 따라','car'],['당일치기 여행','가볍게 떠나는 하루','explore'],['숙박 여행','조금 더 오래 함께','luggage'],['직접 만들기','우리만의 준비 목록','note']];
const NOTE_FIELDS=[['likes','좋아하는 것','예: 딸기 케이크, 창가 자리'],['hobbies','요즘 즐기는 취미','예: 필름 카메라, 주말 러닝'],['ideas','다음에 챙겨주고 싶은 것','예: 지나가며 예쁘다고 한 꽃']];
const NOTE_LIMIT=600;
const cleanNote=raw=>Object.fromEntries(NOTE_FIELDS.map(([k])=>[k,typeof raw?.[k]==='string'?raw[k].trim():'']));
// Records that can't be read are never taken for none: nothing is drawn or saved over them.
const loaded=await loadState().catch(error=>{
 document.querySelector('#app').innerHTML='<div class="welcome"><img class="welcome-logo" src="./picnic-logo.png" alt=""><h1>기록을 열지 못했어요</h1><p class="muted">저장된 기록은 지우지 않았어요.<br>챙겼어?를 닫았다가 다시 열어 주세요.</p><button type="button" class="btn primary" onclick="location.reload()">다시 열기</button></div>';
 throw error;
});
let state=normalizeState(loaded)??emptyState();
// Photos saved inside the data file by builds before 2026-12-19 move to their own files once.
await initPhotos();
// Read here: a wait further down would let work begun above run before what it needs is set up.
let backupMark=NATIVE?null:await readBackupMark().catch(()=>null);
if(loaded){try{if(state.settings.homePhoto?.startsWith('data:')||state.plans.some(plan=>plan.memory?.photos?.some(photo=>photo.startsWith('data:'))))document.querySelector('#app').innerHTML='<div class="welcome photo-move"><img class="welcome-logo" src="./picnic-logo.png" alt=""><h1>사진을 정리하고 있어요</h1><p class="muted">앱이 더 가볍게 열리도록 추억 사진을 옮기는 중이에요.<br>처음 한 번만 걸리고, 사진은 그대로 남아요.</p></div>';const moved=await moveInlinePhotos(state,storePhoto);if(moved!==state&&await saveState(JSON.stringify(moved)))state=moved}catch(error){console.warn('사진을 옮기지 못했어요.',error)}void prunePhotosKept()}
let active=0,selected=null,showRemaining=false,unfinished=true,modal=null,picker=null,timeOpen=false,welcomeView=!state.settings.onboarded,installView=IN_BROWSER&&welcomeView,updateReady=false,welcomeDraft={...state.settings},lastDay=localDay(),version='';
let toastTimer,scrollTimer,pendingCheck;
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
// ---------- Backup reminder (web app) ----------
// One line on Home and in Settings, never a window. A first backup is due a week after the first record, the next one a month after
// the last, and only when something has changed since.
const DAY_MS=24*60*60*1000;
const recordsPrint=()=>shortHash(JSON.stringify(backupData(state)));
const worthBackup=()=>state.plans.length+state.anniversaries.length>0;
function setBackupMark(mark){backupMark=mark;void saveBackupMark(mark)}
const backedUp=()=>setBackupMark({at:Date.now(),print:recordsPrint()});
function backupDue(){
 if(NATIVE||!backupMark||!worthBackup())return'';
 const{at,since}=backupMark;
 if(!at)return Date.now()-since>=7*DAY_MS?'아직 백업하지 않았어요':'';
 return Date.now()-at>=30*DAY_MS&&recordsPrint()!==backupMark.print?`백업한 지 ${Math.floor((Date.now()-at)/DAY_MS)}일 됐어요`:'';
}
function backupLine(){const due=backupDue();return due?`<button type="button" class="home-row backup-line" data-action="backup-guide"><span class="summary-icon">${icon('luggage')}</span><span><small>${due}</small><strong>백업 파일로 보관하기</strong></span><span class="home-row-end">›</span></button>`:''}
function persist(ask=true){if(!NATIVE&&!backupMark&&worthBackup())setBackupMark({since:Date.now()});saveState(JSON.stringify(state)).then(saved=>{if(!saved)toast('기록을 저장하지 못했어요. 휴대폰 저장 공간을 확인해 주세요.');else syncWidget()});syncReminders(reminders(state),{ask,done:drawPush});syncLockNotice()}
// The records from before the last restore, kept for a week so it can be undone. Photos they use stay as long. When they can't be
// read, no photo is deleted this time.
const UNDO_MS=7*24*60*60*1000;
let undo=null;
async function loadUndo(){
 const saved=await readUndo(),old=normalizeState(saved?.state);
 if(old&&Date.now()-saved.at<UNDO_MS&&saved.at<=Date.now()+UNDO_MS)undo={at:saved.at,state:old};
 else if(saved)await deleteUndo();
}
async function prunePhotosKept(){try{await loadUndo()}catch{return}await prunePhotos(new Set([...photoFiles(state),...(undo?photoFiles(undo.state):[])]))}
// The one way restored records take the place of what is here: the old ones are kept first, and only a finished save counts.
async function commitRecords(next,{keep=true}={}){
 await savesSettled();
 if(keep&&hasRecords(state)){const before={at:Date.now(),state:backupData(state)};if(!await saveUndo(before))return false;undo={at:before.at,state:normalizeState(before.state)}}
 if(!await saveState(JSON.stringify(next)))return false;
 state=next;selected=null;showRemaining=false;openedFromHistory=false;historyDate=undefined;historyMonth=undefined;active=0;
 applyTheme();persist();
 return true;
}
// Lock-screen "함께한 지 N일" (Android). Only sent when the names, the first day or the switch change.
const LOCK_NOTICE=NATIVE&&platform()==='android';
let lockNoticeKey='';
function syncLockNotice(){if(!LOCK_NOTICE)return;const s=state.settings,names=`${s.me||'나'} ♥ ${s.partner||'소중한 사람'}`,photo=isPhotoFile(s.homePhoto)?s.homePhoto:'',key=JSON.stringify([s.lockNotice,names,s.start,photo]);if(key===lockNoticeKey)return;lockNoticeKey=key;setTogetherNotice(Boolean(s.lockNotice),names,s.start||'',photo)}
// Home-screen widget (Android): sent after each save, only when what it shows changed.
let widgetKey='';
const widgetList=()=>widgetDates(state).map(({type,...date})=>({...date,icon:dateIcon(type)}));
function syncWidget(){if(!LOCK_NOTICE)return;const dates=widgetList(),key=JSON.stringify(dates);if(key===widgetKey)return;widgetKey=key;setWidgetDates(dates)}
// Checks tapped on the widget while the app was closed or behind it: merged into the records and saved the usual way,
// and only then dropped from the phone's queue. Runs on start and on every return to the app.
let checksRun=null;
const mergedChecks=new Set();
function mergeWidgetChecks(){return checksRun??=takeWidgetChecks().catch(error=>console.warn(error)).finally(()=>{checksRun=null})}
async function takeWidgetChecks(){
 const checks=await getWidgetChecks();
 if(!checks.length)return;
 // A save already on its way holds older records; let it finish first so it can't land on top of the merged ones.
 await savesSettled();
 // One merged earlier whose removal failed is only dropped now, not applied again over a later change.
 const changed=applyWidgetChecks(state,checks.filter(check=>!mergedChecks.has(check.op)));
 if(!await saveState(JSON.stringify(state))){for(const {item,was} of changed.reverse())item.checked=was;return}
 for(const check of checks)mergedChecks.add(check.op);
 const dates=widgetList();
 widgetKey=JSON.stringify(dates);
 if(changed.length){render();syncReminders(reminders(state),{ask:false})}
 await setWidgetDates(dates,checks.map(check=>check.op));
}
// Notification permission as last seen ('granted', 'denied', 'prompt'...). Settings shows a notice when it is off.
let notifyPermission=null;
function refreshNotify(){if(!NATIVE)return;notificationPermission().then(value=>{if(value===notifyPermission)return;notifyPermission=value;if(modal?.kind==='settings')renderSheet()})}
// 와/과: 받침이 있으면 '과'.
function withParticle(word){const c=String(word).trim().slice(-1).charCodeAt(0)-0xAC00;return c>=0&&c<11172&&c%28?'과':'와'}
function hideToast(){
 clearTimeout(toastTimer);
 pendingCheck=null;
 $('#toast').classList.remove('visible');
 $('#undo-check').hidden=true;
}
function toast(text,change=null){
 hideToast();
 pendingCheck=change;
 $('#toast-text').textContent=text;
 $('#undo-check').hidden=!change;
 $('#toast').classList.add('visible');
 toastTimer=setTimeout(hideToast,change?8000:3500);
}
function btn(text,action,cls='',extra=''){return `<button type="button" class="btn ${cls}" data-action="${action}" ${extra}>${escape(text)}</button>`}
function textBtn(text,action,extra=''){return `<button type="button" class="text-btn" data-action="${action}" ${extra}>${escape(text)}</button>`}
function field(label,key,value='',opts={}){return `<label class="field"><span>${escape(label)}</span>${opts.multiline?`<textarea data-field="${key}"${opts.readonly?' readonly':''} maxlength="${opts.max||2000}" rows="${opts.rows||3}">${escape(value)}</textarea>`:`<input data-field="${key}" value="${escape(value)}" ${opts.numeric?'type="number" inputmode="numeric" min="1" max="60"':'type="text"'} maxlength="${opts.max||80}" autocomplete="off">`}</label>`}
// invert: the switch shows the opposite of the stored value (on = privateNotifications false).
function toggle(label,checked,key,scope='setting',invert=false){return `<label class="toggle"><span>${escape(label)}</span><input type="checkbox" role="switch" aria-label="${escape(label)}" data-${scope}="${key}"${invert?' data-invert="1"':''} ${checked?'checked':''}></label>`}
function panel(content){return `<section class="panel">${content}</section>`}
function heading(title,sub,screen=false){return `<header><h1${screen?' class="screen-title"':''}>${escape(title)}</h1>${sub?`<p class="subtitle">${escape(sub)}</p>`:''}</header>`}
function friendly(s){if(!s)return'날짜를 골라주세요';const[y,m,d]=dateParts(s);const day=new Date(y,m-1,d).toLocaleDateString('ko-KR',{weekday:'short'});return`${y}년 ${m}월 ${d}일 (${day})`}
function datetime(s){return s.slice(0,10).replaceAll('-','.')+' · '+s.slice(11,16)}
function progress(p){const done=p.items.filter(i=>i.checked).length,total=p.items.length;return `<p class="progress-label">${total>0&&done===total?'✓ 준비 끝! 즐거운 데이트 하고 와요.':`${total}개 중 ${done}개 챙겼어요`}</p><div class="progress" role="progressbar" aria-label="준비 진행률" aria-valuenow="${done}" aria-valuemin="0" aria-valuemax="${total||1}"><span style="width:${total?done/total*100:0}%"></span></div>`}

function planDay(value){
 const today=localDay(),date=value.slice(0,10),distance=dayNumber(date)-dayNumber(today);
 const when=distance===0?'오늘':distance===1?'내일':`${Number(date.slice(5,7))}월 ${Number(date.slice(8))}일`;
 return when;
}
function planTime(value){
 return new Date(value).toLocaleTimeString('ko-KR',{hour:'numeric',minute:'2-digit',hour12:true});
}
function planTiming(value){return planDay(value)+' '+planTime(value)}
function planIcon(type){return typeInfo.find(t=>t[0]===type)?.[2]||'calendar'}
// The extra date lists ('묶음'): title, one line, picture.
const packInfo=[['기념일 데이트','기억하고 싶은 순간','anniversary-gift'],['비 오는 날','실내에서 보내는 하루','pack-rainy'],['캠핑','하룻밤 밖에서','pack-camping'],['카페 투어','골목골목 천천히','pack-cafe'],['전시·공연','함께 보는 시간','pack-show'],['바다·물놀이','햇볕과 바닷바람','pack-sea'],['놀이공원','하루 종일 신나게','pack-park']];
// Season packs ('시즌 데이트'): title, one line, picture. See seasonPacks in model.js.
const seasonInfo=[['발렌타인','집에서 둘이 달콤하게','season-valentine'],['화이트데이','이번엔 내가 준비할게','season-whiteday'],['크리스마스','둘이라 더 반짝이는 밤','season-christmas'],['연말 카운트다운','함께 맞는 새해 첫 순간','season-newyear']];
const SUGGESTED_TYPES=['피크닉','영화관','드라이브','당일치기 여행','숙박 여행'];
const mascotFiles = new Map([
 ['만나는 날','meet-hearts.svg'],
 ['피크닉','picnic-basket'], ['영화관','movie-popcorn'], ['드라이브','drive-car'],
 ['당일치기 여행','day-trip'], ['숙박 여행','overnight-trip'],
 ['직접 만들기','custom-notebook']
]);
// The picture of a kind of date: its file in www/, without .webp. Also sent to the home-screen widget (DateWidget.java).
function dateIcon(type){return mascotFiles.get(type)??[...packInfo,...seasonInfo].find(([title])=>title===type)?.[2]??'custom-notebook'}
function dateMascot(type, className='picnic-mascot') {
 const file=dateIcon(type);
 return `<img class="${className}" src="./${file.includes('.')?file:file+'.webp'}" alt="" width="112" height="112">`;
}

function home(){
 const s=state.settings,today=localDay();
 const now=new Date();
 const next=state.plans.filter(plan=>!plan.memoryOnly&&new Date(plan.dateTime)>=now)
  .sort((first,second)=>first.dateTime.localeCompare(second.dateTime))[0];
 const occasion=occasions(state,today)[0];
 // One summary line about the next date's list (owner's choice, 2026-12-18); tapping the card opens that checklist.
 // Home (2026-12-20 owner decision): the couple card can carry our own photo; the next date is one line,
 // its full card lives on 데이트 준비.
 const remaining=next?next.items.filter(i=>!i.checked).length:0;
 const status=!next?'준비하기':!next.items.length?'준비물 넣기':remaining?`${remaining}개 남음`:'준비 끝';
 const photo=isPhoto(s.homePhoto)?s.homePhoto:null;
 const couple=`<section class="home-couple${photo?' has-photo':''}">
  ${photo?`<img class="home-couple-photo" src="${photoUrl(photo)}" alt="우리 사진" onerror="this.hidden=true">`:`<button type="button" class="home-couple-empty" data-action="pick-home-photo">${icon('album')}<strong>우리 사진을 넣어 볼까요</strong><small>앱을 열 때마다 보여요</small></button>`}
  <div class="home-couple-copy">${coupleNames(s.me||'나',s.partner||'소중한 사람')}<p>${s.start?`함께한 지 <strong>${together(s.start,today)}일</strong>`:'우리의 첫날을 기록해볼까요?'}</p></div>
  <button class="icon-btn home-couple-edit" data-action="profile" aria-label="애칭, 만난 날짜, 사진 설정">${icon('edit')}</button>
 </section>`;
 const nextLine=`<button type="button" class="home-row" ${next?`data-action="select-plan" data-id="${escape(next.id)}"`:'data-action="new-plan"'}>${dateMascot(next?.type??'피크닉','home-row-mascot')}<span><small>${next?`다음 약속 · ${planTiming(next.dateTime)}`:'다음 약속'}</small><strong>${escape(next?.title??'아직 잡힌 약속이 없어요')}</strong></span><span class="home-row-end">${status} ›</span></button>`;
 return `<header class="home-heading"><h1 class="brand-name"><img class="wordmark" src="./wordmark.webp" alt="챙겼어?" width="480" height="164"></h1><button class="icon-btn" data-action="settings" aria-label="설정">${icon('settings')}</button></header><div class="stack">
  ${couple}
  <div class="home-rows">
   ${occasion?`<button type="button" class="home-row" data-action="go-ann"><span class="summary-icon">${icon('celebration')}</span><span><small>다음 기념일</small><strong>${escape(occasion.title)}</strong></span><span class="home-row-end">${occasion.date===today?'오늘':'D-'+(dayNumber(occasion.date)-dayNumber(today))}</span></button>`:`<button type="button" class="home-row" data-action="go-ann"><span class="summary-icon">${icon('celebration')}</span><span><small>다음 기념일</small><strong>기억하고 싶은 날 추가하기</strong></span><span class="home-row-end">›</span></button>`}
   ${nextLine}
  </div>
  ${updateReady?updateNote():backupLine()}${noteCard()}
 </div>`;
}
// Top of 데이트 준비: the nearest coming date, large (like the couple card on 기념일 and the calendar on 함께한 날).
// Both names on the home card. --n is about how wide they are together, in letters, so the CSS can make long names a little
// smaller to stay on one line.
function coupleNames(me,partner){
 const wide=[...me+partner].reduce((n,c)=>n+(/[\u0000-\u02ff]/.test(c)?.62:1),0);
 return `<span class="home-couple-names" style="--n:${wide.toFixed(1)}"><b>${escape(me)}</b> <i aria-hidden="true">♥</i> <b>${escape(partner)}</b></span>`;
}
// A newer web version is already on the device (sw.js). Once the app is in use it never loads by itself: something may be half written.
function updateNote(){return `<div class="notify-off">${icon('celebration')}<p><strong>새 버전이 준비됐어요</strong><span>지금 기록을 저장하고 새로 열어요.</span></p>${btn('새로 열기','use-update','primary')}</div>`}
// Found just after opening: used at once if nothing was touched, so nothing can be half written. Tried once a visit, so a phone where it
// doesn't work isn't sent round in circles; the note on Home is there then.
let touched=NATIVE;
if(!NATIVE)for(const type of['pointerdown','keydown'])addEventListener(type,()=>{touched=true},{capture:true,once:true});
async function updateAtStart(){
 const TRIED='chaeng-webapp-update-tried';
 try{if(touched||modal||selected||sessionStorage.getItem(TRIED))return;sessionStorage.setItem(TRIED,'1')}catch{return}
 await savesSettled();
 if(!touched&&!modal&&!selected)useUpdate();
}
let checkingUpdate=false;
async function checkUpdate(){
 if(checkingUpdate)return;
 checkingUpdate=true;drawSettings();
 const found=await findUpdate();
 checkingUpdate=false;if(found==='ready')updateReady=true;drawSettings();
 toast(found==='ready'?'새 버전이 준비됐어요.':found==='latest'?'지금이 가장 새 버전이에요.':'새 버전을 확인하지 못했어요. 잠시 뒤 다시 해 주세요.');
}
function drawSettings(){if(modal?.kind==='settings')renderSheet()}
async function openUpdate(button){
 button.disabled=true;
 await savesSettled();
 if(!await saveState(JSON.stringify(state))){button.disabled=false;toast('기록을 저장하지 못해 새로 열지 않았어요. 휴대폰 저장 공간을 확인해 주세요.');return}
 useUpdate();
}
function noteCard(){
 return `<button type="button" class="private-note-card" data-action="private-note"><span class="private-note-icon"><img src="./note.svg" alt="" width="40" height="40"></span><span class="private-note-copy"><small class="private-note-badge">나만 보기</small><strong>노트</strong></span>${icon('right','private-note-arrow')}</button>`;
}
// ---------- 노트 ----------
// One ordinary file on this phone, read only when the note is opened; never on the home card, in a share or in a backup.
// It has no password (owner, 2026-12-22). One that a test build locked asks for that password once and then moves here.
const NOTE_SHEETS=new Set(['note-unlock','private-note','today-note']);
const NOTE_UNREADABLE='노트를 읽지 못했어요. 지우지 않았으니 잠시 후 다시 열어 주세요.';
let noteOpening=false,noteFrom=null;
async function openNote(){
 if(noteOpening||modal)return;
 noteOpening=true;
 try{
  lockedKept=false;
  await expireTodayNote();
  const status=await noteStatus();
  let note=null;
  if(status==='locked'){
   const [box,plain]=[await readLockedNote(),await readPlainNote()];
   // Already moved, only the locked file could not be deleted then: the ordinary one is the note. Only the internal test
   // build removes the locked file; a store build never deletes or changes it.
   if(plain?.from&&plain.from===await noteDigest(box)&&plain.check===await noteDigest(cleanNote(plain))){note=plain;if(canOpenLockedNotes())await deleteLockedNote()}
   // A store build can't open it: the ordinary 노트 is used as usual and the locked one is kept, with how to get it back.
   else if(!canOpenLockedNotes()){note=plain??{};lockedKept=true}
  }else note=await readPlainNote()??{};
  if(modal||document.hidden)return;
  if(note)showNote(note);else openSheet('note-unlock',{password:''});
 }catch{toast(NOTE_UNREADABLE)}
 finally{noteOpening=false}
}
function showNote(note){noteFrom=typeof note.from==='string'?note.from:null;noteShown=JSON.stringify(cleanNote(note));openSheet('private-note',cleanNote(note))}
// ---------- 오늘의 노트 ----------
// Its own file with its day (today-note.js). Only one whose day is over is removed: when the app starts or comes back, when the
// 노트 opens, and every minute. One that can't be read is left alone. The 노트 itself is never touched here, except by
// '…에 남기기', which adds below what is there.
let todayNote=null,noteShown='',lockedKept=false;
async function expireTodayNote(){
 try{
  const saved=cleanTodayNote(await readTodayNote());
  if(saved&&todayNoteOver(saved,localDay())){await deleteTodayNote();todayNote=null}else todayNote=saved;
 }catch{todayNote=null}
 if(modal?.kind==='today-note'&&modal.data.day<localDay()){closeSheet();toast('오늘의 노트는 0시에 사라졌어요.')}
}
function todayCard(){
 const n=todayNote,first=n?.text.split('\n').find(line=>line.trim())?.trim().slice(0,40);
 return `<button type="button" class="today-note-card" data-action="today-note"><span class="today-note-copy"><small class="private-note-badge">나만 보기</small><strong>오늘의 노트</strong><span>${n?escape(first||'빈 메모'):'오늘 하루만 남는 메모예요'}</span></span><span class="today-note-when">${n?'오늘 0시까지':'내일 0시에 사라져요'}</span></button>`;
}
// Adds today's note below what is in one field of the 노트, never over it. A 노트 still locked by a test build is not touched.
async function keepTodayNote(field){
 const sheet=modal,d=sheet?.data;
 if(sheet?.kind!=='today-note'||sheet.loading||d.kept||!NOTE_FIELDS.some(([k])=>k===field))return;
 sheet.loading=true;
 try{
  if(await noteStatus()==='locked'&&canOpenLockedNotes()){sheet.loading=false;return error('노트를 한 번 열어 옮긴 뒤 다시 시도해 주세요.')}
  const plain=await readPlainNote(),base=cleanNote(plain??{}),next=keepInNote(base[field],{day:d.day,text:d.text},NOTE_LIMIT);
  if(next===null){sheet.loading=false;return error('그 칸에 자리가 모자라요. 노트에서 조금 줄이거나 다른 칸을 골라 주세요.')}
  const out=await noteFile({...base,[field]:next},typeof plain?.from==='string'?plain.from:null);
  if(!await savePlainNote(out)||JSON.stringify(await readPlainNote())!==JSON.stringify(out))throw new Error('not kept');
  sheet.loading=false;d.kept=field;
  if(modal===sheet)renderSheet();
  toast(`일반 노트의 ‘${NOTE_FIELDS.find(([k])=>k===field)[1]}’에 남겼어요.`);
 }catch{sheet.loading=false;if(modal===sheet)error('일반 노트에 남기지 못했어요. 다시 시도해 주세요.')}
}
// Opens straight to the editor (owner, 2026-12-22): no explanation step, just the one-line reminder that it goes at midnight.
function todayEditor(d){
 const intro=`<div class="private-note-intro today-note-intro">${icon('clock')}<p><strong>내일 0시에 사라져요</strong></p></div>`;
 return intro+`<label class="field"><span>오늘의 노트</span><textarea data-field="text" autocomplete="off" maxlength="${TODAY_NOTE_LIMIT}" rows="6" ${modal.loading?'readonly':''} placeholder="예: 오늘 들은 갖고 싶다던 것">${escape(d.text)}</textarea></label>`+
  (d.text.trim()?`<div class="today-keep"><p class="small muted">계속 남기려면 일반 노트에 덧붙여요. 원래 적힌 내용은 그대로예요.</p><div class="chips">${NOTE_FIELDS.map(([k,label])=>`<button type="button" class="chip${d.kept===k?' active':''}" data-action="today-keep" data-value="${k}" ${d.kept?'disabled':''}>${escape(label)}에 남기기</button>`).join('')}</div></div>`:'');
}
// from: which locked note this came from; check: that the text is the one that was written. Only both together let the locked
// file go without its password.
const noteFile=async(note,from)=>from?{...note,from,check:await noteDigest(note)}:note;
// Moves an opened locked note into the ordinary file. The locked one is deleted only after the new one was written and read
// back the same. A different ordinary note that is already there is kept too, under the text of the locked one.
async function moveLockedNote(box,{note,from}){
 const plain=await readPlainNote(),locked=cleanNote(note),other=plain&&await noteDigest(plain)!==from?cleanNote(plain):null;
 const text=Object.fromEntries(NOTE_FIELDS.map(([k])=>[k,other&&other[k]!==locked[k]?[locked[k],other[k]].filter(Boolean).join('\n'):locked[k]]));
 const moved=await noteFile(text,await noteDigest(box));
 try{if(!await savePlainNote(moved)||JSON.stringify(await readPlainNote())!==JSON.stringify(moved))throw new Error('not moved')}
 // Back to how it was before.
 catch(error){if(plain)await savePlainNote(plain);else await deletePlainNote();throw error}
 await deleteLockedNote();
 return moved;
}
function noteEditor(d){
 return todayCard()+(lockedKept?`<div class="private-note-intro locked-note-kept">${icon('lock')}<p><strong>예전 테스트 앱에서 잠근 노트가 이 휴대폰에 그대로 있어요.</strong><br>이 버전에서는 열 수 없지만 지우거나 바꾸지 않아요. 내부 테스트 앱에서 그때 정한 비밀번호로 한 번 열면 지금 노트와 합쳐져요.</p></div>`:'')+`<div class="private-note-intro">${icon('note')}<p>노트 내용은 홈에 표시되지 않아요.<br>공유나 앱 백업 파일에 포함되지 않아요.</p></div><div class="private-note-fields">${NOTE_FIELDS.map(([k,label,hint])=>`<label class="field"><span>${escape(label)}</span><textarea data-field="${k}" autocomplete="off" maxlength="${NOTE_LIMIT}" ${modal.loading?'readonly':''} rows="3" placeholder="${escape(hint)}">${escape(d[k])}</textarea></label>`).join('')}</div>`;
}
function nextDateHero(p){
 const done=p.items.filter(i=>i.checked).length,total=p.items.length,complete=total>0&&done===total;
 const days=dayNumber(p.dateTime.slice(0,10))-dayNumber(localDay());
 return `<button type="button" class="prep-hero" data-action="select-plan" data-id="${p.id}" aria-label="다음 데이트 ${escape(p.title)} 준비 목록 열기">
  <span class="prep-hero-kicker">다음 데이트 <b>${days<=0?'오늘':'D-'+days}</b></span>
  ${dateMascot(p.type,'prep-hero-mascot')}
  <strong>${escape(p.title)}</strong>
  <span class="prep-hero-when">${planTiming(p.dateTime)}</span>
  <span class="prep-hero-bar" aria-hidden="true"><span style="width:${total?done/total*100:0}%"></span></span>
  <small class="${complete?'accent':''}">${complete?'✓ 준비 완료':total?`${total}개 중 ${done}개 챙겼어요`:'준비물을 추가해 주세요'}</small>
 </button>`;
}
function planListCard(p,past=false){
 const done=p.items.filter(i=>i.checked).length,remaining=p.items.length-done,complete=p.items.length>0&&remaining===0;
 return `<button class="date-list-card" data-action="${past?'open-history-plan':'select-plan'}" data-id="${p.id}" aria-label="${escape(p.title)} 준비 목록 열기">
  <span class="date-list-icon">${dateMascot(p.type,'date-list-mascot')}</span><span class="date-list-body"><strong>${escape(p.title)}</strong><span>${past?(p.occasion?'만난 날 ':'')+datetime(p.dateTime):planTiming(p.dateTime)}</span>${past&&p.occasion&&p.occasion.date!==p.dateTime.slice(0,10)?`<span>${escape(p.occasion.name)}은 ${p.occasion.date.replaceAll('-','.')}</span>`:''}<small class="${complete?'accent':''}">${complete?'✓ 준비 완료':p.items.length?`${p.items.length}개 중 ${done}개 준비 · ${remaining}개 남음`:'준비물을 추가해 주세요'}</small></span>
 </button>`;
}
let historyDate;
let historyMonth;

function isHistoryEntry(plan,now){
 return plan.memoryOnly||new Date(plan.dateTime)<now;
}

function dateHistory(){
 const now=new Date();
 const past=state.plans.filter(plan=>isHistoryEntry(plan,now))
  .sort((first,second)=>second.dateTime.localeCompare(first.dateTime));
 historyDate??=past[0]?.dateTime.slice(0,10)??localDay();
 historyMonth??=historyDate.slice(0,7);
 const [year,month]=dateParts(historyMonth+'-01');
 const byDay=new Map();
 for(const plan of past){
  const date=plan.dateTime.slice(0,10);
  if(!byDay.has(date))byDay.set(date,[]);
  byDay.get(date).push(plan);
 }

 const offset=new Date(year,month-1,1).getDay();
 const count=daysIn(year,month);
 const names=['일','월','화','수','목','금','토'];
 const cells=Array.from({length:Math.ceil((offset+count)/7)*7},(_,index)=>{
  const day=index-offset+1;
  if(day<1||day>count)return '<div aria-hidden="true"></div>';
  const date=historyMonth+'-'+String(day).padStart(2,'0');
  const plans=byDay.get(date)??[];
  return `<button type="button" class="history-day ${plans.length?'has-date':''}" data-action="history-day" data-value="${date}" aria-pressed="${date===historyDate}" aria-label="${friendly(date)}${plans.length?', '+escape(plans.map(p=>p.title).join(', ')):''}">
    <span>${day}</span>${plans.length?`<small>${escape(plans[0].occasion?.name.replace(/^우리 /,'')??plans[0].title)}</small>${plans.length>1?`<small>+${plans.length-1}</small>`:''}`:''}
   </button>`;
 }).join('');
 const selected=byDay.get(historyDate)??[];
 return heading('우리가 함께한 날들','',true)+`
  <section class="history-calendar" aria-label="지난 데이트 달력">
   <div class="calendar-nav">
    <button type="button" class="icon-btn" data-action="history-prev" aria-label="이전 달">${icon('left')}</button>
    <h2>${year}년 ${month}월</h2>
    <button type="button" class="icon-btn" data-action="history-next" aria-label="다음 달">${icon('right')}</button>
   </div>
   <div class="history-grid">${names.map(name=>`<span class="weekday">${name}</span>`).join('')}${cells}</div>
  </section>
  <section class="stack date-history">
   <h2 class="section-label">${friendly(historyDate)}</h2>
   ${historyDate<=localDay()?btn('이날 기록하기','new-memory','primary full'):''}
   ${selected.length?selected.map(memoryCard).join(''):panel('<p>이 날에는 데이트 기록이 없어요.</p>')}
  </section>`;
}
function memoryPhoto(photo, className, alt='데이트 사진') {
 if (!isPhoto(photo)) return '';
 return `<img class="${className}" src="${photoUrl(photo)}" alt="${alt}" loading="lazy" onerror="this.hidden=true">`;
}
// The saved photos in one row under the date, first saved on the left, never wrapping (owner, 2026-12-21);
// a tap opens that photo large, see openViewer. An older record with more than the row holds shows +N on the last.
function memoryPhotos(plan) {
 const list=(plan.memory?.photos??[]).filter(isPhoto),row=list.slice(0,PHOTO_LIMIT),more=list.length-row.length;
 if (!row.length) return '';
 return `<div class="memory-photos">${row.map((photo,i)=>`<button type="button" class="memory-thumb" data-action="view-photo" data-id="${plan.id}" data-value="${i}" aria-label="사진 ${list.length}장 중 ${i+1}번째 크게 보기">${memoryPhoto(photo,'memory-photo')}${more&&i===row.length-1?`<span class="memory-more">+${more}</span>`:''}</button>`).join('')}</div>`;
}

// A memory already saved (not one being written for the first time), so it can be deleted.
function savedMemory(id){const plan=id&&state.plans.find(plan=>plan.id===id);return Boolean(plan&&(plan.memoryOnly||plan.memory?.photos?.length||plan.memory?.note))}

function memoryCard(plan) {
 const memory=plan.memory??{};
 return `<article class="memory-card">
  <div class="memory-body">
  ${plan.memoryOnly?`<h3 class="memory-title">${escape(plan.title)}</h3>`:planListCard(plan,true)}
  ${memoryPhotos(plan)}
  ${memory.note?`<p class="memory-note">${escape(memory.note)}</p>`:''}
  ${textBtn(memory.photos?.length||memory.note?'추억 편집':'사진·메모 남기기','edit-memory',`data-id="${plan.id}"`)}
  </div>
 </article>`;
}

// Photo viewer: one memory's photos, large, over everything. Closed by its button, a tap beside the photo,
// Escape or the Android back button; a sideways swipe or the arrows move between photos.
let viewer=null;
function viewerPhotos(){return (state.plans.find(p=>p.id===viewer?.id)?.memory?.photos??[]).filter(isPhoto)}
function renderViewer(){
 const list=viewerPhotos();if(!list.length){closeViewer();return}
 viewer.index=Math.max(0,Math.min(viewer.index,list.length-1));const i=viewer.index,n=list.length;
 $('#viewer').innerHTML=`<img class="viewer-photo" src="${photoUrl(list[i])}" alt="데이트 사진 ${i+1}/${n}"><button type="button" class="viewer-btn viewer-close" data-action="viewer-close" aria-label="닫기">${icon('close')}</button>${n>1?`<button type="button" class="viewer-btn viewer-prev" data-action="viewer-move" data-value="-1" aria-label="이전 사진"${i?'':' disabled'}>${icon('left')}</button><button type="button" class="viewer-btn viewer-next" data-action="viewer-move" data-value="1" aria-label="다음 사진"${i<n-1?'':' disabled'}>${icon('right')}</button><p class="viewer-count">${i+1} / ${n}</p>`:''}`;
}
function openViewer(id,index){viewer={id,index};renderViewer();if(viewer&&!$('#viewer').open)$('#viewer').showModal()}
function closeViewer(){if($('#viewer').open)$('#viewer').close()}
function moveViewer(step){if(!viewer)return;const n=viewerPhotos().length,i=viewer.index+step;if(i<0||i>=n)return;viewer.index=i;renderViewer()}

function picnicSuggestions(plan) {
 if (plan.type !== '피크닉') return '';
 return `<section class="picnic-suggestions" aria-labelledby="picnic-suggestions-title">
  <h2 id="picnic-suggestions-title" tabindex="-1">이번 피크닉에 더 챙길 것</h2>
  <p class="small muted">해당하는 옵션을 누르면 준비물에 추가돼요.</p>
  <div class="picnic-options">${picnicOptions.map(option => {
   const missing = missingPicnicItems(plan, option.id);
   return `<button type="button" class="picnic-option" data-action="add-picnic-option" data-id="${option.id}" ${missing.length ? '' : 'disabled'}>
    <span>${option.label}</span><small>${missing.length ? missing.join(' · ') : '✓ 목록에 있어요'}</small>
   </button>`;
  }).join('')}</div>
 </section>`;
}

function prep(){
 const p=current();
 if(!p){
  const sorted=[...state.plans].sort((a,b)=>a.dateTime.localeCompare(b.dateTime));
  const now=new Date();
  const upcoming=sorted.filter(plan=>!isHistoryEntry(plan,now));
  return heading('데이트 준비','',true)+`<div class="stack">
   ${upcoming.length?nextDateHero(upcoming[0]):''}
   ${upcoming.length?`<button type="button" class="btn primary full ann-add" data-action="new-plan">${icon('plus')}새 데이트 준비하기</button>`:''}
   ${upcoming.length>1?`<h3 class="section-label">그다음 데이트 <span>${upcoming.length-1}</span></h3>${upcoming.slice(1).map(p=>planListCard(p)).join('')}`:''}
   ${upcoming.length?'':`<section class="panel empty-panel"><div class="empty-art" aria-hidden="true">${['피크닉','영화관','숙박 여행'].map(t=>dateMascot(t,'empty-mascot')).join('')}</div><h2>아직 예정된 데이트가 없어요</h2><p class="muted">피크닉, 영화관, 여행까지. 만날 날을 정하면 준비 목록을 만들어 드릴게요.</p><div class="suggest"><p class="small muted">이런 데이트는 어때요?</p><div class="suggest-chips">${SUGGESTED_TYPES.map(t=>`<button type="button" class="chip" data-action="new-plan-type" data-value="${t}">${t}</button>`).join('')}</div></div></section><button type="button" class="btn primary full ann-add" data-action="new-plan">${icon('plus')}새 데이트 준비하기</button>`}
   <div class="template-link">${textBtn('유형별 기본 준비물 편집','template')}<p class="small muted">다음 데이트부터 우리만의 목록으로 시작해요.</p></div>
  </div>`;
 }
 const remaining=p.items.filter(i=>!i.checked),allDone=p.items.length>0&&!remaining.length;
 const items=(showRemaining?remaining:[...p.items]).sort((a,b)=>Number(a.checked)-Number(b.checked)||Number(b.important)-Number(a.important));
 return `<div class="detail-topbar">
  <button class="back-link" data-action="plan-list">${icon('left')} ${openedFromHistory?'함께한 날':'일정 목록'}</button>
  <div class="detail-actions">
   ${textBtn('이 데이트 삭제하기','delete-plan')}
   <button class="icon-btn" data-action="plan-menu" aria-label="데이트 더보기">${icon('more')}</button>
  </div>
 </div>
  <header class="checklist-heading"><p class="eyebrow">${escape(p.type)}</p><h1>${escape(p.title)}</h1><button type="button" class="schedule-chip" data-action="edit-plan" aria-label="날짜·시간 수정, 지금은 ${friendly(p.dateTime.slice(0,10))} ${planTime(p.dateTime)}">${icon('calendar')}<span class="schedule-chip-when">${friendly(p.dateTime.slice(0,10))} ${planTime(p.dateTime)}</span><span class="schedule-chip-edit">${icon('edit')}바꾸기</span></button><p class="subtitle">${allDone?'준비 끝! 즐거운 데이트 하고 와요.':'하나씩 챙기고, 가볍게 떠나요.'}</p></header>
  <div class="stack"><div class="checklist-progress">${progress(p)}</div>
   ${picnicSuggestions(p)}
   <div class="item-filters" role="group" aria-label="준비물 표시"><button data-action="items-all" aria-pressed="${!showRemaining}">전체 ${p.items.length}</button><button data-action="items-remaining" aria-pressed="${showRemaining}">남은 준비물 ${remaining.length}</button></div>
   ${!p.items.length?panel('<p>필요한 준비물을 하나 추가해볼까요?</p>'):showRemaining&&!items.length?panel(`<h2>✓ 모두 챙겼어요</h2><p>이제 만날 시간만 기다리면 돼요.</p>${textBtn('전체 준비물 보기','items-all')}`):''}
   ${items.map(i=>`<div class="item ${i.checked?'checked':''}">
    <button type="button" class="check-item" role="checkbox" aria-checked="${i.checked}" aria-label="${escape(i.title)} 준비 상태" data-action="check" data-id="${i.id}">
     <span class="checkbox-drawing">${i.checked?icon('check'):''}</span>
     <span class="item-text"><strong>${i.important?'☆ ':''}${escape(i.title)}</strong><small>${i.checked?'✓ 챙겼어요':'아직 준비 중'}</small>${i.note?`<small>${escape(i.note)}</small>`:''}</span>
    </button>
    <button type="button" class="icon-btn" data-action="edit-item" data-id="${i.id}" aria-label="${escape(i.title)} 수정">${icon('edit')}</button>
   </div>`).join('')}
   ${btn('준비물 추가','new-item','outline full')}
   ${!NATIVE&&p.items.length?`<div class="template-link">${textBtn('이 준비물 목록 저장하기','save-list')}<p class="small muted">다음 ‘${escape(p.type)}’부터 이 목록으로 시작해요.</p></div>`:''}
  </div>`;
}
const webNotice=!NATIVE?'':'<p class="info">알림은 이 휴대폰에 예약돼요. 처음 켤 때 알림 권한을 허용해 주세요.</p>';
// Top card: the basket, both names, days together and the way to the next 100일·주년.
function annHero(s,today){
 if(!s.start)return `<section class="ann-hero"><img class="ann-mascot" src="./picnic-basket.webp" alt="" width="88" height="88"><h2>우리의 첫날을 알려주세요</h2>${btn('만난 날짜 등록','profile','primary')}</section>`;
 const goal=milestone(state,today),me=s.me||'나',partner=s.partner||'소중한 사람';
 const bar=goal?`<div class="ann-goal"><div class="ann-bar" role="progressbar" aria-label="${escape(goal.title)}까지" aria-valuemin="0" aria-valuemax="${goal.target}" aria-valuenow="${Math.max(0,goal.now)}"><span style="width:${goal.ratio*100}%"><i class="ann-heart" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 20.6 10.6 19.3C5.6 14.8 2.3 11.8 2.3 8.1 2.3 5.1 4.6 2.8 7.6 2.8c1.7 0 3.3.8 4.4 2 1.1-1.2 2.7-2 4.4-2 3 0 5.3 2.3 5.3 5.3 0 3.7-3.3 6.7-8.3 11.2z"/></svg></i></span></div><div class="ann-goal-ends" aria-hidden="true"><span>${Math.max(0,goal.now)}일</span><span>${escape(goal.title)}</span></div><p>${goal.left?`${escape(goal.title)}까지 ${goal.left}일 남았어요`:`오늘이 ${escape(goal.title)}이에요`}</p></div>`:'';
 return `<section class="ann-hero" aria-label="함께한 날"><img class="ann-mascot" src="./picnic-basket.webp" alt="" width="88" height="88"><p class="ann-names"><span>${escape(me)}</span>${icon('heart')}<span>${escape(partner)}</span></p><h2>함께한 지 <strong>${together(s.start,today)}일</strong></h2><button type="button" class="ann-start" data-action="profile">만난 날 · ${friendly(s.start)}${icon('edit')}</button>${bar}</section>`;
}
function annCard(a,today,first){
 const kind=a.key.startsWith('custom')?(a.title.includes('생일')?'cake':'heart'):'celebration';
 return `<button type="button" class="ann-card${first?' next':''}" data-action="edit-ann" data-key="${a.key}"><span class="ann-dday">${a.date===today?'오늘':'D-'+(dayNumber(a.date)-dayNumber(today))}</span><span class="ann-body"><strong>${icon(kind,'ann-type')}<span>${escape(a.title)}</span></strong><span class="ann-date">${friendly(a.date)}</span><span class="ann-meta">${reminding()?`<span>${icon('bell')}${a.notify?(state.settings.weekBefore&&dayNumber(a.date)-dayNumber(today)>=7?'알림 켜짐 · 일주일 전과 당일':'알림 켜짐 · 당일 오전 9시'):'알림 꺼짐'}</span>`:''}${a.note?`<span class="ann-note">${icon('note')}<span>${escape(a.note)}</span></span>`:''}</span></span>${icon('edit','ann-edit')}</button>`;
}
function ann(){const s=state.settings,today=localDay(),upcoming=occasions(state,today),past=state.anniversaries.filter(a=>!a.annual&&a.date<today);return heading('기념일','',true)+`<div class="stack">`+annHero(s,today)+`<button type="button" class="btn primary full ann-add" data-action="new-ann">${icon('plus')}생일·기념일 추가</button>`+(!upcoming.length?panel('<p>다가오는 기념일이 없어요.</p><p>생일이나 함께 기억하고 싶은 날을 추가해 보세요.</p>'):`<h3 class="section-label">다가오는 기념일 <span>${upcoming.length}</span></h3><div class="ann-list">${upcoming.map((a,i)=>annCard(a,today,i===0)).join('')}</div>`)+(past.length?'<h3 class="section-label">지난 기념일</h3>'+past.sort((a,b)=>b.date.localeCompare(a.date)).map(a=>textBtn(a.title+' · '+friendly(a.date)+' · 수정','edit-ann',`data-key="custom${a.id}"`)).join(''):'')+'</div>'}
// Home's photo card starts on the same line as the first card of the other tabs, measured on the phone itself after each
// layout: on a Galaxy it was still about 7px lower than 데이트 준비's (2026-12-22) where a browser showed none. Only the space
// under the logo row changes (--home-shift); the logo and the settings button stay where they are.
let homeShift=0;
function alignHome(){
 const pages=$$('.page'),heading=pages[0]?.querySelector('.home-heading'),card=pages[0]?.querySelector('.home-couple');
 const target=pages[1]?.querySelector('.stack>.prep-hero')??pages[2]?.querySelector('.ann-hero');
 if(!heading||!card||!target)return;
 const top=(el,page)=>el.getBoundingClientRect().top-page.getBoundingClientRect().top+page.scrollTop;
 heading.style.setProperty('--home-shift',homeShift+'px');
 const next=Math.max(-24,Math.min(24,homeShift+top(target,target.closest('.page'))-top(card,pages[0])));
 if(Math.abs(next-homeShift)>0.1){homeShift=Math.round(next*100)/100;heading.style.setProperty('--home-shift',homeShift+'px')}
}
function render(){const positions=$$('.page').map(p=>p.scrollTop);if(welcomeView){renderWelcome();return}$('#app').innerHTML=`<div class="pager" aria-label="앱 화면">${[home(),prep(),ann(),dateHistory(),...(NATIVE?[]:[inquiryPage()])].map((html,i)=>`<section class="page" aria-label="${labels[i]}" tabindex="0">${html}</section>`).join('')}</div><nav class="bottom-nav" aria-label="주요 화면" role="tablist"><span class="nav-pill" aria-hidden="true"></span>${labels.map((label,i)=>`<button role="tab" class="nav-item" data-action="tab" data-page="${i}" aria-selected="${active===i}" aria-label="${label}"><span class="nav-icon">${icon(icons[i])}</span><span>${label}</span></button>`).join('')}</nav>`;clearTimeout(scrollTimer);navTarget=null;touching=false;const pager=$('.pager');pager.scrollLeft=active*pager.clientWidth;measureNav();alignHome();requestAnimationFrame(alignHome);$$('.page').forEach((p,i)=>{p.scrollTop=positions[i]||0});pager.addEventListener('scroll',()=>{followPager(pager);settleSoon(pager)},{passive:true});pager.addEventListener('touchstart',()=>{touching=true;navTarget=null},{passive:true});for(const end of ['touchend','touchcancel'])pager.addEventListener(end,e=>{touching=e.touches.length>0;settleSoon(pager)},{passive:true});}
// ---------- 문의 (web app, web-inquiry.js) ----------
// What is being written outlives a reload, until it is sent. status: '', 'sending', 'sent', 'failed'.
const INQUIRY_DRAFT='chaeng-webapp-inquiry';
const newInquiry=()=>({id:uid(),kind:KINDS[0],text:'',email:'',website:'',open:true});
paths.bug='M8 9h8v6a4 4 0 0 1-8 0z M9 9a3 3 0 0 1 6 0 M4 13h4 M16 13h4 M5 19l3.5-2.5 M19 19l-3.5-2.5 M5 7l3.5 2.5 M19 7l-3.5 2.5 M12 11v7';
paths.idea='M9 18h6 M10 21h4 M8.5 15a6 6 0 1 1 7 0c-.6.5-.8 1-.8 1.5H9.3c0-.5-.2-1-.8-1.5';
paths.chat='M4 5h16v11H11l-5 4v-4H4z M8 9h8 M8 12h5';
const KIND_INFO={'버그':['bug','안 되거나 이상한 점을 알려 주세요'],'기능 제안':['idea','있었으면 하는 기능을 들려주세요'],'기타':['chat','하고 싶은 말을 남겨 주세요']};
// inquiryKind: the tile that is open; writing: its form shows in place of the list. posts: null until read, 'failed', or the list.
let inquiryKind=null,writing=false,posts=null,postsAt=0;
let inquiry=newInquiry(),inquiryStatus='',inquiryNote='';
if(!NATIVE)try{const kept=JSON.parse(sessionStorage.getItem(INQUIRY_DRAFT));if(kept&&KINDS.includes(kept.kind)&&['id','text','email'].every(k=>typeof kept[k]==='string'))inquiry={...inquiry,open:kept.open!==false,id:kept.id,kind:kept.kind,text:kept.text,email:kept.email}}catch{}
function keepInquiry(){try{if(inquiry.text||inquiry.email)sessionStorage.setItem(INQUIRY_DRAFT,JSON.stringify(inquiry));else sessionStorage.removeItem(INQUIRY_DRAFT)}catch{}}
function inquiryPage(){
 if(!inquiryKind)return heading('문의','',true)+`<div class="inquiry-tiles">${KINDS.map((kind,i)=>`<button type="button" class="inquiry-tile tile-${i}" data-action="inquiry-open" data-value="${kind}"><span class="tile-icon">${icon(KIND_INFO[kind][0])}</span><span class="tile-copy"><strong>${kind}</strong><small>${KIND_INFO[kind][1]}</small></span>${icon('right')}</button>`).join('')}</div>`;
 const top=`<button type="button" class="back-link" data-action="inquiry-back">${icon('left')}${writing&&RECEIVER?`${inquiryKind} 목록`:'문의'}</button>`+heading(writing&&RECEIVER?`${inquiryKind} 쓰기`:inquiryKind,'',true);
 if(!RECEIVER)return top+inquiryForm()+'<p class="small muted inquiry-soon">다른 사람들이 쓴 글 보기는 준비 중이에요.</p>';
 if(writing)return top+inquiryForm();
 return top+`<div class="inquiry"><p class="muted">${KIND_INFO[inquiryKind][1]}</p>${btn('글 쓰기','inquiry-write','primary full')}<h3 class="section-label">다른 사람들이 쓴 글</h3><div class="post-list" data-posts>${postsHtml()}</div></div>`;
}
function postsHtml(){
 if(posts===null)return'<p class="muted" role="status">불러오는 중…</p>';
 if(posts==='failed')return`<p class="muted" role="status">글을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.</p>${btn('다시 불러오기','inquiry-reload','outline full')}`;
 return posts.filter(p=>p.kind===inquiryKind).map(p=>`<article class="post"><p>${escape(p.text)}</p><small>${friendly(p.day)}</small></article>`).join('')||'<p class="muted">아직 공개된 글이 없어요. 첫 글을 남겨 주세요.</p>';
}
// Read when a tile is opened, at most every five minutes. Only the list is drawn again, never a form someone is writing in.
async function loadPosts(again=false){
 if(!RECEIVER||!again&&Array.isArray(posts)&&Date.now()-postsAt<5*60*1000)return;
 const draw=()=>{const list=$('[data-posts]');if(list)list.innerHTML=postsHtml()};
 if(!Array.isArray(posts)){posts=null;draw()}
 try{posts=await readPosts();postsAt=Date.now()}catch(problem){console.warn(problem);if(!Array.isArray(posts))posts='failed'}
 draw();
}
function showInquiry(kind,write=false){
 inquiryKind=kind;writing=write;if(kind){inquiry.kind=kind;keepInquiry()}
 if(inquiryStatus==='sent'){inquiry={...newInquiry(),kind:kind??KINDS[0]};inquiryStatus=''}
 drawInquiry();const page=$$('.page')[4];if(page)page.scrollTop=0;
}
function inquiryForm(){
 const info=senderInfo(),sending=inquiryStatus==='sending',q=inquiry,byMail=!RECEIVER;
 if(inquiryStatus==='sent')return`<div class="inquiry"><div class="inquiry-result" role="status"><strong>글을 보냈어요</strong><p>${q.open?'운영자가 확인한 뒤 목록에 공개돼요.':'운영자만 볼 수 있어요.'} ${q.email.trim()?`답장이 필요하면 ${escape(q.email.trim())}로 보낼게요.`:''}</p></div>${btn('목록으로','inquiry-back','outline full')}</div>`;
 return`<div class="inquiry">
  <label class="field"><span>내용</span><textarea data-inquiry="text" maxlength="${TEXT_LIMIT}" rows="6"${sending?' readonly':''}>${escape(q.text)}</textarea></label><span class="inquiry-count" data-inquiry-count>${q.text.length}/${TEXT_LIMIT}</span>
  ${byMail?'':`${toggle('다른 사람에게도 보이기',q.open,'open','inquiry-flag')}<p class="small muted">켜 두면 운영자가 확인한 뒤 내용과 날짜만 공개돼요. 이름, 연락처 같은 개인정보는 적지 말아 주세요.</p><label class="field"><span>답장받을 이메일 (선택, 공개되지 않아요)</span><input data-inquiry="email" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" maxlength="100" value="${escape(q.email)}"${sending?' readonly':''}></label>`}
  <label class="inquiry-trap" aria-hidden="true">비워 두세요<input data-inquiry="website" tabindex="-1" autocomplete="off" value=""></label>
  <div class="inquiry-info"><strong>함께 보내는 정보</strong><p>챙겼어? ${escape(info.version)}<br>${escape(info.device)}</p><p>데이트 기록, 사진, 애칭, 노트는 보내지 않아요.</p></div>
  ${inquiryStatus==='failed'?`<div class="inquiry-result" role="alert"><strong>보내지 못했을 수 있어요</strong><p>${escape(inquiryNote)} 쓴 글은 그대로 있어요.</p>${btn('이메일로 보내기','inquiry-mail','outline full')}${btn('내용 복사하기','inquiry-copy','outline full')}</div>`:''}
  <p class="error" data-inquiry-error role="alert" hidden></p>
  ${byMail?btn('이메일로 보내기','inquiry-mail','primary full')+btn('내용 복사하기','inquiry-copy','outline full'):btn(sending?'보내는 중…':inquiryStatus==='failed'?'다시 보내기':'보내기','inquiry-send','primary full',sending?'disabled':'')}
  ${byMail?`<p class="small muted">메일 앱에서 확인한 뒤 보내요. 메일 앱이 열리지 않으면 내용을 복사해 쓰는 메일 앱에서 ${MAIL}으로 보내 주세요.</p>`:''}${textBtn('개인정보 처리방침','inquiry-privacy')}</div>`;
}
function drawInquiry(){if(!welcomeView)render()}
if(!NATIVE)document.addEventListener('change',e=>{if(e.target.dataset.inquiryFlag){inquiry[e.target.dataset.inquiryFlag]=e.target.checked;keepInquiry()}});
function inquiryBlocked(){const problem=inquiryProblem(inquiry),el=$('[data-inquiry-error]');if(problem&&el){el.textContent=problem;el.hidden=false;el.scrollIntoView({block:'nearest'})}return Boolean(problem)}
async function submitInquiry(){
 if(inquiryStatus==='sending'||inquiryBlocked())return;
 inquiryStatus='sending';drawInquiry();
 try{
  await sendInquiry({...inquiry,text:inquiry.text.trim(),email:inquiry.email.trim(),...senderInfo()});
  inquiryStatus='sent';try{sessionStorage.removeItem(INQUIRY_DRAFT)}catch{}
 }catch(problem){
  console.warn(problem);inquiryStatus='failed';
  inquiryNote=navigator.onLine===false?'인터넷에 연결되어 있지 않아요.':problem?.code==='BUSY'?'지금 문의가 많아요. 잠시 뒤에 다시 보내 주세요.':'잘 받았는지 확인하지 못했어요.';
 }
 drawInquiry();
}
function mailInquiry(){if(!inquiryBlocked())location.href=mailLink(inquiry,senderInfo())}
async function copyInquiry(){if(inquiryBlocked())return;try{await navigator.clipboard.writeText(mailText(inquiry,senderInfo()));toast('문의 내용과 받는 주소를 복사했어요.')}catch{toast('복사하지 못했어요. 내용을 길게 눌러 복사해 주세요.')}}
// A tab always opens at the top: the page being left goes back up while it is out of view (owner, 2026-12-21).
function setActivePage(page){if(page!==active){const pages=$$('.page'),pager=$('.pager');if(pager)resetHidden(pager);else if(pages[active])pages[active].scrollTop=0;}active=page;}
function syncNav(page=active){$$('.nav-item').forEach((n,i)=>{const on=String(i===page);if(n.getAttribute('aria-selected')!==on)n.setAttribute('aria-selected',on)})}
// The mark on the bottom bar sits where the pages are, on every frame, whether they move by a finger, a flick or a tap
// (owner, 2026-12-22). Newer WebViews tie it to the scroll itself in style.css; this does the same for the others. The
// picked-out tab is the one a tap is heading for, or else the nearest page. Which page is `active` is settled at the end.
let touching=false;
function followPager(pager){
 const width=pager.clientWidth,pill=$('.nav-pill');
 if(!width||!pill||pager!==$('.pager'))return;
 resetHidden(pager);
 pill.style.transform=`translateX(calc(var(--step)*${pager.scrollLeft/width}))`;
 syncNav(navTarget??Math.max(0,Math.min(labels.length-1,Math.round(pager.scrollLeft/width))));
}
// A page goes back to its top only while it is wholly out of view, at once and without animation: a page that is leaving
// keeps its place as long as any of it shows, and one that comes back is at its top from its first frame (owner, 2026-12-22).
// Where each page really is on screen decides it: a page is often a fraction of a pixel wider than clientWidth says (411.43px
// on a 1080px phone at 2.625), so counting in clientWidths left the page just left 'in view' for good (Galaxy, 2026-12-22).
// Under 1px of it showing is out of view: that is the page's empty side padding.
function pageHidden(page,view){const r=page.getBoundingClientRect();return r.right<=view.left+1||r.left>=view.right-1}
function resetHidden(pager){const view=pager.getBoundingClientRect();if(!view.width)return;$$('.page').forEach(page=>{if(page.scrollTop&&pageHidden(page,view))page.scrollTo({top:0,behavior:'instant'})})}
function measureNav(){
 const pill=$('.nav-pill'),icons=$$('.nav-icon'),pager=$('.pager');
 if(!pill||!pager)return;
 const bar=pill.parentElement.getBoundingClientRect(),[a,b]=icons.map(i=>i.getBoundingClientRect());
 pill.style.cssText=`--last:${labels.length-1};--step:${b.left-a.left}px;left:${a.left-bar.left-2}px;top:${a.top-bar.top-1}px;width:${a.width+4}px;height:${a.height+2}px`;
 followPager(pager);
}
// While a tab tap is still sliding (navTarget), the tapped tab is the truth: a pause on the way must not put an
// earlier page back as the selected one (fast taps on Android, 2026-12-21). A finger on the pages takes over.
let navTarget=null;
function settleSoon(pager,from=-1,still=0){clearTimeout(scrollTimer);scrollTimer=setTimeout(()=>{
 if(pager!==$('.pager')||!pager.clientWidth)return;
 const left=pager.scrollLeft;
 // A finger still on the pages may turn back.
 if(touching){settleSoon(pager);return}
 const page=navTarget??Math.round(left/pager.clientWidth),goal=page*pager.clientWidth;
 if(Math.abs(left-goal)>4){
  still=left===from?still+1:0;
  // The slide stopped short (about half a second without moving): finish it, so page and tab always match.
  if(still>=8){pager.scrollTo({left:goal,behavior:'instant'});navTarget=null;}
  settleSoon(pager,left,still);return;
 }
 navTarget=null;setActivePage(page);syncNav();
},60)}
function go(page){touching=false;setActivePage(page);syncNav();const pager=$('.pager');if(!pager)return;navTarget=page;resetHidden(pager);pager.scrollTo({left:page*pager.clientWidth,behavior:reduced()?'instant':'smooth'});settleSoon(pager)}
function resetPrepScroll(){const page=$$('.page')[1];if(page)page.scrollTop=0}
function current(){return state.plans.find(p=>p.id===selected)}
function uid(){return crypto.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2)}
function context(){return modal?.data??welcomeDraft}
function dateChoice(label,key,max=''){const value=context()[key]||'',open=picker?.field===key;return `<button type="button" class="choice" data-action="date-open" data-field-name="${key}" data-max="${max}" aria-expanded="${open}"><span class="choice-symbol">${icon('calendar')}</span><span class="choice-text"><small>${escape(label)}</small><strong>${friendly(value)}</strong></span>${icon(open?'up':'down')}</button>${open?calendarHtml():''}`}
function calendarHtml(){const today=localDay(),y=picker.year,m=picker.month,month=`${y}-${String(m).padStart(2,'0')}`,selectedDate=context()[picker.field],max=picker.max,maxYear=max?Number(max.slice(0,4)):Number(today.slice(0,4))+20;let body='';if(picker.mode==='years'){body=`<div class="calendar-options" data-years>${Array.from({length:maxYear-1899},(_,i)=>1900+i).map(v=>`<button type="button" data-action="cal-year" data-value="${v}" class="${v===y?'active':''}">${v}년</button>`).join('')}</div>`}else if(picker.mode==='months'){body=`<div class="calendar-options">${Array.from({length:12},(_,i)=>i+1).map(v=>`<button type="button" data-action="cal-month" data-value="${v}" ${max&&`${y}-${String(v).padStart(2,'0')}`>max.slice(0,7)?'disabled':''} class="${v===m?'active':''}">${v}월</button>`).join('')}</div>`}else{const offset=new Date(y,m-1,1).getDay(),count=daysIn(y,m);body=`<div class="calendar-scroll"><div class="calendar-grid">${['일','월','火','수','목','금','토'].map(d=>`<span class="weekday">${d==='火'?'화':d}</span>`).join('')}${Array.from({length:Math.ceil((offset+count)/7)*7},(_,i)=>{const day=i-offset+1;if(day<1||day>count)return'<span class="day"></span>';const value=`${month}-${String(day).padStart(2,'0')}`;return `<span class="day"><button type="button" data-action="cal-day" data-value="${value}" aria-label="${friendly(value)}" aria-pressed="${value===selectedDate}" ${max&&value>max?'disabled':''} class="${value===selectedDate?'selected ':''}${value===today?'today':''}">${day}</button></span>`}).join('')}</div></div>`}const weekend=new Date().getDay(),quick=max?[]:[['오늘',today],['내일',addDays(today,1)],['이번 주말',addDays(today,(6-weekend+7)%7)]];return `${quick.length?`<div class="chips">${quick.filter(([,d])=>!max||d<=max).map(([label,date])=>`<button type="button" class="chip" data-action="cal-day" data-value="${date}">${label}</button>`).join('')}</div>`:''}<div class="calendar"><div class="calendar-head"><button type="button" class="icon-btn" data-action="cal-prev" aria-label="이전 달" ${y===1900&&m===1?'disabled':''}>${icon('left')}</button><button type="button" data-action="cal-years">${y}년 ${icon('down')}</button><button type="button" data-action="cal-months">${m}월 ${icon('down')}</button><button type="button" class="icon-btn" data-action="cal-next" aria-label="다음 달" ${month>=`${maxYear}-${max?max.slice(5,7):'12'}`?'disabled':''}>${icon('right')}</button></div>${body}</div>`}
function typeCard(type,title,desc){return `<button type="button" class="type-card ${type===title?'active':''}" data-action="type" data-value="${title}" aria-pressed="${type===title}"><div>${dateMascot(title,'type-mascot')}${type===title?icon('circle','selected-icon'):''}</div><strong>${title}</strong><small>${desc}</small></button>`}
function typeChoices(type){return`<h3>이번엔 어떤 하루인가요?</h3><div class="type-grid">${typeInfo.filter(([title])=>title!==CUSTOM_DATE_TYPE).map(([title,desc])=>typeCard(type,title,desc)).join('')}</div><div class="pack-head"><h3>더 많은 데이트</h3></div><div class="type-grid">${typeCard(type,CUSTOM_DATE_TYPE,'우리만의 준비 목록')}${packInfo.map(([title,desc])=>typeCard(type,title,desc)).join('')}</div>${seasonChoices(type)}`}
// Only the packs in season show here; the rest wait in '모든 시즌 데이트', listed by month.
// In '모든 시즌 데이트' (list=true) a pack starts a date with it; in the date-type choice it is picked like any type.
function seasonCard(type,title,desc,list=false){return list?`<button type="button" class="type-card" data-action="season" data-value="${title}"><div>${dateMascot(title,'type-mascot')}</div><strong>${title}</strong><small>${desc}</small></button>`:typeCard(type,title,desc)}
function seasonChoices(type){const shown=shownSeasons(state,localDay());return`<div class="pack-head"><h3>시즌 데이트</h3></div>${shown.length?`<div class="type-grid">${seasonInfo.filter(([title])=>shown.includes(title)).map(([title,desc])=>seasonCard(type,title,desc)).join('')}</div>`:''}${shown.length<SEASON_TYPES.length?textBtn(`모든 시즌 데이트 보기 (${SEASON_TYPES.length})`,'seasons'):''}`}
// Which 100일·주년 a 기념일 데이트 is for. Choosing one names the date after it and moves a new date to that day; the day can
// then be moved earlier or later and the name stays.
function occasionChoice(d){
 if(d.type!==ANNIVERSARY_TYPE)return'';
 const start=state.settings.start,from=state.plans.find(p=>p.id===d.id)?.dateTime.slice(0,10)??localDay(),list=occasionChoices(start,from,d.occasionCount??6),chosen=d.occasion;
 if(chosen&&!list.some(o=>o.key===chosen.key))list.unshift({...chosen,label:chosen.name.replace(/^우리 /,'')});
 if(!list.length)return'<p class="info">기념일 탭에서 만난 날을 등록하면 100일·주년을 골라 이름으로 남길 수 있어요.</p>';
 return `<section class="occasion-choice" aria-label="어떤 기념일"><h3>어떤 기념일인가요?</h3><div class="occasion-chips">${list.map(o=>{const on=o.key===chosen?.key;return `<button type="button" class="chip${on?' active':''}" data-action="occasion" data-value="${o.key}" aria-pressed="${on}"><strong>${escape(o.label)}</strong><small>${(on?chosen:o).date.replaceAll('-','.')}</small></button>`}).join('')}</div>${start?textBtn('다음 기념일 더 보기','occasion-more'):''}<p class="small muted">${chosen?`‘${escape(chosen.name)}’${chosen.key.startsWith('day')?'로':'으로'} 남아요. 만나는 날은 바꿔도 돼요.`:'고르지 않으면 ‘기념일 데이트’로 남아요.'}</p></section>`;
}
// A new or copied season date whose day already has one: those dates to open or edit, in place of the time and alarms.
function takenSeason(d){return d.id?[]:seasonPlans(state,d.type,d.date)}
function takenSeasonHtml(d,plans){
 return `<p class="info">${Number(d.date.slice(0,4))}년 ${escape(d.type)} 데이트가 이미 ${plans.length>1?plans.length+'개 ':''}있어요. 새로 만들지 않고, 있는 데이트의 시간과 준비물을 고칠 수 있어요.</p>`+
  plans.map(p=>`<button type="button" class="choice" data-action="open-season-plan" data-id="${escape(p.id)}"><span class="choice-symbol">${icon('calendar')}</span><span class="choice-text"><small>${escape(p.title)} · ${friendly(p.dateTime.slice(0,10))}</small><strong>${timeText(p.dateTime.slice(11,16))} · 준비물 보기</strong></span>${icon('right')}</button>${textBtn(reminding()?'시간·알림 수정':'시간 수정','edit-season-plan',`data-id="${escape(p.id)}"`)}`).join('');
}
// The name a date is saved with: its 기념일 when one is chosen; taking that away gives the plain type back.
function planName(d,before){
 const occasion=d.type===ANNIVERSARY_TYPE?cleanOccasion(d.occasion):null;
 return{title:occasion?occasion.name:before?.occasion?d.type:d.title.trim()||d.type,occasion};
}
// On an iPhone the phone's own time wheel, which ticks under the finger: a web app can't make the phone tick by itself (owner, 2026-12-31).
// The real field lies unseen over the button, so a tap opens it.
function timeChoice(time){if(IOS)return `<label class="choice phone-time"><span class="choice-symbol">${icon('clock')}</span><span class="choice-text"><small>몇 시에 만날까요?</small><strong data-time-text>${timeText(time)}</strong></span>${icon('down')}<input type="time" data-phone-time required value="${escape(time)}" aria-label="몇 시에 만날까요?"></label>`;return `<button type="button" class="choice" data-action="time-open" aria-expanded="${timeOpen}"><span class="choice-symbol">${icon('clock')}</span><span class="choice-text"><small>몇 시에 만날까요?</small><strong data-time-text>${timeText(time)}</strong></span>${icon(timeOpen?'up':'down')}</button>${timeOpen?`<div class="time-panel"><p class="small muted">위아래로 밀거나 눌러서 골라요</p><div class="time-adjust">${wheelHtml('hour',time,icon)}<span class="time-colon" aria-hidden="true">:</span>${wheelHtml('minute',time,icon)}</div></div>`:''}`}
if(IOS)document.addEventListener('input',e=>{
 const field=e.target;if(!field.matches?.('[data-phone-time]')||!modal)return;
 // The phone's picker can also empty the field: the time from before stays.
 if(!/^\d{2}:\d{2}$/.test(field.value)){field.value=modal.data.time;return}
 modal.data.time=field.value;$('#sheet [data-time-text]').textContent=timeText(field.value);
});
// The phone puts its picker under the field only where it fits, and over what is above it otherwise (owner, 2026-12-31). So the button
// moves up first: on mousedown, which an iPhone sends once a tap is certain and just before the field gets the focus and the picker.
const PICKER_ROOM=340;
if(IOS){
 const sheet=$('#sheet');let closing=0;
 sheet.addEventListener('mousedown',e=>{
  if(!e.target.matches?.('[data-phone-time]'))return;
  clearTimeout(closing);
  const field=e.target,missing=()=>Math.ceil(PICKER_ROOM-(innerHeight-field.getBoundingClientRect().bottom));
  if(missing()<=0)return;
  sheet.style.setProperty('--time-room',(parseFloat(sheet.style.getPropertyValue('--time-room'))||0)+missing()+'px');sheet.classList.add('time-room');
  // A sheet that is as tall as it can be scrolls instead.
  if(missing()>0)$('#sheet .sheet-body').scrollTop+=missing();
 });
 // A moment later, so a tap that closed the picker still lands on what it was meant for.
 sheet.addEventListener('focusout',e=>{if(e.target.matches?.('[data-phone-time]'))closing=setTimeout(closeTimeRoom,300)});
}
function closeTimeRoom(){const sheet=$('#sheet');sheet.classList.remove('time-room');sheet.style.removeProperty('--time-room')}
// The wheels change the time without drawing the sheet again, so a turning wheel is never replaced.
let timeWheels=null;
function placeTimeWheels(){const panel=$('#sheet .time-panel');timeWheels=panel?mountWheels(panel,{get:()=>modal?.data.time??'12:00',set:time=>{if(!modal)return;modal.data.time=time;$('#sheet [data-time-text]').textContent=timeText(time)}}):null}
function homePhotoField(d){const photo=isPhoto(d.homePhoto)?d.homePhoto:null;return `<div class="home-photo-field">${photo?`<img src="${photoUrl(photo)}" alt="홈 사진">`:`<span class="home-photo-none">${icon('album')}</span>`}<div class="home-photo-copy"><strong>홈 사진</strong><small>${NATIVE?'홈과 잠금화면에':'홈에'} 보여요</small></div><div class="home-photo-actions"><button type="button" class="photo-pill primary" data-action="pick-home-photo">${icon('album')}${photo?'사진 바꾸기':'사진 고르기'}</button>${photo?'<button type="button" class="photo-pill" data-action="remove-home-photo">빼기</button>':''}</div></div>`}
function profileFields(){const d=context();return homePhotoField(d)+field('나는 이렇게 불러주세요','me',d.me,{max:30})+field('연인은 이렇게 불러요','partner',d.partner,{max:30})+dateChoice('사귀기 시작한 날','start',localDay())}
// The first screen keeps its photo right away, as the empty home card does, and shows it.
function setWelcomePhoto(photo){welcomeDraft.homePhoto=state.settings.homePhoto=photo;persist();renderWelcome()}
// iPhone browsers: the way to the home screen comes before the first record is made. The button names are Apple's (iOS 26 and 27).
function installSteps(){
 const step=(n,picture,title,text)=>`<li><span class="install-picture" aria-hidden="true">${picture}</span><p><strong>${n}. ${title}</strong><span>${text}</span></p></li>`;
 if(IOS==='other')return `<ol class="install-steps">${step(1,icon('explore'),'Safari에서 열기','지금은 다른 앱 안에서 열려 있어요. 주소를 복사해 Safari 주소창에 붙여 넣어 주세요.')}${step(2,icon('addHome'),'홈 화면에 추가하기','Safari에서 열면 추가하는 방법을 알려 드려요.')}</ol>${btn('주소 복사하기','copy-address','outline full')}`;
 return `<ol class="install-steps">${step(1,icon('share'),'공유 버튼 누르기','이 버튼이 안 보이면 주소 옆 메뉴 버튼을 누르고 ‘공유’를 골라 주세요.')}${step(2,icon('addHome'),'‘홈 화면에 추가’ 누르기','목록을 위로 밀어 올리면 아래쪽에 있어요.')}${step(3,'<img src="./web-icon-180.png" alt="">','‘추가’ 누르기','‘웹 앱으로 열기’가 보이면 켜 두세요. 이제 홈 화면의 챙겼어?로 열어 주세요.')}</ol>`;
}
const PLACE=IOS==='safari'?'Safari':'이 브라우저';
function renderInstall(){$('#app').innerHTML=`<div class="welcome install"><img class="welcome-logo" src="./picnic-logo.png" alt=""><h1>홈 화면에 추가하고<br>시작해요</h1><p class="muted">기록은 이 휴대폰 안에만 저장돼요. ${PLACE}에서 적은 기록은 홈 화면의 챙겼어?에서 보이지 않고, 한동안 열지 않으면 지워질 수 있어요.</p>${installSteps()}</div><div class="welcome-footer">${textBtn('추가하지 않고 여기서 써 볼게요','install-skip')}</div>`}
function installHtml(){return `<p class="install-lead">홈 화면에서 열면 앱처럼 쓸 수 있고, 오래 열지 않아 기록이 지워질 걱정도 적어요.</p>${installSteps()}<div class="install-move"><strong>여기 적은 기록 옮기기</strong><p>${PLACE}에 적은 기록은 저절로 옮겨지지 않아요. 설정의 ‘백업 내보내기’로 파일을 저장한 뒤, 홈 화면의 챙겼어?를 열어 설정의 ‘백업 불러오기’로 가져와 주세요. 노트와 오늘의 노트는 옮겨지지 않아요.</p></div>`}
async function copyAddress(){try{await navigator.clipboard.writeText(location.origin+location.pathname);toast('주소를 복사했어요.')}catch{toast('복사하지 못했어요. 주소창의 주소를 길게 눌러 복사해 주세요.')}}
function renderWelcome(){if(installView){renderInstall();return}const old=$('.welcome')?.scrollTop||0;$('#app').innerHTML=`<div class="welcome"><img class="welcome-logo" src="./picnic-logo.png" alt=""><strong class="brand-name welcome-brand"><img class="wordmark" src="./wordmark.webp" alt="챙겼어?" width="480" height="164"></strong><h1>우리의 하루를<br>조금 더 다정하게.</h1><p class="muted">작은 준비는 여기 맡겨두세요.<br>애칭과 처음 만난 날은 천천히 알려줘도 좋아요.</p>${profileFields()}${IOS==='app'?'<p class="small muted">Safari에서 쓰던 기록이 있다면, Safari의 챙겼어? 설정에서 백업을 내보낸 뒤 여기 설정에서 불러와 주세요.</p>':''}</div><div class="welcome-footer">${btn('우리의 하루 시작하기','welcome-save','primary full')}</div>`;$('.welcome').scrollTop=old;}
// ---------- 캘린더에 추가 (web app, calendar.js) ----------
// pick: {plan} one date, {key} one anniversary, {} everything coming.
const calendarPick=({plan,key},now=new Date())=>({plans:key?[]:comingPlans(state,now).filter(p=>!plan||p.id===plan),occasions:plan?[]:comingOccasions(state,now).filter(a=>!key||a.key===key)});
const calendarBtn=key=>!NATIVE&&comingOccasions(state).some(a=>a.key===key)?textBtn('캘린더에 추가하기','calendar',`data-key="${escape(key)}"`):'';
function openCalendar(pick,back){
 const s=state.settings,{plans}=calendarPick(pick);
 openSheet('calendar',{pick,back,evening:plans.some(p=>p.evening),twoHours:plans.some(p=>p.twoHours),day:true,week:Boolean(s.weekBefore),names:!s.privateNotifications});
}
function toCalendarHtml(d){
 const{plans,occasions:days}=calendarPick(d.pick),one=plans.length+days.length===1;
 return `<p class="install-lead">${one?`‘${escape((plans[0]??days[0]).title)}’ 일정을 휴대폰 캘린더에 넣어요. 정한 시각에 캘린더가 알려 줘요.`:`다가오는 데이트 ${plans.length}개와 기념일 ${days.length}개를 휴대폰 캘린더에 넣어요. 정한 시각에 캘린더가 알려 줘요.`}</p>`+
  (plans.length?toggle('데이트 전날 저녁 7시에 알리기',d.evening,'evening','draft')+toggle('데이트 2시간 전에 알리기',d.twoHours,'twoHours','draft'):'')+
  (days.length?toggle('기념일 당일 오전 9시에 알리기',d.day,'day','draft')+toggle('기념일 일주일 전 저녁 7시에 알리기',d.week,'week','draft'):'')+
  toggle('일정 이름 보이기',d.names,'names','draft')+
  `<p class="small muted">끄면 이름 없이 ‘약속이 있어요’처럼만 들어가요. 준비물, 메모, 사진은 넣지 않아요.</p>`+
  (IOS?'<p class="small muted">다음 화면에 ‘캘린더’가 보이면 눌러 주세요. 안 보이면 ‘파일에 저장’을 누른 뒤 파일 앱에서 그 파일을 열어 추가해 주세요.</p>':'')+
  `<p class="small muted">여기서 일정을 바꾸거나 지워도 캘린더에는 저절로 반영되지 않아요. 바꿨다면 캘린더에서 지우고 다시 넣어 주세요.</p>`;
}
async function sendCalendar(d){
 const sheet=modal,pick=calendarPick(d.pick);
 if(sheet.loading)return;
 if(!pick.plans.length&&!pick.occasions.length)return error('캘린더에 넣을 다가오는 일정이 없어요.');
 sheet.loading=true;
 // The same choice as the phone app's '알림에 일정 이름 보이기'.
 if(state.settings.privateNotifications===d.names){state.settings.privateNotifications=!d.names;persist()}
 try{
  // Nothing may be waited for before this: the share sheet only opens straight from a tap.
  const result=await shareCalendar(icsText(calendarEvents(pick,d,d.names)));
  if(result==='cancelled'||modal!==sheet)return;
  closeOrBack();toast(result==='downloaded'?'캘린더 파일을 내려받았어요. 파일을 열어 추가해 주세요.':'캘린더 파일을 보냈어요.');
 }catch(problem){console.warn(problem);error('캘린더 파일을 만들지 못했어요. 다시 해 주세요.')}
 finally{sheet.loading=false}
}
function memoryPicker(count,limit){return `<div class="memory-picker"><button type="button" class="memory-photo-pick" id="memory-photo-pick" data-action="pick-memory-photo"><span class="memory-picker-icon">${icon('album')}</span><span class="memory-picker-copy"><strong class="memory-picker-title">사진 선택하기</strong><small>휴대폰에서 고르기</small></span><span class="memory-picker-count">${count}/${limit}장</span></button><input type="file" accept="image/*" id="memory-file" ${limit>1?'multiple':''} hidden></div>`}
// ---------- Closing with something unsaved (web app; owner, 2026-12-31) ----------
// What a sheet held when it opened. One left for another and come back to keeps its first contents, so what was written before still
// counts as unsaved. Only choosing a kind of date isn't worth asking about (a season also sets its day by itself).
function sheetContents(){const{step,kept,back,...d}=modal.data;if(modal.kind==='plan'){if(isSeasonType(d.type))delete d.date;delete d.type}return JSON.stringify(d)}
const ASKING_SHEETS=new Set(['ann','auto','item','memory','plan','profile','template','private-note','today-note']);
const unsaved=()=>!NATIVE&&!modal?.loading&&ASKING_SHEETS.has(modal?.kind)&&modal.first!==sheetContents();
// Asks inside the sheet, which stays as it is underneath. true when it asked (or, asked already, went back to writing).
function askBeforeClosing(){
 if($('#sheet .leave-ask')){keepWriting();return true}
 if(!unsaved())return false;
 document.activeElement?.blur();
 $('#sheet .sheet-body').inert=$('#sheet .sheet-footer').inert=true;
 $('#sheet').insertAdjacentHTML('beforeend',`<div class="leave-ask" role="alertdialog" aria-labelledby="leave-title" aria-describedby="leave-text"><div><strong id="leave-title">저장하지 않고 닫을까요?</strong><p id="leave-text">바꾼 내용은 사라져요.</p>${btn('계속 쓰기','leave-stay','primary full')}${btn('저장하지 않고 닫기','leave-close','outline full')}</div></div>`);
 $('#sheet [data-action="leave-stay"]').focus();
 return true;
}
function keepWriting(){$('#sheet .leave-ask')?.remove();$('#sheet .sheet-body').inert=$('#sheet .sheet-footer').inert=false}
function openSheet(kind,data={}){closeTimeRoom();const from=modal;if(NOTE_SHEETS.has(kind)!==NOTE_SHEETS.has(modal?.kind))void setPrivateScreen(NOTE_SHEETS.has(kind));modal={kind,data:structuredClone(data),optionsOpen:kind==='plan'&&Boolean(data.id)};modal.first=from?.under?.kind===kind?from.under.first:sheetContents();modal.under=data.back&&from?{kind:from.kind,first:from.first}:null;picker=null;timeOpen=false;renderSheet();$('#sheet').showModal();}
function closeSheet(){if(NOTE_SHEETS.has(modal?.kind))void setPrivateScreen(false);modal=null;picker=null;timeOpen=false;$('#sheet').close();$('#sheet').innerHTML='';}
function renderSheet(){if(!modal)return;const old=$('.sheet-body')?.scrollTop||0,d=modal.data;let title='',sub='',html='',saveLabel='저장하기';switch(modal.kind){
case'memory': {
 title='우리의 데이트 추억';
 sub=d.date?friendly(d.date):'';
 const limit=PHOTO_LIMIT,room=limit-d.photos.length;
 html=(d.date?field('데이트 제목','title',d.title,{max:80}):'')+
  (d.photos.length?`<div class="photo-edit">${d.photos.map((photo,i)=>`<figure>${memoryPhoto(photo,'memory-photo',`사진 ${i+1}`)}<button type="button" class="photo-remove" data-action="remove-memory-photo" data-index="${i}" aria-label="사진 ${i+1} 빼기">${icon('close')}</button></figure>`).join('')}</div>`:'')+
  (room>0?memoryPicker(d.photos.length,limit):`<p class="small muted">사진은 ${limit}장까지 담을 수 있어요.</p>`)+
  field('짧은 메모 (120자까지)','note',d.note,{multiline:true,max:120})+
  (savedMemory(d.id)?textBtn('삭제하기','delete-memory'):'');
 break;
}
case'plan-menu':title='데이트 관리';html=(!NATIVE&&comingPlans(state).some(p=>p.id===selected)?textBtn('캘린더에 추가하기','calendar'):'')+textBtn(reminding()?'일정·알림 수정':'일정 수정','edit-plan')+textBtn('이 목록으로 새 데이트 만들기','copy-plan')+textBtn('이 데이트 삭제하기','delete-plan');saveLabel='닫기';break;
case'profile':title='우리의 기록';sub='애칭과 처음 만난 날을 담아두세요.';html=profileFields();break;
case'plan': {
 if(d.step===1){title='어떤 데이트를 준비할까요?';html=typeChoices(d.type);saveLabel='다음';break;}
 title=d.id?reminding()?'일정과 알림':'일정':'언제 만날까요?';
 saveLabel=d.id?'저장하기':'데이트 만들기';
 // No name field (2026-12-20 owner decision): a new date is named after its type; an older date keeps its name.
 const options=toggle('전날 저녁 7시 알림',d.evening,'evening','draft')+
  toggle('데이트 2시간 전 알림',d.twoHours,'twoHours','draft')+webNotice;
 const type=d.id||d.copyId?`<p>${escape(d.type)}${d.copyId?' · 체크 상태를 초기화해 복사해요':''}</p>`:`<div class="plan-type-summary"><span>${dateMascot(d.type,'type-mascot')}</span><strong>${escape(d.type)}</strong>${textBtn('유형 바꾸기','plan-back')}</div>`;
 // A season date is on its day (화이트데이 → 3월 14일): only the time is chosen.
 const season=isSeasonType(d.type);if(season&&!d.id)d.date=seasonDate(d.type,localDay());
 const taken=takenSeason(d);if(taken.length){title='이미 준비한 데이트가 있어요';html=type+takenSeasonHtml(d,taken);saveLabel='닫기';break;}
 html=type+occasionChoice(d)+(season?`<div class="choice fixed"><span class="choice-symbol">${icon('calendar')}</span><span class="choice-text"><small>${escape(d.type)}에 만나요</small><strong>${friendly(d.date)}</strong></span></div>`:dateChoice('우리 언제 만날까요?','date'))+timeChoice(d.time)+
  (!reminding()?'':`<details class="plan-options" ${modal.optionsOpen?'open':''}><summary>추가 설정 <span>알림</span></summary><div>${options}</div></details>`);
 break;
}
case'item':title='준비물 '+(d.id?'수정':'추가');html=field('준비물 이름','title',d.title,{max:100})+field('메모','note',d.note,{multiline:true,max:1000})+toggle('중요한 준비물',d.important,'important','draft')+(d.id?textBtn('이 준비물 삭제','delete-item'):'');break;
case'save-list':title='이 준비물 목록을 저장할까요?';html=`<p>다음 ‘${escape(d.type)}’부터 이 ${d.titles.length}가지로 시작해요. 지금 쓰는 ‘${escape(d.type)}’ 기본 목록은 이 목록으로 바뀌어요.</p><p class="small muted">${d.titles.map(escape).join(' · ')}</p><p class="small muted">이미 만든 다른 데이트는 그대로예요. 준비물 메모와 챙긴 표시는 저장하지 않아요. ‘유형별 기본 준비물 편집’에서 언제든 고치거나 되돌릴 수 있어요.</p>`;break;
case'template':title='기본 준비물 편집';html=templateEditorHtml(d);break;
case'ann':title='기억하고 싶은 날';html=field('이름 · 예: 생일','title',d.title)+dateChoice('날짜','date')+toggle('매년 반복',d.annual,'annual','draft')+annReminder(d)+field('선물·예약 계획','note',d.note,{multiline:true})+webNotice+(d.id?calendarBtn('custom'+d.id):'')+(d.id?textBtn('기념일 삭제','delete-ann'):'');break;
case'auto':title=d.title+' 준비';html=field('선물·예약 계획','note',d.note,{multiline:true})+annReminder(d)+webNotice+calendarBtn(d.key);break;
case'seasons':title='모든 시즌 데이트';html=`<p class="small muted">달마다 모아 두었어요.</p>`+[...new Set(SEASON_TYPES.map(type=>seasonPacks[type].month))].sort((a,b)=>a-b).map(month=>`<div class="pack-head"><h3>${month}월</h3></div><div class="type-grid">${seasonInfo.filter(([title])=>seasonPacks[title].month===month).map(([title,desc])=>seasonCard('',title,desc,true)).join('')}</div>`).join('');saveLabel='닫기';break;
case'note-unlock':title='노트';html=`<div class="private-note-intro">${icon('note')}<p>예전 테스트 앱에서 비밀번호로 잠근 노트예요. 그때 정한 비밀번호를 <strong>한 번만</strong> 넣으면 앞으로는 바로 열려요.<br>맞는 비밀번호를 넣기 전까지 노트는 그대로 보관돼요.</p></div><label class="field"><span>비밀번호</span><input data-field="password" type="password" maxlength="64" autocomplete="off" autocapitalize="off" spellcheck="false" ${modal.loading?'readonly':''} value="${escape(d.password)}"></label>`;saveLabel=modal.loading?'여는 중…':'노트 열기';break;
case'private-note':title='노트';html=noteEditor(d);saveLabel=modal.loading?'저장 중…':'노트 저장';break;
case'today-note':title='오늘의 노트';html=todayEditor(d);saveLabel=modal.loading?'저장 중…':'오늘의 노트 저장';break;
case'settings':title='설정';html=settingsHtml();saveLabel='닫기';refreshNotify();break;
case'calendar':title='캘린더에 추가';html=toCalendarHtml(d);saveLabel='캘린더로 보내기';break;
case'install':title='홈 화면에 추가';html=installHtml();saveLabel='돌아가기';break;
case'legal':{title=LEGAL[d.doc];const doc=legalDocs[d.doc];html=doc?.html??(doc?.failed?'<p>문서를 열지 못했어요. 앱을 다시 열어 주세요.</p>':'<p class="small muted">불러오는 중…</p>');saveLabel=d.back?'돌아가기':'닫기';if(!doc)void loadLegal(d.doc);break;}
case'import':title='백업을 불러올까요?';html=`<p>지금 이 휴대폰의 기록이 백업 파일의 기록으로 바뀌어요. 일정 ${d.state.plans.filter(p=>!p.memoryOnly).length}개, 추억 ${d.state.plans.filter(p=>p.memoryOnly||p.memory).length}개, 기념일 ${d.state.anniversaries.length}개가 들어 있어요.</p><p class="small muted">바꾼 뒤 7일 동안은 설정에서 되돌릴 수 있어요.</p>`;saveLabel='백업으로 바꾸기';break;
case'drive-connect':title='구글 계정으로 백업';html=driveConnectHtml();saveLabel=driveBusy?'구글에 연결하는 중…':'동의하고 계정 고르기';break;
case'drive-first':title='이미 백업이 있어요';html=driveFirstHtml(d);saveLabel='백업 살펴보고 복원하기';break;
case'drive-restore':title='드라이브에서 복원';html=driveRestoreHtml(d);saveLabel=driveRestoreLabel(d);break;
case'drive-off':title='구글 계정 연결 해제';html=driveOffHtml();saveLabel=driveBusy?'처리하는 중…':'연결만 해제하기';break;
case'drive-wipe':title='드라이브 백업을 모두 지울까요?';html=driveWipeHtml();saveLabel=driveBusy?'지우는 중…':'백업 지우고 연결 해제하기';break;
case'undo-restore':title='복원 전으로 되돌릴까요?';html=undoHtml();saveLabel='복원 전으로 되돌리기';break;
case'push-ask':title='잊지 않게 알려 드릴까요?';html=`<p>${d.ann?'기념일 아침에':'데이트 전날 저녁과 2시간 전에'} 휴대폰으로 알려 드려요.</p><p class="small muted">알릴 시각과 이 휴대폰으로 알림을 보낼 주소만 알림 서버에 저장하고, 일정 이름과 기록은 보내지 않아요. 설정에서 언제든 켜고 끌 수 있어요.</p>${btn('나중에','close','text-btn full',pushBusy?'disabled':'')}`;saveLabel=pushBusy?'켜는 중…':'알림 받기';break;
case'confirm':title=d.title;html=`<p>${escape(d.text)}</p>`;saveLabel='삭제';break;
}$('#sheet').innerHTML=`<span class="handle" aria-hidden="true"></span><div class="sheet-heading"><h2 id="sheet-title">${escape(title)}</h2><button class="icon-btn" data-action="close" aria-label="닫기">${icon('close')}</button></div>${sub?`<p class="sheet-subtitle">${sub}</p>`:''}<div class="sheet-body">${html}<p id="form-error" class="error" role="alert" hidden></p></div><footer class="sheet-footer">${btn(saveLabel,modal.kind==='plan-menu'||modal.kind==='settings'||modal.kind==='seasons'||modal.kind==='plan'&&d.step!==1&&takenSeason(d).length?'close':modal.kind==='plan'&&d.step===1?'plan-next':'save','primary full')}</footer>`;$('.sheet-body').scrollTop=old;placeTimeWheels();if(picker?.mode==='years')requestAnimationFrame(()=>{const container=$('[data-years]'),chosen=container?.querySelector('.active');if(chosen)container.scrollTop=Math.max(0,chosen.offsetTop-container.offsetTop-80)});}
// Web app (owner, 2026-12-31): the screen moves to a calendar that opens, with its date above it. Where both don't fit, the
// calendar comes first. A month with more weeks is followed too.
function showCalendar(){
 const calendar=$('#sheet[open] .calendar')??$('.welcome .calendar'),box=calendar?.closest('.sheet-body,.welcome');
 if(NATIVE||!box)return;
 const row=$$('[data-action="date-open"]').find(b=>b.getAttribute('aria-expanded')==='true'),view=box.getBoundingClientRect(),end=calendar.getBoundingClientRect().bottom+12,start=row.getBoundingClientRect().top-12;
 const move=end-start<=box.clientHeight?(start<view.top||end>view.bottom?start-view.top:0):end-view.bottom;
 if(Math.abs(move)>1)box.scrollBy({top:move,behavior:reduced()?'instant':'smooth'});
}
function refreshEditor(){if(modal)renderSheet();else renderWelcome()}
function error(text){const el=$('#form-error');if(el){el.textContent=text;el.hidden=false;el.scrollIntoView({block:'nearest'})}else toast(text)}
// The in-app legal documents: no text selection or copy there (see .policy-doc in style.css); fields elsewhere unaffected.
for(const type of ['selectstart','copy'])document.addEventListener(type,e=>{if(e.target instanceof Element?e.target.closest('.policy-doc'):e.target?.parentElement?.closest('.policy-doc'))e.preventDefault()});
async function saveNewDate(d,id){
 const m=modal;if(m.loading)return;
 const items=defaultList(state,d.type).map((title,i)=>({id:id+'-'+i,title,checked:false,important:false,note:''}));
 const{title,occasion}=planName(d);
 const plans=[...state.plans,{id,title,...(occasion&&{occasion}),type:d.type,dateTime:d.date+'T'+d.time,evening:d.evening,twoHours:d.twoHours,items}];
 m.loading=true;
 const saved=await saveState(JSON.stringify({...state,plans}));
 m.loading=false;
 if(!saved){if(modal===m)error('기록을 저장하지 못했어요. 휴대폰 저장 공간을 확인해 주세요.');return;}
 state.plans=plans;syncWidget();
 if(modal===m){selected=id;showRemaining=false;active=1;closeSheet();}
 render();toast('데이트를 저장했어요.');
 syncReminders(reminders(state));offerPush({plan:id});
}
async function saveSheet(){if(!modal)return;const d=modal.data;let added=null;if(modal.kind==='legal'||modal.kind==='install'){closeOrBack();return}
if(modal.kind==='today-note'){
 const sheet=modal;
 if(sheet.loading)return;
 if(d.day!==localDay()){await expireTodayNote();if(modal===sheet)closeSheet();return}
 const text=d.text.trim().slice(0,TODAY_NOTE_LIMIT);
 sheet.loading=true;renderSheet();
 let saved;
 try{if(text)saved=await saveTodayNote({day:d.day,text});else{await deleteTodayNote();saved=true}}catch{saved=false}
 if(modal!==sheet)return;
 sheet.loading=false;
 if(!saved){renderSheet();return error('오늘의 노트를 저장하지 못했어요. 다시 시도해 주세요.')}
 todayNote=text?{day:d.day,text}:null;
 toast(text?'오늘의 노트를 저장했어요. 내일 0시에 사라져요.':'오늘의 노트를 비웠어요.');closeOrBack();return;
}if(modal.kind==='plan'&&d.step===1){d.step=2;renderSheet();return;}switch(modal.kind){
case'note-unlock':{
 const sheet=modal,password=d.password;
 if(sheet.loading)return;
 if(!password)return error('비밀번호를 입력해 주세요.');
 d.password='';sheet.loading=true;renderSheet();
 let note=null,problem='';
 try{
  const box=await readLockedNote(),opened=await openLockedNote(box,password);
  // Closed meanwhile: nothing is moved.
  if(modal!==sheet)return;
  note=await moveLockedNote(box,opened);
 }catch(reason){problem=reason instanceof WrongPassword?'비밀번호가 맞지 않아요. 노트는 그대로 있어요.':'노트를 옮기지 못했어요. 잠긴 노트는 그대로 있으니 잠시 후 다시 해 주세요.'}
 if(modal!==sheet)return;
 sheet.loading=false;
 if(!note){renderSheet();return error(problem)}
 showNote(note);toast('노트를 옮겼어요. 이제 비밀번호 없이 열려요.');return;
}
case'private-note':{
 const sheet=modal,from=noteFrom,note=cleanNote(d);
 if(sheet.loading)return;
 sheet.loading=true;renderSheet();
 const saved=await savePlainNote(await noteFile(note,from));
 if(modal!==sheet)return;
 if(!saved){sheet.loading=false;renderSheet();return error('노트를 저장하지 못했어요. 다시 시도해 주세요.');}
 closeSheet();render();toast('노트를 저장했어요.');return;
}
case'memory': {
 if(modal.loading)return;
 const existing=state.plans.find(plan=>plan.id===d.id);
 if(d.id&&!existing)return;
 const title=d.date?d.title.trim():existing.title;
 if(!title)return error('데이트 제목을 입력해 주세요.');
 const plan=existing??{id:uid(),memoryOnly:true,dateTime:d.date+'T00:00',items:[]};
 const memory={photos:d.photos,note:d.note.trim().slice(0,120)};
 const updated={...plan,title,memory};
 const plans=existing?state.plans.map(entry=>entry.id===d.id?updated:entry):[...state.plans,updated];
 modal.loading=true;
 const saved=await saveState(JSON.stringify({...state,plans}));
 modal.loading=false;
 if(!saved)return error('저장 공간이 부족해요. 사진을 빼거나 더 작은 사진을 골라주세요.');
 state.plans=plans;
 syncReminders(reminders(state));
 closeSheet();
 render();
 toast('추억을 저장했어요.');
 return;
}
case'profile':Object.assign(state.settings,{me:d.me.trim(),partner:d.partner.trim(),start:d.start,homePhoto:isPhoto(d.homePhoto)?d.homePhoto:null});break;
case'plan':{if(!d.date||!d.time)return error('날짜와 시간을 골라주세요.');if(takenSeason(d).length){renderSheet();return;}const id=d.id||uid();if(d.id){const p=state.plans.find(p=>p.id===id);const{title,occasion}=planName(d,p);Object.assign(p,{title,dateTime:d.date+'T'+d.time,evening:d.evening,twoHours:d.twoHours});if(occasion)p.occasion=occasion;else delete p.occasion}else if(d.copyId){const source=state.plans.find(p=>p.id===d.copyId);const{title,occasion}=planName(d);state.plans.push({...copyPlan(source,id,d.date,d.time),title,evening:d.evening,twoHours:d.twoHours,...(occasion&&{occasion})});added={plan:id}}else{return saveNewDate(d,id);}selected=id;showRemaining=false;active=1;break;}
case'item':{if(!d.title.trim())return error('준비물 이름을 입력해 주세요.');const p=current();if(d.id)Object.assign(p.items.find(i=>i.id===d.id),{title:d.title.trim(),note:d.note.trim(),important:d.important});else p.items.push({...d,id:uid(),title:d.title.trim(),checked:false});break;}
case'save-list':state.templates[d.type]=d.titles;break;
case'template':{const lines=d.lines.split('\n').map(s=>s.trim()).filter(Boolean);if(!lines.length)return error('준비물을 한 가지 이상 적어 주세요.');state.templates[d.type]=lines;break;}
case'ann':{if(!d.title.trim())return error('기념일 이름을 입력해 주세요.');const entry={...d,id:d.id||uid(),title:d.title.trim()};if(d.id)Object.assign(state.anniversaries.find(a=>a.id===d.id),entry);else{state.anniversaries.push(entry);added={ann:entry.id}}break;}
case'calendar':void sendCalendar(d);return;
case'drive-connect':void connectDrive();return;
case'drive-first':openRestore();return;
case'drive-restore':void saveDriveRestore();return;
case'drive-off':void leaveDrive(false);return;
case'drive-wipe':void leaveDrive(true);return;
case'undo-restore':void undoRestore();return;
case'push-ask':void acceptPush(modal);return;
case'auto':state.preferences[d.key]={note:d.note.trim(),notify:d.notify};break;
case'import':{if(modal.loading)return;let incoming=d.state;modal.loading=true;try{incoming=await moveInlinePhotos(d.state,storePhoto)}catch{modal.loading=false;return error('사진을 옮기지 못했어요. 휴대폰 저장 공간을 확인해 주세요.')}const saved=await commitRecords(restoreBackup(state,incoming));if(modal)modal.loading=false;if(!saved)return error('저장 공간이 부족해 불러오지 못했어요. 지금 기록은 그대로 있어요.');if(!NATIVE)backedUp();closeSheet();render();toast('백업을 불러왔어요.');return;}
case'confirm':
 if(d.target==='memory'){
  // A memory made on its own goes with its record; a memory of a prepared date leaves the date and its list.
  const plan=state.plans.find(plan=>plan.id===d.id);
  if(plan?.memoryOnly)state.plans=state.plans.filter(p=>p!==plan);else if(plan)delete plan.memory;
  persist();closeSheet();render();toast('추억을 삭제했어요.');
  return;
 }
 if(d.target==='plan'){
  state.plans=state.plans.filter(plan=>plan.id!==d.id);
  selected=null;
  showRemaining=false;
  if(openedFromHistory)active=historyPage;
  openedFromHistory=false;
  persist();
  closeSheet();
  render();
  resetPrepScroll();
  toast('데이트를 삭제했어요.');
  return;
 }
 if(d.target==='ann')state.anniversaries=state.anniversaries.filter(a=>a.id!==d.id);
 break;
}persist();closeSheet();render();toast('저장했어요.');if(added)offerPush(added);}
document.addEventListener('input',e=>{const input=e.target;if(input.dataset.inquiry){inquiry[input.dataset.inquiry]=input.value;const count=$('[data-inquiry-count]');if(count)count.textContent=`${inquiry.text.length}/${TEXT_LIMIT}`;keepInquiry();return}if(input.dataset.field){context()[input.dataset.field]=input.value;}});
async function resizePhoto(file){
 const bitmap=await createImageBitmap(file);
 try{
  const ratio=Math.min(1,1080/Math.max(bitmap.width,bitmap.height));
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(bitmap.width*ratio));
  canvas.height=Math.max(1,Math.round(bitmap.height*ratio));
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#fff8f0';
  ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
  return canvas.toDataURL('image/jpeg',0.78);
 }finally{bitmap.close();}
}
document.addEventListener('change',async e=>{
 if(e.target.id==='backup-file'){
  const file=e.target.files[0];e.target.value='';
  if(!file)return;
  const restored=readBackup(await file.text());
  if(!restored)return toast('챙겼어? 백업 파일이 아니에요.');
  openSheet('import',{state:restored});
  return;
 }
 if(e.target.id==='home-file'){
  const file=e.target.files[0];e.target.value='';
  if(!file)return;
  let photo;
  try{photo=await storePhoto(await resizePhoto(file))}catch(error){return toast(error?.name==='QuotaExceededError'?'사진을 저장하지 못했어요. 휴대폰 저장 공간을 확인해 주세요.':'이 사진을 열 수 없어요. JPG나 PNG 사진을 골라주세요.')}
  // From the profile sheet the photo waits for 저장하기; from the empty home card it is kept right away.
  if(modal?.kind==='profile'){modal.data.homePhoto=photo;renderSheet();return}
  if(welcomeView){setWelcomePhoto(photo);return}
  state.settings.homePhoto=photo;persist();render();toast('홈에 우리 사진을 넣었어요.');
  return;
 }
 if(e.target.id!=='memory-file'||modal?.kind!=='memory'||modal.loading)return;
 const files=[...e.target.files];
 if(!files.length)return;
 const editor=modal;
 const photoButton=$('#memory-photo-pick'),photoTitle=photoButton?.querySelector('.memory-picker-title');
 if(photoButton){photoButton.disabled=true;photoButton.setAttribute('aria-busy','true');}
 if(photoTitle)photoTitle.textContent='사진 불러오는 중…';
 const saveButton=$('#sheet [data-action="save"]');
 editor.loading=true;
 e.target.disabled=true;
 saveButton.disabled=true;
 try{
  const room=Math.max(0,PHOTO_LIMIT-editor.data.photos.length);
  const added=[];
  for(const file of files.slice(0,room)){
   const photo=await resizePhoto(file);
   try{added.push(await storePhoto(photo))}catch{throw new Error('store')}
  }
  if(modal===editor){
   editor.data.photos.push(...added);
   renderSheet();
   if(files.length>room)toast(`사진은 ${PHOTO_LIMIT}장까지 담을 수 있어요.`);
  }
 }catch(err){
  if(modal===editor)error(err?.message==='store'?'사진을 저장하지 못했어요. 휴대폰 저장 공간을 확인해 주세요.':'이 사진을 열 수 없어요. JPG나 PNG 사진을 골라주세요.');
 }finally{
  editor.loading=false;
  if(modal===editor){
   if($('#memory-file')){$('#memory-file').disabled=false;$('#memory-file').value='';}
   if(photoButton?.isConnected){photoButton.disabled=false;photoButton.removeAttribute('aria-busy');if(photoTitle)photoTitle.textContent='사진 선택하기';}
   $('#sheet [data-action="save"]').disabled=false;
  }
 }
});
document.addEventListener('toggle',e=>{
 if(modal?.kind==='plan'&&e.target.matches('.plan-options')&&e.target.isConnected)modal.optionsOpen=e.target.open;
},true);
document.addEventListener('change',e=>{const input=e.target;if(input.dataset.draft){context()[input.dataset.draft]=input.checked}else if(input.dataset.setting){state.settings[input.dataset.setting]=input.dataset.invert?!input.checked:input.checked;persist();render();if(modal?.kind==='settings')renderSheet();if(input.dataset.setting==='lockNotice'&&input.checked)enableNotifications().then(result=>{if(result==='granted'){lockNoticeKey='';syncLockNotice();toast('잠금화면에 함께한 날을 띄웠어요.')}refreshNotify()}).catch(error=>console.warn(error))}else if(input.dataset.view){unfinished=input.checked;render()}});
document.addEventListener('click',e=>{const button=e.target.closest('[data-action]');if(!button||button.disabled)return;const a=button.dataset.action,id=button.dataset.id,value=button.dataset.value;switch(a){
case'view-photo':openViewer(id,Number(value)||0);break;
case'viewer-close':closeViewer();break;
case'viewer-move':moveViewer(Number(value));break;
case'tab':if(Number(button.dataset.page)===4&&active===4&&inquiryKind){showInquiry(null);break}
 if(Number(button.dataset.page)===1&&(selected!==null||showRemaining||openedFromHistory)){selected=null;showRemaining=false;openedFromHistory=false;render();}go(Number(button.dataset.page));break;
case'go-prep':selected=null;showRemaining=false;openedFromHistory=false;render();go(1);break;
case'go-ann':go(2);break;
case'history-day':
 historyDate=value;
 render();
 break;
case'history-prev':
case'history-next': {
 const [year,month]=dateParts(historyMonth+'-01');
 const first=localDay(new Date(year,month-1+(a==='history-prev'?-1:1),1));
 historyMonth=first.slice(0,7);
 const now=new Date();
 historyDate=state.plans.filter(plan=>plan.dateTime.startsWith(historyMonth)&&isHistoryEntry(plan,now))
  .map(plan=>plan.dateTime.slice(0,10)).sort().at(-1)??first;
 render();
 break;
}
case'new-memory':
 if(historyDate<=localDay())openSheet('memory',{date:historyDate,title:'',photos:[],note:''});
 break;
case'edit-memory': {
 const plan=state.plans.find(plan=>plan.id===id);
 if(plan)openSheet('memory',{id,date:plan.memoryOnly?plan.dateTime.slice(0,10):null,title:plan.title,photos:[...(plan.memory?.photos??[])],note:plan.memory?.note??''});
 break;
}
case'pick-home-photo':$('#home-file').click();break;
case'remove-home-photo':if(modal?.kind==='profile'){modal.data.homePhoto=null;renderSheet()}else if(welcomeView)setWelcomePhoto(null);break;
case'pick-memory-photo':if(modal?.kind==='memory'&&!modal.loading)$('#memory-file')?.click();break;
case'remove-memory-photo':
 if(modal?.kind==='memory'&&!modal.loading){modal.data.photos.splice(Number(button.dataset.index),1);renderSheet();}
 break;
case'select-plan':
case'open-history-plan':{
 const slideFromHome=a==='select-plan'&&active===0&&button.closest('.page')===document.querySelector('.page');
 selected=id;
 showRemaining=false;
 openedFromHistory=a==='open-history-plan';
 // Render the destination while still on Home, then use the normal tab slide.
 if(!slideFromHome)active=1;
 render();
 resetPrepScroll();
 if(slideFromHome)go(1);
 break;
}
case'plan-list':
 selected=null;
 showRemaining=false;
 if(openedFromHistory)active=historyPage;
 openedFromHistory=false;
 render();
 resetPrepScroll();
 break;
case'plan-menu':openSheet('plan-menu');break;
case'items-all':showRemaining=false;render();break;
case'items-remaining':showRemaining=true;render();break;
case'profile':openSheet('profile',{...state.settings});break;
// A new or copied date starts with the evening-before reminder on (owner's decision, 2026-12-17); editing keeps the saved choice.
case'new-plan':openSheet('plan',{step:1,title:'',type:'피크닉',date:addDays(localDay(),1),time:'12:00',evening:true,twoHours:true});break;
case'new-plan-type':openSheet('plan',{step:2,title:'',type:Object.hasOwn(templates,value)||isPackType(value)||isSeasonType(value)?value:'피크닉',date:addDays(localDay(),1),time:'12:00',evening:true,twoHours:true});break;
case'open-season-plan':
 if(!state.plans.some(p=>p.id===id))break;
 closeSheet();selected=id;showRemaining=false;openedFromHistory=false;active=1;render();resetPrepScroll();
 break;
case'edit-season-plan':case'edit-plan':case'copy-plan':{const p=a==='edit-season-plan'?state.plans.find(p=>p.id===id):current();if(!p)break;const editing=a!=='copy-plan';openSheet('plan',{id:editing?p.id:null,copyId:a==='copy-plan'?p.id:null,title:a==='copy-plan'&&p.occasion?p.type:p.title,occasion:editing?p.occasion:null,type:p.type,date:editing?p.dateTime.slice(0,10):addDays(localDay(),1),time:editing?p.dateTime.slice(11,16):'12:00',evening:editing?p.evening:true,twoHours:editing?p.twoHours:true});break;}
case'delete-memory': {
 const plan=modal?.kind==='memory'&&state.plans.find(plan=>plan.id===modal.data.id);
 if(!plan||modal.loading)break;
 openSheet('confirm',{
  title:'삭제할까요?',
  text:plan.memoryOnly?`‘${plan.title}’ 기록과 사진, 메모를 모두 삭제해요. 되돌릴 수 없어요.`:`‘${plan.title}’의 사진과 메모를 삭제해요. 데이트 준비 기록은 남아요. 되돌릴 수 없어요.`,
  target:'memory',
  id:plan.id,
  back:{kind:'memory',data:modal.data}
 });
 break;
}
case'delete-plan': {
 const plan=current();
 if(!plan)break;
 openSheet('confirm',{
  title:'이 데이트를 삭제할까요?',
  text:`${plan.title} (${datetime(plan.dateTime)}) 일정과 준비 목록을 삭제해요.`,
  target:'plan',
  id:plan.id
 });
 break;
}
case'check':{
 const plan=current();
 const item=plan?.items.find(i=>i.id===id);
 if(!item)break;
 const change={planId:plan.id,itemId:item.id,wasChecked:item.checked};
 item.checked=!item.checked;
 const keyboard=e.detail===0;
 if(navigator.vibrate)navigator.vibrate(10);
 toast(item.checked?`${item.title} 챙겼어요.`:`${item.title} 체크를 해제했어요.`,change);
 persist();
 render();
 if(keyboard)$('#undo-check').focus({preventScroll:true});
 break;
}
case'undo-check':{
 const change=pendingCheck;
 if(!change)break;
 const item=state.plans.find(p=>p.id===change.planId)?.items.find(i=>i.id===change.itemId);
 if(!item){hideToast();break;}
 item.checked=change.wasChecked;
 toast('체크를 되돌렸어요.');
 persist();
 render();
 if(e.detail===0)$$('.check-item').find(b=>b.dataset.id===change.itemId)?.focus({preventScroll:true});
 break;
}
case'add-picnic-option': {
 const plan = current();
 const titles = missingPicnicItems(plan, id);
 if (!titles.length) break;
 plan.items.push(...titles.map(title => ({ id: uid(), title, checked: false, important: false, note: '' })));
 persist();
 render();
 toast(`준비물 ${titles.length}개를 추가했어요.`);
 if (e.detail === 0) $('#picnic-suggestions-title')?.focus({preventScroll:true});
 break;
}
case'save-list':{const p=current(),titles=listTitles(p);if(!titles.length)break;if(JSON.stringify(titles)===JSON.stringify(defaultList(state,p.type))){toast('이미 이 목록으로 시작해요.');break}openSheet('save-list',{type:p.type,titles});break;}
case'new-item':openSheet('item',{title:'',note:'',important:false});break;
case'edit-item':openSheet('item',current().items.find(i=>i.id===id));break;
case'delete-item':if(modal?.kind!=='item')break;current().items=current().items.filter(i=>i.id!==modal.data.id);persist();closeSheet();render();break;
case'template':openSheet('template',{type:'피크닉',lines:defaultList(state,'피크닉').join('\n')});break;
case'template-type':if(modal?.kind!=='template'||modal.loading||modal.data.type===value)break;modal.data.type=value;modal.data.lines=defaultList(state,value).join('\n');modal.first=sheetContents();renderSheet();break;
case'template-reset':if(modal?.kind!=='template'||modal.loading)break;modal.data.lines=(templates[modal.data.type]??packTemplates[modal.data.type]??seasonPacks[modal.data.type]?.items??[]).join('\n');renderSheet();break;
case'plan-next':case'plan-back':modal.data.step=a==='plan-next'?2:1;picker=null;timeOpen=false;renderSheet();$('.sheet-body').scrollTop=0;break;
case'occasion':{
 const d=modal?.kind==='plan'&&!modal.loading?modal.data:null;if(!d)break;
 if(d.occasion?.key===value)d.occasion=null;
 else{
  const from=state.plans.find(p=>p.id===d.id)?.dateTime.slice(0,10)??localDay(),o=occasionChoices(state.settings.start,from,d.occasionCount??6).find(o=>o.key===value);if(!o)break;
  d.occasion=cleanOccasion(o);
  // A date that is already set keeps its day; a new one starts on the day itself unless that has passed.
  if(!d.id&&o.date>=localDay()){d.date=o.date;picker=null;}
 }
 renderSheet();break;
}
case'occasion-more':if(modal?.kind==='plan'){modal.data.occasionCount=(modal.data.occasionCount??6)+12;renderSheet()}break;
case'type':modal.data.type=value;renderSheet();break;
case'date-open':{const field=button.dataset.fieldName;if(picker?.field===field)picker=null;else{const s=context()[field]||localDay(),[year,month]=dateParts(s);picker={field,year,month,max:button.dataset.max,mode:'days'}}refreshEditor();showCalendar();break;}
case'cal-prev':case'cal-next':{const month=new Date(picker.year,picker.month-1+(a==='cal-prev'?-1:1),1);picker.year=month.getFullYear();picker.month=month.getMonth()+1;refreshEditor();showCalendar();break;}
case'cal-years':picker.mode=picker.mode==='years'?'days':'years';refreshEditor();break;
case'cal-months':picker.mode=picker.mode==='months'?'days':'months';refreshEditor();break;
case'cal-year':picker.year=Number(value);if(picker.max&&picker.year===Number(picker.max.slice(0,4)))picker.month=Math.min(picker.month,Number(picker.max.slice(5,7)));picker.mode='months';refreshEditor();break;
case'cal-month':picker.month=Number(value);picker.mode='days';refreshEditor();showCalendar();break;
case'cal-day':context()[picker.field]=value;picker=null;refreshEditor();break;
case'time-open':timeOpen=!timeOpen;renderSheet();if(timeOpen)$('#sheet .time-panel').scrollIntoView({block:'nearest'});break;
case'time-step':timeWheels?.change(stepTime(modal.data.time,button.dataset.part,Number(button.dataset.step)));break;
case'time-pick':timeWheels?.change(WHEELS[button.dataset.part].set(modal.data.time,Number(button.dataset.index)));break;
case'new-ann':openSheet('ann',{title:'',date:localDay(),annual:true,note:'',notify:!NATIVE&&pushOn()});break;
case'edit-ann':{const key=button.dataset.key;if(key.startsWith('custom'))openSheet('ann',state.anniversaries.find(a=>'custom'+a.id===key));else openSheet('auto',occasions(state,localDay()).find(a=>a.key===key));break;}
case'delete-ann':openSheet('confirm',{title:'기념일을 삭제할까요?',text:reminding()?'메모와 예약 알림도 삭제돼요.':'적어 둔 메모도 삭제돼요.',target:'ann',id:modal.data.id});break;
case'private-note':void openNote();break;
case'today-note':{
 if(modal?.kind!=='private-note'||modal.loading)break;
 if(JSON.stringify(cleanNote(modal.data))!==noteShown)return error('노트를 먼저 저장해 주세요.');
 openSheet('today-note',{day:todayNote?.day??localDay(),text:todayNote?.text??'',kept:null});
 break;
}
case'today-keep':void keepTodayNote(value);break;
case'settings':openSheet('settings');break;
case'calendar':{
 const key=button.dataset.key,saved=key&&comingOccasions(state).find(o=>o.key===key),d=modal?.data;
 // The file is made from what is saved.
 if(modal?.kind==='ann'){const was=state.anniversaries.find(o=>o.id===d.id);if(!was||['title','date','annual'].some(k=>was[k]!==d[k])){error('바꾼 내용을 먼저 저장해 주세요.');break}}
 if(key&&!saved)break;
 openCalendar(key?{key}:modal?.kind==='plan-menu'?{plan:selected}:{},modal&&{kind:modal.kind,data:modal.data});break;
}
case'inquiry-open':showInquiry(value);void loadPosts();break;
case'inquiry-write':showInquiry(inquiryKind,true);break;
case'inquiry-back':showInquiry(writing?inquiryKind:null);break;
case'inquiry-reload':void loadPosts(true);break;
case'inquiry-send':void submitInquiry();break;
case'inquiry-mail':mailInquiry();break;
case'inquiry-copy':void copyInquiry();break;
case'inquiry-privacy':openLegal('privacy');break;
case'backup-guide':openSheet('settings');$('#sheet .backup-group').scrollIntoView();break;
case'install-guide':openSheet('install');break;
case'install-skip':installView=false;renderWelcome();break;
case'copy-address':void copyAddress();break;
case'check-update':void checkUpdate();break;
case'use-update':void openUpdate(button);break;
case'privacy':case'terms':openLegal(a);break;
case'policy-link':{const doc=value.match(/^\.\/(privacy|terms)\.html$/)?.[1];if(doc&&modal?.kind==='legal'&&modal.data.doc!==doc)openLegal(doc);else if(/^(https:\/\/|mailto:)/.test(value))openUrl(value);break;}
case'seasons':openSheet('seasons',{back:modal?.kind==='plan'?modal.data:null});break;
case'season':{const back=modal?.kind==='plan'?{kind:'plan',data:modal.data}:modal?.kind==='seasons'?{kind:'seasons',data:modal.data}:null;openSheet('plan',{...(planFrom(back)??newPlanData()),type:value,step:2});break;}
case'export-backup':exportBackup(button);break;
case'import-backup':$('#backup-file').click();break;
case'drive-connect':case'drive-off':case'drive-wipe':case'undo-restore':if(!driveBusy)openSheet(a);break;
case'drive-backup':void backUpToDrive();break;
case'drive-anyway':void backUpToDrive(true);break;
case'drive-restore':if(!driveBusy)openRestore();break;
case'drive-pick':void pickSnapshot(id);break;
case'drive-again':openRestore();break;
case'drive-mode':modal.data.mode=value;renderSheet();break;
case'push-on':void switchPush(true);break;
case'push-off':void switchPush(false);break;
case'enable-notifications':enableNotifications().then(result=>{if(result==='granted'){syncReminders(reminders(state));toast('알림을 켰어요.')}refreshNotify()}).catch(error=>console.warn(error));break;
case'contact':if(SUPPORT_EMAIL)openUrl(`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('챙겼어? 문의')}`);break;
case'close':if(!askBeforeClosing())closeOrBack();break;
case'leave-stay':keepWriting();break;
case'leave-close':closeOrBack();break;
case'save':if(!modal?.loading)saveSheet();break;
case'welcome-save':Object.assign(state.settings,{me:welcomeDraft.me.trim(),partner:welcomeDraft.partner.trim(),start:welcomeDraft.start,onboarded:true});welcomeView=false;picker=null;persist();render();break;
}});
$('#sheet').addEventListener('cancel',e=>{if(askBeforeClosing()){e.preventDefault();return}if(NOTE_SHEETS.has(modal?.kind))void setPrivateScreen(false);modal=null;picker=null;timeOpen=false});
$('#viewer').addEventListener('close',()=>{viewer=null;$('#viewer').innerHTML=''});
$('#viewer').addEventListener('click',e=>{if(e.target===$('#viewer'))closeViewer()});
{let x0=null;$('#viewer').addEventListener('touchstart',e=>{x0=e.touches.length===1?e.touches[0].clientX:null},{passive:true});
 $('#viewer').addEventListener('touchend',e=>{if(x0===null)return;const dx=e.changedTouches[0].clientX-x0;x0=null;if(Math.abs(dx)>50)moveViewer(dx<0?1:-1)},{passive:true});}
// Sheets where something is being written stay open on a tap beside them, so a stray tap loses nothing;
// they close with 닫기/저장 or the back button. Sheets that only show something still close on such a tap.
const WRITING_SHEETS=new Set(['ann','item','memory','plan','profile','template','note-unlock','private-note','today-note']);
$('#sheet').addEventListener('click',e=>{if(e.target===$('#sheet')&&!WRITING_SHEETS.has(modal?.kind)){const r=e.target.getBoundingClientRect();if(e.clientY<r.top||e.clientY>r.bottom||e.clientX<r.left||e.clientX>r.right)closeSheet()}});
const annReminder=d=>reminding()?toggle(state.settings.weekBefore?'알림 (일주일 전 저녁 7시 · 당일 오전 9시)':'당일 오전 9시 알림',d.notify,'notify','draft'):'';
// ---------- Reminders in the web app (settings) ----------
let pushBusy=false;
function pushHtml(){
 if(NATIVE||!PUSH_SERVER)return'';
 const s=state.settings,may=pushPermission(),group=html=>`<section class="settings-group"><h3>알림</h3>${html}</section>`,text=t=>`<p class="small muted">${t}</p>`;
 if(may==='home')return group(text('알림은 홈 화면에 추가한 챙겼어?에서 켤 수 있어요.'));
 if(may==='no')return group(text('이 브라우저에서는 알림을 받을 수 없어요. 아이폰은 iOS 16.4 이상이어야 해요. 캘린더에 추가하면 캘린더가 알려 줘요.'));
 if(may==='denied')return group(text('이 휴대폰에서 챙겼어? 알림이 꺼져 있어요. 휴대폰 설정 → 알림 → 챙겼어?에서 허용한 뒤 다시 열어 주세요.'));
 if(!pushOn()||may!=='granted')return group(text('데이트 전날과 2시간 전, 기념일에 알려 드려요. 알릴 시각과 이 휴대폰으로 알림을 보낼 주소만 알림 서버에 저장하고, 일정 이름과 기록은 보내지 않아요.')+btn(pushBusy?'켜는 중…':'알림 켜기','push-on','primary full',pushBusy?'disabled':''));
 return group((pushLate()?`<p class="small backup-state due">바뀐 일정을 알림 서버에 아직 전하지 못했어요. 인터넷에 연결되면 다시 전해요.</p>`:text('알림이 켜져 있어요. 알림을 켜기 전에 넣은 기념일은 기념일 창에서 켜 주세요.'))+toggle('알림에 일정 이름 보이기',!s.privateNotifications,'privateNotifications','setting',true)+toggle('기념일 일주일 전에도 알림',s.weekBefore,'weekBefore','setting')+text('휴대폰이 꺼져 있거나 인터넷이 안 되면 알림이 늦거나 오지 않을 수 있어요.')+textBtn(pushBusy?'끄는 중…':'알림 끄기','push-off',pushBusy?'disabled':''));
}
function drawPush(){if(modal?.kind==='settings'||modal?.kind==='push-ask')renderSheet()}
// After the first new date or anniversary is saved: asked once, never again.
function offerPush({plan,ann}){
 if(NATIVE||modal||!mayOfferPush()||plan&&!reminders(state).some(r=>r.planId===plan))return;
 pushOffered();openSheet('push-ask',{ann:ann??null});
}
async function acceptPush(sheet){
 const result=await switchPush(true);
 // Turned on from an anniversary: that one too.
 const entry=result==='granted'&&state.anniversaries.find(a=>a.id===sheet.data.ann);
 if(entry){entry.notify=true;persist();render()}
 if(modal!==sheet)return;
 if(result)closeSheet();else renderSheet();
}
async function switchPush(on){
 let answer=null;
 if(pushBusy)return answer;
 pushBusy=true;
 try{
  // Nothing may be waited for before this: the phone asks for permission only straight from a tap.
  const work=on?turnOnPush(reminders(state)):turnOffPush();drawPush();
  const result=await work;answer=result??'off';
  toast(!on?'알림을 껐어요.':result==='granted'?'알림을 켰어요.':'알림을 허용하지 않아 켜지 않았어요.');
 }catch(problem){console.warn(problem);toast(on?'알림을 켜지 못했어요. 인터넷 연결을 확인하고 다시 해 주세요.':'알림을 끄지 못했어요. 다시 해 주세요.')}
 pushBusy=false;if(!welcomeView)render();drawPush();
 return answer;
}
function settingsHtml(){const s=state.settings;return `${pushHtml()}${!NATIVE?'':`<section class="settings-group"><h3>알림</h3>${notifyPermission&&notifyPermission!=='granted'?`<div class="notify-off">${icon('bell')}<p><strong>알림이 꺼져 있어요</strong><span>기념일과 약속 알림을 받으려면 알림을 켜 주세요.</span></p><button type="button" class="btn primary" data-action="enable-notifications">알림 켜기</button></div>`:''}${toggle('알림에 일정 이름 보이기',!s.privateNotifications,'privateNotifications','setting',true)}<p class="small muted">끄면 일정 이름 없이 “곧 약속 시간이에요”처럼만 알려요.</p>${toggle('기념일 일주일 전에도 알림',s.weekBefore,'weekBefore','setting')}<p class="small muted">알림을 켠 기념일마다 일주일 전 저녁 7시에 한 번 더 알려요. 선물이나 예약을 챙길 시간이에요.</p>${LOCK_NOTICE?`${toggle('잠금화면에 함께한 날 띄우기',Boolean(s.lockNotice),'lockNotice','setting')}<p class="small muted">${s.start?'잠금화면과 알림창에 ‘함께한 지 N일’과 두 사람 애칭이 늘 떠 있어요. 소리는 나지 않고, 날마다 저절로 바뀌어요.':'만난 날을 넣으면 잠금화면에 ‘함께한 지 N일’을 띄울 수 있어요.'}</p>`:''}</section>`}
 ${IN_BROWSER?`<section class="settings-group"><h3>홈 화면</h3><p class="small muted">지금은 ${PLACE}에서 쓰고 있어요. 한동안 열지 않으면 기록이 지워질 수 있으니 홈 화면에 추가해 주세요.</p>${textBtn('홈 화면에 추가하고 기록 옮기기','install-guide')}</section>`:''}
 ${NATIVE?'':`<section class="settings-group"><h3>캘린더</h3><p class="small muted">데이트와 기념일을 휴대폰 캘린더에 넣으면 잊지 않게 알려 줘요.</p>${comingPlans(state).length+comingOccasions(state).length?textBtn('다가오는 일정 모두 추가하기','calendar'):'<p class="small muted">아직 다가오는 일정이 없어요.</p>'}</section>`}
 ${backupHtml()}
 <section class="settings-group"><h3>정보</h3>${NATIVE?'':updateReady?btn('새 버전으로 열기','use-update','primary full'):textBtn(checkingUpdate?'확인하는 중…':'새 버전 확인하기','check-update',checkingUpdate?'disabled':'')}${textBtn('개인정보 처리방침','privacy')}${textBtn('서비스 이용약관','terms')}${SUPPORT_EMAIL?textBtn('문의하기','contact'):''}<p class="small muted">챙겼어? ${escape(version)}</p></section>`}
// ---------- 백업 (settings) ----------
function backupHtml(){
 const file=`<p class="small muted">${DRIVE?'기록과 사진을 파일 하나로 만들어 직접 보관하고 옮겨요. 구글 백업을 쓸 수 없을 때 써 주세요.':NATIVE?'기록은 이 휴대폰에만 있어요. 휴대폰을 바꾸기 전에 백업 파일을 내보내 드라이브나 메일에 보관해 주세요.':'기록은 이 휴대폰의 브라우저 저장 공간에만 있어요. 홈 화면에서 챙겼어?를 지우거나 방문 기록과 웹사이트 데이터를 지우면 기록도 사라질 수 있으니, 가끔 백업 파일을 내보내 파일 앱이나 메일에 보관해 주세요.'}</p>${NATIVE?'':'<p class="small muted">다른 휴대폰의 챙겼어?에서 내보낸 백업 파일도 불러올 수 있어요. 노트와 오늘의 노트는 백업에 들어가지 않아 옮겨지지 않아요.</p>'}<p class="small muted">백업에는 개인정보가 들어 있으니 다른 사람과 공유하지 마세요.</p>${textBtn('백업 내보내기','export-backup')}${textBtn('백업 불러오기','import-backup')}<input type="file" id="backup-file" accept="application/json,.json" hidden>`;
 const line=NATIVE?'':backupDue()||(backupMark?.at?`마지막 백업: ${friendly(localDay(new Date(backupMark.at)))}`:'');
 return `<section class="settings-group backup-group"><h3>백업</h3>${line?`<p class="small backup-state${backupDue()?' due':''}">${line}</p>`:''}${DRIVE?driveHtml():''}${undo?textBtn('복원 전 기록으로 되돌리기','undo-restore'):''}${DRIVE?`<details class="backup-file"><summary>파일로 직접 백업</summary>${file}</details>`:file}</section>`;
}
const DRIVE=driveAvailable();
const drive=createDriveBackup(driveNative);
// {email,id,device,at,counts,seen,problem:{code,at}}: null when no account is connected. A connected account only ever changes here.
let driveLink=DRIVE?await readDriveLink():null;
// This install's own id: it outlives a disconnection, so its earlier backups are still known as its own.
const driveDevice=typeof driveLink?.device==='string'&&driveLink.device?driveLink.device:uid();
if(driveLink&&(typeof driveLink.email!=='string'||typeof driveLink.id!=='string'))driveLink=null;
let driveBusy=null;
const when=at=>new Date(at).toLocaleString('ko-KR',{year:'numeric',month:'long',day:'numeric',hour:'numeric',minute:'2-digit'});
const amount=c=>`일정 ${c.plans}개 · 추억 ${c.memories}개 · 기념일 ${c.anniversaries}개 · 사진 ${c.photos}장`;
const DRIVE_PROBLEMS={OFFLINE:'인터넷에 연결되어 있지 않아요. 연결한 뒤 다시 해 주세요.',QUOTA:'구글 드라이브 저장 공간이 부족해요. 공간을 비운 뒤 다시 해 주세요.',SPACE:'휴대폰 저장 공간이 부족해요. 공간을 비운 뒤 다시 해 주세요.',AUTH:'구글 연결이 만료됐어요. 다시 누르고 구글 화면에서 허용해 주세요.',ACCOUNT:'연결한 계정과 다른 계정이에요. 연결을 해제한 뒤 원하는 계정으로 다시 연결해 주세요.',DENIED:'드라이브의 앱 전용 공간을 허용해야 백업할 수 있어요.',SETUP:'이 앱의 구글 백업 설정이 아직 끝나지 않았어요. ‘파일로 직접 백업’을 써 주세요.',BLOCKED:'이 계정의 관리자가 드라이브 앱 사용을 막아 두었어요. 다른 계정을 써 주세요.',BUSY:'구글 드라이브가 잠시 바빠요. 조금 뒤에 다시 해 주세요.',CORRUPT:'파일이 온전하지 않아 멈췄어요. 다시 하거나 다른 백업을 골라 주세요.',NEWER:'더 새로운 버전의 앱에서 만든 백업이에요. 앱을 업데이트한 뒤 다시 해 주세요.',INCOMPLETE:'백업이 끝까지 저장되지 않았어요. 다시 해 주세요.',NOT_FOUND:'이 백업이 드라이브에 더는 없어요. 목록을 다시 확인해 주세요.',EMPTY:'아직 백업할 기록이 없어요.',LOCAL:'휴대폰의 파일을 읽지 못했어요. 다시 해 주세요.'};
const driveProblem=code=>DRIVE_PROBLEMS[code]??'구글 드라이브와 통신하지 못했어요. 조금 뒤에 다시 해 주세요.';
const driveStep=s=>s.part==='photos'?`사진 ${s.total}장 중 ${s.done+1}장째`:s.part==='records'?'기록 저장 중':s.part==='verify'?'잘 저장됐는지 확인 중':'확인 중';
function driveHtml(){
 const l=driveLink;
 if(!l)return `<p class="small muted">내 구글 드라이브에 기록과 사진을 보관하고, 새 휴대폰에서 같은 계정으로 불러와요. 연결하지 않아도 앱은 그대로 쓸 수 있어요.</p>${btn('구글 계정 연결하기','drive-connect','primary full')}`;
 const status=driveBusy?.kind==='backup'?`<p class="drive-status" role="status"><strong>백업하는 중…</strong><span id="drive-step">${escape(driveStep(driveBusy.step))}</span><span>끝날 때까지 앱을 열어 두세요.</span></p>`
  :`<p class="drive-status"><strong>${l.at?'마지막 백업':'아직 백업하지 않았어요'}</strong>${l.at?`<span>${when(l.at)}</span><span>${escape(amount(l.counts))}</span>`:''}</p>${l.problem?`<p class="drive-problem" role="status"><strong>${when(l.problem.at)} 백업 실패</strong><span>${escape(driveProblem(l.problem.code))}</span></p>`:''}`;
 return `<p class="small muted drive-account">${escape(l.email)}</p>${status}${btn(driveBusy?.kind==='backup'?'백업하는 중…':'지금 백업하기','drive-backup','primary full',driveBusy?'disabled':'')}${textBtn('복원하기','drive-restore',driveBusy?'disabled':'')}${textBtn('연결 해제','drive-off',driveBusy?'disabled':'')}<p class="small muted">백업은 버튼을 누를 때만 해요. 노트와 오늘의 노트는 들어가지 않아요.</p>`;
}
function driveConnectHtml(){return `<p>‘동의하고 계정 고르기’를 누르면 고른 계정의 구글 드라이브에 백업할 수 있어요.</p><ul class="drive-list"><li><strong>저장하는 것</strong> 애칭과 만난 날, 데이트 일정과 준비물, 기념일, 추억 사진과 메모, 기본 준비물, 앱 설정</li><li><strong>저장하지 않는 것</strong> 노트, 오늘의 노트</li><li><strong>저장하는 곳</strong> 내 드라이브의 앱 전용 숨은 공간. 드라이브의 다른 파일은 볼 수 없고, 앱 개발자에게는 전달되지 않아요.</li></ul><p class="small muted">계정을 구분하려고 이메일 주소를 이 휴대폰에 저장해요. 연결은 언제든 해제할 수 있어요.</p>${textBtn('개인정보 처리방침','privacy')}`}
function driveFirstHtml(d){const s=d.latest;return `<p>${escape(driveLink.email)}에 다른 백업이 있어요.</p>${snapshotCard(s)}<p>새 휴대폰이라면 먼저 복원해 주세요. 지금 백업해도 이 백업은 지워지지 않아요.</p>${textBtn('복원하지 않고 지금 백업하기','drive-anyway')}`}
const snapshotCard=(s,pick=false)=>{const text=`<span class="choice-text"><strong>${when(s.at)}</strong><small>${escape([s.device===driveLink?.device?'이 휴대폰':s.model||'다른 휴대폰',amount(s.counts)].join(' · '))}</small></span>`;return pick?`<button type="button" class="choice" data-action="drive-pick" data-id="${escape(s.id)}">${text}${icon('right')}</button>`:`<div class="choice fixed">${text}</div>`};
function driveRestoreHtml(d){
 const account=`<p class="small muted">구글 계정: <strong>${escape(driveLink?.email??'')}</strong></p>`;
 if(d.stage==='loading')return `${account}<p role="status">백업을 확인하고 있어요…</p>`;
 if(d.stage==='problem')return `${account}<p role="alert">${escape(driveProblem(d.code))}</p><p class="small muted">이 휴대폰의 기록은 그대로예요.</p>`;
 if(d.stage==='list')return account+(d.snapshots.length?`<p>불러올 백업을 골라 주세요. 고른 뒤 한 번 더 확인해요.</p><div class="drive-snapshots">${d.snapshots.map(s=>snapshotCard(s,true)).join('')}</div>`:'<p>이 계정에는 아직 백업이 없어요. 다른 계정에 백업했다면 연결을 해제하고 그 계정으로 연결해 주세요.</p>');
 const now=counts(state),mine=hasRecords(state),working=d.stage==='working';
 const mode=(value,name,text)=>`<button type="button" class="choice drive-mode ${d.mode===value?'active':''}" role="radio" aria-checked="${d.mode===value}" data-action="drive-mode" data-value="${value}" ${working?'disabled':''}><span class="choice-text"><strong>${name}</strong><small>${text}</small></span></button>`;
 return `${account}<h3>불러올 백업</h3>${snapshotCard({...d.snapshot,counts:d.counts})}${d.missing?`<p class="drive-problem"><strong>사진 ${d.missing}장은 이 백업에 없어요</strong><span>나머지 기록과 사진은 불러올 수 있어요.</span></p>`:''}
  ${mine?`<h3>지금 이 휴대폰</h3><p class="small">${escape(amount(now))}</p><div class="drive-modes" role="radiogroup" aria-label="복원 방법">${mode('merge','합치기','지금 기록은 그대로 두고, 백업에만 있는 기록을 더해요. 같은 일정이 양쪽에 있으면 이 휴대폰 것을 남겨요.')}${mode('replace','백업으로 바꾸기','이 휴대폰의 일정·준비물·추억·기념일·기본 준비물·설정을 모두 백업 내용으로 바꿔요.')}</div><p class="small muted">노트와 오늘의 노트는 바뀌지 않아요. 복원한 뒤 7일 동안은 설정에서 되돌릴 수 있어요.</p>`:'<p class="small muted">노트와 오늘의 노트는 백업에 없어요.</p>'}
  ${working?`<p class="drive-status" role="status"><strong>복원하는 중…</strong><span id="drive-step">${escape(driveStep(d.step))}</span><span>닫으면 복원을 멈추고 기록은 그대로 남아요.</span></p>`:`${textBtn('다른 백업 고르기','drive-again')}`}`;
}
const driveRestoreLabel=d=>d.stage==='loading'?'확인하는 중…':d.stage==='problem'?'다시 해 보기':d.stage==='list'?'닫기':d.stage==='working'?'복원하는 중…':!hasRecords(state)?'이 백업 복원하기':d.mode==='replace'?'백업으로 바꾸기':'합쳐서 복원하기';
function driveOffHtml(){return `<p>${escape(driveLink?.email??'')} 연결을 해제해요. 이 휴대폰의 기록과 드라이브의 백업은 그대로 남고, 같은 계정으로 다시 연결하면 복원할 수 있어요.</p><p class="small muted">구글 쪽 권한까지 없애려면 구글 계정의 ‘서드 파티 앱 및 서비스’에서 챙겼어?를 지우면 돼요. 그때 드라이브의 백업도 지워질 수 있어요.</p>${textBtn('드라이브 백업까지 모두 지우기','drive-wipe',driveBusy?'disabled':'')}`}
function driveWipeHtml(){return `<p>${escape(driveLink?.email??'')}의 드라이브에 있는 챙겼어? 백업을 <strong>다른 휴대폰에서 만든 것까지 모두</strong> 지우고, 구글 권한도 없애요. 지운 백업은 되돌릴 수 없어요.</p><p class="small muted">이 휴대폰의 기록은 지워지지 않아요.</p>`}
function undoHtml(){return `<p>${undo?when(undo.at):''}에 복원하기 직전의 기록으로 돌아가요.</p><p class="small">${undo?escape(amount(counts(undo.state))):''}</p><p class="small muted">복원으로 들어온 기록과 그 뒤에 새로 적은 기록은 사라져요. 필요하면 먼저 백업해 주세요.</p>`}
// A progress line changes in place; the sheet is not drawn again under a finger.
function showStep(step){const el=$('#drive-step');if(el)el.textContent=driveStep(step)}
const redrawSettings=()=>{if(modal?.kind==='settings')renderSheet()};
async function keepLink(link){driveLink=link;const saved=await saveDriveLink(link??{device:driveDevice});redrawSettings();return saved}
async function connectDrive(){
 const sheet=modal;
 if(driveBusy)return;
 driveBusy={kind:'connect'};renderSheet();
 let account=null,code='';
 try{account=await driveNative.connect()}catch(reason){code=errorCode(reason)}
 driveBusy=null;
 if(!account){if(modal===sheet){renderSheet();if(code!=='CANCELLED')error(driveProblem(code))}return}
 if(!await keepLink({email:account.email,id:account.id,device:driveDevice,at:null,counts:null,problem:null})){driveLink=null;if(modal===sheet){renderSheet();error(driveProblem('SPACE'))}return}
 toast('구글 계정을 연결했어요.');
 if(modal===sheet)openSheet('settings');
}
async function backUpToDrive(anyway=false){
 if(driveBusy||!driveLink)return;
 const link=driveLink;
 if(!hasRecords(state)){toast(driveProblem('EMPTY'));return}
 driveBusy={kind:'backup',step:{part:'check'}};
 if(modal?.kind==='drive-first')openSheet('settings');else redrawSettings();
 let result=null,code='',other=null;
 try{
  // The first backup from this phone: an earlier one, of an old phone perhaps, is shown before anything is sent.
  if(!link.at&&!link.seen&&!anyway)other=(await drive.snapshots(link)).snapshots.find(s=>s.device!==link.device)??null;
  if(!other)result=await drive.backup(state,link,step=>{if(driveBusy)driveBusy.step=step;showStep(step)});
 }catch(reason){code=errorCode(reason)}
 driveBusy=null;
 if(other){if(modal?.kind==='settings')openSheet('drive-first',{latest:other});else redrawSettings();return}
 if(result){await keepLink({...link,at:result.at,counts:result.counts,problem:null});toast(result.lost?`백업했어요. 휴대폰에서 찾을 수 없는 사진 ${result.lost}장은 빠졌어요.`:'구글 드라이브에 백업했어요.');return}
 if(code==='CANCELLED'){redrawSettings();return}
 await keepLink({...link,problem:{code,at:Date.now()}});toast('백업하지 못했어요. '+driveProblem(code));
}
function openRestore(){openSheet('drive-restore',{stage:'loading'});void listSnapshots(modal)}
// What was read stays outside the sheet's data, which is copied when a sheet opens.
let restoring=null;
async function listSnapshots(sheet){
 const show=data=>{if(modal===sheet){sheet.data=data;renderSheet()}};
 try{const found=await drive.snapshots(driveLink);if(modal!==sheet)return;restoring={drive:found,account:found.account};show({stage:'list',snapshots:found.snapshots})}
 catch(reason){show({stage:'problem',code:errorCode(reason)})}
}
async function pickSnapshot(id){
 const sheet=modal,job=restoring,snapshot=job?.drive.snapshots.find(s=>s.id===id);
 if(sheet?.kind!=='drive-restore'||!snapshot)return;
 sheet.data={stage:'loading'};renderSheet();
 try{
  const read=await drive.read(snapshot,job.drive);
  if(modal!==sheet)return;
  job.read=read;sheet.data={stage:'review',snapshot,counts:{...counts(read.state),photos:read.total-read.missing},missing:read.missing,mode:'merge'};
 }catch(reason){if(modal!==sheet)return;sheet.data={stage:'problem',code:errorCode(reason)}}
 renderSheet();
}
async function saveDriveRestore(){
 const sheet=modal,d=sheet.data,job=restoring;
 if(d.stage==='list'){closeOrBack();return}
 if(d.stage==='problem'){openRestore();return}
 if(d.stage!=='review'||driveBusy||!job?.read)return;
 const mode=hasRecords(state)?d.mode:'replace',stop=()=>modal!==sheet;
 driveBusy={kind:'restore'};d.stage='working';d.step={part:'check'};renderSheet();
 let done=false,code='';
 try{
  // Checks tapped on the widget belong to the records as they were: taken in first, so the undo copy has them.
  await mergeWidgetChecks();
  const next=await drive.restore({current:state,...job,mode,combine:applyBackup,stop,step:step=>{d.step=step;if(modal===sheet)showStep(step)}});
  done=await commitRecords(next);if(!done)code='SPACE';
 }catch(reason){code=errorCode(reason)}
 driveBusy=null;restoring=done?null:job;
 if(!done){if(modal===sheet){d.stage='review';renderSheet();error(driveProblem(code)+' 지금 기록은 그대로 있어요.')}return}
 if(modal)closeSheet();
 if(driveLink&&!driveLink.seen)await keepLink({...driveLink,seen:true});
 welcomeView=false;render();toast(mode==='merge'?'백업의 기록을 합쳤어요.':'백업을 복원했어요.');
}
async function leaveDrive(wipe){
 const sheet=modal,link=driveLink;
 if(driveBusy||!link)return;
 driveBusy={kind:'leave'};renderSheet();
 let code='';
 try{if(wipe)await drive.removeAll(link);await driveNative.disconnect(link.email,wipe)}catch(reason){code=errorCode(reason)}
 driveBusy=null;
 // Only forgetting the account needs no network and never fails for one.
 if(code&&(wipe||code!=='OFFLINE')){
  // Some of it may be gone already: nothing is called backed up any more.
  if(wipe)await keepLink({...link,at:null,counts:null});
  if(modal===sheet){renderSheet();error(driveProblem(code))}return}
 await keepLink(null);
 toast(wipe?'드라이브 백업을 지우고 연결을 해제했어요.':'구글 계정 연결을 해제했어요.');
 if(modal===sheet)openSheet('settings');
}
async function undoRestore(){
 const sheet=modal;
 if(!undo||sheet.loading||driveBusy)return;
 sheet.loading=true;
 const saved=await commitRecords(restoreBackup(state,undo.state),{keep:false});
 sheet.loading=false;
 if(!saved)return error('되돌리지 못했어요. 지금 기록은 그대로 있어요.');
 undo=null;try{await deleteUndo()}catch{}
 if(modal===sheet)closeSheet();render();toast('복원 전 기록으로 돌아왔어요.');
}
// A date's list as it would start the next one: names only, in the order they were written, each once.
const listTitles=p=>[...new Set((p?.items??[]).map(i=>i.title.trim()).filter(Boolean))];
function templateEditorHtml(d){const chips=[...Object.keys(templates),...PACK_TYPES,...SEASON_TYPES].map(type=>`<button type="button" class="chip ${type===d.type?'active':''}" data-action="template-type" data-value="${escape(type)}">${escape(type)}</button>`).join('');
 return '<p>한 줄에 하나씩 적어 주세요. 저장한 목록은 다음 데이트부터 사용돼요.</p><div class="chips">'+chips+'</div>'+field(d.type+' 기본 목록','lines',d.lines,{multiline:true,rows:7,max:10000})+textBtn('기본값으로 되돌리기','template-reset');
}
// Closing '모든 시즌 데이트' goes back to choosing the date type, keeping what was filled in.
function closeOrBack(){
 if(modal?.kind.startsWith('drive-')||modal?.kind==='undo-restore'||modal?.kind==='install'){openSheet('settings');return}
 if(modal?.kind==='today-note'){closeSheet();void openNote();return}
 if((modal?.kind==='legal'||modal?.kind==='calendar')&&modal.data.back){const{kind,data}=modal.data.back;openSheet(kind,data);return}
 if(modal?.kind==='confirm'&&modal.data.back){const{kind,data}=modal.data.back;openSheet(kind,data);return}
 if(modal?.kind==='seasons'&&modal.data.back){openSheet('plan',{...modal.data.back,step:1});return}
 closeSheet();
}
function newPlanData(){return{title:'',date:addDays(localDay(),1),time:'12:00',evening:true,twoHours:true}}
// The date being made when a season sheet was opened from it (directly or through '모든 시즌 데이트').
function planFrom(back){return back?.kind==='plan'?back.data:back?.kind==='seasons'?back.data.back:null}
async function exportBackup(button){
 button.disabled=true;
 try{const result=await shareBackup(backupJson(state),`chaenggyeosseo-backup-${localDay()}.json`);if(!NATIVE&&result!=='cancelled'){backedUp();render();if(modal?.kind==='settings')renderSheet()}if(result!=='cancelled')toast(result==='downloaded'?'백업 파일을 내려받았어요.':'백업 파일을 보냈어요.')}
 catch(error){console.warn(error);toast('백업 파일을 만들지 못했어요.')}
 finally{button.disabled=false}
}
// One look only: light cream with the coral accent. The owner removed the brightness and accent settings (2026-12-17).
function applyTheme(){setBarStyle(false)}
// Android back button, or the browser's back in the web app: close what is open first, then step back towards Home, then leave the app.
onBackButton(()=>{
 if(viewer){closeViewer();return true}
 if(modal){if(!askBeforeClosing())closeOrBack();return true}
 if(welcomeView)return false;
 if(active===1&&selected){selected=null;showRemaining=false;if(openedFromHistory)active=historyPage;openedFromHistory=false;render();resetPrepScroll();return true}
 if(active===4&&inquiryKind){showInquiry(writing?inquiryKind:null);return true}
 if(active!==0){go(0);return true}
 return false;
});
onReminderTap(planId=>{
 if(!planId||!state.plans.some(p=>p.id===planId))return;
 if(modal){if(askBeforeClosing())return;closeSheet()}
 welcomeView=false;selected=planId;showRemaining=false;openedFromHistory=false;active=1;render();resetPrepScroll();
});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing&&modal?.kind==='note-unlock'&&e.target.dataset?.field==='password'){e.preventDefault();void saveSheet()}});
onResume(()=>{const today=localDay();if(today!==lastDay){lastDay=today;render()}syncReminders(reminders(state),{ask:false});refreshNotify();lockNoticeKey='';syncLockNotice();widgetKey='';syncWidget();mergeWidgetChecks();void expireTodayNote()});
// A widget tap opens the date it showed; with none (or one deleted meanwhile), the 데이트 준비 list.
onWidgetOpen(planId=>{
 const plan=state.plans.find(p=>p.id===planId);
 if(welcomeView&&!plan)return;
 if(viewer)closeViewer();
 if(modal)closeSheet();
 welcomeView=false;selected=plan?.id??null;showRemaining=false;openedFromHistory=false;active=1;render();resetPrepScroll();
});
appVersion().then(v=>{version=v});
document.addEventListener('keydown',e=>{if(modal||welcomeView||/INPUT|TEXTAREA/.test(e.target.tagName))return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();go(Math.max(0,Math.min(labels.length-1,active+(e.key==='ArrowRight'?1:-1))))}});
window.addEventListener('resize',()=>{if($('.pager')){$('.pager').scrollLeft=active*$('.pager').clientWidth;measureNav();alignHome()}});
document.fonts?.ready.then(alignHome);
setInterval(()=>{const today=localDay();if(today!==lastDay){lastDay=today;render()}if(todayNote||modal?.kind==='today-note')void expireTodayNote()},60000);
applyTheme();render();persist(false);refreshNotify();mergeWidgetChecks();void expireTodayNote();
if(!NATIVE)watchPictures();
if(!NATIVE)void watchUpdate(atStart=>{updateReady=true;if(atStart)void updateAtStart();if(!welcomeView&&!document.activeElement?.dataset?.inquiry)render()});
