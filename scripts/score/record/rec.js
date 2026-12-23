/* rec.js — plays a whole game of The Traitors in node and writes down what it sounds like.
   The real scripts, the real audio graph (node-web-audio-api, offline), a clock that only moves when the audio does.
   usage: node rec.js out.wav [seconds] ['?bots=all&...'] */
const fs=require('fs'),vm=require('vm'),path=require('path'),{spawnSync,spawn}=require('child_process');
const G=path.join(__dirname,'../../../'),K=(process.env.KIT||__dirname+'/kit/node_modules')+'/',W=(process.env.WAA||__dirname+'/rec/node_modules')+'/';
const [,,OUT='out.wav',LEN='60',QUERY=process.env.DOOR?'':(process.env.QUERY||'?bots=all&n=6&pace=fast&seed=4242')]=process.argv;const SR=+process.env.SR||44100,STEP=0.04;
const AAA=require(W+'node-web-audio-api');
const oac=new AAA.OfflineAudioContext(2,Math.round(+LEN*SR),SR);
let now=0;const T0=Date.UTC(2026,10,14,20,0,0);
/* ---- clock ---- */
let nid=1;const timers=new Map();
const setT=(f,ms,...a)=>{const id=nid++;timers.set(id,{at:now+Math.max(0,+ms||0)/1000,f,a});return id};
const setI=(f,ms,...a)=>{const id=nid++,p=Math.max(0.01,(+ms||0)/1000);timers.set(id,{at:now+p,f,a,p});return id};
const clr=id=>{timers.delete(id)};
const RealDate=Date;class VDate extends RealDate{constructor(...a){if(a.length)super(...a);else super(T0+now*1000)}static now(){return T0+now*1000}}
let rafs=[];const raf=f=>{const id=nid++;rafs.push({id,f});return id},caf=id=>{rafs=rafs.filter(r=>r.id!==id)};
const pend=new Set();const hold=p=>{pend.add(p);p.finally(()=>pend.delete(p)).catch(()=>{});return p};
const errs=new Map();const oops=(w,e)=>{const k=w+': '+(e&&e.stack?e.stack.split('\n').slice(0,3).join(' | '):e);errs.set(k,(errs.get(k)||0)+1);if(errs.get(k)===1)console.log('ERR',k)};
/* ---- files ---- */
const pcm=new Map();                       // file -> AudioBuffer
function decodeFile(f){if(pcm.has(f)){const b=pcm.get(f);pcm.delete(f);pcm.set(f,b);return b}
  const r=spawnSync(__dirname+'/../ff',['-v','error','-i',f,'-f','f32le','-ac','2','-ar',String(SR),'pipe:1'],{maxBuffer:1<<29});if(r.status!==0)throw Error('decode '+f+r.stderr);
  const a=new Float32Array(r.stdout.buffer.slice(r.stdout.byteOffset,r.stdout.byteOffset+r.stdout.length-(r.stdout.length%8))),n=a.length/2,b=oac.createBuffer(2,n,SR),L=new Float32Array(n),Rr=new Float32Array(n);
  for(let i=0;i<n;i++){L[i]=a[2*i];Rr[i]=a[2*i+1]}b.copyToChannel(L,0);b.copyToChannel(Rr,1);pcm.set(f,b);if(pcm.size>14)pcm.delete(pcm.keys().next().value);return b}
const local=u=>G+String(u).replace(/^https?:\/\/[^/]+\//,'').replace(/[?#].*$/,'').replace(/^\.?\//,'');
const fetchV=async u=>{const f=local(u);if(!fs.existsSync(f))return{ok:false,status:404,json:async()=>({}),text:async()=>'',arrayBuffer:async()=>new ArrayBuffer(0)};
  return{ok:true,status:200,json:async()=>JSON.parse(fs.readFileSync(f,'utf8')),text:async()=>fs.readFileSync(f,'utf8'),arrayBuffer:async()=>{const b=new ArrayBuffer(8);b._file=f;return b},blob:async()=>({})}};
/* ---- the audio context, live as far as the game can tell ---- */
const ctx=new Proxy(oac,{get(t,k){if(k==='state')return'running';if(k==='currentTime')return now;if(k==='resume'||k==='suspend'||k==='close')return()=>Promise.resolve();if(k==='addEventListener')return()=>{};if(k==='baseLatency'||k==='outputLatency')return 0;
  if(k==='decodeAudioData')return(ab,res)=>{const b=decodeFile(ab._file);if(res)res(b);return Promise.resolve(b)};
  if(k==='createMediaElementSource')return el=>{const g=oac.createGain();el._out=g;return g};
  const v=t[k];return typeof v==='function'?v.bind(t):v}});
class VAudio{constructor(src){this._src=src||'';this._pos=0;this._t=0;this.paused=true;this.volume=1;this._l={};this._s=null;this.readyState=4;this.preload='';this.style={}}
  get src(){return this._src}set src(v){this._halt();this._src=v;this._pos=0;this.paused=true}
  get duration(){return this._buf?this._buf.duration:NaN}
  get currentTime(){return this.paused?this._pos:Math.min(this._pos+(now-this._t),this._buf?this._buf.duration:1e9)}
  set currentTime(v){const go=!this.paused;this._halt();this._pos=v;if(go)this._go()}
  get ended(){return!!this._buf&&!this.paused&&this.currentTime>=this._buf.duration-0.01}
  _halt(){if(this._s){try{this._s.stop(now)}catch(e){}try{this._s.disconnect()}catch(e){}this._s=null}}
  _go(){if(/^blob:|^data:/.test(this._src)){this._buf={duration:.1};this._t=now;return}this._buf=decodeFile(local(this._src));const s=oac.createBufferSource();s.buffer=this._buf;s.connect(this._out);s.start(now,Math.min(this._pos,this._buf.duration));this._s=s;this._t=now;log('music',path.basename(this._src),'from',this._pos.toFixed(2))}
  play(){if(this.paused){this.paused=false;try{this._go()}catch(e){this.paused=true;oops('play',e);return Promise.reject(e)}}return Promise.resolve()}
  pause(){if(this.paused)return;this._pos=this.currentTime;this.paused=true;this._halt()}
  load(){}canPlayType(){return'probably'}addEventListener(k,f){(this._l[k]=this._l[k]||[]).push(f)}removeEventListener(){}setAttribute(){}removeAttribute(){}}
/* ---- voices ---- */
const events=[];const log=(...a)=>{events.push([+now.toFixed(2),...a]);if(process.env.V)console.log(now.toFixed(1),...a)};
let tts=null;const cache=__dirname+'/voices/';fs.mkdirSync(cache,{recursive:true});
const waits=[];
function startTTS(){const PY=process.env.TTS;if(!PY||tts)return;tts=spawn(PY,['-I',__dirname+'/say.py',process.env.TTSM],{stdio:['pipe','pipe','inherit']});let b='';tts.stdout.on('data',d=>{b+=d;let i;while((i=b.indexOf('\n'))>=0){b=b.slice(i+1);waits.shift()()}})}
const H=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;return h.toString(36)};
const VOICE={Claudia:90,Morag:94,Isla:80,Catriona:2,Elspeth:103,Mhairi:100,Senga:88,Ainsley:96,Struan:98,Fergus:102,Hamish:16,Rab:93,Douglas:84,Callum:95,You:95};
const voiceOf=who=>VOICE[who]===undefined?82:VOICE[who];
let voiceBus=null;
function speakLine(text,who,done){const v=voiceOf(who),f=cache+v+'-'+H(text)+'.wav';log('voice',who+':',text);
  const play=()=>{let b;try{b=decodeFile(f)}catch(e){oops('voice',e);setT(done,text.length*62);return{stop(){}}}
    if(!voiceBus){voiceBus=oac.createGain();voiceBus.gain.value=1;voiceBus.connect(oac.destination);const c=oac.createConvolver();const n=Math.floor(1.3*SR),ir=oac.createBuffer(2,n,SR);for(let ch=0;ch<2;ch++){const d=new Float32Array(n);let e=0,z=0;for(let i=0;i<n;i++){z+=.35*((Math.random()*2-1)-z);d[i]=z*Math.exp(-i/SR*5.5);e+=d[i]*d[i]}for(let i=0;i<n;i++)d[i]/=Math.sqrt(e);ir.copyToChannel(d,ch)}c.normalize=false;c.buffer=ir;const w=oac.createGain();w.gain.value=.13;voiceBus.connect(w);w.connect(c);c.connect(oac.destination)}
    const s=oac.createBufferSource(),g=oac.createGain();s.buffer=b;g.gain.value=who==='Claudia'?1.0:.8;s.connect(g);g.connect(voiceBus);s.start(now);const id=setT(done,b.duration*1000);return{stop(){clr(id);try{s.stop(now)}catch(e){}}}};
  if(fs.existsSync(f))return play();if(!process.env.TTS){const id=setT(done,text.length*62);return{stop(){clr(id)}}}
  startTTS();let h={stop(){this.dead=true}};hold(new Promise(r=>{waits.push(r);tts.stdin.write(JSON.stringify({text,voice:v,out:f,host:who==='Claudia'})+'\n')}).then(()=>{if(!h.dead)h.stop=play().stop}));return h}
class Utt{constructor(t){this.text=t;this.rate=1;this.pitch=1;this.volume=1}}
const synth={speaking:false,pending:false,_c:null,getVoices:()=>[{name:'Google UK English Female',lang:'en-GB',voiceURI:'v',localService:true,default:true}],addEventListener(){},cancel(){if(this._c){const c=this._c;this._c=null;this.speaking=false;c.h.stop();setT(()=>c.u.onend&&c.u.onend({}),1)}},
  speak(u){if(!u.text.trim()){setT(()=>u.onend&&u.onend({}),1);return}this.speaking=true;const c={u,h:null};this._c=c;c.h=speakLine(u.text,synth.who||'Claudia',()=>{if(this._c===c){this._c=null;this.speaking=false}if(u.onend)u.onend({})})}};
/* ---- a document that says yes ---- */
const g2d=c=>new Proxy({canvas:c},{get(t,k){if(k in t)return t[k];if(k==='measureText')return s=>({width:String(s).length*8,actualBoundingBoxAscent:8,actualBoundingBoxDescent:2});if(k==='createImageData')return(w,h)=>({width:w,height:h||1,data:new Uint8ClampedArray((w.width||w)*(h||w.height||1)*4)});if(k==='getImageData')return(x,y,w,h)=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4)});if(/^create.*(Gradient|Pattern)$/.test(String(k)))return()=>({addColorStop(){},setTransform(){}});if(k==='isPointInPath')return()=>false;return()=>{}},set(t,k,v){t[k]=v;return true}});
class El{constructor(tag='div',id=''){this.tagName=String(tag).toUpperCase();this.nodeName=this.tagName;this.id=id;this.nodeType=1;this.children=[];this.childNodes=this.children;this.parentNode=null;this._q=new Map();this._l=new Map();this._a={};this.dataset={};this.value='';this.checked=false;this.disabled=false;this.hidden=false;this.width=300;this.height=150;this.naturalWidth=this.naturalHeight=64;this.textContent='';this._h='';this.clientWidth=1280;this.clientHeight=720;this.offsetWidth=200;this.offsetHeight=50;this.scrollTop=0;this.scrollHeight=0;this.complete=true;
    this.style=new Proxy({},{get:(t,k)=>k==='setProperty'?(a,b)=>{t[a]=b}:k==='removeProperty'?a=>{delete t[a]}:k==='getPropertyValue'?a=>t[a]||'':t[k]===undefined?'':t[k]});
    const S=new Set();this.classList={add:(...c)=>c.forEach(x=>S.add(x)),remove:(...c)=>c.forEach(x=>S.delete(x)),contains:c=>S.has(c),toggle:(c,o)=>{const v=o===undefined?!S.has(c):!!o;v?S.add(c):S.delete(c);return v},replace(a,b){S.delete(a);S.add(b)},[Symbol.iterator]:()=>S[Symbol.iterator]()};Object.defineProperty(this,'className',{get:()=>[...S].join(' '),set:v=>{S.clear();String(v).split(/\s+/).filter(Boolean).forEach(x=>S.add(x))}})}
  get innerHTML(){return this._h}set innerHTML(v){this._h=String(v);this._q.clear();this.children.length=0}
  get innerText(){return this.textContent}set innerText(v){this.textContent=v}
  get parentElement(){return this.parentNode}get firstChild(){return this.children[0]||null}get lastChild(){return this.children[this.children.length-1]||null}get firstElementChild(){return this.firstChild}get lastElementChild(){return this.lastChild}get nextSibling(){return null}get nextElementSibling(){return null}get isConnected(){return true}get offsetParent(){return this.parentNode}get src(){return this._s||''}set src(v){this._s=v;setT(()=>{this.onload&&this.onload({target:this});this._fire('load',{target:this})},1)}get ownerDocument(){return document}
  appendChild(c){if(!c)return c;if(c.parentNode)c.remove();c.parentNode=this;this.children.push(c);return c}append(...c){c.forEach(x=>typeof x==='object'&&this.appendChild(x))}prepend(...c){this.append(...c)}insertBefore(c){return this.appendChild(c)}insertAdjacentHTML(){}insertAdjacentElement(p,c){this.appendChild(c)}replaceChildren(...c){this.children.length=0;this.append(...c)}replaceWith(){}removeChild(c){const i=this.children.indexOf(c);if(i>=0)this.children.splice(i,1);if(c)c.parentNode=null;return c}remove(){if(this.parentNode)this.parentNode.removeChild(this)}cloneNode(){return new El(this.tagName)}contains(){return false}
  setAttribute(k,v){this._a[k]=String(v)}setAttributeNS(n,k,v){this._a[k]=v}getAttribute(k){return this._a[k]??null}removeAttribute(k){delete this._a[k]}hasAttribute(k){return k in this._a}toggleAttribute(){}
  querySelector(s){if(!this._q.has(s))this._q.set(s,new El(/canvas/.test(s)?'canvas':'div'));return this._q.get(s)}querySelectorAll(){return[]}getElementsByTagName(){return[]}getElementsByClassName(){return[]}closest(){return null}matches(){return false}
  addEventListener(k,f){if(!this._l.has(k))this._l.set(k,[]);this._l.get(k).push(f)}removeEventListener(k,f){const a=this._l.get(k);if(a){const i=a.indexOf(f);if(i>=0)a.splice(i,1)}}_fire(k,e){(this._l.get(k)||[]).slice().forEach(f=>{try{(f.handleEvent||f).call(this,e)}catch(x){oops('event '+k,x)}})}dispatchEvent(e){this._fire(e.type,e);return true}
  getBoundingClientRect(){return{left:0,top:0,right:1280,bottom:720,width:1280,height:720,x:0,y:0}}getContext(t){return t==='2d'?(this._c=this._c||g2d(this)):null}toDataURL(){return'data:,'}toBlob(f){f(null)}focus(){}blur(){}click(){this._fire('click',{target:this,preventDefault(){},stopPropagation(){}})}animate(){return{finished:Promise.resolve(),cancel(){},play(){},pause(){},addEventListener(){},onfinish:null}}getAnimations(){return[]}scrollIntoView(){}scrollTo(){}requestPointerLock(){}setPointerCapture(){}releasePointerCapture(){}getTotalLength(){return 100}decode(){return Promise.resolve()}transferControlToOffscreen(){return this}attachShadow(){return new El()}select(){}setSelectionRange(){}showModal(){}close(){}}
const ids=new Map();const document=new El('#document');Object.assign(document,{hidden:false,visibilityState:'visible',readyState:'complete',body:new El('body'),head:new El('head'),documentElement:new El('html'),activeElement:null,fonts:{ready:Promise.resolve(),load:()=>Promise.resolve([]),add(){},check:()=>true},pointerLockElement:null,createElement:t=>t==='audio'?new VAudio():new El(t),createElementNS:(n,t)=>new El(t),createTextNode:t=>({textContent:t,nodeType:3,remove(){}}),createDocumentFragment:()=>new El('frag'),exitPointerLock(){},cookie:'',title:''});
document.getElementById=id=>{if(!ids.has(id))ids.set(id,new El(/canvas/.test(id)?'canvas':'div',id));return ids.get(id)};
/* ---- three, with no screen ---- */
const D=document;globalThis.document=D;const THREE0=require(K+'three/build/three.cjs');
class FakeR{constructor(){this.domElement=new El('canvas');this.shadowMap={};this.info={render:{calls:0,triangles:0},memory:{geometries:0,textures:0},programs:[]};this.capabilities={getMaxAnisotropy:()=>8,isWebGL2:true,maxTextureSize:4096,precision:'highp'};this.outputColorSpace='srgb';const st={};this.properties={get:()=>st,remove(){}}}
  setSize(){}setPixelRatio(){}getPixelRatio(){return 1}getSize(v){return v?v.set(1280,720):{x:1280,y:720}}getDrawingBufferSize(v){return v.set(1280,720)}setClearColor(){}setClearAlpha(){}getClearColor(c){return c}getClearAlpha(){return 1}clear(){}clearDepth(){}setViewport(){}setScissor(){}setScissorTest(){}setRenderTarget(){}getRenderTarget(){return null}compile(){return[]}compileAsync(){return Promise.resolve()}initTexture(){}copyFramebufferToTexture(){}readRenderTargetPixels(){}dispose(){}forceContextLoss(){}setAnimationLoop(f){this._loop=f;const go=t=>{if(this._loop===f&&f){f(t);raf(go)}};if(f)raf(go)}getContext(){return new Proxy({},{get:(t,k)=>k==='getExtension'?()=>null:k==='getParameter'?()=>'':()=>null})}
  render(s,c){if(c&&!c.parent&&c.matrixWorldAutoUpdate)c.updateMatrixWorld()}}
const THREE=Object.assign({},THREE0,{WebGLRenderer:FakeR});
THREE0.TextureLoader.prototype.load=function(u,ok){const t=new THREE0.Texture(new El('canvas'));if(ok)Promise.resolve().then(()=>ok(t));return t};
THREE0.ImageLoader.prototype.load=function(u,ok){const e=new El('canvas');if(ok)Promise.resolve().then(()=>ok(e));return e};
/* ---- the window ---- */
const store={};let sd=20261114;const rnd=()=>{sd=(sd+0x6D2B79F5)|0;let t=Math.imul(sd^sd>>>15,1|sd);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};Math.random=rnd;
const L=new El('window');const win={THREE,document,setTimeout:setT,setInterval:setI,clearTimeout:clr,clearInterval:clr,requestAnimationFrame:raf,cancelAnimationFrame:caf,requestIdleCallback:(f)=>setT(()=>f({didTimeout:false,timeRemaining:()=>12}),20),cancelIdleCallback:clr,Date:VDate,performance:{now:()=>now*1000,mark(){},measure(){},timeOrigin:T0,getEntriesByType:()=>[]},
  AudioContext:function(){return ctx},Audio:VAudio,Image:function(){return new El('img')},speechSynthesis:synth,SpeechSynthesisUtterance:Utt,fetch:fetchV,localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}},sessionStorage:{getItem:()=>null,setItem(){},removeItem(){}},
  location:{search:QUERY,hash:'',href:'http://localhost/'+QUERY,protocol:'http:',host:'localhost',hostname:'localhost',origin:'http://localhost',pathname:'/',reload(){}},history:{replaceState(){},pushState(){}},navigator:{userAgent:'Mozilla/5.0 Chrome/140',platform:'Linux',maxTouchPoints:0,hardwareConcurrency:8,deviceMemory:8,language:'en-GB',mediaDevices:{getUserMedia:()=>Promise.reject(new Error('no mic')),enumerateDevices:()=>Promise.resolve([]),addEventListener(){}},getGamepads:()=>[],vibrate(){},clipboard:{writeText:()=>Promise.resolve()},permissions:{query:()=>Promise.resolve({state:'denied',addEventListener(){}})}},
  innerWidth:1280,innerHeight:720,devicePixelRatio:1,screen:{width:1280,height:720},addEventListener:(k,f)=>L.addEventListener(k,f),removeEventListener:(k,f)=>L.removeEventListener(k,f),dispatchEvent:e=>L.dispatchEvent(e),matchMedia:()=>({matches:false,addEventListener(){},addListener(){}}),getComputedStyle:()=>new Proxy({},{get:(t,k)=>k==='getPropertyValue'?()=>'':''}),scrollTo(){},alert(){},WebSocket:undefined,Worker:undefined,RTCPeerConnection:undefined,ResizeObserver:class{observe(){}unobserve(){}disconnect(){}},MutationObserver:class{observe(){}disconnect(){}},IntersectionObserver:class{observe(){}disconnect(){}},HTMLElement:El,Element:El,HTMLCanvasElement:El,HTMLImageElement:El,Node:El,CSS:{escape:s=>s,supports:()=>true}};
for(const k in win)Object.defineProperty(globalThis,k,{value:win[k],writable:true,configurable:true});globalThis.window=globalThis;globalThis.self=globalThis;
process.on('unhandledRejection',e=>oops('promise',e));process.on('uncaughtException',e=>{oops('uncaught',e)});
/* ---- the game ---- */
const html=fs.readFileSync(G+'index.html','utf8');for(const m of html.matchAll(/<script[^>]* src="(js\/[^"?]+)[^"]*"/g)){let src=fs.readFileSync(G+m[1],'utf8');try{vm.runInThisContext(src,{filename:m[1]})}catch(e){oops('load '+m[1],e)}}
const get=n=>vm.runInThisContext(`typeof ${n}==='undefined'?undefined:${n}`);const run=s=>vm.runInThisContext(s);globalThis.REC={log,get,run,hold,setT,setI,now:()=>now,synth};
require('./director.js')(globalThis.REC);
const reals=setImmediate;const drain=async()=>{for(let i=0;i<3;i++)await new Promise(r=>reals(r));while(pend.size){await Promise.all([...pend]);for(let i=0;i<3;i++)await new Promise(r=>reals(r))}};
document._fire('DOMContentLoaded',{});L._fire('DOMContentLoaded',{});L._fire('load',{});
const t00=process.hrtime.bigint();let frames=0;
async function step(t){now=t;for(let g=0;g<4;g++){const due=[...timers].filter(([,x])=>x.at<=now+1e-9).sort((a,b)=>a[1].at-b[1].at);if(!due.length)break;for(const[id,x]of due){if(!timers.has(id))continue;if(x.p)x.at=Math.max(x.at+x.p,now);else timers.delete(id);try{x.f(...x.a)}catch(e){oops('timer',e)}}await null}
  if(++frames%(+process.env.SKIP||1)===0){const r=rafs;rafs=[];for(const x of r)try{x.f(now*1000)}catch(e){oops('frame',e)}}await drain();
  if(globalThis.gc&&frames%4500===0)gc();if(frames%1500===0)console.log(`${(now/60).toFixed(1)} min recorded, ${(Number(process.hrtime.bigint()-t00)/1e9).toFixed(0)} s taken, rss ${(process.memoryUsage().rss/1e6).toFixed(0)} MB`)}
(async()=>{await step(0);const N=Math.floor(+LEN/STEP)-1;
  for(let i=1;i<=N;i++){const t=i*STEP;oac.suspend(t).then(async()=>{if(!globalThis.REC.over)try{await step(t)}catch(e){oops('step',e)}await oac.resume()}).catch(e=>oops('suspend',e))}
  const b=await oac.startRendering();const end=Math.min(b.length,Math.round((globalThis.REC.over||+LEN)*SR));const fd=fs.openSync(OUT+'.s16','w');const C=SR*10;for(let o=0;o<end;o+=C){const n=Math.min(C,end-o),l=new Float32Array(n),r=new Float32Array(n),q=new Int16Array(n*2);b.copyFromChannel(l,0,o);b.copyFromChannel(r,1,o);for(let j=0;j<n;j++){q[2*j]=Math.max(-1,Math.min(1,l[j]))*32767;q[2*j+1]=Math.max(-1,Math.min(1,r[j]))*32767}fs.writeSync(fd,Buffer.from(q.buffer))}fs.closeSync(fd);
  fs.writeFileSync(OUT+'.json',JSON.stringify(events));console.log('done',(end/SR/60).toFixed(2),'min',(Number(process.hrtime.bigint()-t00)/1e9).toFixed(0),'s; errors',errs.size);for(const[k,n]of errs)console.log(n,k);process.exit(0)})();
