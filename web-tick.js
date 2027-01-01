// A quiet tick for every row the time wheels turn past, in the web app (owner, 2026-12-31): a web app can't make an iPhone tick under
// the finger. Made here, no sound file. Always on: no setting for it (owner, 2027-01-01).
const GAP=22;
let audio=null,sound=null,last=0;
// From a tap: only then may a page start to make sound.
export function startTicks(){
 const Audio=window.AudioContext??window.webkitAudioContext;
 if(!Audio)return;
 try{
  // Beside the music that is playing instead of stopping it, and silent when the phone is.
  if(navigator.audioSession)navigator.audioSession.type='ambient';
  audio??=new Audio();
  if(!sound){
   sound=audio.createBuffer(1,Math.ceil(audio.sampleRate*.014),audio.sampleRate);
   const wave=sound.getChannelData(0);
   for(let i=0;i<wave.length;i++){const t=i/audio.sampleRate;wave[i]=(Math.sin(2*Math.PI*1900*t)+.5*Math.sin(2*Math.PI*3100*t))*Math.exp(-t*420)*.22}
  }
  void audio.resume().catch(()=>{});
 }catch(error){console.warn(error)}
}
export function tick(){
 const now=performance.now();
 if(!sound||audio.state!=='running'||now-last<GAP)return;
 last=now;
 const one=audio.createBufferSource();one.buffer=sound;one.connect(audio.destination);one.start();
}
export function stopTicks(){if(audio?.state==='running')void audio.suspend().catch(()=>{})}
