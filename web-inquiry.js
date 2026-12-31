// 문의 (web app): what is written in the 문의 tab goes to the operator, and nothing else does. No records, photos, names or notes:
// only what this file puts together, which the tab shows before anything is sent.
import{WEB_VERSION}from'./web-app.js';

// The address of the Apps Script web app (apps-script/). Empty until the owner has deployed it and the policy covers it: the tab then
// writes an e-mail instead. It is public, so nothing secret belongs here.
export const RECEIVER='';
export const MAIL='ashgurgit@gmail.com';
export const KINDS=['버그','기능 제안','기타'];
export const TEXT_LIMIT=1000;
const WAIT_MS=20000;

export function senderInfo(ua=navigator.userAgent,touch=navigator.maxTouchPoints){
 const device=/iPhone/.test(ua)?'iPhone':/iPad/.test(ua)||/Macintosh/.test(ua)&&touch>1?'iPad':/Android/.test(ua)?'Android':/Windows/.test(ua)?'Windows':/Macintosh/.test(ua)?'Mac':'기타 기기';
 const browser=/KAKAO/i.test(ua)?'카카오톡':/Instagram/.test(ua)?'Instagram':/Whale/.test(ua)?'Whale':/SamsungBrowser/.test(ua)?'Samsung Internet':/Edg/.test(ua)?'Edge':/CriOS|Chrome/.test(ua)?'Chrome':/FxiOS|Firefox/.test(ua)?'Firefox':/iPhone|iPad|Macintosh/.test(ua)?'Safari':'기타 브라우저';
 return{version:'웹 '+WEB_VERSION,device:`${device} · ${browser}`};
}
// '' or what is wrong with it.
export function inquiryProblem({text,email}){
 if(!text.trim())return'내용을 적어 주세요.';
 if([...text.trim()].length>TEXT_LIMIT)return`내용은 ${TEXT_LIMIT}자까지 보낼 수 있어요.`;
 if(email.trim()&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))return'이메일 주소를 다시 확인해 주세요.';
 return'';
}
// Resolves only when the receiver itself said it has this very inquiry. Anything else (no network, an answer that can't be read, an
// error page) throws, so the app never says 'sent' when it doesn't know. The same id is used when trying again: it is kept once.
export async function sendInquiry(inquiry){
 const response=await fetch(RECEIVER,{method:'POST',body:JSON.stringify(inquiry),credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(WAIT_MS)});
 const answer=await response.json();
 if(answer?.ok!==true||answer.id!==inquiry.id)throw Object.assign(new Error('not taken'),{code:answer?.code});
}
// What others wrote, newest first: only what its writer let be shown and the operator then approved (apps-script/). Text from
// strangers: whatever isn't exactly as expected is left out, and the tab draws it as plain text.
export async function readPosts(){
 const answer=await(await fetch(RECEIVER,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(WAIT_MS)})).json();
 if(answer?.ok!==true||!Array.isArray(answer.posts))throw new Error('no list');
 return answer.posts.filter(p=>p&&KINDS.includes(p.kind)&&typeof p.text==='string'&&p.text.trim()&&/^\d{4}-\d{2}-\d{2}$/.test(p.day)).slice(0,300).map(p=>({kind:p.kind,text:p.text.slice(0,TEXT_LIMIT),day:p.day}));
}
const mailBody=({text},info)=>`${text.trim()}\r\n\r\n---\r\n${info.version}\r\n${info.device}`;
const mailSubject=({kind})=>`[챙겼어?] ${kind}`;
export const mailLink=(inquiry,info)=>`mailto:${MAIL}?subject=${encodeURIComponent(mailSubject(inquiry))}&body=${encodeURIComponent(mailBody(inquiry,info))}`;
// The same mail to paste into any other mail app, for a phone whose mail app isn't set up.
export const mailText=(inquiry,info)=>`받는 사람: ${MAIL}\n제목: ${mailSubject(inquiry)}\n\n${mailBody(inquiry,info).replace(/\r\n/g,'\n')}`;
