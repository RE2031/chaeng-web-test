// Where the web app (iPhone home screen, any browser) keeps everything: IndexedDB on this device. native.js uses it when the app
// does not run inside Capacitor; the Android and iPhone store apps never touch it.
// - files:  the same JSON files the app keeps on a phone, by the same names (records, 노트, 오늘의 노트, before-restore copy);
// - photos: one JPEG per entry, by the name the records use ('photos/<id>.jpg'). Bytes, not Blobs, which Safari has lost before.
// The name starts with chaeng-webapp- because every page of the same address shares one storage. The development-only localStorage
// key of older browser previews is never read.
const DB='chaeng-webapp-v1', FILES='files', PHOTOS='photos';
export const PHOTO_GRACE_MS=60*60*1000;

let opening=null;
function open(){
 return opening??=new Promise((resolve,reject)=>{
  const request=indexedDB.open(DB,1);
  request.onupgradeneeded=()=>{request.result.createObjectStore(FILES);request.result.createObjectStore(PHOTOS)};
  request.onerror=()=>reject(request.error);
  request.onsuccess=()=>{const db=request.result;db.onclose=()=>{opening=null};db.onversionchange=()=>{db.close();opening=null};resolve(db)};
 }).catch(error=>{opening=null;throw error});
}
// One transaction. Resolves only once it is complete, so "saved" means written. A connection iOS dropped while the app was in the
// background is opened again once; a full storage is not retried.
async function run(store,mode,work){
 for(let again=false;;again=true){
  let db;
  try{
   db=await open();
   return await new Promise((resolve,reject)=>{
    const tx=db.transaction(store,mode,{durability:'strict'});
    let request;
    tx.oncomplete=()=>resolve(request?.result);
    tx.onabort=()=>reject(tx.error??request?.error??new Error('aborted'));
    request=work(tx.objectStore(store));
   });
  }catch(error){
   if(again||error?.name==='QuotaExceededError')throw error;
   try{db?.close()}catch{}
   opening=null;
  }
 }
}

// ---------- Files ----------
// null only when there is none; trouble reading throws, so records are never taken for missing.
export const getText=async name=>(await run(FILES,'readonly',s=>s.get(name)))??null;
export const putText=(name,text)=>run(FILES,'readwrite',s=>s.put(text,name));
export const removeText=name=>run(FILES,'readwrite',s=>s.delete(name));

// ---------- Records, open in one place at a time ----------
// Two tabs each hold all the records, and the older one would save over the newer. So a tab that hears of another's save stops
// saving and loads again. Unchanged records are not written, or two tabs would keep reloading each other.
let last=null,stale=false,channel=null;
const reload=()=>{stale=true;location.reload()};
export async function readRecords(name){
 if(!channel&&typeof BroadcastChannel==='function'){channel=new BroadcastChannel(DB);channel.onmessage=reload}
 last=await getText(name);
 return last;
}
export async function saveRecords(name,text){
 if(stale)throw new Error('changed in another tab');
 if(text===last)return;
 await putText(name,text);
 last=text;
 channel?.postMessage('saved');
 askToKeep();
}
// Asks the browser not to clear this storage when space runs low. It may say no, so the app never promises anything about it.
let asked=false;
function askToKeep(){if(asked)return;asked=true;navigator.storage?.persist?.().catch(()=>{})}

// ---------- Photos ----------
export async function putPhoto(path,dataUrl){
 const text=atob(dataUrl.slice(dataUrl.indexOf(',')+1)),bytes=new Uint8Array(text.length);
 for(let i=0;i<text.length;i++)bytes[i]=text.charCodeAt(i);
 await run(PHOTOS,'readwrite',s=>s.put(bytes.buffer,path));
}
const readPhoto=path=>run(PHOTOS,'readonly',s=>s.get(path));
// As a data URL for a backup file, or null when there is no such photo.
export async function photoData(path){
 const buffer=await readPhoto(path);
 if(!buffer)return null;
 const bytes=new Uint8Array(buffer);
 let text='';
 for(let i=0;i<bytes.length;i+=0x8000)text+=String.fromCharCode(...bytes.subarray(i,i+0x8000));
 return 'data:image/jpeg;base64,'+btoa(text);
}
// Deletes the photos nothing uses. One added within the hour stays: another tab may be writing the memory it belongs to.
export async function removeUnusedPhotos(inUse,now=Date.now()){
 for(const path of await run(PHOTOS,'readonly',s=>s.getAllKeys()))
  if(!inUse.has(path)&&!(now-parseInt(path.slice(7,15),36)<PHOTO_GRACE_MS))await run(PHOTOS,'readwrite',s=>s.delete(path));
}

// The screens ask for a photo's address while they draw, and reading takes a moment. A photo not read yet gets an empty picture that
// carries its name, and is filled in once it is on the page. Only the latest are kept, so a large album doesn't fill the memory.
const EMPTY='data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7#',KEEP=60;
const urls=new Map();
export function photoAddress(path){
 const url=urls.get(path);
 if(!url)return EMPTY+path;
 urls.delete(path);urls.set(path,url);
 return url;
}
async function fill(img){
 const waiting=img.getAttribute('src'),path=waiting.slice(EMPTY.length);
 try{
  if(!urls.has(path)){
   const bytes=await readPhoto(path);
   if(!bytes)throw new Error('no photo');
   if(!urls.has(path))urls.set(path,URL.createObjectURL(new Blob([bytes],{type:'image/jpeg'})));
  }
  if(img.getAttribute('src')===waiting)img.src=photoAddress(path);
 }catch{if(img.getAttribute('src')===waiting)img.hidden=true}
 if(urls.size>KEEP){
  const shown=new Set([...document.images].map(i=>i.src));
  for(const [old,url] of urls){if(urls.size<=KEEP)break;if(!shown.has(url)){URL.revokeObjectURL(url);urls.delete(old)}}
 }
}
export function watchPhotos(){
 const look=node=>{
  if(node.nodeType!==1)return;
  for(const img of [...(node.matches('img')?[node]:[]),...node.querySelectorAll('img')])if(img.getAttribute('src')?.startsWith(EMPTY))void fill(img);
 };
 new MutationObserver(changes=>{for(const change of changes)change.addedNodes.forEach(look)}).observe(document.documentElement,{childList:true,subtree:true});
 // A page the browser kept while another was open may hold older records.
 addEventListener('pageshow',event=>{if(event.persisted)reload()});
}

// ---------- Backup ----------
// The iPhone share sheet (파일에 저장, 메일, AirDrop…) where the browser can share a file, a download otherwise.
export async function shareOrDownload(blob,name,title='챙겼어? 백업'){
 const file=new File([blob],name,{type:blob.type}),data={files:[file],title};
 if(navigator.canShare?.(data)){
  try{await navigator.share(data);return 'shared'}
  // Anything but the person closing it (say, reading a large album took too long after the tap): download instead.
  catch(error){if(error?.name==='AbortError')return 'cancelled'}
 }
 const url=URL.createObjectURL(blob),link=Object.assign(document.createElement('a'),{href:url,download:name});
 document.body.append(link);link.click();link.remove();
 setTimeout(()=>URL.revokeObjectURL(url),60000);
 return 'downloaded';
}
