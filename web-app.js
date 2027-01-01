// How the web app stands in for what a phone app gets from the system: its version, going back, and coming back to it.
// native.js uses it when the app does not run inside Capacitor. The saved data is in web-store.js.

// The web app's own number, apart from the Android one (package.json, build.gradle). Raise it with every published change.
export const WEB_VERSION='0.6.6';

// The browser's back (the button, or a swipe from the edge on an iPhone) closes what is open, like Android's back button.
// One extra history entry stands above the page: going back lands on the page itself, step() closes one thing, and the entry is put
// back. With nothing left to close, back leaves as usual. The entry is added on a tap: browsers skip ones a page adds by itself.
export function watchBack(step){
 const guarded=()=>history.state?.chaengGuard===true;
 const guard=()=>{if(!guarded())history.pushState({chaengGuard:true},'')};
 document.addEventListener('click',guard,true);
 addEventListener('popstate',()=>{if(guarded())return;if(step())guard();else history.back()});
}

// Two fingers don't enlarge the app, as in a phone's own apps. iPhones overlook user-scalable=no in Safari, so both the style and
// their own gesture event are used; the phone's own zoom (설정 > 손쉬운 사용) still works.
export function noZoom(){
 document.documentElement.style.touchAction='pan-x pan-y';
 // iPhones enlarge the page by themselves for small text fields, and there would be no way back: this stops that.
 document.querySelector('meta[name=viewport]').content+=',maximum-scale=1,user-scalable=no';
 for(const name of ['gesturestart','gesturechange'])document.addEventListener(name,e=>e.preventDefault(),{passive:false});
}

// Text in the app can't be picked out or copied with a long press (owner, 2027-01-01); what someone writes in a field can (style.css).
export function noCopy(){
 document.documentElement.classList.add('no-copy');
 const field=e=>(e.target instanceof Element?e.target:e.target?.parentElement)?.closest('input,textarea');
 for(const name of ['selectstart','copy'])document.addEventListener(name,e=>{if(!field(e))e.preventDefault()});
}

export function watchReturn(callback){document.addEventListener('visibilitychange',()=>{if(!document.hidden)callback()})}

// ---------- Home screen ----------
// On an iPhone the app is meant to live on the home screen: Safari may clear a site not opened for a week, and the home-screen app is
// taken to have a storage of its own. true once it runs from there.
export const onHomeScreen=()=>navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
// iPads call themselves Macs; no Mac has a touch screen.
const isIos=()=>/iPhone|iPad|iPod/.test(navigator.userAgent)||/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1;
// 'app' on the home screen, 'safari', or 'other' for the browsers inside KakaoTalk, Instagram and the like, where a home-screen app
// can't be counted on. null anywhere else than an iPhone or iPad.
export function iosPlace(){
 if(!isIos())return null;
 if(onHomeScreen())return'app';
 const ua=navigator.userAgent;
 return /Version\/[\d.]+.*Safari\//.test(ua)&&!/CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|Whale|DuckDuckGo|KAKAO|NAVER|DaumApps|Instagram|FBAN|FBAV|Line\/|Threads|Barcelona/i.test(ua)?'safari':'other';
}

// ---------- Pictures that didn't come ----------
// After a new version took over, the owner's iPhone showed the app without its pictures. One of the app's own that failed, or is still
// not there after a few seconds, is asked for once more, past everything kept on the device (sw.js leaves an address with ? alone).
export function watchPictures(){
 const again=img=>{
  if(img.tagName!=='IMG'||!img.src)return;
  const url=new URL(img.src);
  if(url.protocol==='blob:'||url.origin!==location.origin||url.search)return;
  url.search='?again='+Date.now();img.src=url.href;
 };
 const look=()=>{for(const img of document.images)if(img.loading!=='lazy'&&!(img.complete&&img.naturalWidth))again(img)};
 document.addEventListener('error',e=>again(e.target),true);
 setTimeout(look,5000);watchReturn(()=>setTimeout(look,2000));
}

// ---------- Opening without a network, and new versions (sw.js) ----------
let worker=null,replaced=false;
const CHECK_MS=60*1000,START_MS=15*1000;
// ready() runs when a newer version has taken over on the device (sw.js) and this page is still the old one; loading again shows it.
// It gets true just after opening, when hardly anything can have been touched yet. Looked for at every opening and on coming back, at
// most once a minute: an iPhone keeps a closed home-screen app alive for days.
export async function watchUpdate(ready){
 const service=navigator.serviceWorker,opened=Date.now();
 if(!service)return;
 // With no worker in charge yet this is the first visit, not an update.
 let inCharge=!!service.controller;
 service.addEventListener('controllerchange',()=>{if(inCharge){replaced=true;ready(Date.now()-opened<START_MS)}inCharge=true});
 try{worker=await service.register('./sw.js',{updateViaCache:'none'})}
 catch(error){console.warn(error);return}
 const look=()=>{worker.update().catch(()=>{})};
 if(inCharge)look();
 let checked=Date.now();
 watchReturn(()=>{if(Date.now()-checked<CHECK_MS)return;checked=Date.now();look()});
}
// Asked for in settings: 'ready', 'latest', or 'failed' (no network, or files still on their way to the server).
export async function findUpdate(){
 if(replaced)return'ready';
 if(!worker)return'failed';
 const late=ms=>new Promise((_,fail)=>setTimeout(()=>fail(new Error('no answer')),ms));
 try{
  await Promise.race([worker.update(),late(15000)]);
  const next=worker.installing??worker.waiting;
  if(!next)return replaced?'ready':'latest';
  await Promise.race([late(30000),new Promise((done,fail)=>{const see=()=>{if(next.state==='activated')done();else if(next.state==='redundant')fail(new Error('not installed'))};next.addEventListener('statechange',see);see()})]);
  return'ready';
 }catch(error){console.warn(error);return replaced?'ready':'failed'}
}
// Call only once everything is saved: the page loads again.
export function useUpdate(){location.reload()}
