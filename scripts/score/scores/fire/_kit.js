// small helpers for the fire and vista scores (the tunes, harmony and orchestration live in each score)
const{I,NOTE,THEMES,tr}=require('../../orch');
const pp=(a,b,x)=>a+(b-a)*x,G2=g=>Array.isArray(g)?g:[g,g];
/* the same tune in other note lengths */
const scale=(s,f)=>s.trim().split(/\s+/).map(x=>{if(x==='|')return x;const[n,d]=x.split(':');return n+':'+(+d*f)}).join(' ');
/* chorale writing: 'D3,A3,F4:4 -:2 ...' every voice written out. insts [[inst,octave,k,opts,[voices]?],...] */
function vox(p,bar,str,insts,g=.8,o={}){let x=o.beat??0;const L=str.trim().split(/\s+/).filter(s=>s!=='|').map(s=>{const[n,d]=s.split(':');return[n==='-'?[]:n.split(',').map(NOTE),+d]});const tot=L.reduce((a,n)=>a+n[1],0),G=G2(g);let y=0;
 for(const[ms,d]of L){for(const[inst,oc,k,op,only]of insts)ms.forEach((m,i)=>{if(only&&!only.includes(i))return;const a=pp(G[0],G[1],y/tot),b=pp(G[0],G[1],(y+d)/tot);p.note(inst,p.at(bar,x)-(I[inst][6]==='sus'?.03:0),d*p.q-.03,m+12*oc,[a*k,b*k],{atk:.18,rel:.6,...op})});x+=d;y+=d}}
/* a pulse on the bass line: 0 the bass, 8 its octave, 5 the chord's fifth, 3 its third, 7 its seventh (or octave), lower case o = soft bass */
function pulse(p,inst,bar,bars,pat,g,o={}){const st=pat.replace(/[\s|]/g,''),div=o.div??2,G=G2(g),per=p.meter*div,N=Math.round(bars*per),lo=NOTE(o.lo??36);for(let i=0;i<N;i++){const ch=st[i%st.length];if(ch==='.')continue;const c=p.chordAt(bar+i/per+1e-4).c;let r=lo;while(r%12!==c.bass)r++;const iv=n=>{const pc=c.pcs[Math.min(n,c.pcs.length-1)];return((pc-c.bass)%12+12)%12||12};
  const m=r+({'0':0,o:0,'8':12,'5':iv(2),'3':iv(1),'7':c.pcs[3]!=null?iv(3):12}[ch]??0);const pos=i%per,acc=(pos===0?1.2:pos%div===0?1:pos%(div/2)===0?.84:.72)*(ch==='o'?.6:1);p.note(inst,p.at(bar)+i*p.q/div,o.len??Math.min(.24,p.q/div*.9),m,pp(G[0],G[1],i/N)*acc*(1+p.rnd()*.12),o.note||{})}}
/* chords struck together in rhythm: X loud, x hit, o soft */
function stabs(p,inst,bar,bars,pat,g,o={}){const st=pat.replace(/[\s|]/g,''),div=o.div??4,G=G2(g),per=p.meter*div,N=Math.round(bars*per);for(let i=0;i<N;i++){const k={X:1.15,x:.8,o:.5}[st[i%st.length]];if(!k)continue;const t=p.tones(p.chordAt(bar+i/per+1e-4).c,o.lo??55,o.hi??74).slice(-(o.n??3));t.forEach((m,j)=>p.note(inst,p.at(bar)+i*p.q/div+j*(o.strum??0),o.len??Math.min(.22,p.q*.8),m,pp(G[0],G[1],i/N)*k,o.note||{}))}}
/* a run through a scale (pitch names) that lands just before t */
function run(p,inst,t,from,to,pcs,dur,g,o={}){const S=pcs.split(' ').map(x=>NOTE(x+'4')%12),a=NOTE(from),b=NOTE(to),L=[];for(let m=Math.min(a,b);m<=Math.max(a,b);m++)if(S.includes(m%12))L.push(m);if(b<a)L.reverse();const G=G2(g),n=L.length;L.forEach((m,i)=>p.note(inst,t-dur+dur*i/n,o.len??dur/n*1.1,m,pp(G[0],G[1],i/n),{atk:.01,rel:.15,...o.note}));return n}
/* a heart: two beats, low and lower */
function heart(p,t,g=.5,gap=.24){p.note('_bd',t,0,48,g);p.note('_sub',t,0,29,g*.7);p.note('_bd',t+gap,0,45,g*.66)}
/* moments between a and b that crowd together: first gap g0, last g1 (seconds) */
const rush=(a,b,g0,g1)=>{const L=[];let t=a;while(t<b-g1*.6){L.push(t);t+=g0+(g1-g0)*(t-a)/(b-a)}return L};
/* named drones that swell and sink */
const drone=(p,inst,bar,bars,notes,g,o={})=>notes.split(' ').forEach(n=>p.note(inst,p.at(bar)-.03,bars*p.barLen,n,g,{atk:1.2,rel:1.4,...o}));
/* the faders: one number an instrument */
const mix=(p,t)=>{const n=p.note;p.note=function(i,a,d,m,g,o){const k=(t[i]??1)*(t.all??1);return n.call(this,i,a,d,m,k===1?g:Array.isArray(g)?g.map(x=>x*k):(g??.5)*k,o)}};
module.exports={mix,scale,vox,pulse,stabs,run,heart,rush,drone,THEMES,tr,NOTE};
