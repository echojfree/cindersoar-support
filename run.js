'use strict';
// Web trial, no account or persistence. The only network reads are the game's
// own artwork, engine and compressed level. Results never enter a request.
const get=selector=>document.querySelector(selector);
const lang=(zh,en)=>document.documentElement.lang==='en'?en:zh;
const canvas=get('#sky'),go=get('#go'),label=get('#go span'),meter=get('#go i');
const retry=get('#retry'),share=get('#share'),notice=get('#updates'),manual=get('textarea');
const title=get('h1'),time=get('#time'),goal=get('#goal'),tips=get('#instructions'),keys=get('#keys');
const original={goal:goal.textContent,tips:tips.textContent,note:notice.textContent};
const active=new Map();
let result='',best=Infinity;
let playing=false,broken=false,prepared=false;
let ac=null,nextSound=0;
function sample(){
  if(!playing||!ac||ac.state!=='running'||document.hidden)return;
  for(let n=0;n<6&&nextSound<ac.currentTime+.055;n++){
    const ptr=Module._sound(ac.sampleRate)>>>2;
    if(!ptr)return;
    const samples=Module.HEAPF32;
    const out=ac.createBuffer(2,1024,ac.sampleRate);
    const left=out.getChannelData(0),right=out.getChannelData(1);
    for(let i=0;i<1024;i++){
      left[i]=samples[ptr+2*i];right[i]=samples[ptr+2*i+1];
    }
    const src=ac.createBufferSource();
    src.buffer=out;
    src.connect(ac.destination);
    nextSound=Math.max(ac.currentTime+.003,nextSound);
    src.start(nextSound);
    nextSound+=out.duration;
  }
}
function beginSound(){
  try{
    if(!ac){
      const Audio=window.AudioContext||window.webkitAudioContext;
      if(!Audio)return;
      ac=new Audio({latencyHint:'interactive'});
      window.setInterval(sample,15);
    }
    ac.resume().then(sample).catch(()=>{});
  }catch(e){}
}
function view(state){
  playing=state==='playing';
  document.body.dataset.state=state;
  if(!playing){
    active.clear();
    ac?.suspend().catch(()=>{});
    window.scrollTo(0,0);
  }
  retry.hidden=state!=='paused';
  if(state!=='done')window.updateInvitation?.(null);
  share.hidden=state!=='done';
  manual.hidden=true;
  keys.hidden=state==='done'||state==='error';
  if(playing)canvas.focus({preventScroll:true});
  if(state==='done'||state==='paused')go.focus({preventScroll:true});
}
function dial(number){
  time.firstChild.nodeValue=number;
  time.lastElementChild.hidden=number==='—';
}
function fail(reason){
  if(broken)return;
  broken=true;
  view('error');
  title.textContent=lang('航线还没就绪','Flight unavailable');
  if(reason==='webgl'){
    tips.textContent=lang('请在支持 WebGL 2 和硬件加速的浏览器中打开。','Use a browser with WebGL 2 and hardware acceleration.');
  }else if(reason==='compat'){
    tips.textContent=lang('请更新浏览器或在 Safari 中打开，也可以先回官网看游戏实录。','Open in an up-to-date browser or watch the recording on the game page.');
  }else{
    tips.textContent=lang('资源加载中断。请检查网络后重试。','Loading stopped. Check your connection and try again.');
  }
  notice.textContent=lang('网页试玩不写入游戏存档。','This trial does not change your game saves.');
  label.textContent=lang('重新载入','Reload');
  go.disabled=false;
}
function resize(){
  if(!prepared||broken)return;
  const bounds=canvas.getBoundingClientRect(),padding=getComputedStyle(get('#safe'));
  const w=bounds.width,h=bounds.height;
  if(!w||!h)return;
  const scale=Math.min(devicePixelRatio||1,2080/Math.max(w,h),1180/Math.min(w,h));
  const x=Math.round(w*scale),y=Math.round(h*scale);
  if(canvas.width!==x)canvas.width=x;
  if(canvas.height!==y)canvas.height=y;
  Module._viewport(x,y,...[padding.paddingLeft,padding.paddingTop,padding.paddingRight,padding.paddingBottom].map(s=>parseFloat(s)*scale));
}
function showPause(){
  view('paused');
  title.textContent=lang('稍歇片刻','Paused');
  goal.textContent=original.goal;dial('22.41');
  tips.textContent=original.tips;
  notice.textContent=original.note;
  label.textContent=lang('继续飞行','Resume');
}
function finish(won,ahead,clock,target,hits,score){
  view('done');
  const seconds=t=>Number(t.slice(0,2))*60+Number(t.slice(3));
  const flown=seconds(clock);
  if(won)best=Math.min(best,flown);
  const value=flown.toFixed(2);
  goal.textContent=won?lang('本次用时','Your time'):lang('挑战目标','Time to beat');
  dial(won?value:'22.41');
  title.textContent=ahead?lang('超越镜影','You beat the ghost'):won?lang('抵达终点','Across the line'):lang('再追一次','Try another line');
  const targetSeconds=seconds(target).toFixed(2);
  window.updateInvitation?.({won,time:value,target:targetSeconds,hits,score});
  const line=lang('镜影用了 '+targetSeconds+' 秒。','The ghost flew it in '+targetSeconds+' s. ');
  tips.textContent=won?line+lang('你穿过 '+hits+' 道风环，拿到了 '+score+' 分。','You hit '+hits+' rings for '+score+' points.'):
    lang('瞄准蓝绿色的环心。轮子挡路时，靠近后轻点振翼冲破熔心。','Aim for the center of each blue ring. When a wheel blocks your way, tap Wing just before you hit its glowing core.');
  notice.textContent=Number.isFinite(best)?lang('本页最佳　'+best.toFixed(2)+' 秒','Best this visit  ·  '+best.toFixed(2)+' s'):original.note;
  label.textContent=lang('再飞一次','Fly again');
  result=won?lang('我用 '+value+' 秒飞出了《烬羽逐日》的熔城。你能快过我吗？','I flew Kiln Sprint in '+value+' seconds in Cindersoar. Can you beat my time?'):
    lang('《烬羽逐日》的风舟用了 22.41 秒。你来试试？','Can you fly Kiln Sprint in under 22.41 seconds? Try Cindersoar.');
}
function start(keep){
  if(broken)return location.reload();
  if(!prepared||playing)return;
  view('playing');resize();
  if(!Module._depart(keep?1:0))return fail('route');
  beginSound();
}
go.onclick=()=>start(document.body.dataset.state==='paused');
retry.onclick=()=>start(false);
share.onclick=async()=>{
  const url=document.querySelector('link[rel=canonical]').href;
  if(typeof navigator.share==='function'){
    try{await navigator.share({title:document.title,text:result,url});return}
    catch(error){if(error.name==='AbortError')return}
  }
  const message=result+'\n'+url;
  try{
    await navigator.clipboard.writeText(message);
    notice.textContent=lang('已复制邀战文字和网址。','Challenge link and message copied.');
  }catch(e){
    manual.value=message;manual.hidden=false;manual.select();
    notice.textContent=lang('选中下面的文字即可复制。','Select and copy the message below.');
  }
};
const action={ArrowLeft:0,KeyA:0,ArrowRight:1,KeyD:1,ArrowUp:2,KeyW:2,ArrowDown:3,KeyS:3,Space:4,KeyP:5,Escape:5,KeyE:10,ShiftLeft:10,ShiftRight:10};
for(const name of ['keydown','keyup'])window.addEventListener(name,e=>{
  if(!playing||e.ctrlKey||e.metaKey||e.altKey||action[e.code]===undefined)return;
  e.preventDefault();
  if(!e.repeat)Module._buttons(action[e.code],name==='keydown'?1:0);
});
['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'].forEach((name,index)=>{
  canvas.addEventListener(name,event=>{
    if(!playing)return;
    if(event.cancelable)event.preventDefault();
    const id=event.pointerId,type=Math.min(index,3);
    if(type===0){
      active.set(id,event.button===2&&event.pointerType==='mouse');
      try{canvas.setPointerCapture(id)}catch(e){}
    }
    if(!active.has(id))return;
    if(active.get(id)){
      if(type!==1)Module._buttons(4,type===0?1:0);
    }else{
      const b=canvas.getBoundingClientRect();
      Module._pointer(id,type,(event.clientX-b.left)*canvas.width/b.width,(event.clientY-b.top)*canvas.height/b.height);
    }
    if(type>=2)active.delete(id);
  },{passive:false});
});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('webglcontextlost',()=>fail('webgl'));
const pause=()=>{if(playing)Module._stopFlight()};
window.addEventListener('pagehide',pause);
window.addEventListener('blur',pause);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
window.addEventListener('resize',resize);
window.visualViewport?.addEventListener('resize',resize);

var Module={
  canvas,parts:new Map(),onAbort:fail,
  paused:showPause,landed:finish,
  prepared(){
    if(broken)return;
    prepared=true;
    view('ready');
    window.updateInvitation?.({won:false,target:'22.41',invitation:true});
    label.textContent=lang('起飞','Take flight');
    go.disabled=false;
    resize();
  }
};
async function load(){
  if(!window.WebGL2RenderingContext)return fail('webgl');
  if(!window.DecompressionStream||!window.WebAssembly)return fail('compat');
  const wasm=await fetch('kiln.wasm');
  if(!wasm.ok)throw Error('Engine');
  const level=await fetch('kiln.pack');
  if(!level.ok)throw Error('Course');
  const length=Number(level.headers.get('content-length'))||15218949;
  let seen=0;
  const progress=new TransformStream({
    transform(chunk,control){
      control.enqueue(chunk);
      seen+=chunk.length;
      const amount=Math.min(92,Math.round(92*seen/length));
      meter.style.transform='scaleX('+amount/100+')';
      label.textContent=lang('载入空域 ','Loading ')+amount+'%';
    }
  });
  const stream=level.body.pipeThrough(progress).pipeThrough(new DecompressionStream('gzip'));
  const [engine,buffer]=await Promise.all([wasm.arrayBuffer(),new Response(stream).arrayBuffer()]);
  const header=new DataView(buffer).getUint32(0,true);
  if(header>4096||buffer.byteLength>40000000)throw Error('Header');
  const parts=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,header)));
  for(const [name,[base,length]] of Object.entries(parts)){
    Module.parts.set(name,new Uint8Array(buffer,4+header+base,length));
  }
  Module.wasmBinary=new Uint8Array(engine);
  meter.style.transform='scaleX(.96)';
  label.textContent=lang('展开双翼','Unfolding wings');
  const code=document.createElement('script');
  code.src='kiln.js';
  code.onerror=()=>fail('engine');
  document.body.append(code);
}
load().catch(()=>fail('data'));
