// "The Turret": the piece the user approved, note for note (see ../../turret.js)
const {I}=require('../../orch');
module.exports={id:'night-1',kind:'bed',key:'Gm',bpm:140,bars:48,loop:[0,48],title:'The Turret',tail:4,write(p){
 p.harmony(0,[['Gm',2],['Gm/F#',2],['Gm/F',2],['Gm/E',2],['Eb',2],['Cm',2],['D7sus4',2],['D',2],['Gm',2],['Eb',2],['Cm',2],['D',2],['Gm',2],['Eb',2],['Bb',2],['F',2],['Cm',2],['Gm',2],['Am7b5',2],['D',2],['Gm',2],['Eb',2],['Cm',2],['D',2]]);
 const T1=p.at(0),PK=p.pk;
 const N=(t,d,set,m,g0,g1=g0,o={},_k=(t>T1+24*240/140-.2&&t<T1+40*240/140-.2)?.74:1)=>{const X=I[set];p.note(set,t,set[0]==='_'?0:d,m,[g0*_k,g1*_k],{atk:.12,rel:.5,...o,dur:1})};
 const q=60/140,bar=4*q,B=n=>T1+n*bar;const hit=(t,g=1)=>{N(t,0,'_bd',52,.95*g,0,{tight:1});N(t,0,'_timp',43,.75*g,0,{tight:1});N(t,0,'_gong',55,.32*g,0,{tight:1});N(t,0,'_sub',31,1.5*g,0,{tight:1})};
const boxA=[[0,79],[1,74],[1.5,75],[2,74],[3,70],[4,72],[5,69],[6,70],[7,67]];
const box=(b,g,tr=0,only=9)=>boxA.slice(0,only).forEach(([x,m])=>{N(B(b)+x*q,0,'_glock',m+12+tr,g*(x%4?.8:1),0,{tight:1});N(B(b)+x*q,0,'_harp',m+tr,g*.75,0,{tight:1})});
// chords: root bass, spic pattern tones, pad
const C={Gm:[31,[55,62,67,70]],Gmf:[30,[55,62,66,70]],GmF:[29,[55,60,65,70]],GmE:[28,[55,61,64,70]],Eb:[27,[55,58,63,67]],Cm:[36,[55,60,63,67]],D:[26,[54,57,62,66]],Dsus:[26,[55,57,62,67]],Bb:[34,[53,58,62,65]],F:[29,[53,57,60,65]],Am:[33,[55,60,63,69]]};
const up=(r)=>{while(r<31)r+=12;return r};
function celliPulse(b,bars,c,g0,g1=g0){const r=up(C[c][0])+(up(C[c][0])<36?12:0);const V=c==='Am'?6:7,p=[0,0,V,0,12,0,V,0];for(let i=0;i<bars*8;i++){const g=g0+(g1-g0)*i/(bars*8);const acc=i%8===0?1.25:i%4===0?1.05:i%2?.72:.88;N(B(b)+i*q/2,.2,'vcsp',r+p[i%8],g*acc,g*acc,{atk:.002,rel:.35,tight:1});if(i%4===0||(i%8===3))N(B(b)+i*q/2,.25,'cbsp',r-(r>=43?12:0)<31?r:r-12*(r>=43),g*.95*acc,g*.95*acc,{atk:.002,rel:.4,tight:1})}}
function vlaOst(b,bars,c,g0,g1=g0){const n=C[c][1],p=[0,1,2,1,3,1,2,1];for(let i=0;i<bars*8;i++){const g=(g0+(g1-g0)*i/(bars*8))*(i%4===0?1.15:i%2?.75:.9);N(B(b)+i*q/2,.2,'vlasp',n[p[i%8]],g,g,{atk:.002,rel:.3,tight:1})}}
function vln16(b,bars,c,g0,g1=g0){const n=C[c][1].map(x=>x+12),p=[3,2,3,1,3,2,1,2,3,2,3,1,2,1,2,3];for(let i=0;i<bars*16;i++){const g=(g0+(g1-g0)*i/(bars*16))*(i%8===0?1.2:i%4===0?1:i%2?.62:.8);N(B(b)+i*q/4,.12,'vlnsp',n[p[i%16]],g,g,{atk:.002,rel:.22,tight:1})}}
const pad=(b,bars,c,g0,g1,sets,o={})=>{for(const[set,ix,oct]of sets)N(B(b)-.04,bars*bar-.05,set,C[c][1][ix]+oct,g0,g1,{atk:o.atk??.5,rel:o.rel??.8,lp:o.lp??0})};
const low=(b,bars,c,g0,g1=g0,o={})=>{const r=up(C[c][0]);N(B(b)-.03,bars*bar-.06,'cb',r,g0,g1,{atk:o.atk??.35,rel:.7});N(B(b),bars*bar-.1,'subs',r,g0*.95,g1*.95,{atk:.25,rel:.4})};
const mel=(b,notes,parts,g0,g1=g0)=>{let x=0;const tot=notes.reduce((a,n)=>a+n[1],0);for(const[m,d]of notes){if(m){const g=g0+(g1-g0)*x/tot;for(const[set,oc,k,o={}]of parts)N(B(b)+x*q-.03,d*q-.02,set,m+oc,g*k*.9,g*k,{atk:o.atk??.09,rel:.4,lp:o.lp??0,...o})}x+=d}};
// A (0-7): night falls. the music box over a pulse that has not made up its mind
hit(B(0),.8);
box(0,.42);box(2,.40);box(4,.42);box(6,.44,0,5);
['Gm','Gmf','GmF','GmE'].forEach((c,i)=>{low(i*2,2,c,.30,.36);celliPulse(i*2,2,c,.16+.05*i,.21+.05*i);pad(i*2,2,c,.10,.2,[['vlntr',3,12],['vla',1,0]],{atk:1.1})});
N(B(4),0,'_bd',52,.35);N(B(6),0,'_bd',52,.42);
// B (8-15): the plotters. celli carry the tune, choir breathes
N(B(8)-.02-PK.Median,0,'_swellM',60,.18,0,{tight:1});hit(B(8),.6);
['Eb','Cm','Dsus','D'].forEach((c,i)=>{low(8+i*2,2,c,.38,.42);celliPulse(8+i*2,2,c,.36,.40);vlaOst(8+i*2,2,c,.16+.05*i,.22+.05*i);pad(8+i*2,2,c,.12,.26,[['choir',1,0],['choir',2,0],['choir',3,0]],{atk:.9,rel:1})});
mel(8,[[67,3],[69,1],[70,4],[72,3],[70,1],[67,4],[69,3],[70,1],[69,2],[67,2],[66,5],[62,3]],[['vc',-12,.62],['vla',0,.34],['hn',-12,.26,{lp:1500}]],.75,.95);
[10,12,14].forEach(b=>N(B(b),0,'_timp',43,.4));[13.5,14.5,15,15.5,15.75].forEach((b,i)=>N(B(b),0,'_bd',58,.3+.07*i));
// C (16-23): it climbs
['Gm','Eb','Cm','D'].forEach((c,i)=>{const b=16+i*2,k=i/4;low(b,2,c,.46,.52);celliPulse(b,2,c,.46+.12*k,.5+.14*k);vlaOst(b,2,c,.36+.12*k,.4+.15*k);vln16(b,2,c,.13+.24*k,.18+.3*k);
 pad(b,2,c,.16+.16*k,.24+.24*k,[['choir',0,0],['choir',1,0],['choir',3,0]],{atk:.6});pad(b,2,c,.10+.2*k,.2+.36*k,[['hn',0,0],['hn',1,0],['hn',2,0]],{atk:.5,lp:1500+1500*i});
 for(let j=0;j<4;j++){const hits=j%2?[0,1.5,3,3.5]:[0,1.5,2.5];if(j<2)hits.forEach((x,y)=>{N(B(b+j)+x*q,0,'_bd',x?62:55,(.34+.34*k)*(x?.75:1),0,{tight:1});if(x%2===0||x===3)N(B(b+j)+x*q,0,'_timp',c==='D'?38+12:43,.26+.28*k,0,{tight:1})})}});
mel(16,[[74,3],[72,1],[70,4],[70,3],[72,1],[75,4],[75,3],[74,1],[72,4],[74,6]],[['vln',0,.42],['vln',-12+12,.2],['vla',-12,.36]],.6,1);
N(B(22),1.8*bar,'_roll',50,.06,.62,{atk:.3,rel:.12});N(B(24)-.42-PK.Long,0,'_swellL',60,.42,0,{tight:1});
for(let i=0;i<7;i++)N(B(23)+i*q/2,0,'_bd',60+i*.6,.34+.07*i,0,{tight:1});
// D (24-39): the whole castle. a breath, then everybody
hit(B(24),1.15);N(B(24),0,'_crash',60,.5,0,{tight:1});
const prog=['Gm','Eb','Bb','F','Cm','Gm','Am','D'];
prog.forEach((c,i)=>{const b=24+i*2,k=i/8;low(b,2,c,.6,.6,{atk:.05});celliPulse(b,2,c,.62);vlaOst(b,2,c,.5);vln16(b,2,c,.36,.40+.05*k);
 const r=up(C[c][0]);N(B(b)-.02,2*bar-.1,'tuba',r,.42,.42,{atk:.05});N(B(b)-.02,2*bar-.1,'tbn',r+12,.40,.44,{atk:.04});N(B(b)-.02,2*bar-.1,'tbn',r+19>52?C[c][1][0]:r+19,.32,.38,{atk:.04});
 pad(b,2,c,.38,.46,[['choir',0,0],['choir',1,0],['choir',2,12],['choir',3,0]],{atk:.12,rel:.7});
 for(let j=0;j<2;j++){[[0,1],[.75,.5],[1.5,.75],[2,.8],[2.75,.5],[3,.7],...(j?[[3.25,.6],[3.5,.75],[3.75,.85]]:[[3.5,.6]])].forEach(([x,g])=>{N(B(b+j)+x*q,0,'_bd',x===0?53:64+(x*4%3),.62*g,0,{tight:1,pan:x===0?0:(x*4%2?.35:-.3)});if(g>.7)N(B(b+j)+x*q,0,'_timp',c==='D'||c==='Am'?50:43,.5*g,0,{tight:1})})}
 if(i&&i%4===0){N(B(b),0,'_crash',60,.36,0,{tight:1});hit(B(b),.8);N(B(b)-.05-PK.Median,0,'_swellM',60,.3,0,{tight:1})}});
const theme=[[67,3],[69,1],[70,2],[69,1],[67,1],[70,3],[72,1],[70,2],[67,2],[74,3],[72,1],[70,2],[74,2],[72,3],[70,1],[69,4],[75,3],[74,1],[72,2],[75,2],[74,3],[72,1],[70,4],[72,2],[70,2],[69,2],[75,2],[74,5],[72,1],[69,1],[66,1]];
mel(24,theme,[['hn',-12,.62],['hn',0,.42],['tbn',-12,.30],['vln',12,.44],['vln',0,.34],['vla',0,.34]],.86,1.05);
// E (40-47): it lets everybody go: no cut, the drums walk away, the box is still turning
hit(B(40),1.1);N(B(40),0,'_crash',60,.32,0,{tight:1});
['Gm','Eb','Cm','D'].forEach((c,i)=>{const b=40+i*2,k=1-i/4;low(b,2,c,.46*k+.08,.40*k+.08);celliPulse(b,2,c,.42*k,.42*k-.09);pad(b,2,c,.34*k,.24*k,[['vla',1,0],['vla',2,0],['choir',1,0],['choir',3,0]],{atk:.8,rel:1.2});});
[41,42,44].forEach((b,i)=>N(B(b),0,'_timp',43,.36-.09*i));box(42,.32);box(44,.34);box(46,.30,0,5);
for(const[s,m]of[['cb',31],['vc',43],['vc',50],['vla',58],['choir',62],['choir',55]])N(B(48)-.03,3.2,s,m,.34,.03,{atk:.3,rel:2.2});
hit(B(48),.45);N(B(48)+q*2,0,'_glock',91,.3);N(B(49),0,'_glock',86,.22);N(B(49)+q*3,0,'_glock',79,.2);
}};
