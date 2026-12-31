// The time picker of a date: 시 (00–23) and 분 (00–59) as wheels turned with a finger (native scrolling and scroll snap), like the
// phone's own alarm. The chosen time above them is written with 오전/오후 (owner request, 2026-12-23). Both wheels go round: their rows are repeated, and a wheel that has come to rest is moved back to the middle copy, which looks the same.
export const ROW=44;
const DAY=1440,REST=140;
const two=n=>String(n).padStart(2,'0');
const parse=time=>time.split(':').map(Number);
const join=minutes=>{const n=((minutes%DAY)+DAY)%DAY;return two(Math.floor(n/60))+':'+two(n%60)};
export const WHEELS={
 hour:{count:24,copies:9,name:'시간',unit:'시',label:two,index:time=>parse(time)[0],set:(time,i)=>join(i*60+parse(time)[1])},
 minute:{count:60,copies:5,name:'분',unit:'분',label:two,index:time=>parse(time)[1],set:(time,i)=>join(parse(time)[0]*60+i)}
};
// '15:30' -> '오후 3시 30분', '00:00' -> '오전 12시', '12:00' -> '오후 12시'.
export const timeText=time=>{const[h,m]=parse(time);return`${h<12?'오전':'오후'} ${h%12||12}시${m?` ${m}분`:''}`};
// The arrows: one row on or back. 분 carries into 시, as these buttons always did.
export const stepTime=(time,part,step)=>{const[h,m]=parse(time);return join(h*60+m+step*{hour:60,minute:1}[part])};
// The value at a scroll position, and the position in the middle copy that shows a value.
export const rowAt=(part,top)=>{const{count,copies}=WHEELS[part];return Math.min(count*copies-1,Math.max(0,Math.round(top/ROW)))%count};
export const topOf=(part,index)=>{const{count,copies}=WHEELS[part];return(Math.floor(copies/2)*count+index)*ROW};

export function wheelHtml(part,time,icon){
 const w=WHEELS[part],now=w.index(time);let rows='';
 for(let i=0;i<w.count*w.copies;i++)rows+=`<div class="wheel-row" data-action="time-pick" data-part="${part}" data-index="${i%w.count}">${w.label(i%w.count)}</div>`;
 return `<div class="time-column"><button type="button" class="icon-btn" data-action="time-step" data-part="${part}" data-step="-1" aria-label="${w.name} 앞으로">${icon('up')}</button><div class="wheel" data-wheel="${part}" role="spinbutton" tabindex="0" aria-label="${w.name}" aria-valuemin="0" aria-valuemax="${w.count-1}" aria-valuenow="${now}" aria-valuetext="${w.label(now)}${w.unit}">${rows}</div><button type="button" class="icon-btn" data-action="time-step" data-part="${part}" data-step="1" aria-label="${w.name} 뒤로">${icon('down')}</button><small>${w.unit}</small></div>`;
}

// Puts the wheels under `root` on get() and keeps both in step. The time follows every scroll step, so what is in the
// middle is what gets saved even when 저장 is pressed while a wheel still turns.
export function mountWheels(root,{get,set}){
 const wheels=[...root.querySelectorAll('[data-wheel]')].map(el=>({el,part:el.dataset.wheel,held:false,timer:0}));
 const aria=w=>{const d=WHEELS[w.part],i=d.index(get());w.el.setAttribute('aria-valuenow',i);w.el.setAttribute('aria-valuetext',d.label(i)+d.unit)};
 // Shows the time on every wheel that is not already on it; one being turned is on it and is left alone.
 const show=()=>{for(const w of wheels){const i=WHEELS[w.part].index(get());if(rowAt(w.part,w.el.scrollTop)!==i)w.el.scrollTop=topOf(w.part,i);aria(w)}};
 const change=time=>{if(time===get())return;set(time);show()};
 const rest=w=>{clearTimeout(w.timer);w.timer=setTimeout(()=>{
  if(w.held||!w.el.isConnected)return;
  const top=topOf(w.part,rowAt(w.part,w.el.scrollTop));
  if(Math.abs(w.el.scrollTop-top)>1)w.el.scrollTop=top;
 },REST)};
 for(const w of wheels){
  w.el.scrollTop=topOf(w.part,WHEELS[w.part].index(get()));
  w.el.addEventListener('scroll',()=>{change(WHEELS[w.part].set(get(),rowAt(w.part,w.el.scrollTop)));rest(w)},{passive:true});
  w.el.addEventListener('touchstart',()=>{w.held=true;clearTimeout(w.timer)},{passive:true});
  for(const type of ['touchend','touchcancel'])w.el.addEventListener(type,e=>{w.held=e.touches.length>0;rest(w)},{passive:true});
  w.el.addEventListener('keydown',e=>{const step={ArrowUp:-1,ArrowDown:1}[e.key];if(step){e.preventDefault();change(stepTime(get(),w.part,step))}});
 }
 return{change};
}
