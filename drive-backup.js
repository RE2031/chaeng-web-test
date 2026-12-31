// Backup into the user's own Google Drive (Android, optional; owner, 2026-12-23). The rules, apart from the screens (app.js) and
// from Google (native.js, DriveBackupPlugin.java):
// - a backup ("snapshot") is one JSON file with the records and a list of its photos. Each photo is a file of its own, named by
//   its SHA-256, so an unchanged photo is sent once. The snapshot goes last: one cut off half-way never exists;
// - done means looked up again in Drive: the snapshot and every photo in it are there, whole;
// - a phone tidies up only its own older snapshots; other phones' stay until the user deletes them all;
// - restoring changes nothing here until everything needed is on the phone and checked;
// - never in a snapshot: 노트 and 오늘의 노트.
import{normalizeState,backupData,photoFiles,mapPhotos,isInlinePhoto}from'./model.js';
export const SNAPSHOT_VERSION=1,KEEP_SNAPSHOTS=3,ORPHAN_MS=24*60*60*1000;
const FORMAT='chaenggyeosseo-drive',SHA=/^[0-9a-f]{64}$/,SPARE=5*1024*1024;
const fail=(code,extra)=>Object.assign(new Error(code),{code,...extra});
export const errorCode=error=>typeof error?.code==='string'&&/^[A-Z_]+$/.test(error.code)?error.code:'SERVER';

export function counts(state){return{plans:state.plans.filter(p=>!p.memoryOnly).length,memories:state.plans.filter(p=>p.memoryOnly||p.memory).length,anniversaries:state.anniversaries.length,photos:photoFiles(state).size}}
// Nothing the user has entered yet: not worth a backup, and nothing to lose in a restore.
export function hasRecords(state){const s=state.settings;return Boolean(state.plans.length||state.anniversaries.length||s.me||s.partner||s.start||s.homePhoto||Object.keys(state.templates).length)}

export function snapshotText(state,photos,now=new Date()){return JSON.stringify({format:FORMAT,version:SNAPSHOT_VERSION,createdAt:now.toISOString(),photos,data:backupData(state)})}
// -> {state, photos}: photos are the ones listed, by the name the records use.
export function readSnapshot(text){
 let raw;try{raw=JSON.parse(text)}catch{throw fail('CORRUPT')}
 if(raw?.format!==FORMAT||!Number.isInteger(raw.version)||raw.version<1)throw fail('CORRUPT');
 if(raw.version>SNAPSHOT_VERSION)throw fail('NEWER');
 const state=normalizeState(raw.data);
 if(!state||!Array.isArray(raw.photos))throw fail('CORRUPT');
 return{state,photos:new Map(raw.photos.filter(p=>p&&typeof p.path==='string'&&SHA.test(p.sha256)&&Number.isSafeInteger(p.size)&&p.size>0).map(p=>[p.path,p]))};
}

// What Drive holds. A file counts only when Drive's own checksum fits its name (photos) or is there (snapshots).
function sort(files){
 const snapshots=[],photos=new Map(),spare=[];
 for(const f of files){
  const p=f.appProperties??{},size=Number(f.size),at=Date.parse(f.createdTime)||0;
  if(p.kind==='snapshot'&&SHA.test(f.sha256Checksum)){
   const n=key=>Math.max(0,Math.trunc(Number(p[key]))||0);
   snapshots.push({id:f.id,sha256:f.sha256Checksum,at,device:String(p.device??''),model:String(p.model??''),version:n('version'),counts:{plans:n('plans'),memories:n('memories'),anniversaries:n('anniversaries'),photos:n('photos')}});
  }else if(p.kind==='photo'){
   const photo={id:f.id,sha256:f.sha256Checksum,size,at};
   if(f.name===`photo-${f.sha256Checksum}.jpg`&&!photos.has(photo.sha256))photos.set(photo.sha256,photo);else spare.push(photo);
  }
 }
 snapshots.sort((a,b)=>b.at-a.at);
 return{snapshots,photos,spare};
}

// Drive limits a property to 124 bytes with its name.
function short(text,max){let out='';for(const c of String(text??'')){if(new TextEncoder().encode(out+c).length>max)break;out+=c}return out}

// d: open(email,interactive), list(), hashPhotos(paths), uploadPhoto(photo), uploadText(name,text,properties), readText(file),
// downloadPhoto(file,path), remove(id); now only for tests. `link` is {email,id,device}: the connected account and this install.
export function createDriveBackup(d){
 const now=d.now??(()=>Date.now());
 // Google may answer with another account (one removed from the phone, for example): then nothing is read or written.
 async function enter(link){const account=await d.open(link.email,true);if(account.id!==link.id)throw fail('ACCOUNT',{email:account.email});return account}
 const look=async()=>sort(await d.list());

 async function backup(state,link,step=()=>{}){
  if(!hasRecords(state))throw fail('EMPTY');
  // As it is now; what is changed meanwhile goes into the next backup.
  const frozen=structuredClone(state);
  step({part:'check'});
  const account=await enter(link),local=await d.hashPhotos([...photoFiles(frozen)]),lost=photoFiles(frozen).size-local.length;
  const byPath=new Map(local.map(p=>[p.path,p])),unique=new Map(local.map(p=>[p.sha256,p]));
  const text=snapshotText(mapPhotos(frozen,path=>byPath.has(path)?path:null),local.map(({path,size,sha256})=>({path,size,sha256})),new Date(now()));
  let drive=await look();
  const send=async()=>{
   const missing=[...unique.values()].filter(p=>!drive.photos.has(p.sha256));
   const bytes=missing.reduce((sum,p)=>sum+p.size,0)+text.length*3;
   if(account.room!==undefined&&bytes>account.room)throw fail('QUOTA');
   for(const[i,photo]of missing.entries()){step({part:'photos',done:i,total:missing.length});await d.uploadPhoto(photo)}
  };
  await send();
  step({part:'records'});
  const stamp=new Date(now()).toISOString(),n=counts(frozen);
  const made=await d.uploadText(`snapshot-${stamp}.json`,text,{kind:'snapshot',version:String(SNAPSHOT_VERSION),device:short(link.device,60),model:short(account.model,80),plans:String(n.plans),memories:String(n.memories),anniversaries:String(n.anniversaries),photos:String(local.length)});
  step({part:'verify'});
  drive=await look();
  // Another phone's tidying may have taken a photo in between: send it once more.
  if([...unique.keys()].some(sha=>!drive.photos.has(sha))){await send();drive=await look()}
  if(!drive.snapshots.some(s=>s.id===made.id)||[...unique.keys()].some(sha=>!drive.photos.has(sha)))throw fail('INCOMPLETE');
  try{await tidy(drive,link)}catch(error){console.warn('drive tidy',errorCode(error))}
  return{at:now(),counts:{...n,photos:local.length},lost};
 }

 // Best effort, after a good backup. A photo goes only when every snapshot left was read and none has it, and it is a day old
 // (another phone may be in the middle of a backup).
 async function tidy(drive,link){
  const mine=drive.snapshots.filter(s=>s.device===link.device),old=new Set(mine.slice(KEEP_SNAPSHOTS).map(s=>s.id));
  for(const id of old)await d.remove(id);
  const day=now()-ORPHAN_MS,unused=[...drive.photos.values(),...drive.spare].filter(p=>p.at>0&&p.at<day);
  if(!unused.length)return;
  const used=new Set();
  for(const s of drive.snapshots)if(!old.has(s.id))for(const p of readSnapshot(await d.readText(s)).photos.values())used.add(p.sha256);
  for(const p of unused)if(!used.has(p.sha256)||drive.spare.includes(p))await d.remove(p.id);
 }

 async function snapshots(link){const account=await enter(link);return{account,...await look()}}

 // Reads one snapshot whole. `missing` photos are listed in it but not (or not whole) in Drive.
 async function read(snapshot,drive){
  if(snapshot.version>SNAPSHOT_VERSION)throw fail('NEWER');
  const{state,photos}=readSnapshot(await d.readText(snapshot)),used=photoFiles(state);
  const missing=[...used].filter(path=>{const p=photos.get(path),file=p&&drive.photos.get(p.sha256);return!file||file.size!==p.size}).length;
  return{state,photos,missing,total:used.size};
 }

 // Gets everything for the restored records onto the phone and returns those records; the caller saves them. mode 'merge' or
 // 'replace'. A photo this phone already has is not fetched. stop() true: gives up, nothing changed.
 async function restore({current,read:{state,photos},drive,account,mode,combine,step=()=>{},stop=()=>false}){
  const own=[...photoFiles(current)],here=await d.hashPhotos(own),bySha=new Map(here.map(p=>[p.sha256,p.path])),present=new Set(here.map(p=>p.path));
  const fetch=new Map();
  const incoming=mapPhotos(state,path=>{
   const p=photos.get(path),file=p&&drive.photos.get(p.sha256);
   if(!p)return null;
   if(bySha.has(p.sha256))return bySha.get(p.sha256);
   if(!file||file.size!==p.size)return null;
   const target=`photos/g${p.sha256}.jpg`;fetch.set(target,file);return target;
  });
  const next=combine(current,incoming,mode,path=>isInlinePhoto(path)||present.has(path));
  const needed=[...photoFiles(next)].filter(path=>fetch.has(path)),bytes=needed.reduce((sum,path)=>sum+fetch.get(path).size,0);
  if(account.free!==undefined&&bytes+SPARE>account.free)throw fail('SPACE');
  for(const[i,path]of needed.entries()){
   if(stop())throw fail('CANCELLED');
   step({part:'photos',done:i,total:needed.length});
   await d.downloadPhoto(fetch.get(path),path);
  }
  if(stop())throw fail('CANCELLED');
  return next;
 }

 // Snapshots first, so a deletion cut off half-way leaves no backup that only looks whole.
 async function removeAll(link){await enter(link);const{snapshots:s,photos,spare}=await look();for(const f of[...s,...photos.values(),...spare])await d.remove(f.id)}
 return{backup,snapshots,read,restore,removeAll};
}
