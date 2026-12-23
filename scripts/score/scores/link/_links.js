/* The handovers. From any of the five keys to any other, in four manners:
   quick  3.4 s   a change inside a scene
   grand  8.2 s   into the table, the day, the fire (the one in the approved example)
   dark   8.2 s   into the night
   bright 8.2 s   into the morning
   Each starts on the old song's own chord (so the ear is held while it sinks), turns it, hangs on
   the new key's dominant, breathes, and lands. */
const {PC}=require('../../orch');const N='C C# D Eb E F F# G Ab A Bb B'.split(' ');const nm=(p,q='')=>N[((p%12)+12)%12]+q;
const pcs=(r,q)=>({m:[0,3,7],'':[0,4,7]}[q]).map(x=>(r+x)%12);
function pivot(x,y){ // a chord both keys can believe in
  const src=pcs(x,'m');const C=[[y+8,''],[y+5,'m'],[y+1,''],[y+3,''],[y+10,'m']];let best=null;C.forEach(([r,q],i)=>{const p=pcs(r%12,q);const s=p.filter(k=>src.includes(k)).length*2-(r%12===x&&q==='m'?5:0)-i*.3;if(!best||s>best.s)best={s,r,q}});return nm(best.r,best.q)}
function link(style,a,b){const x=PC[a],y=PC[b];const same=x===y;const c1=nm(x,'m'),c2=same?nm(y+8,'maj7'):pivot(x,y),c3=nm(y+7,'7sus4b9'),c4=nm(y+7,'');
 const id=`link-${style}-${a}${b}`;const quick=style==='quick';const land=quick?3.4:8.2;
 return{id,kind:'link',key:b+'m',from:a,to:b,style,bpm:60,meter:1,bars:land,land,tail:quick?2.5:5,title:`Handover ${a} to ${b}, ${style}`,write(p){
  const seg=quick?[[c1,0,1.15],[c3,1.15,1.05],[c4,2.2,1.0]]:[[c1,0,2.35],[c2,2.35,2.0],[c3,4.35,1.75],[c4,6.1,1.85]];
  for(const[c,t,d]of seg)p.harmony(t,[[c,d]]);const end=land-(quick?.2:.28);const low=28;
  const G=quick?[[.18,.4],[.36,.42],[.4,.75]]:[[.1,.5],[.44,.38],[.36,.4],[.36,.8]];
  let prev={};seg.forEach(([c,t,d],i)=>{const h=p.chordAt(t+.01).c;const last=i===seg.length-1;const len=last?end-t:d+.12,atk=i?(quick?.3:.6):(quick?.35:.9);const g=G[i];
   const lead=(inst,lo,hi,n,k,o={})=>{const all=p.tones(h,lo,hi);const v=[];const pr=prev[inst]||null;if(pr){for(const m of pr){const z=all.filter(q=>!v.includes(q)).sort((s,u)=>Math.abs(s-m)-Math.abs(u-m))[0];if(z!=null)v.push(z)}}else{const mid=(lo+hi)/2;v.push(...all.sort((s,u)=>Math.abs(s-mid)-Math.abs(u-mid)).slice(0,n))}prev[inst]=v;for(const m of v)p.note(inst,t,len,m,[g[0]*k,g[1]*k],{atk,rel:last?.4:.9,...o})};
   const bs=p.bassNote(h,low);p.note('cb',t,len,bs,g,{atk,rel:last?.35:.8});p.note('subs',t,len,bs,g.map(v=>v*.85),{atk,rel:.35});
   lead('vc',45,62,2,.8);lead('vla',55,70,2,style==='bright'?.75:.85);
   if(style==='dark'){lead('vlntr',70,84,2,.4);if(i>1)lead('ooh',58,72,2,.6);}
   else if(style==='bright'){lead('vln',70,84,2,.55);if(i>0)lead('ooh',62,76,2,.45);if(i===1||last)lead('hn',50,64,2,.4,{lp:1500});}
   else{lead('vln',67,81,2,quick?.5:.6);if(!quick||last)lead('choir',57,72,2,.45);if(last)lead('hn',50,65,2,.6,{lp:2400});}
   // hands on the harp, slowing
   if(!quick||i===0){const hs=p.tones(h,style==='dark'?43:50,style==='bright'?86:79);const st=quick?.13:[.3,.33,.36,.4][i];const run=hs.slice(i%2,i%2+(quick?6:5));run.forEach((m,k)=>p.note(style==='dark'&&k===4?'mbox':'_harp',t+.12+k*st,0,Math.max(m,m<58&&style==='dark'&&k===4?m+24:m),(style==='bright'?.36:.3)*(1-.06*k)))}
  });
  const T=p.at(land);const dom=p.chordAt(land-.5).c.root;const tp=36+((dom-36)%12+12)%12;const tm=tp<40?tp+12:tp;
  if(style==='grand'){p.note('_gong',.02,0,57,.36);p.note('_bd',.02,0,55,.5);p.note('_timp',.02,0,43+((x-43)%12+12)%12>55?43:43+((x-43)%12+12)%12,.35);p.roll(T-3.0,T-.3,tm,[.03,.34]);p.swell(T-.28,.27,'L');p.boom(T,.75,{sub:24+y%12<28?24+y%12+12:24+y%12})}
  if(style==='dark'){p.note('bells',.02,0,60+x%12>70?48+x%12:60+x%12,.42);p.note('_bow',.6,0,60,.3);p.note('_bdrub',2.6,0,56,.4);p.roll(T-2.4,T-.3,tm,[.02,.22]);p.swell(T-.26,.2,'M');p.boom(T,.6,{gong:1.4});p.note('bells',T,0,60+y%12>70?48+y%12:60+y%12,.34)}
  if(style==='bright'){p.note('_belltree',.05,0,60,.22);p.swell(T-.12,.17,'M');p.note('_tri',T,0,60,.3);p.note('_harp',T,0,48+y%12,.4);p.note('_harp',T+.03,0,60+y%12,.36);p.note('_bd',T,0,50,.25);p.note('_glock',T,0,84+y%12,.18)}
  if(quick){p.roll(T-1.5,T-.2,tm,[.03,.24]);p.swell(T-.16,.2,'S');p.note('_bd',T,0,54,.5);p.note('_timp',T,0,tm>50?tm-7:tm,.3);p.note('_sub',T,0,31,.7)}
 }}}
const KEYS=['C','D','E','G','A'],STYLES=['quick','grand','dark','bright'];
module.exports={KEYS,STYLES,link,specs:()=>STYLES.flatMap(s=>KEYS.flatMap(a=>KEYS.map(b=>link(s,a,b))))};
