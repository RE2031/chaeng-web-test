// The web app's service worker: keeps the app's own files on the device, so it opens without a network. Records and photos are not
// here (web-store.js), and it never touches them. Not used inside the Android and iPhone store apps.
// The next line is filled in when the site is made (scripts/web-cache.mjs): a version made from the files themselves, and every file
// with its checksum. As it stands here, for trying things out on a PC, it keeps nothing.
const VERSION='82dbbbb0e2ff',FILES={"./":"sha256-Y3cWm4qNn1UArveNttj8hRQpP3yjaBfBY0rU0NUGEbg=","./anniversary-gift.webp":"sha256-DOLTyczkSsbvq23ETiVIuPMy8Mt1D2gbMOIi2fKskJM=","./app.js":"sha256-tGJ7NaM7+Ba/nLDKrQtrsWhiRNubkc2h+UTlCn+ki4Q=","./calendar.js":"sha256-hxt1U3UxKZlPN9njjZUJ2MF9HVY632HjYQtCKqjyN5Q=","./custom-notebook.webp":"sha256-AifAojWI+kHnVdzVHBjIoDRXkCCD8cekB8FyGN5eqQ8=","./day-trip.webp":"sha256-5LHxx1sQ0CaH/qdbhDI7juLpQa1gwnLybl3XK2W8xpg=","./drive-backup.js":"sha256-BiIX9Xl+yhAxPPExfdwqk88LhjiQzJxC1SeMKvq7cME=","./drive-car.webp":"sha256-nEOtj6kOSU0VA5yTSlj39duAj2wuIm7OhQI+iNZJiMQ=","./fonts/PretendardVariable.woff2":"sha256-lZnxL9QvwLzhzVC0egwCLhCNeqZN0NG7DtRPMoLZALQ=","./manifest.webmanifest":"sha256-0d+ojKIzayP/z6cUk5YY5sZWSuQvTtCntUtelELFhBM=","./meet-hearts.svg":"sha256-3l3Hf55LFkfwxtLZvPi/k3vbrtpdkZkdbFoDYE3/03Y=","./model.js":"sha256-UKpJU6UUvzCC2IPscgVy454doI3DJ1qb7TKrTlf2wz4=","./movie-popcorn.webp":"sha256-Daff4nJ51DbqdsT1pspelJhVgDTEFmMdd6cJA5k46ko=","./native.js":"sha256-367hgtTRi1ZLIN0pODPTuvapPym1/YmXhNr8wIhmVbM=","./note-lock.js":"sha256-GniQ78QyV4PCvsxBhEfVx+rcag5OSRAS4VR0YvG0pqI=","./note.svg":"sha256-eKPusKOIl3WxYI+TbkdMOSM/HW/VcE9N28xuq8UYE0I=","./overnight-trip.webp":"sha256-0HhEC7z672fqIQrK93T43RC99y6lwGGv7xSu/GGlsH8=","./pack-cafe.webp":"sha256-tjdQ6ehdYo1+NQEPR0Or0G9QGLEQpjrD64kjrsBu2fQ=","./pack-camping.webp":"sha256-dmTINxUZNfnqvb284GkDpBfB6/XHsASWohJC0U6WU8k=","./pack-park.webp":"sha256-MZQPR4YRr2N58dBrfW15KRkez7kwCriMbEIY4wKdQNg=","./pack-rainy.webp":"sha256-M9AiMwiduTah7STYsy0N4StKxO2hehnG2MHZ7enl+D4=","./pack-sea.webp":"sha256-wPy+pV9kktdNEpyvgfXKtAtnFewXlWO0t45qh0io22s=","./pack-show.webp":"sha256-Fyw8F7NsTP7P17a+yOUDjAoSqfTeOk2hEwwp+M3gWlw=","./picnic-basket.webp":"sha256-Cl/H0rLa9HA05tv7KgM4GPcPZLFvtXWk6NBTE8eoUpk=","./picnic-logo.png":"sha256-XgiZw0nQb1af30n3gxmEJiXTCOgeJik2Wcm0fPvDDPM=","./privacy.html":"sha256-jEMq/gYC30tSRKNmePdj9kIwJ4H1r1eSQQQNoF1cmhI=","./season-christmas.webp":"sha256-EAAqAvIpd/UhF6pfyc7jvxyisaGj8OXpG+XCtl6zZZ0=","./season-newyear.webp":"sha256-PrSiWUIYSbXLizhb117B4cExIl88rws1OZbcX+LSxh4=","./season-valentine.webp":"sha256-9zdTaHoEWLzaSJweW+0qyxsJUiniIp6KvduHCNxcTl4=","./season-whiteday.webp":"sha256-QBgUWkhBZlp/u3gBEL1FjWVI0/V+IVruGu4/vpZKp+M=","./style.css":"sha256-2UeXzZ2gpk4phnY7XL0YC1Bv6XJnRoZnE3rMeoM3FAo=","./terms.html":"sha256-OeC9B8BisgXc9r4OS+r4rNB4zzUQJlUUlP0Es4mHPlg=","./time-wheel.js":"sha256-dEsGFHI55Yxti2LrPG1896r+1E/39x+KU147Tp/j2Zo=","./today-note.js":"sha256-fYiVkJhj19CJZEMJfKAQ80IyDbe53qlaHMJGteAg6Iw=","./web-app.js":"sha256-dLoQYmF95qlU+B+6ZVx9CPGjFeZkHRR9ZT5bZ55SHXg=","./web-icon-180.png":"sha256-GTZ4+Elips8qeCqI9K8GGh1PHFS2LJIZd355ydYi4os=","./web-icon-192.png":"sha256-IsbZ6H/oY08pIieRwbM2LrxF7sJGapZxtzCXJm2fn04=","./web-icon-512.png":"sha256-j/fJIZJmnMZTKj9EuUnbFFi8qRZuWpR2BunrdquPGnU=","./web-icon-maskable-512.png":"sha256-Qg51oblO5ioV5ugIY8hSdAbxGNxkLJ96cvh1FDUKrKg=","./web-inquiry.js":"sha256-DC7SPggwcWXKZNoMXqfpyGRjlivjxYKaVNvxZAkQK7s=","./web-store.js":"sha256-gYJZCc0wtthYLH7oaIzIAMD46Y4SybkDzTEvWKzmeZs=","./wordmark.webp":"sha256-bCkr09Ty5CCbx7c1TJiDc+pjLcoIjwzOtDs+UqjrYf4="};

// Every page of the same address shares one cache storage: the name says whose this is, and only our own old ones are deleted.
const SCOPE=self.registration.scope,MINE=`chaeng-webapp-files ${SCOPE} `,CACHE=MINE+VERSION;
const kept=new Set(Object.keys(FILES).map(name=>new URL(name,SCOPE).href));

// All or nothing. A file that isn't the one this version was made with (a site halfway through being replaced) fails the checksum:
// the version in use stays, and the browser tries again later.
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 await Promise.all(Object.entries(FILES).map(async([name,integrity])=>{
  const url=new URL(name,SCOPE).href,response=await fetch(new Request(url,{cache:'reload',integrity}));
  if(!response.ok)throw new Error(`${name}: ${response.status}`);
  await cache.put(url,response);
 }));
})()));
// A new version waits until the app asks for it (web-app.js) or is closed everywhere, so files of two versions are never mixed.
self.addEventListener('message',event=>{if(event.data==='use-now')void self.skipWaiting()});
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith(MINE)&&name!==CACHE)await caches.delete(name);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url);
 url.hash='';
 if(event.request.mode==='navigate'){url.search='';if(url.href===SCOPE+'index.html')url.href=SCOPE}
 if(event.request.method!=='GET'||!kept.has(url.href))return;
 event.respondWith(caches.open(CACHE).then(cache=>cache.match(url.href)).catch(()=>null).then(found=>found??fetch(event.request)));
});
