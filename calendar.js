// The web app can't remind anyone by itself, so it hands dates and anniversaries to the phone's calendar as an .ics file (RFC 5545).
// The times are the ones model.js uses for the phone app's reminders. A calendar may be shared, so only names and times go in:
// no memos, gift plans, items or photos, and with the names hidden not even those.
import{occasions,localDay,shiftLocal,addDays}from'./model.js';

// A short name made from a text; the same text always gives the same one, and it doesn't show what it was made from.
export function shortHash(text){
 let a=0xdeadbeef,b=0x41c6ce57;
 for(let i=0;i<text.length;i++){const c=text.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}
 a=Math.imul(a^a>>>16,2246822507)^Math.imul(b^b>>>13,3266489909);b=Math.imul(b^b>>>16,2246822507)^Math.imul(a^a>>>13,3266489909);
 return(4294967296*(2097151&b)+(a>>>0)).toString(36);
}
const minute=now=>shiftLocal(localDay(now)+'T00:00',now.getHours()*60+now.getMinutes());
export const comingPlans=(state,now=new Date())=>state.plans.filter(p=>!p.memoryOnly&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(p.dateTime)&&p.dateTime>=minute(now)).sort((a,b)=>a.dateTime.localeCompare(b.dateTime));
// first: the day a yearly one was given, which its next date can differ from (2월 29일).
export const comingOccasions=(state,now=new Date())=>occasions(state,localDay(now)).map(o=>({...o,first:state.anniversaries.find(a=>o.key==='custom'+a.id)?.date??o.date}));

// {plans, occasions} (from the two above) as calendar events. remind: {evening, twoHours, day, week}. A reminder whose time has
// passed is left out, except on a day that comes every year.
export function calendarEvents({plans=[],occasions=[]},remind,names,now=new Date()){
 const at=minute(now),coming=(list,always)=>list.filter(r=>r&&(always||r.at>at)).map(r=>r.before);
 return[
  ...plans.map(p=>({id:'plan:'+p.id,title:names?p.title:'약속이 있어요',start:p.dateTime,alarms:coming([
   remind.evening&&{at:addDays(p.dateTime.slice(0,10),-1)+'T19:00',before:1440-19*60+Number(p.dateTime.slice(11,13))*60+Number(p.dateTime.slice(14,16))},
   remind.twoHours&&{at:shiftLocal(p.dateTime,-120),before:120}])})),
  // Whole days: the day's 9 in the morning is 9 hours after it starts, the week before's 7 in the evening 6 days and 5 hours before.
  ...occasions.map(a=>({id:a.key+':'+(a.key.startsWith('custom')?'':a.date),title:names?a.title:'기억할 날이에요',day:a.date,yearly:Boolean(a.annual),leapDay:a.first?.slice(5)==='02-29',alarms:coming([
   remind.day&&{at:a.date+'T09:00',before:-540},
   remind.week&&{at:addDays(a.date,-7)+'T19:00',before:8640+300}],a.annual)}))
 ];
}

const escapeText=text=>String(text).replace(/\\/g,'\\\\').replace(/[;,]/g,'\\$&').replace(/\r?\n|\r/g,' ').replace(/[\u0000-\u001f\u007f]/g,'');
// At most 75 bytes a line; a longer one goes on in the next, after a space. Never inside a letter.
function fold(line){
 let out='',bytes=0;
 for(const letter of line){const size=new TextEncoder().encode(letter).length;if(bytes+size>75){out+='\r\n ';bytes=1}out+=letter;bytes+=size}
 return out;
}
const plain=value=>value.replace(/[-:]/g,'');
// Times without a zone: noon stays noon wherever the phone is, as in the app. The app has no end time; an hour is put in.
export function icsText(events,now=new Date()){
 const stamp=now.toISOString().replace(/[-:]|\.\d+/g,''),lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//chaenggyeosseo//web//KO','CALSCALE:GREGORIAN','METHOD:PUBLISH'];
 for(const e of events){
  lines.push('BEGIN:VEVENT',`UID:${shortHash(e.id)}@chaenggyeosseo`,`DTSTAMP:${stamp}`,'SUMMARY:'+escapeText(e.title));
  if(e.day){
   lines.push(`DTSTART;VALUE=DATE:${plain(e.day)}`,`DTEND;VALUE=DATE:${plain(addDays(e.day,1))}`,'TRANSP:TRANSPARENT');
   // 2월 29일 is kept on the last day of February in other years, as in the app.
   if(e.yearly)lines.push('RRULE:FREQ=YEARLY'+(e.leapDay?';BYMONTH=2;BYMONTHDAY=-1':''));
  }else lines.push(`DTSTART:${plain(e.start)}00`,`DTEND:${plain(shiftLocal(e.start,60))}00`);
  for(const before of e.alarms)lines.push('BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+escapeText(e.title),`TRIGGER:${before<0?'':'-'}PT${Math.abs(before)}M`,'END:VALARM');
  lines.push('END:VEVENT');
 }
 return[...lines,'END:VCALENDAR',''].map(fold).join('\r\n');
}
