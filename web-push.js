// Reminders in the web app: a small server (push-server/) wakes the phone at the right minute, and the phone itself says what for
// (sw.js), from a list kept here. The server gets the times and the address to wake, never a name or a record.
import*as web from'./web-store.js';
import{onHomeScreen,iosPlace}from'./web-app.js';

// Both empty until the owner has set the server up: reminders are then not offered at all.
export const PUSH_SERVER='https://chaeng-push.chaenggyeosseo.workers.dev';
export const PUSH_KEY='BBwrWLefNLsttbAU6SEORnJYVv7WLYTDAffhJwyaf8mVRf9MemGMlOnWZEb7CfUiNYT7oabVX5T_Mwas3P8PDmY';
const LINK='chaeng-web-push.json',LIST='chaeng-web-reminders.json',ASKED='chaeng-web-push-asked';

// link: {id, endpoint, sent, removing}: null when reminders are off on this device. `sent` is what the server last confirmed.
let link=null,wanted=[],running=null,again=false,timer=null,failed=false,asked=false;
const keep=()=>link?web.putText(LINK,JSON.stringify(link)):web.removeText(LINK);
export async function readPush(){asked=Boolean(await web.getText(ASKED).catch(()=>'?'));try{link=JSON.parse(await web.getText(LINK))}catch{link=null}return pushOn()}
export const pushOn=()=>Boolean(PUSH_SERVER&&link&&!link.removing);
// The app offers reminders by itself once, ever, and only where one tap is enough. Someone who turned them off isn't asked again.
export const mayOfferPush=()=>Boolean(PUSH_SERVER)&&!asked&&!link&&['default','granted'].includes(pushPermission());
export function pushOffered(){asked=true;web.putText(ASKED,'1').catch(error=>console.warn(error))}
export const pushLate=()=>pushOn()&&failed;
// 'home': only from the home screen on an iPhone. 'no': this browser can't. Otherwise the permission: default, granted, denied.
export function pushPermission(){
 if(iosPlace()&&!onHomeScreen())return'home';
 if(!('serviceWorker'in navigator&&'PushManager'in window&&'Notification'in window))return'no';
 return Notification.permission;
}
const toTime=local=>{const[date,time]=local.split('T'),[y,m,d]=date.split('-').map(Number),[h,mi]=time.split(':').map(Number);return new Date(y,m-1,d,h,mi).getTime()};
const times=()=>[...new Set(wanted.map(r=>toTime(r.at)))];
const signature=()=>JSON.stringify([link?.endpoint,times()]);
async function ask(path,body){
 const answer=await(await fetch(PUSH_SERVER+path,{method:'POST',body:JSON.stringify(body),credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)})).json();
 if(answer?.ok!==true)throw new Error('push server');
}
const keyBytes=()=>Uint8Array.from(atob(PUSH_KEY.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
async function subscription(){
 const{pushManager}=await navigator.serviceWorker.ready;
 return await pushManager.getSubscription()??await pushManager.subscribe({userVisibleOnly:true,applicationServerKey:keyBytes()});
}
// From a tap only: the phone asks for permission. Resolves to the permission; throws when the server couldn't be reached.
export async function turnOnPush(list){
 const permission=await Notification.requestPermission();
 if(permission!=='granted')return permission;
 const{endpoint}=await subscription(),id=link?.id??[...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join('');
 wanted=list;const before=link;link={id,endpoint,sent:''};
 try{await web.putText(LIST,JSON.stringify(stored()));await ask('/sync',{id,endpoint,times:times()});link.sent=signature();failed=false;await keep();pushOffered()}
 catch(error){link=before;throw error}
 return permission;
}
// Off here at once: the list goes, and the phone stops listening. The server is told, now or the next time there is a network.
export async function turnOffPush(){
 clearTimeout(timer);
 // One on its way would put this device back on the server.
 if(running)await running;
 if(!link)return;
 link={...link,removing:true};await keep();await web.removeText(LIST);
 try{await(await(await navigator.serviceWorker.ready).pushManager.getSubscription())?.unsubscribe()}catch(error){console.warn(error)}
 await finishRemoving();
}
async function finishRemoving(){try{await ask('/remove',{id:link.id});link=null;await keep()}catch(error){console.warn(error)}}
const stored=()=>wanted.map(({at,title,body,planId})=>({at:toTime(at),title,body,planId:planId??null}));
// After every save, on start and on coming back. What to say is kept here first, so the phone never announces something old; the
// server hears only when the times changed. A failure is tried again at the next one.
export function syncPush(list,done=()=>{}){
 if(!PUSH_SERVER||!link)return;
 wanted=list;clearTimeout(timer);timer=setTimeout(()=>{void run().then(done)},400);
}
async function run(){
 if(running){again=true;return running}
 running=(async()=>{do{again=false;await once()}while(again)})();
 try{await running}finally{running=null}
}
async function once(){
 try{
  if(link?.removing)return void await finishRemoving();
  if(!link)return;
  await web.putText(LIST,JSON.stringify(stored()));
  if(pushPermission()!=='granted')return;
  // The phone may have given a new address meanwhile.
  const{endpoint}=await subscription();
  if(!link||link.removing)return;
  link.endpoint=endpoint;
  const now=signature();
  if(link.sent===now){failed=false;return}
  await ask('/sync',{id:link.id,endpoint,times:times()});
  if(link&&!link.removing){link.sent=now;failed=false;await keep()}
 }catch(error){failed=true;console.warn('알림 시각을 전하지 못했어요.',error)}
}
// A tapped reminder: the date it was about, whether the app was open (a message) or not (in the address).
export function watchPushTap(open){
 if(!('serviceWorker'in navigator))return;
 navigator.serviceWorker.addEventListener('message',e=>{if(e.data?.openPlan)open(e.data.openPlan)});
 const id=/^#plan=(.+)$/.exec(location.hash)?.[1];
 // Once the app is drawn.
 if(id){history.replaceState(history.state,'',location.pathname);setTimeout(()=>{try{open(decodeURIComponent(id))}catch{}})}
}
