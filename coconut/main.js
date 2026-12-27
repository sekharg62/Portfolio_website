// film files live in public/coconut
const C={desk:{stills:[1,2,3].map(n=>`/coconut/desk-${n}.jpg`),crop:[[0, 0, 1, 1], [0.11538461538461542, 0.17538461538461547, 0.7692307692307692, 0.7692307692307692], [0, 0, 1, 1]],clips:[1,2].map(n=>`/coconut/desk-${n}.mp4`),skip:[[0, 19, 73, 98, 129], [0, 24, 48, 49, 74, 99, 129]]},
  phone:{stills:[1,2,3].map(n=>`/coconut/phone-${n}.jpg`),crop:[[0, 0, 1, 1], [0, 0, 1, 1], [0, 0, 1, 1]],clips:[1,2].map(n=>`/coconut/phone-${n}.mp4`),skip:[[0, 24, 64, 102, 129], [0, 24, 73, 99, 129]]}};
const $=q=>document.querySelector(q),root=document.documentElement;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),seg=(s,a,b)=>clamp((s-a)/(b-a)),mix=(a,b,k)=>a+(b-a)*k,smooth=k=>k*k*(3-2*k),out=k=>1-Math.pow(1-k,3);
const calm=matchMedia('(prefers-reduced-motion:reduce)'),tall=matchMedia('(max-width:820px),(max-aspect-ratio:1/1)');

/* ---------- film: 3 stills joined by 2 clips. Position p runs 0..2; whole numbers are the stills ---------- */
const cv=$('#film'),cx=cv.getContext('2d',{alpha:false}),stage=$('#stage');
const SET=tall.matches?C.phone:C.desk,AW=tall.matches?9:16,AH=tall.matches?16:9;
const stills=[],segs=SET.clips.map((u,i)=>({u,n:0,ix:[],fr:[],got:0,st:0}));
SET.stills.forEach((u,i)=>{const m=new Image();m.onload=()=>{stills[i]=m;dirty=true};m.src=u});
const FW=tall.matches?720:1600,FH=FW*AH/AW;
/* each clip is decoded once in a worker and kept as JPEG frames: seeking a video is far too slow to scrub */
const WORK=`onmessage=async e=>{const{url,W,H}=e.data;try{importScripts(new URL('/coconut/mp4box.js',url));
const buf=await(await fetch(url)).arrayBuffer();buf.fileStart=0;const f=MP4Box.createFile();let tr,desc;const sm=[];
f.onReady=i=>{tr=i.videoTracks[0];const en=f.getTrackById(tr.id).mdia.minf.stbl.stsd.entries[0],bx=en.avcC||en.hvcC||en.av1C||en.vpcC;const s=new DataStream(undefined,0,DataStream.BIG_ENDIAN);bx.write(s);desc=new Uint8Array(s.buffer,8);f.setExtractionOptions(tr.id,null,{nbSamples:1e5});f.start()};
f.onSamples=(a,b,s)=>sm.push(...s);f.appendBuffer(buf);f.flush();
const cts=sm.map(s=>s.cts).sort((a,b)=>a-b),ix=new Map(cts.map((c,i)=>[Math.round(c*1e6/sm[0].timescale),i]));postMessage({n:sm.length});
const cv=new OffscreenCanvas(W,H),x=cv.getContext('2d',{alpha:false});x.imageSmoothingQuality='high';let chain=Promise.resolve(),pend=0;
const d=new VideoDecoder({output:fr=>{pend++;const i=ix.get(fr.timestamp);chain=chain.then(async()=>{x.drawImage(fr,0,0,W,H);fr.close();const blob=await cv.convertToBlob({type:'image/jpeg',quality:.88});postMessage({i,blob});pend--})},error:er=>postMessage({err:''+er})});
d.configure({codec:tr.codec,codedWidth:tr.video.width,codedHeight:tr.video.height,description:desc});
for(const s of sm){while(pend>6||d.decodeQueueSize>8)await new Promise(r=>setTimeout(r,4));d.decode(new EncodedVideoChunk({type:s.is_sync?'key':'delta',timestamp:Math.round(s.cts*1e6/s.timescale),duration:Math.round(s.duration*1e6/s.timescale),data:s.data}))}
await d.flush();await chain;postMessage({done:1})}catch(er){postMessage({err:''+er})}}`;
const canFilm=!calm.matches&&'VideoDecoder'in window&&'OffscreenCanvas'in window;
const wurl=canFilm&&URL.createObjectURL(new Blob([WORK],{type:'text/javascript'}));
let running=0;
function next(){if(!canFilm||running>=2)return;const i=segs.findIndex(s=>s.st===0);if(i<0)return;const s=segs[i];s.st=1;running++;
  const w=new Worker(wurl);w.onmessage=e=>{const m=e.data;
    if(m.n){s.n=m.n;s.ix=[...Array(m.n).keys()].filter(k=>!SET.skip[i].includes(k))}      // the clips repeat one frame a second: leave those out
    if(m.blob){s.fr[m.i]=m.blob;s.got++;dirty=true}
    if(m.done||m.err){s.st=m.done?2:3;w.terminate();running--;next()}};
  w.postMessage({url:new URL(s.u,location.href).href,W:FW,H:FH});next()}
const bmp=new Map();
function want(s,i){const S=segs[s];if(!S||i==null||!S.fr[i])return;const k=s+':'+i;if(bmp.has(k)){const b=bmp.get(k);bmp.delete(k);bmp.set(k,b);return b.b}
  const o={b:null};bmp.set(k,o);createImageBitmap(S.fr[i]).then(b=>{if(bmp.get(k)===o){o.b=b;dirty=true}else b.close()}).catch(()=>bmp.delete(k));
  while(bmp.size>44){const[f,v]=bmp.entries().next().value;bmp.delete(f);v.b&&v.b.close()}}

/* scroll (in screens) -> film position. Flat parts are where the text is read */
const STOPS=[[0,0],[.22,0],[1.25,1],[1.75,1],[2.8,2],[3.4,2]],LAST=SET.stills.length-1,END=3.4;
function where(s){let i=0;while(i<STOPS.length-2&&s>STOPS[i+1][0])i++;const a=STOPS[i],b=STOPS[i+1],k=seg(s,a[0],b[0]);return mix(a[1],b[1],.45*k+.55*smooth(k))}

let W,H,D,cur=-1,last=0,dirty=true,dir=1,lastP=0,view={x:0,y:0,w:1,h:1};
function layout(){
  W=root.clientWidth;H=stage.clientHeight;D=Math.min(devicePixelRatio||1,tall.matches?2:1.5);cv.width=Math.round(W*D);cv.height=Math.round(H*D);
  dirty=true}
/* where the 16:9 frame sits. Desktop: cover. Phones: a band in the lower part, panned to keep each subject in view */
function place(p){
  const k=Math.max(W/AW,H/AH),w=AW*k,h=AH*k;return view={x:(W-w)/2,y:(H-h)/2,w,h}}
const TOPC='1,131,135',BOTC='1,151,154',SIDE='1,134,139';

function frameAt(p){const i=Math.min(Math.floor(p),LAST-1),f=p-i,S=segs[i];if(!S)return;
  if(!S.ix.length||S.st<2&&!S.got)return;const q=S.ix.length-1,x=clamp(f*q,0,q),a=Math.floor(x),b=Math.min(a+1,q);
  for(let k=1;k<7;k++)want(i,S.ix[clamp((dir>0?b:a)+k*dir,0,q)]);
  let A=want(i,S.ix[a]),B=want(i,S.ix[b]);if(!A||!B){A=A||B;for(let k=1;k<12&&!A;k++)A=want(i,S.ix[clamp(a-k*dir,0,q)])||want(i,S.ix[clamp(a+k*dir,0,q)]);B=A}
  return A&&[A,B,x-a,i,x]}
const JOIN=12;
function draw(p){
  const v=place(p);cx.setTransform(D,0,0,D,0,0);const bg=cx.createLinearGradient(0,0,0,H);bg.addColorStop(0,`rgb(${TOPC})`);bg.addColorStop(.5,`rgb(${SIDE})`);bg.addColorStop(1,`rgb(${BOTC})`);cx.fillStyle=bg;cx.fillRect(0,0,W,H);
  for(let j=1;j<LAST;j++)if(Math.abs(p-j)<.3){const P=segs[j-1];want(j-1,P.ix[P.ix.length-1]);for(let k=0;k<4;k++)want(j,segs[j].ix[k])}   // keep both sides of a join ready
  const f=frameAt(p);
  if(f){cx.globalAlpha=1;cx.drawImage(f[0],v.x,v.y,v.w,v.h);if(f[2]>.02&&f[1]!==f[0]){cx.globalAlpha=f[2];cx.drawImage(f[1],v.x,v.y,v.w,v.h);cx.globalAlpha=1}
    /* where one clip hands over to the next, the last frame of the earlier clip dissolves into the first frames of the later one, so there is no jump */
    if(f[3]>0&&f[4]<JOIN){const P=segs[f[3]-1],e=want(f[3]-1,P.ix[P.ix.length-1]);if(e){cx.globalAlpha=1-smooth(f[4]/JOIN);cx.drawImage(e,v.x,v.y,v.w,v.h);cx.globalAlpha=1}}}
  else{const n=Math.round(p),m=stills[n]||stills[0],c=SET.crop[stills[n]?n:0];if(m){const iw=m.naturalWidth,ih=m.naturalHeight;cx.drawImage(m,c[0]*iw,c[1]*ih,c[2]*iw,c[3]*ih,v.x,v.y,v.w,v.h)}}

}

/* ---------- words, callouts ---------- */
const scenes=SET.stills.map((_,n)=>n).map(n=>({el:$('#s'+n),lines:[...$('#s'+n).querySelectorAll('.ln')]}));
const num=$('#num'),bar=$('#bar'),hint=$('#hint');let shownN=-1;
function words(p,s){
  scenes.forEach(({el,lines},n)=>{
    const d=p-n,on=Math.abs(d)<.46;el.style.visibility=on?'visible':'hidden';if(!on)return;
    lines.forEach((e,k)=>{const b=calm.matches?0:seg(d,.03+k*.02,.26+k*.02),inn=calm.matches||(n===0&&s<.05)?1:d<0?out(1-seg(-d,.04,.34-k*.04)):1;
      e.style.opacity=inn*(1-b);e.style.transform=`translateY(${(1-inn)*26-b*30}px)`;e.style.filter=inn<1||b>0?`blur(${((1-inn)*10+b*8).toFixed(1)}px)`:'none'})});
  const n=clamp(Math.round(p),0,LAST);if(n!==shownN){shownN=n;num.textContent='0'+(n+1);mark(n)}
  bar.style.transform=`scaleX(${clamp(s/END)})`;hint.textContent=s>END-.3?'':'Scroll';
}
function tick(now){
  const dt=Math.min((now-last)/1000,.05);last=now;const goal=clamp(scrollY/H,0,END+.4);
  let s=cur<0||calm.matches?goal:cur+(goal-cur)*(1-Math.exp(-dt/.1));if(Math.abs(goal-s)<.0004)s=goal;
  if(s!==cur||dirty){cur=s;dirty=false;const p=calm.matches?clamp(Math.round(where(s)),0,LAST):where(s);if(p!==lastP)dir=Math.sign(p-lastP)||dir;lastP=p;
    draw(p);words(p,s)}
  requestAnimationFrame(tick);
}
addEventListener('resize',layout);layout();document.fonts.ready.then(layout);requestAnimationFrame(tick);
(stills[0]?Promise.resolve():new Promise(r=>setTimeout(r,600))).then(next);

/* ---------- nav: every link goes to a scene of the film ---------- */
const REST=[0,1.5,END],links=[...document.querySelectorAll('.nav nav a')];
document.querySelectorAll('a[href^="#s"]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();const n=+a.hash.slice(2),y=REST[n]*H;
  scrollTo({top:y,behavior:calm.matches||Math.abs(y-scrollY)>H*2.6?'auto':'smooth'})}));
function mark(n){links.forEach(a=>{const on=+a.hash.slice(2)===n;on?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current')})}
$('#order').addEventListener('click',()=>{$('#note').textContent='This is a design demo, so there is nothing to order. Thanks for scrolling, though.'});
