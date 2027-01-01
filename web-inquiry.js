// 문의 (web app): what is written in the 문의 tab goes to the operator, and nothing else does. No records, photos, names or notes:
// no version or kind of phone either (the owner's wish, 2027-01-01).
// The address of the inquiry server (inquiry-server/). With none, the tab writes an e-mail instead. It is public, so nothing secret
// belongs here.
export const RECEIVER='https://chaeng-inquiry.chaenggyeosseo.workers.dev/';
export const MAIL='ashgurgit@gmail.com';
export const KINDS=['버그','기능 제안','기타'];
// To write; longer ones from before 0.6.5 are still shown whole (the server takes 1000).
export const TEXT_LIMIT=200;
const SHOWN_LIMIT=1000;
const WAIT_MS=20000;

// '' or what is wrong with it.
export function inquiryProblem({text}){
 if(!text.trim())return'내용을 적어 주세요.';
 if([...text.trim()].length>TEXT_LIMIT)return`내용은 ${TEXT_LIMIT}자까지 보낼 수 있어요.`;
 return'';
}
// Resolves only when the receiver itself said it has this very inquiry. Anything else (no network, an answer that can't be read, an
// error page) throws, so the app never says 'sent' when it doesn't know. The same id is used when trying again: it is kept once.
export async function sendInquiry(inquiry){
 const response=await fetch(RECEIVER,{method:'POST',body:JSON.stringify(inquiry),credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(WAIT_MS)});
 const answer=await response.json();
 if(answer?.ok!==true||answer.id!==inquiry.id)throw Object.assign(new Error('not taken'),{code:answer?.code});
}
// What others wrote, newest first: only what the operator chose to show (inquiry-server/). Text from
// strangers: whatever isn't exactly as expected is left out, and the tab draws it as plain text.
export async function readPosts(){
 const answer=await(await fetch(RECEIVER,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(WAIT_MS)})).json();
 if(answer?.ok!==true||!Array.isArray(answer.posts))throw new Error('no list');
 return answer.posts.filter(p=>p&&KINDS.includes(p.kind)&&typeof p.text==='string'&&p.text.trim()&&/^\d{4}-\d{2}-\d{2}$/.test(p.day)).slice(0,300).map(p=>({kind:p.kind,text:p.text.slice(0,SHOWN_LIMIT),day:p.day}));
}
const mailBody=({text})=>text.trim().replace(/\r?\n/g,'\r\n');
const mailSubject=({kind})=>`[챙겼어?] ${kind}`;
export const mailLink=inquiry=>`mailto:${MAIL}?subject=${encodeURIComponent(mailSubject(inquiry))}&body=${encodeURIComponent(mailBody(inquiry))}`;
// The same mail to paste into any other mail app, for a phone whose mail app isn't set up.
export const mailText=inquiry=>`받는 사람: ${MAIL}\n제목: ${mailSubject(inquiry)}\n\n${mailBody(inquiry).replace(/\r\n/g,'\n')}`;
