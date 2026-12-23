// small hands for the day scores: 12/8 spelling, a snare-drum hand, colour stabs. No music lives here.
const{NOTE}=require('../../orch');
module.exports={
 /* a tune whose durations are in thirds of a beat (12/8): '3' = one dotted beat */
 t3:s=>s.trim().split(/\s+/).map(x=>{if(x==='|')return x;const[n,d]=x.split(':');return n+':'+(+d/3)}).join(' '),
 /* one chord struck by many: parts=[[inst,[notes],loud,opts]] at time t for d seconds */
 stab(p,t,d,parts,g=1){for(const[i,ns,k,o]of parts)for(const n of ns)p.note(i,t,d,n,k*g,{atk:.012,rel:.3,...o})},
 /* a run of notes, each `st` seconds after the last */
 run(p,inst,t,st,ns,g,o={}){const G=Array.isArray(g)?g:[g,g];ns.forEach((n,i)=>p.note(inst,t+i*st,o.len??st*1.3,n,G[0]+(G[1]-G[0])*i/Math.max(1,ns.length-1),o));},
 /* a list of [beat, note, length, loud] played from a bar */
 line(p,inst,bar,L,g=1,o={}){for(const[b,n,d,k=1]of L)p.note(inst,p.at(bar,b),d*p.q,n,g*k,o)},
};
