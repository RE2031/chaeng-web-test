// The web app's service worker: keeps the app's own files on the device, so it opens without a network. Records and photos are not
// here (web-store.js), and it never touches them. Not used inside the Android and iPhone store apps.
// The next line is filled in when the site is made (scripts/web-cache.mjs): a version made from the files themselves, and every file
// with its checksum. As it stands here, for trying things out on a PC, it keeps nothing.
const VERSION='4d113580b616',FILES={"./":"sha256-Y3cWm4qNn1UArveNttj8hRQpP3yjaBfBY0rU0NUGEbg=","./anniversary-gift.webp":"sha256-DOLTyczkSsbvq23ETiVIuPMy8Mt1D2gbMOIi2fKskJM=","./app.js":"sha256-U2fPAiU2WEgpfljHYtKmlAHtX5qGVt0nI3ZA5dBVJlA=","./calendar.js":"sha256-hxt1U3UxKZlPN9njjZUJ2MF9HVY632HjYQtCKqjyN5Q=","./custom-notebook.webp":"sha256-AifAojWI+kHnVdzVHBjIoDRXkCCD8cekB8FyGN5eqQ8=","./day-trip.webp":"sha256-5LHxx1sQ0CaH/qdbhDI7juLpQa1gwnLybl3XK2W8xpg=","./drive-backup.js":"sha256-BiIX9Xl+yhAxPPExfdwqk88LhjiQzJxC1SeMKvq7cME=","./drive-car.webp":"sha256-nEOtj6kOSU0VA5yTSlj39duAj2wuIm7OhQI+iNZJiMQ=","./fonts/PretendardVariable.woff2":"sha256-lZnxL9QvwLzhzVC0egwCLhCNeqZN0NG7DtRPMoLZALQ=","./manifest.webmanifest":"sha256-0d+ojKIzayP/z6cUk5YY5sZWSuQvTtCntUtelELFhBM=","./meet-hearts.svg":"sha256-3l3Hf55LFkfwxtLZvPi/k3vbrtpdkZkdbFoDYE3/03Y=","./model.js":"sha256-UKpJU6UUvzCC2IPscgVy454doI3DJ1qb7TKrTlf2wz4=","./movie-popcorn.webp":"sha256-Daff4nJ51DbqdsT1pspelJhVgDTEFmMdd6cJA5k46ko=","./native.js":"sha256-J1jXfOBs8ho/60j1ThtouosRko5iBVA2VZEhybz+Uvc=","./note-lock.js":"sha256-GniQ78QyV4PCvsxBhEfVx+rcag5OSRAS4VR0YvG0pqI=","./note.svg":"sha256-eKPusKOIl3WxYI+TbkdMOSM/HW/VcE9N28xuq8UYE0I=","./overnight-trip.webp":"sha256-0HhEC7z672fqIQrK93T43RC99y6lwGGv7xSu/GGlsH8=","./pack-cafe.webp":"sha256-tjdQ6ehdYo1+NQEPR0Or0G9QGLEQpjrD64kjrsBu2fQ=","./pack-camping.webp":"sha256-dmTINxUZNfnqvb284GkDpBfB6/XHsASWohJC0U6WU8k=","./pack-park.webp":"sha256-MZQPR4YRr2N58dBrfW15KRkez7kwCriMbEIY4wKdQNg=","./pack-rainy.webp":"sha256-M9AiMwiduTah7STYsy0N4StKxO2hehnG2MHZ7enl+D4=","./pack-sea.webp":"sha256-wPy+pV9kktdNEpyvgfXKtAtnFewXlWO0t45qh0io22s=","./pack-show.webp":"sha256-Fyw8F7NsTP7P17a+yOUDjAoSqfTeOk2hEwwp+M3gWlw=","./picnic-basket.webp":"sha256-Cl/H0rLa9HA05tv7KgM4GPcPZLFvtXWk6NBTE8eoUpk=","./picnic-logo.png":"sha256-XgiZw0nQb1af30n3gxmEJiXTCOgeJik2Wcm0fPvDDPM=","./privacy.html":"sha256-5UNL2Xs+lnJUx9tlw36PtlRbSxyECfHLnFybwlu9ml4=","./season-christmas.webp":"sha256-EAAqAvIpd/UhF6pfyc7jvxyisaGj8OXpG+XCtl6zZZ0=","./season-newyear.webp":"sha256-PrSiWUIYSbXLizhb117B4cExIl88rws1OZbcX+LSxh4=","./season-valentine.webp":"sha256-9zdTaHoEWLzaSJweW+0qyxsJUiniIp6KvduHCNxcTl4=","./season-whiteday.webp":"sha256-QBgUWkhBZlp/u3gBEL1FjWVI0/V+IVruGu4/vpZKp+M=","./style.css":"sha256-fYUu8ITApos4Glj2E6lsukDwUYRIhSH98gFfeA0eWKY=","./terms.html":"sha256-Yoxg5Rz/Bf2cME9/eAvAaOgImHVl7QtV+wVtVasI87A=","./time-wheel.js":"sha256-dEsGFHI55Yxti2LrPG1896r+1E/39x+KU147Tp/j2Zo=","./today-note.js":"sha256-fYiVkJhj19CJZEMJfKAQ80IyDbe53qlaHMJGteAg6Iw=","./web-app.js":"sha256-UATCCOJ2pNf6ppLhSTHw5U14nGPZMm0YFaoakGcLjFc=","./web-icon-180.png":"sha256-GTZ4+Elips8qeCqI9K8GGh1PHFS2LJIZd355ydYi4os=","./web-icon-192.png":"sha256-IsbZ6H/oY08pIieRwbM2LrxF7sJGapZxtzCXJm2fn04=","./web-icon-512.png":"sha256-j/fJIZJmnMZTKj9EuUnbFFi8qRZuWpR2BunrdquPGnU=","./web-icon-maskable-512.png":"sha256-Qg51oblO5ioV5ugIY8hSdAbxGNxkLJ96cvh1FDUKrKg=","./web-inquiry.js":"sha256-+ZPjS2RZe1NiLupkOYINpwWEPKPvhu0nMXqDzZ9n0Nc=","./web-items.js":"sha256-tUQZK9rcL5QQ52EcIjCJ7YBI+QoRLw3BjapzyWYU9AE=","./web-push.js":"sha256-4V+SIFsgbK0/5UPJ+LGXVFNwttxErBayYXyfKvNXu7U=","./web-store.js":"sha256-gYJZCc0wtthYLH7oaIzIAMD46Y4SybkDzTEvWKzmeZs=","./web-tick.js":"sha256-kxEUkXuvHo4DJFQyQ09FOftJhNZ+o/y/LxZpWEsEiaM=","./wordmark.webp":"sha256-bCkr09Ty5CCbx7c1TJiDc+pjLcoIjwzOtDs+UqjrYf4="};

// Every page of the same address shares one cache storage: the name says whose this is, and only our own old ones are deleted.
const SCOPE=self.registration.scope,MINE=`chaeng-webapp-files ${SCOPE} `,CACHE=MINE+VERSION;
const kept=new Set(Object.keys(FILES).map(name=>new URL(name,SCOPE).href));

// All or nothing. A file that isn't the one this version was made with (a site halfway through being replaced) fails the checksum:
// the version in use stays, and the browser tries again later.
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const began=Date.now();
 const cache=await caches.open(CACHE);
 await Promise.all(Object.entries(FILES).map(async([name,integrity])=>{
  const url=new URL(name,SCOPE).href,response=await fetch(new Request(url,{cache:'reload',integrity}));
  if(!response.ok)throw new Error(`${name}: ${response.status}`);
  // Cloudflare Pages sends privacy.html on to /privacy. A kept answer that was sent on can't open a page: a plain copy can.
  await cache.put(url,response.redirected?new Response(await response.blob(),{headers:response.headers}):response);
 }));
 // Then it takes over without waiting for the app to be closed: iPhones can leave a home-screen app's new version waiting for good
 // (bugs.webkit.org 199110). An open page has all its code by then, hence the few seconds, and goes on with it until it loads again.
 if(self.registration.active)await new Promise(done=>setTimeout(done,Math.max(0,3000-(Date.now()-began))));
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 // The one before stays until the next version: an open page may still be reading its pictures from it (owner's iPhone, 0.4.2).
 const before=(await caches.keys()).filter(name=>name.startsWith(MINE)&&name!==CACHE);
 for(const name of before.slice(0,-1))await caches.delete(name);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url);
 url.hash='';
 if(event.request.mode==='navigate'){url.search='';if(url.href===SCOPE+'index.html')url.href=SCOPE}
 if(event.request.method!=='GET'||!kept.has(url.href))return;
 event.respondWith(caches.open(CACHE).then(cache=>cache.match(url.href)).catch(()=>null).then(found=>found??fetch(event.request)));
});

// ---------- Reminders (web-push.js, push-server/) ----------
// The server only wakes the phone. What it is about is looked up in the list the app left on this device, so no name ever leaves it.
// A phone expects every push to show something: with nothing found, a plain line.
function files(mode,work){
 return new Promise((resolve,reject)=>{
  const opening=indexedDB.open('chaeng-webapp-v1');
  // Not there: nothing may be made from here.
  opening.onupgradeneeded=()=>opening.transaction.abort();
  opening.onerror=()=>reject(opening.error);
  opening.onsuccess=()=>{const db=opening.result;try{const tx=db.transaction('files',mode),store=tx.objectStore('files');let out;tx.oncomplete=()=>{db.close();resolve(out)};tx.onabort=()=>{db.close();reject(tx.error)};work(store,value=>{out=value})}catch(error){db.close();reject(error)}};
 });
}
async function dueReminders(){
 const name='chaeng-web-reminders.json',now=Date.now()+60000;
 return await files('readwrite',(store,give)=>{
  store.get(name).onsuccess=event=>{
   const list=JSON.parse(event.target.result??'[]'),due=list.filter(r=>r.at<=now&&r.at>now-6*60*60*1000);
   if(due.length)store.put(JSON.stringify(list.filter(r=>r.at>now)),name);
   give(due);
  };
 });
}
self.addEventListener('push',event=>event.waitUntil((async()=>{
 let due=[];
 try{due=await dueReminders()}catch(error){console.warn(error)}
 if(!due.length)due=[{title:'챙겼어?',body:'다가오는 일정을 확인해 보세요.',planId:null}];
 for(const r of due)await self.registration.showNotification(r.title,{body:r.body,icon:'./web-icon-192.png',lang:'ko',data:{planId:r.planId}});
})()));
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 const plan=event.notification.data?.planId;
 event.waitUntil((async()=>{
  const open=(await self.clients.matchAll({type:'window',includeUncontrolled:true})).find(c=>c.url.startsWith(SCOPE));
  if(!open)return self.clients.openWindow(SCOPE+(plan?'#plan='+encodeURIComponent(plan):''));
  await open.focus();
  if(plan)open.postMessage({openPlan:plan});
 })());
});
