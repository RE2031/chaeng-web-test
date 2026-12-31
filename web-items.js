// Which things people add to or take off a date's list, in the web app: only from those who said yes, and only the kind of date, the
// name of the thing and whether it was added or taken off. Nothing says who or which date. The server keeps totals (inquiry-server/).
import*as web from'./web-store.js';
import{RECEIVER}from'./web-inquiry.js';
// Stays off until the owner has approved the policy's words: nobody is asked and nothing is sent.
export const ITEMS_ON=false;
const FILE='chaeng-web-items.json',WAIT_MS=10*1000,MOST=200,AT_ONCE=40;
// {on, changes:[{type,name,by}]}: null until the question was answered.
let mine=null,timer=null,sending=false;
const keep=()=>web.putText(FILE,JSON.stringify(mine)).catch(error=>console.warn(error));
export async function readItems(){
 if(!ITEMS_ON)return;
 try{const kept=JSON.parse(await web.getText(FILE)??'null');mine=kept&&Array.isArray(kept.changes)?kept:null}
 // Unreadable: not asked again, nothing sent.
 catch(error){console.warn(error);mine={on:false,changes:[]}}
 void send();
}
export const mayAskItems=()=>ITEMS_ON&&!mine;
export const itemsOn=()=>Boolean(mine?.on);
// No: what was still waiting is thrown away.
export function setItems(on){mine={on,changes:[]};clearTimeout(timer);return keep()}
// A name can be anything its writer liked. What looks like a number, an address or a sentence stays on the phone.
export function itemName(text){const name=String(text).normalize('NFC').replace(/\s+/g,' ').trim();return name&&[...name].length<=30&&!/\d{4,}|@|:\/\/|www\./i.test(name)?name:null}
export function countItems(type,added,removed=[]){
 if(!ITEMS_ON||!mine?.on)return;
 for(const[list,by]of[[removed,-1],[added,1]])for(const text of list){
  const name=itemName(text);if(!name)continue;
  // Added by mistake and taken off again, or the other way round: neither happened.
  const undone=mine.changes.findIndex(c=>c.type===type&&c.name===name&&c.by===-by);
  if(undone>=0)mine.changes.splice(undone,1);else mine.changes.push({type,name,by});
 }
 mine.changes=mine.changes.slice(-MOST);keep();
 clearTimeout(timer);timer=setTimeout(send,WAIT_MS);
}
async function send(){
 if(sending||!mine?.on||!mine.changes.length||!RECEIVER)return;
 sending=true;const from=mine,now=from.changes.slice(0,AT_ONCE);
 // Taken out before it goes, so nothing is changed or sent twice meanwhile; put back if it didn't arrive.
 from.changes=from.changes.slice(now.length);
 let back=true;
 try{
  const answer=await(await fetch(RECEIVER+'items',{method:'POST',body:JSON.stringify({changes:now}),credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)})).json();
  // Refused for good: asking again wouldn't help.
  back=answer?.ok!==true&&answer?.code!=='BAD';
 }catch(error){console.warn(error)}
 sending=false;
 if(mine!==from)return;
 if(back)from.changes=[...now,...from.changes].slice(-MOST);
 await keep();
 if(!back&&from.changes.length)void send();
}
