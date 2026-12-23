/* two ways of writing notes out by hand, used by the round-table scores (not a score itself)
   riff: a grid of literal notes. 'G2! . D3 -' = accent, rest, note held one more step; ' after a note = soft. div = steps a beat
   blk:  literal chords. 'C3+G3+Eb4:4 | B2+G3+D4:4' (notes:beats), '-' rests */
const {NOTE,I}=require('../../orch');
const list=(x,oct,k,o)=>typeof x==='string'?[[x,oct||0,k||1,o]]:x;
exports.riff=(p,insts,bar,str,g,o={})=>{const L=str.replace(/\|/g,' ').trim().split(/\s+/),div=o.div??2,T=o.times??1,G=Array.isArray(g)?g:[g,g],n=L.length*T,st=p.q/div;
 for(let i=0;i<n;i++){const s=L[i%L.length];if(s==='.'||s==='-')continue;const m=/^([A-G][b#]?-?\d)([!']?)$/.exec(s);if(!m)throw Error('riff? '+s);let h=1;while(i%L.length+h<L.length&&L[i%L.length+h]==='-')h++;
  const v=(G[0]+(G[1]-G[0])*i/n)*({'!':1.28,"'":.62}[m[2]]||1);for(const[inst,oc=0,k=1,op={}]of list(insts)){const sus=I[inst][6]==='sus';p.note(inst,p.at(bar)+i*st-(sus?.015:0),h*st*(o.len??(sus?.96:.85)),NOTE(m[1])+12*oc,v*k,{...(sus?{atk:Math.min(.07,h*st*.3),rel:.25}:{}),...o.note,...op})}}return p};
exports.blk=(p,bar,str,insts,g,note={})=>{const L=str.trim().split(/\s+/).filter(s=>s!=='|').map(s=>{const[a,d]=s.split(':');return[a==='-'?[]:a.split('+').map(NOTE),+d]});const tot=L.reduce((a,x)=>a+x[1],0),G=Array.isArray(g)?g:[g,g];let x=0;
 for(const[ns,d]of L){const a=G[0]+(G[1]-G[0])*x/tot,b=G[0]+(G[1]-G[0])*(x+d)/tot;for(const m of ns)for(const[inst,oc=0,k=1,op={}]of list(insts))p.note(inst,p.at(bar,x)-(I[inst][6]==='sus'?.03:0),d*p.q-.04,m+12*oc,[a*k,b*k],{atk:.3,rel:.7,...note,...op});x+=d}return p};
