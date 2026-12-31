// How the web app stands in for what a phone app gets from the system: its version, going back, and coming back to it.
// native.js uses it when the app does not run inside Capacitor. The saved data is in web-store.js.

// The web app's own number, apart from the Android one (package.json, build.gradle). Raise it with every published change.
export const WEB_VERSION='0.1.2';

// The browser's back (the button, or a swipe from the edge on an iPhone) closes what is open, like Android's back button.
// One extra history entry stands above the page: going back lands on the page itself, step() closes one thing, and the entry is put
// back. With nothing left to close, back leaves as usual. The entry is added on a tap: browsers skip ones a page adds by itself.
export function watchBack(step){
 const guarded=()=>history.state?.chaengGuard===true;
 const guard=()=>{if(!guarded())history.pushState({chaengGuard:true},'')};
 document.addEventListener('click',guard,true);
 addEventListener('popstate',()=>{if(guarded())return;if(step())guard();else history.back()});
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

// ---------- Opening without a network, and new versions (sw.js) ----------
let worker=null;
const CHECK_MS=60*60*1000;
// ready() runs when a newer version is on the device and only waits to be used. A home-screen app can stay open for days, so coming
// back to it also looks for one, at most once an hour.
export async function watchUpdate(ready){
 if(!('serviceWorker'in navigator))return;
 try{worker=await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'})}
 catch(error){console.warn(error);return}
 // With no worker in charge yet this is the first visit, not an update.
 const look=()=>{if(worker.waiting&&navigator.serviceWorker.controller)ready()};
 const follow=next=>next?.addEventListener('statechange',look);
 worker.addEventListener('updatefound',()=>follow(worker.installing));
 follow(worker.installing);look();
 let checked=Date.now();
 watchReturn(()=>{if(Date.now()-checked<CHECK_MS)return;checked=Date.now();worker.update().catch(()=>{})});
}
// Call only once everything is saved: the page loads again.
export function useUpdate(){
 const again=()=>location.reload();
 if(!worker?.waiting)return again();
 navigator.serviceWorker.addEventListener('controllerchange',again,{once:true});
 worker.waiting.postMessage('use-now');
 setTimeout(again,4000);
}
