// The solo violin's samples from G5 up are about 8 dB softer than the ones below. This evens out a solo line. Set LIFT to 1 if the shared samples are ever levelled.
const LIFT=2.3;
module.exports=(p,bar,str,g,sw,opts={},beat=0)=>{const on=p.note;p.note=(i,t,d,m,x,o)=>{const k=m>=79?LIFT*(1-.035*Math.min(12,m-79)):m>=58&&m<=63?1.15:1;return on.call(p,i,t,d,m,Array.isArray(x)?x.map(v=>v*k):x*k,o)};try{p.tune(bar,str,[['solovln',0,g,{atk:.14,rel:.5,...opts}]],sw,{beat})}finally{p.note=on}};
