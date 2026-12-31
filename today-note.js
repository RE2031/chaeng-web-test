// 오늘의 노트 (2026-12-22): a note for one day only. It is kept apart from the 노트 (native.js, TODAY_NOTE_FILE) with
// the day it was written, and is gone from the next midnight on this phone. These are the rules; app.js shows it.
export const TODAY_NOTE_LIMIT=1000;
const DAY=/^\d{4}-\d{2}-\d{2}$/;
// A saved one as it can be shown, or null for nothing usable.
export function cleanTodayNote(raw){return raw&&typeof raw==='object'&&typeof raw.day==='string'&&DAY.test(raw.day)&&typeof raw.text==='string'?{day:raw.day,text:raw.text.slice(0,TODAY_NOTE_LIMIT)}:null}
// Over once its day is behind: from the next midnight on, local time.
export const todayNoteOver=(note,today)=>Boolean(note)&&note.day<today;
// The text of a 노트 field with today's note added below what is there; null when that would not fit. Never replaces.
export function keepInNote(field,note,limit){
 const text=note.text.trim();if(!text)return null;
 const added=`${note.day.replaceAll('-','.')} 오늘의 노트\n${text}`,old=typeof field==='string'?field.trim():'';
 const next=old?`${old}\n\n${added}`:added;
 return next.length<=limit?next:null;
}
