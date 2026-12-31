// Bridge to the phone. In a browser (the web app) saved data goes to web-store.js, going back and coming back to web-app.js, and
// what a browser can't do (reminders, lock screen, widget, Drive) does nothing: app.js doesn't show it there (NATIVE);
// inside the Capacitor app it talks to the native plugins.
import * as web from './web-store.js';
import { WEB_VERSION, watchBack, watchReturn } from './web-app.js';
import { syncPush, watchPushTap } from './web-push.js';
export const isNativeApp = () => !!window.Capacitor?.isNativePlatform?.();
export const platform = () => window.Capacitor?.getPlatform?.() ?? 'web';

const STORAGE = 'chaeng-web-preview-v1';
const STATE_FILE = 'chaeng-state.json';

let corePromise = null;
const plugins = new Map();
function loadScript(src) {
 return new Promise((resolve, reject) => {
  const script = document.createElement('script');
  script.src = src; script.onload = resolve; script.onerror = reject;
  document.head.append(script);
 });
}
// Capacitor plugin proxies answer every property, including `then`, so a proxy must never be the
// resolved value of a promise: awaiting it would wait forever. Always wrap it in an object.
async function plugin(name) {
 corePromise ??= window.capacitorExports ? Promise.resolve() : loadScript('./vendor/capacitor.js');
 await corePromise;
 if (!plugins.has(name)) plugins.set(name, window.capacitorExports.registerPlugin(name));
 return { p: plugins.get(name) };
}

// ---------- Saved data ----------
// The app keeps everything in one JSON file in its private storage. Older builds used localStorage;
// that copy is read once and moved over. The web app throws when its records can't be read (app.js stops there).
export async function loadState() {
 if (!isNativeApp()) return JSON.parse(await web.readRecords(STATE_FILE));
 try {
  const { p } = await plugin('Filesystem');
  const { data } = await p.readFile({ path: STATE_FILE, directory: 'DATA', encoding: 'utf8' });
  return JSON.parse(data);
 } catch {
  return readLocal();
 }
}
// The subscription builds also kept chaeng-rights.json and chaeng-access.json here. This version neither reads, writes nor deletes
// them; backup_rules.xml still leaves them out of Android's own backup.
function readLocal() { try { return JSON.parse(localStorage.getItem(STORAGE)); } catch { return null; } }

let saveChain = Promise.resolve();
// Resolves to true when the data is safely written.
// The 노트 is one file of its own (NOTE_FILE). LOCKED_NOTE_FILE is one that a test build of 2026-12-21 encrypted; it is only
// read, and deleted once its text is safely in NOTE_FILE. Errors here never carry any of the text.
const NOTE_KEY='chaeng-private-note-v1', NOTE_FILE='chaeng-private-note.json';
const LOCKED_NOTE_KEY='chaeng-locked-note-v1', LOCKED_NOTE_FILE='chaeng-locked-note.json';
// False only when the phone says the file isn't there; any other trouble throws, so a note is never taken for missing.
async function noteFileExists(file,key){
 if(!isNativeApp())return await web.getText(file)!==null;
 const {p}=await plugin('Filesystem');
 try{await p.stat({path:file,directory:'DATA'});return true}
 catch(error){if(error?.code==='OS-PLUG-FILE-0008'||/not exist/i.test(String(error?.message)))return false;throw new Error('note file unreadable')}
}
async function readNoteFile(file,key){
 try{
  if(!isNativeApp())return JSON.parse(await web.getText(file));
  const {p}=await plugin('Filesystem');
  return JSON.parse((await p.readFile({path:file,directory:'DATA',encoding:'utf8'})).data);
 }catch{throw new Error('note file unreadable')}
}
async function deleteNoteFile(file,key){
 if(!isNativeApp())return web.removeText(file);
 const {p}=await plugin('Filesystem');
 try{await p.deleteFile({path:file+'.tmp',directory:'DATA'})}catch{}
 try{await p.deleteFile({path:file,directory:'DATA'})}catch{}
}
// 'locked', 'plain' or 'none'.
export async function noteStatus(){return await noteFileExists(LOCKED_NOTE_FILE,LOCKED_NOTE_KEY)?'locked':await noteFileExists(NOTE_FILE,NOTE_KEY)?'plain':'none'}
export async function readPlainNote(){return await noteFileExists(NOTE_FILE,NOTE_KEY)?readNoteFile(NOTE_FILE,NOTE_KEY):null}
export const readLockedNote=()=>readNoteFile(LOCKED_NOTE_FILE,LOCKED_NOTE_KEY);
export const savePlainNote=note=>writeData(JSON.stringify(note),NOTE_KEY,NOTE_FILE);
export const deletePlainNote=()=>deleteNoteFile(NOTE_FILE,NOTE_KEY);
export const deleteLockedNote=()=>deleteNoteFile(LOCKED_NOTE_FILE,LOCKED_NOTE_KEY);
// 오늘의 노트: a file of its own, never the 노트's, kept out of backups like it (backup_rules.xml).
const TODAY_NOTE_KEY='chaeng-today-note-v1', TODAY_NOTE_FILE='chaeng-today-note.json';
export async function readTodayNote(){return await noteFileExists(TODAY_NOTE_FILE,TODAY_NOTE_KEY)?readNoteFile(TODAY_NOTE_FILE,TODAY_NOTE_KEY):null}
export const saveTodayNote=note=>writeData(JSON.stringify(note),TODAY_NOTE_KEY,TODAY_NOTE_FILE);
export const deleteTodayNote=()=>deleteNoteFile(TODAY_NOTE_FILE,TODAY_NOTE_KEY);
export async function setPrivateScreen(on){
 if(!isNativeApp()||platform()!=='android')return;
 try{const {p}=await plugin('PrivateScreen');await p.set({on})}catch{}
}
export const saveState=json=>writeData(json,STORAGE,STATE_FILE);
// Resolves when every save asked for so far is done, also ones asked for meanwhile.
export async function savesSettled(){let last;do{last=saveChain;await last}while(last!==saveChain)}
function writeData(json,key,file){
 saveChain = saveChain.then(async () => {
  try {
   if (!isNativeApp()) { await (file === STATE_FILE ? web.saveRecords : web.putText)(file, json); return true; }
   const { p } = await plugin('Filesystem');
   await p.writeFile({ path: file + '.tmp', directory: 'DATA', encoding: 'utf8', data: json });
   await p.rename({ from: file + '.tmp', to: file, directory: 'DATA', toDirectory: 'DATA' });
   if (key) try { localStorage.removeItem(key); } catch {}
   return true;
  } catch (error) {
   console.warn('기록을 저장하지 못했어요.', error);
   return false;
  }
 });
 return saveChain;
}

// ---------- Photos ----------
// In the app each photo is its own JPEG under photos/ in private storage, and the saved data keeps only
// 'photos/<id>.jpg'. Putting every photo inside the one data file made each save pass the whole album
// through the native bridge, and the app ran out of memory at about 100 photos (2026-12-19).
// The web app keeps them the same way in web-store.js.
const PHOTO_REF = /^photos\/[A-Za-z0-9_-]+\.jpg$/;
let photoBase = '';
export async function initPhotos() {
 if (!isNativeApp()) return web.watchPhotos();
 try {
  const { p } = await plugin('Filesystem');
  const { uri } = await p.getUri({ path: 'photos', directory: 'DATA' });
  photoBase = window.Capacitor.convertFileSrc(uri).replace(/\/+$/, '');
 } catch (error) { console.warn('사진 폴더를 찾지 못했어요.', error); }
}
export function photoUrl(photo) { return !PHOTO_REF.test(photo) ? photo : isNativeApp() ? `${photoBase}/${photo.slice(7)}` : web.photoAddress(photo); }
// Saves a data URL as a file and returns its reference. Throws if the file can't be written.
export async function storePhoto(dataUrl) {
 if (PHOTO_REF.test(dataUrl)) return dataUrl;
 const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
 const path = `photos/${id}.jpg`;
 if (!isNativeApp()) { await web.putPhoto(path, dataUrl); return path; }
 const { p } = await plugin('Filesystem');
 await p.writeFile({ path, directory: 'DATA', data: dataUrl.slice(dataUrl.indexOf(',') + 1), recursive: true });
 return path;
}
// Deletes photo files that no saved memory uses any more (removed photos, deleted memories).
export async function prunePhotos(inUse) {
 try {
  if (!isNativeApp()) return await web.removeUnusedPhotos(inUse);
  const { p } = await plugin('Filesystem');
  const { files } = await p.readdir({ path: 'photos', directory: 'DATA' });
  for (const file of files) {
   const name = typeof file === 'string' ? file : file.name;
   if (!inUse.has(`photos/${name}`)) await p.deleteFile({ path: `photos/${name}`, directory: 'DATA' });
  }
 } catch {}
}

// ---------- Backup ----------
// The backup file carries the photos inline so it works on another phone. On the phone it is written
// in pieces, one photo at a time, so a large album never crosses the native bridge in one go.
export async function shareBackup(json, fileName) {
 const parts = json.split(/"(photos\/[A-Za-z0-9_-]+\.jpg)"/);
 if (!isNativeApp()) {
  for (let i = 1; i < parts.length; i += 2) parts[i] = JSON.stringify(await web.photoData(parts[i]));
  return web.shareOrDownload(new Blob(parts, { type: 'application/json' }), fileName);
 }
 const { p: fs } = await plugin('Filesystem');
 const { uri } = await fs.writeFile({ path: fileName, directory: 'CACHE', encoding: 'utf8', data: parts[0] });
 for (let i = 1; i < parts.length; i += 2) {
  let photo = 'null';
  try { photo = `"data:image/jpeg;base64,${(await fs.readFile({ path: parts[i], directory: 'DATA' })).data}"`; } catch {}
  await fs.appendFile({ path: fileName, directory: 'CACHE', encoding: 'utf8', data: photo + parts[i + 1] });
 }
 const { p: share } = await plugin('Share');
 try {
  await share.share({ title: '챙겼어? 백업', files: [uri], dialogTitle: '백업 파일 보관하기' });
  return 'shared';
 } catch (error) {
  if (/cancel/i.test(String(error?.message ?? error))) return 'cancelled';
  throw error;
 }
}

// ---------- Google Drive backup (Android; the rules are in drive-backup.js, the sign-in in DriveBackupPlugin.java) ----------
export const driveAvailable=()=>isNativeApp()&&platform()==='android';
async function drive(method,options={}){
 const {p}=await plugin('DriveBackup');
 // Asked first, since Google's own window says little without a network.
 if(navigator.onLine===false&&method!=='hashPhotos')throw Object.assign(new Error('OFFLINE'),{code:'OFFLINE'});
 return p[method](options);
}
export const driveNative={
 connect:()=>drive('connect'),
 open:(email,interactive)=>drive('open',{email,interactive}),
 list:async()=>(await drive('list')).files,
 hashPhotos:async paths=>paths.length?(await drive('hashPhotos',{paths})).photos:[],
 uploadPhoto:({path,sha256})=>drive('uploadPhoto',{path,sha256}),
 uploadText:(name,text,properties)=>drive('uploadText',{name,text,properties}),
 readText:async({id,sha256})=>(await drive('readText',{id,sha256})).text,
 downloadPhoto:({id,sha256,size},path)=>drive('downloadPhoto',{id,sha256,size,path}),
 remove:id=>drive('remove',{id}),
 disconnect:(email,revoke)=>drive('disconnect',{email,revoke})
};
async function readJson(file){
 if(!await noteFileExists(file,file))return null;
 if(!isNativeApp())return JSON.parse(await web.getText(file));
 const {p}=await plugin('Filesystem');
 return JSON.parse((await p.readFile({path:file,directory:'DATA',encoding:'utf8'})).data);
}
// The connected account, this install's own id and the last result: never in the records or in any backup. No token is ever here.
const LINK_FILE='chaeng-drive.json';
export const readDriveLink=()=>readJson(LINK_FILE).catch(()=>null);
export const saveDriveLink=link=>writeData(JSON.stringify(link),null,LINK_FILE);
// The records as they were before a restore, so it can be undone for a week. Its photos are kept as long (prunePhotos in app.js).
const UNDO_FILE='chaeng-before-restore.json';
export const readUndo=()=>readJson(UNDO_FILE);
// Web app only: when a backup file was last made ({since, at, print}, see app.js). Apart from the records, so no backup carries it.
const BACKUP_MARK_FILE='chaeng-web-backup.json';
export const readBackupMark=()=>readJson(BACKUP_MARK_FILE);
export const saveBackupMark=mark=>writeData(JSON.stringify(mark),null,BACKUP_MARK_FILE);
export const shareCalendar=text=>web.shareOrDownload(new Blob([text],{type:'text/calendar'}),'chaenggyeosseo-calendar.ics','챙겼어? 일정');
export const saveUndo=undo=>writeData(JSON.stringify(undo),null,UNDO_FILE);
export const deleteUndo=()=>deleteNoteFile(UNDO_FILE,UNDO_FILE);

// ---------- Reminders ----------
function idFor(key) {
 let hash = 0;
 for (const char of key) hash = (hash * 31 + char.charCodeAt(0)) | 0;
 return (Math.abs(hash) % 2147483646) + 1;
}
function toDate(local) {
 const [date, time] = local.split('T'), [y, m, d] = date.split('-').map(Number), [h, mi] = time.split(':').map(Number);
 return new Date(y, m - 1, d, h, mi);
}
// ask:false (app start, coming back to the app) schedules only if notifications are already allowed and
// never shows the permission prompt; saving a change may ask. Coming back matters because someone may have
// turned notifications on in the phone's settings meanwhile, and nothing was scheduled while they were off.
let timer, applied = '', asking = true;
export function syncReminders(list, { ask = true, done } = {}) {
 if (!isNativeApp()) return syncPush(list, done);
 clearTimeout(timer);
 asking = ask;
 timer = setTimeout(() => applyReminders(list, asking), 400);
}
async function applyReminders(list, ask) {
 const signature = JSON.stringify(list);
 if (signature === applied) return;
 try {
  const { p } = await plugin('LocalNotifications');
  if (list.length) {
   let permission = (await p.checkPermissions()).display;
   if (ask && permission !== 'granted' && permission !== 'denied') permission = (await p.requestPermissions()).display;
   if (permission !== 'granted') return;
  }
  const pending = (await p.getPending()).notifications;
  if (pending.length) await p.cancel({ notifications: pending.map(n => ({ id: n.id })) });
  if (list.length) await p.schedule({ notifications: list.map(r => ({
   id: idFor(r.key), title: r.title, body: r.body, smallIcon: 'ic_stat_chaeng', largeIcon: 'ic_notif_logo', iconColor: '#AD5144',
   extra: r.planId ? { planId: r.planId } : null,
   schedule: { at: toDate(r.at), allowWhileIdle: true }
  })) });
  applied = signature;
 } catch (error) {
  console.warn('알림 예약을 갱신하지 못했어요.', error);
 }
}
// Lock-screen "함께한 지 N일" notice (Android only, 2026-12-20). The count itself is worked out natively
// so it changes at midnight with the app closed (TogetherNotice.java).
export async function setTogetherNotice(enabled, names, start, photo) {
 if (!isNativeApp() || platform() !== 'android') return;
 try { const { p } = await plugin('TogetherNotice'); await p.set({ enabled, names, start, photo }); }
 catch (error) { console.warn('잠금화면 알림을 바꾸지 못했어요.', error); }
}
// Android home-screen widget (2026-12-21): hands over what it shows, and hears which date was tapped ('' for none).
// `merged`: checks tapped on the widget that these dates already contain; the phone drops them from its queue.
export async function setWidgetDates(dates, merged = []) {
 if (!isNativeApp() || platform() !== 'android') return;
 try { const { p } = await plugin('DateWidget'); await p.set({ dates, merged }); }
 catch (error) { console.warn('홈 화면 위젯을 바꾸지 못했어요.', error); }
}
// Checks tapped on the widget and not merged into the saved data yet: [{op, plan, item, title}].
export async function getWidgetChecks() {
 if (!isNativeApp() || platform() !== 'android') return [];
 try { const { p } = await plugin('DateWidget'); return (await p.checks()).checks ?? []; }
 catch (error) { console.warn('위젯에서 챙긴 준비물을 읽지 못했어요.', error); return []; }
}
export async function onWidgetOpen(callback) {
 if (!isNativeApp() || platform() !== 'android') return;
 const { p } = await plugin('DateWidget');
 await p.addListener('open', event => callback(event?.planId || null));
}
export async function notificationPermission() {
 if (!isNativeApp()) return 'web';
 try { const { p } = await plugin('LocalNotifications'); return (await p.checkPermissions()).display; }
 catch { return 'unknown'; }
}
// Shows the permission prompt if the phone still allows it; otherwise opens the app's notification settings.
// Resolves to the permission after the prompt, or 'settings' when it sent the person to the settings screen.
export async function enableNotifications() {
 if (!isNativeApp()) return 'web';
 const { p } = await plugin('LocalNotifications');
 let permission = (await p.checkPermissions()).display;
 if (permission !== 'granted' && permission !== 'denied') permission = (await p.requestPermissions()).display;
 if (permission === 'granted') return 'granted';
 if (platform() === 'android') { const { p: settings } = await plugin('SystemSettings'); await settings.openNotifications(); }
 else window.open('app-settings:', '_system');
 return 'settings';
}
export async function onReminderTap(callback) {
 if (!isNativeApp()) return watchPushTap(callback);
 const { p } = await plugin('LocalNotifications');
 await p.addListener('localNotificationActionPerformed', event => callback(event?.notification?.extra?.planId ?? null));
}

// ---------- Android back button and app lifecycle ----------
export async function onBackButton(callback) {
 if (!isNativeApp()) return watchBack(callback);
 const { p } = await plugin('App');
 await p.addListener('backButton', () => { if (!callback()) p.exitApp(); });
}
export async function onResume(callback) {
 if (!isNativeApp()) return watchReturn(callback);
 const { p } = await plugin('App');
 await p.addListener('resume', callback);
}
export async function appVersion() {
 if (!isNativeApp()) return `웹 ${WEB_VERSION}`;
 try { const { p } = await plugin('App'); const info = await p.getInfo(); return `${info.version} (${info.build})`; }
 catch { return ''; }
}
// Dark icons on the light page (the app is always light). On Android the native background behind the bars
// follows too, for older WebViews that leave the bar areas to it. The colour goes second: setting the style
// repaints those areas.
export async function setBarStyle(dark) {
 if (!isNativeApp()) return;
 try {
  const { p } = await plugin('SystemBars'); await p.setStyle({ style: dark ? 'DARK' : 'LIGHT' });
  if (platform() === 'android') { const { p: page } = await plugin('PageColor'); await page.set({ dark }); }
 }
 catch (error) { console.warn(error); }
}
export async function openUrl(url) {
 // In a home-screen web app a new window for a mail address stays empty.
 if (!isNativeApp() && /^mailto:/.test(url)) { location.href = url; return; }
 // Capacitor opens external http(s) links in the system browser.
 window.open(url, '_blank');
}
