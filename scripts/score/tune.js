// measures what pitch each sample really sounds -> tuning.json {file:{midi,cents}}
const fs=require('fs');const PC={C:0,D:2,E:4,F:5,G:7,A:9,B:11};const out=fs.existsSync('tuning.json')?JSON.parse(fs.readFileSync('tuning.json')):{};
function wav(p){const b=fs.readFileSync(p);let i=12,ch,bits,sr;while(i+8<=b.length){const id=b.toString('latin1',i,i+4);let n=b.readUInt32LE(i+4);const d=i+8;if(id==='fmt '){ch=b.readUInt16LE(d+2);sr=b.readUInt32LE(d+4);bits=b.readUInt16LE(d+14)}
 if(id==='data'){n=Math.min(n,b.length-d);const B=bits/8,fr=Math.floor(n/(B*ch)),x=new Float32Array(fr);for(let k=0;k<fr;k++){const q=d+k*ch*B;x[k]=b.readIntLE(q,Math.min(B,4))/2**(bits-1)}return{x,sr,ch,bits}}i+=8+n+(n&1)}}
function mag(x,sr,f,o,N){let p=0,q=0;const c=2*Math.cos(2*Math.PI*f/sr);for(let i=0;i<N;i++){const w=.5-.5*Math.cos(2*Math.PI*i/N);const r=(x[o+i]||0)*w+c*p-q;q=p;p=r}return Math.sqrt(Math.max(0,p*p+q*q-c*p*q))/N}
for(const f of fs.readdirSync('samples')){if(!f.endsWith('.wav')||out[f]||/^(fl_|choir_)/.test(f))continue;if(process.argv[2]&&!new RegExp(process.argv[2]).test(f))continue;const m=f.match(/_(?:[A-Za-z]*_)*([A-G])(s?)(-?\d)(?=[_.])/);const perc=/Percussion|BDrum|cymb|gong|Snare|Tamb|Anvil|Brake|Clave|Triangle|BellTree|LogDrum|Tumba|Ratchet|bassdrum/i.test(f)&&!/Timpani|glock|Marimba|Xylo/i.test(f);
 const w=wav('samples/'+f);if(!w){console.log('bad',f);continue}
 if(perc){out[f]={midi:60,cents:0,sec:+(w.x.length/w.sr).toFixed(2)};continue}
 let pk=0;for(const v of w.x)pk=Math.max(pk,Math.abs(v));let a=0;while(Math.abs(w.x[a])<pk*.1)a++;a+=Math.floor(w.sr*.05);const N=Math.min(Math.floor(w.sr*(/spic|stac/i.test(f)?.25:.7)),w.x.length-a);
 const cands=[];if(m){const lab=12*(+m[3]+1)+PC[m[1]]+(m[2]?1:0);for(const o of [-12,0,12,24])cands.push(lab+o)}else for(let k=36;k<62;k++)cands.push(k);
 let best=null;for(const c of cands)for(let ce=-60;ce<=60;ce+=10){const f0=440*2**((c+ce/100-69)/12);let s=0;for(let h=1;h<=6;h++)s+=mag(w.x,w.sr,f0*h,a,N)*(h===1?1.2:1/Math.sqrt(h));/* a wrong octave down has nothing on odd partials */let odd=mag(w.x,w.sr,f0,a,N)+mag(w.x,w.sr,f0*3,a,N);const sc=s*.6+odd*.9;if(!best||sc>best.sc)best={sc,c,ce}}
 let fine=best;for(let ce=best.ce-9;ce<=best.ce+9;ce+=3){const f0=440*2**((best.c+ce/100-69)/12);let s=0;for(let h=1;h<=6;h++)s+=mag(w.x,w.sr,f0*h,a,N)*(h===1?1.2:1/Math.sqrt(h));if(s>(fine.s||0))fine={c:best.c,ce,s}}
 out[f]={midi:fine.c,cents:fine.ce,sec:+(w.x.length/w.sr).toFixed(2),lab:m?m[1]+m[2]+m[3]:null,off:m?fine.c-(12*(+m[3]+1)+PC[m[1]]+(m[2]?1:0)):null}}
fs.writeFileSync(process.argv[3]||'tuning.json',JSON.stringify(out));
