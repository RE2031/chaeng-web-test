export const templates={
 '만나는 날':['휴대폰','지갑','보조배터리'],
 '피크닉':['돗자리','물티슈','휴지','마실 물','간식 또는 도시락','쓰레기봉투','보조배터리','자외선 차단제','밴드','날씨 확인','머리끈'],
 '영화관':['영화 예매 확인','상영 시간 확인','휴대전화','가벼운 겉옷','머리끈'],
 '드라이브':['운전면허증','주유·충전 확인','목적지 확인','마실 물','충전 케이블','머리끈'],
 '당일치기 여행':['교통편 예약 확인','신분증','보조배터리','편한 신발','밴드','마실 물','날씨 확인','머리끈'],
 '숙박 여행':['숙소 예약 확인','신분증','세면도구','갈아입을 옷','충전기','복용 중인 약','밴드','머리끈'],
 '직접 만들기':[]
};
// More date lists ('묶음'). Everyone has them all: this version has no paid part and no ads (owner, 2026-12-25).
export const packTemplates={
 // One of the free types until 2026-12-22 (owner). Dates already made with it and a saved list of its own stay as they are.
 '기념일 데이트':['예약 확인','선물','편지','이동 시간 확인','머리끈'],
 '비 오는 날':['우산','실내 데이트 장소 확인','여분 양말','손수건','젖어도 되는 신발','보조배터리','머리끈'],
 '캠핑':['캠핑장 예약 확인','텐트·타프 확인','침낭 또는 담요','랜턴과 여분 배터리','장작·착화제','아이스박스','벌레 기피제','상비약·밴드','쓰레기봉투','머리끈'],
 '카페 투어':['가고 싶은 카페 목록','영업시간·휴무일 확인','보조배터리','편한 신발','밴드','사진 찍을 휴대폰 저장 공간','머리끈'],
 '전시·공연':['티켓 예매 확인','입장 시간 확인','할인용 신분증·학생증','가벼운 겉옷','휴대전화 무음','머리끈'],
 '바다·물놀이':['수영복','비치타월','자외선 차단제','래시가드','아쿠아슈즈','밴드','방수팩','갈아입을 옷','비닐봉투','머리끈'],
 '놀이공원':['입장권·자유이용권 확인','편한 신발','밴드','보조배터리','자외선 차단제','머리끈','작은 가방']
};
export const PACK_TYPES=Object.keys(packTemplates);
// Season packs ('시즌 데이트').
// day: the date the pack is for; a date made with it is on that day (owner, 2026-12-19), only the time is chosen.
// from/to (month-day, inclusive): when a pack shows up by itself in the date-type choice; the rest wait in
// '모든 시즌 데이트', listed by month (`month`), so the choice stays short as packs are added.
const LEGACY_VALENTINE='밸런타인 홈데이트', VALENTINE='발렌타인';
export const seasonPacks={
 [VALENTINE]:{month:2,day:'02-14',from:'01-20',to:'02-20',items:['함께 만들 요리 장보기','초콜릿 또는 디저트','볼 영화·드라마 고르기','향초 또는 무드등','편지','선물 포장','담요','설거지는 내가','머리끈']},
 '화이트데이':{month:3,day:'03-14',from:'02-21',to:'03-20',items:['사탕 또는 선물','편지','꽃 예약','식당·카페 예약 확인','선물 포장','이동 시간 확인','보조배터리','사진 찍을 휴대폰 저장 공간','머리끈']},
 '크리스마스':{month:12,day:'12-25',from:'11-20',to:'12-25',items:['식당 예약 확인','케이크 예약·픽업 시간','선물','선물 포장','편지 또는 카드','붐비는 길 이동 시간 넉넉히','따뜻한 옷','핫팩','보조배터리','머리끈']},
 '연말 카운트다운':{month:12,day:'12-31',from:'12-26',to:'12-31',items:['카운트다운 볼 장소 정하기','식당·숙소 예약 확인','막차·택시 시간 확인','따뜻한 옷','핫팩','함께 마실 음료','올해 사진 골라 두기','새해 소원 편지','보조배터리','머리끈']}
};
export const SEASON_TYPES=Object.keys(seasonPacks);
export const isSeasonType=type=>Object.hasOwn(seasonPacks,type);
// The next such day from today (today itself counts).
export function seasonDate(type,today){const y=Number(today.slice(0,4)),date=`${y}-${seasonPacks[type].day}`;return date>=today?date:`${y+1}-${seasonPacks[type].day}`}
// The dates already made for this season pack on this very day, whatever their time (2026-12-25): a season day is one date a
// year, so a new one is not made beside them. Dates saved before this rule stay as they are, even several on one day.
export function seasonPlans(state,type,date){return isSeasonType(type)?state.plans.filter(p=>!p.memoryOnly&&p.type===type&&p.dateTime.slice(0,10)===date).sort((a,b)=>a.dateTime.localeCompare(b.dateTime)):[]}
export function inSeason(type,today){const{from,to}=seasonPacks[type],day=today.slice(5);return from<=to?day>=from&&day<=to:day>=from||day<=to}
// Season packs to show in the date-type choice: the ones in season. The rest are in '모든 시즌 데이트'.
export function shownSeasons(state,today){return SEASON_TYPES.filter(type=>inSeason(type,today))}
export const isPackType=type=>Object.hasOwn(packTemplates,type);
export const CUSTOM_DATE_TYPE='직접 만들기';
// The default list a new date of this type starts with: the person's own saved list first.
export function defaultList(state,type){return state.templates[type]??templates[type]??packTemplates[type]??seasonPacks[type]?.items??[]}
export const picnicOptions = [
 { id: 'lunch', label: '도시락 가져가요', items: ['보냉백', '아이스팩', '수저와 포크'] },
 { id: 'outdoors', label: '야외에 오래 있어요', items: ['모자', '자외선 차단제', '벌레 기피제'] },
 { id: 'cool', label: '날씨가 쌀쌀해요', items: ['가벼운 겉옷', '담요'] }
];

export function missingPicnicItems(plan, optionId) {
 if (plan?.type !== '피크닉') return [];
 const option = picnicOptions.find(option => option.id === optionId);
 const existing = new Set(plan.items.map(item => item.title.normalize().replace(/\s+/g, '')));
 return option?.items.filter(title => !existing.has(title.normalize().replace(/\s+/g, ''))) ?? [];
}

export function localDay(d=new Date()){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
export function dateParts(s){return s.split('-').map(Number)}
export function dayNumber(s){const[y,m,d]=dateParts(s);return Date.UTC(y,m-1,d)/86400000}
export function addDays(s,n){const[y,m,d]=dateParts(s);const v=new Date(Date.UTC(y,m-1,d+n));return `${v.getUTCFullYear()}-${String(v.getUTCMonth()+1).padStart(2,'0')}-${String(v.getUTCDate()).padStart(2,'0')}`}
export function daysIn(y,m){return new Date(Date.UTC(y,m,0)).getUTCDate()}
export function inYear(s,y){const[,m,d]=dateParts(s);return `${y}-${String(m).padStart(2,'0')}-${String(Math.min(d,daysIn(y,m))).padStart(2,'0')}`}
export function annual(s,today){const year=Number(today.slice(0,4));let d=inYear(s,year);return d<today?inYear(s,year+1):d}
export function together(s,today){return dayNumber(today)-dayNumber(s)+1}
export function occasions(state,today){const out=[];const s=state.settings;
 if(s.start){for(const day of [100,200,300]){const date=addDays(s.start,day-1);if(date>=today)out.push({key:'day'+day,title:day+'일',date,notify:s.autoAnniversary,note:''})}
 const years=Math.max(1,Number(today.slice(0,4))-Number(s.start.slice(0,4)));for(const year of[years,years+1]){const date=inYear(s.start,Number(s.start.slice(0,4))+year);if(date>=today)out.push({key:'year'+year,title:year+'주년',date,notify:s.autoAnniversary,note:''})}}
 for(const a of state.anniversaries){const date=a.annual?annual(a.date,today):a.date;if(date>=today)out.push({...a,date,key:'custom'+a.id})}
 return out.map(a=>({...a,...state.preferences[a.key]})).sort((a,b)=>a.date.localeCompare(b.date))
}
// The next automatic milestone (100·200·300일 or N주년) and how far from the first day toward it today is.
export function milestone(state,today){const start=state.settings.start;if(!start)return null;
 const next=occasions(state,today).find(a=>/^(day|year)\d/.test(a.key));if(!next)return null;
 const now=together(start,today),target=together(start,next.date);
 return{title:next.title,date:next.date,now,target,left:target-now,ratio:Math.min(1,Math.max(0,now/target))};
}
// The 100일·주년 a 기념일 데이트 can be for: the last one of each kind before `from`, then the next `count`. The first day is
// day 1 and a 주년 is the same month and day, as in occasions().
export const ANNIVERSARY_TYPE='기념일 데이트';
export function occasionChoices(start,from,count=6){
 if(!start)return[];
 const out=[],day=Math.max(1,Math.floor(together(start,from)/100)),year=Number(start.slice(0,4)),passed=Math.max(1,Number(from.slice(0,4))-year-1);
 for(let i=0;i<=count+1;i++){
  const n=(day+i)*100,y=passed+i;
  out.push({key:'day'+n,label:n+'일',date:addDays(start,n-1)},{key:'year'+y,label:y+'주년',date:inYear(start,year+y)});
 }
 const next=out.filter(o=>o.date>=from).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,count);
 const last=['day','year'].map(kind=>out.filter(o=>o.key.startsWith(kind)&&o.date<from).at(-1)).filter(Boolean).sort((a,b)=>a.date.localeCompare(b.date));
 return[...last,...next].map(o=>({...o,name:'우리 '+o.label}));
}
// What a date keeps of it: the name chosen then and the day itself, so neither moving the date nor changing the first day later
// renames it. Null for anything else; older dates are never given one by guessing.
export function cleanOccasion(o){return o&&/^(day[1-9]\d*00|year[1-9]\d*)$/.test(o.key)&&typeof o.name==='string'&&o.name&&/^\d{4}-\d{2}-\d{2}$/.test(o.date)?{key:o.key,name:o.name.slice(0,30),date:o.date}:null}
export function copyPlan(source,id,date,time){
 const {memory,occasion,...schedule}=source;
 return {...schedule,id,dateTime:date+'T'+time,items:source.items.map((item,i)=>({...item,id:id+'-'+i,checked:false}))};
}
export function demoState(today=localDay()){
 return {settings:{onboarded:true,me:'나',partner:'소중한 사람',start:addDays(today,-127),privateNotifications:true,autoAnniversary:false},plans:[{id:'sample-picnic',title:'피크닉',type:'피크닉',dateTime:addDays(today,1)+'T14:00',evening:false,twoHours:false,items:templates['피크닉'].map((title,i)=>({id:'sample-'+i,title,checked:i>=2&&i<=6,important:i<2,note:''}))}],anniversaries:[],templates:{},preferences:{}}
}
export function shiftLocal(value,minutes){const[date,time]=value.split('T');const[y,m,d]=dateParts(date);const[h,mi]=time.split(':').map(Number);const v=new Date(y,m-1,d,h,mi+minutes);return localDay(v)+'T'+String(v.getHours()).padStart(2,'0')+':'+String(v.getMinutes()).padStart(2,'0')}
function copula(word){const c=String(word).trim().slice(-1).charCodeAt(0)-0xAC00;return c>=0&&c<11172&&c%28===0?'예요':'이에요'}
// Device reminders the app shell should schedule, nearest first. Times are local "YYYY-MM-DDTHH:mm".
export function reminders(state,now=new Date(),limit=60){
 const s=state.settings,today=localDay(now),current=shiftLocal(today+'T00:00',now.getHours()*60+now.getMinutes()),hidden=s.privateNotifications,out=[];
 for(const p of state.plans){
  if(p.memoryOnly||!p.dateTime)continue;
  const left=(p.items??[]).filter(i=>!i.checked).length,body=hidden?'챙겼어?에서 준비물을 확인해 보세요.':left?`아직 챙길 준비물이 ${left}개 있어요.`:'준비 끝! 즐거운 데이트 하고 와요.';
  if(p.evening)out.push({key:`plan:${p.id}:evening`,planId:p.id,at:addDays(p.dateTime.slice(0,10),-1)+'T19:00',title:hidden?'내일 약속이 있어요':`내일은 ‘${p.title}’ 약속이 있어요`,body});
  if(p.twoHours)out.push({key:`plan:${p.id}:2h`,planId:p.id,at:shiftLocal(p.dateTime,-120),title:hidden?'곧 약속 시간이에요':`‘${p.title}’까지 2시간 남았어요`,body});
 }
 for(const a of occasions(state,today))if(a.notify&&s.weekBefore)out.push({key:`week:${a.key}:${a.date}`,at:addDays(a.date,-7)+'T19:00',title:hidden?'다음 주에 기억할 날이 있어요':`일주일 뒤 ${a.title}${copula(a.title)}`,body:hidden?'챙겼어?에서 확인해 보세요.':a.note?`준비 계획: ${a.note}`:'선물이나 예약, 지금 챙겨 두면 여유로워요.'});
 for(const a of occasions(state,today))if(a.notify)out.push({key:`day:${a.key}:${a.date}`,at:a.date+'T09:00',title:hidden?'오늘은 기억할 날이에요':`오늘은 ${a.title}${copula(a.title)}`,body:hidden?'챙겼어?에서 확인해 보세요.':a.note||'함께 기억하고 싶은 날이에요.'});
 return out.filter(r=>r.at>current).sort((a,b)=>a.at.localeCompare(b.at)).slice(0,limit);
}

// What the Android home-screen widget may know (DateWidget.java): the coming dates with their name, kind, time, the
// items (id, name, place and whether checked) and how many are left. No memos, photos or notes.
// An item whose id is missing or not the only one gets no id: it is shown, but can't be checked from the widget.
const WIDGET_ITEMS=100,widgetTitle=item=>String(item.title).slice(0,60);
export function widgetDates(state,now=new Date(),limit=30){
 const current=shiftLocal(localDay(now)+'T00:00',now.getHours()*60+now.getMinutes());
 return state.plans.filter(p=>!p.memoryOnly&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(p.dateTime)&&p.dateTime>=current).sort((a,b)=>a.dateTime.localeCompare(b.dateTime)).slice(0,limit).map(p=>{
  // n: the place in the list as the app shows it (important first). The unchecked come first, then the checked, each in
  // that order; the widget keeps the checked ones below, and one unchecked there goes back to its place (2026-12-22).
  const ranked=p.items.map((item,index)=>({item,index})).sort((a,b)=>Number(Boolean(b.item.important))-Number(Boolean(a.item.important))||a.index-b.index).map(({item},n)=>({item,n}));
  const shown=[...ranked.filter(r=>!r.item.checked),...ranked.filter(r=>r.item.checked)].slice(0,WIDGET_ITEMS);
  const only=item=>typeof item.id==='string'&&item.id&&p.items.filter(i=>i.id===item.id).length===1;
  return{id:p.id,title:String(p.title).slice(0,80),type:p.type,at:p.dateTime,total:p.items.length,items:shown.map(({item,n})=>({id:only(item)?item.id:'',title:widgetTitle(item),n,...(item.checked&&{checked:true})})),left:p.items.filter(i=>!i.checked).length};
 });
}
// Applies the checks tapped on the widget ({plan,item,title}) and returns the items that changed. Only ever checks;
// a date or item that is gone, or an item renamed since, is left alone.
// Taps on the widget, in the order they were made: each one sets one item checked (or, with checked:false, unchecked).
// Returns what changed, with what it was before, so a failed save can put it back.
export function applyWidgetChecks(state,checks){
 const changed=[];
 for(const check of checks){
  const same=state.plans.find(p=>p.id===check.plan)?.items.filter(i=>i.id===check.item)??[],checked=check.checked!==false;
  if(same.length!==1||widgetTitle(same[0])!==check.title||Boolean(same[0].checked)===checked)continue;
  changed.push({item:same[0],was:Boolean(same[0].checked)});same[0].checked=checked;
 }
 return changed;
}
// Photos in one memory.
export const PHOTO_LIMIT=5;
// New users start with the 100일·주년 reminders on (each one can be switched off in its own settings)
// and with the date names shown in reminders, plus a heads-up a week before each anniversary that has a reminder.
// What the subscription and ad builds (up to 1.0.1) kept in the settings. This version has neither, so they are dropped from
// records and backups wherever they turn up; the records themselves are never touched.
const PAID_SETTINGS=['plus','openedPacks','templateEditDay','templateEditTypes','firstDateSavedAt','hasSavedDate','lastDateAdDay','seasons'];
export function emptyState(){return{settings:{onboarded:false,me:'',partner:'',start:'',privateNotifications:false,autoAnniversary:true,weekBefore:true,homePhoto:null,lockNotice:false},plans:[],anniversaries:[],templates:{},preferences:{}}}
const CYCLE_KEYS=['cycleEnabled','cycleStart','cycleLength','cycleDuration','cycleHome','cycleNotify'];
// Brings any saved or imported data to the current shape. Returns null when it is not 챙겼어? data.
export function normalizeState(raw){
 if(!raw||typeof raw!=='object'||!raw.settings||typeof raw.settings!=='object'||!Array.isArray(raw.plans))return null;
 // Saved records keep their own choices; a record without one predates the new defaults and keeps the old ones
 // (automatic reminders off, date names hidden, no week-before reminder).
 const base=emptyState(),settings={...base.settings,autoAnniversary:false,privateNotifications:true,weekBefore:false,...raw.settings};
 for(const key of PAID_SETTINGS)delete settings[key];
 // Home couple photo (2026-12-20): a photo file reference in the app, inline in a browser or a backup.
 settings.homePhoto=isPhoto(settings.homePhoto)?settings.homePhoto:null;
 settings.lockNotice=settings.lockNotice===true;
 for(const key of CYCLE_KEYS)delete settings[key];
 // Brightness and accent colour were removed (owner's decision); old records may still carry them.
 delete settings.theme;delete settings.accent;
 const plans=raw.plans.filter(p=>p&&typeof p.id==='string'&&typeof p.dateTime==='string').map(p=>{
  const plan={...p,items:Array.isArray(p.items)?p.items:[]};
   if(plan.type===LEGACY_VALENTINE)plan.type=VALENTINE;
  const occasion=cleanOccasion(plan.occasion);if(occasion)plan.occasion=occasion;else delete plan.occasion;
  if(p.memory){const {photo,...memory}=p.memory;const photos=Array.isArray(memory.photos)?memory.photos:photo?[photo]:[];plan.memory={...memory,note:memory.note??'',photos:photos.filter(isPhoto)};}
  return plan;
 });
 const savedTemplates=raw.templates&&typeof raw.templates==='object'?{...raw.templates}:{};
 if(Object.hasOwn(savedTemplates,LEGACY_VALENTINE)){if(!Object.hasOwn(savedTemplates,VALENTINE))savedTemplates[VALENTINE]=savedTemplates[LEGACY_VALENTINE];delete savedTemplates[LEGACY_VALENTINE];}
 return{...base,...raw,settings,plans,anniversaries:Array.isArray(raw.anniversaries)?raw.anniversaries:[],templates:savedTemplates,preferences:raw.preferences&&typeof raw.preferences==='object'?raw.preferences:{}};
}
// A photo is either inline (browser, backup files, data saved before 2026-12-19) or a file the app saved
// under photos/ (see native.js).
export function isInlinePhoto(value){return typeof value==='string'&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(value)}
export function isPhotoFile(value){return typeof value==='string'&&/^photos\/[A-Za-z0-9_-]+\.jpg$/.test(value)}
export function isPhoto(value){return isInlinePhoto(value)||isPhotoFile(value)}
export function photoFiles(state){return new Set([...(state?.plans??[]).flatMap(plan=>plan.memory?.photos??[]),state?.settings?.homePhoto].filter(isPhotoFile))}
// Replaces inline photos with files written by save(dataUrl) -> reference. Returns the same state when nothing was inline.
export async function moveInlinePhotos(state,save){if(isInlinePhoto(state.settings?.homePhoto))state={...state,settings:{...state.settings,homePhoto:await save(state.settings.homePhoto)}};let moved=false;const plans=[];for(const plan of state.plans){const photos=plan.memory?.photos;if(!photos?.some(isInlinePhoto)){plans.push(plan);continue}const kept=[];for(const photo of photos)kept.push(isInlinePhoto(photo)?await save(photo):photo);moved=true;plans.push({...plan,memory:{...plan.memory,photos:kept}})}return moved?{...state,plans}:state}
// The records of a read backup in place of the ones here.
export function restoreBackup(current,incoming){return{...incoming,settings:{...incoming.settings,onboarded:true}}}
// The records alone: what any backup may hold.
export function backupData(state){const settings={...state.settings};for(const key of PAID_SETTINGS)delete settings[key];return{...state,settings}}
// Every photo reference through f; one it gives null for is left out.
export function mapPhotos(state,f){return{...state,settings:{...state.settings,homePhoto:state.settings.homePhoto?f(state.settings.homePhoto):null},plans:state.plans.map(plan=>plan.memory?{...plan,memory:{...plan.memory,photos:(plan.memory.photos??[]).map(f).filter(Boolean)}}:plan)}}
// Adds what only the backup has. On anything both have, this phone's own version stays, so doing it twice changes nothing more.
// here(photo): false for a photo whose file is gone (Android's own backup brings records without photos); the backup's is taken.
export function mergeBackup(current,incoming,here=()=>true){
 const theirs=new Map(incoming.plans.map(plan=>[plan.id,plan])),mine=new Set(current.plans.map(plan=>plan.id));
 const plans=current.plans.map(plan=>{
  const other=theirs.get(plan.id)?.memory;
  if(!other)return plan;
  if(!plan.memory)return{...plan,memory:other};
  const kept=(plan.memory.photos??[]).filter(here);
  return kept.length===(plan.memory.photos??[]).length?plan:{...plan,memory:{...plan.memory,photos:[...new Set([...kept,...other.photos])]}};
 });
 const same=(a,b)=>a.id===b.id||(a.title===b.title&&a.date===b.date&&Boolean(a.annual)===Boolean(b.annual));
 const s=current.settings,o=incoming.settings,homePhoto=s.homePhoto&&here(s.homePhoto)?s.homePhoto:o.homePhoto??s.homePhoto;
 return{...current,plans:[...plans,...incoming.plans.filter(plan=>!mine.has(plan.id))],anniversaries:[...current.anniversaries,...incoming.anniversaries.filter(a=>!current.anniversaries.some(b=>same(a,b)))],
  templates:{...incoming.templates,...current.templates},preferences:{...incoming.preferences,...current.preferences},settings:{...s,me:s.me||o.me,partner:s.partner||o.partner,start:s.start||o.start,homePhoto,onboarded:true}};
}
export function applyBackup(current,incoming,mode,here){return mode==='replace'?restoreBackup(current,incoming):mergeBackup(current,incoming,here)}
// Backup file contents: records and photos only.
export function backupJson(state,now=new Date()){return JSON.stringify({app:'chaenggyeosseo',version:1,exportedAt:now.toISOString(),data:backupData(state)})}
export function readBackup(text){let parsed;try{parsed=JSON.parse(text)}catch{return null}const data=parsed?.app==='chaenggyeosseo'?parsed.data:parsed;const state=normalizeState(data);if(!state)return null;
// A backup carries photos inline; a bare file name would point at a file that isn't on this phone.
for(const plan of state.plans)if(plan.memory)plan.memory.photos=plan.memory.photos.filter(isInlinePhoto);
if(!isInlinePhoto(state.settings.homePhoto))state.settings.homePhoto=null;
return state}
