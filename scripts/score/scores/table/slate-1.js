// The staircase that never arrives. Every eight bars the whole piece moves up a minor third while a lower copy fades in and the top copy fades out:
// four floors later it is where it began, and still climbing. Chalk clicks; one hard knock for each slate.
const {riff,blk}=require('./_kit');const {tr}=require('../../orch');
module.exports={id:'slate-1',kind:'bed',key:'Am',bpm:112,bars:32,loop:[0,32],title:'Chalk',scene:'slate',write(p){
 [['Am','F','D7/F#','G7'],['Cm','Ab','F7/A','Bb7'],['Ebm','B','Ab7/C','C#7'],['F#m','D','B7/D#','E7']].forEach((g,i)=>p.harmony(i*8,g.map(c=>[c,2])));
 const T='-:1 E4:2 F4:1 | E4:3 C4:1 | -:1 F4:2 G4:1 | A4:3 F4:1 | -:1 A4:2 B4:1 | C5:3 A4:1 | B4:2 D5:2 | F5:3 D5:1';
 for(let k=0;k<4;k++){const b=k*8,up=k/4,dn=1-k/4,s=3*k;
  // three copies, an octave apart: the low one arriving, the middle one always there, the high one leaving
  if(k)p.ost('vcsp',b,8,'0121 0121 0121 0123',[.42*up,.8*up],{div:4,lo:45+s});
  p.ost('vlasp',b,8,'0121 0121 0121 0123',[.36,.72],{div:4,lo:57+s});
  p.ost('vlnsp',b,8,'0121 0121 0121 0123',[.34*dn,.66*dn],{div:4,lo:69+s});
  p.tune(b,tr(T,s-12),[['vla',0,.62*up+.001],['hn',0,[.2,.45,.45,.2][k],{lp:1700}]],[.55,1]);
  p.tune(b,tr(T,s),[['vln',0,.6*up+.001],['cl',0,.36],['vla',0,.62*dn]].slice(0,k<3?3:2),[.55,1]);
  if(k<3)p.tune(b,tr(T,s+12),[['vln',0,.6*dn]],[.5,1]);
  const B=[33,33,29,29,30,30,31,31];B.forEach((m,i)=>{const g=.42+.05*i;[[m+s,1-.6*up],[m+s-12,up*1.3]].forEach(([n,a])=>{if(n<26||a<.05)return;p.note('cb',p.at(b+i)-.03,p.barLen-.05,n,g*a,{atk:.1});p.note('subs',p.at(b+i),p.barLen-.05,n>41?n-12:n,g*a*.75,{atk:.1,rel:.2});
    p.note('cbsp',p.at(b+i,2.5),.2,n,g*a);p.note('cbsp',p.at(b+i,3.5),.2,n,g*a)})});
  // chalk, clock, and the knock
  for(let i=0;i<8;i++){for(let q=0;q<8;q++)p.note(q%2?'_logH':'_claves',p.at(b+i,q/2),0,60,(q%2?.42:.34)*(.7+.05*i)*(q%4?.75:1));
   if(i%2===0){p.note('_bd',p.at(b+i),0,55,.36+.03*i);p.note('_snare',p.at(b+i),0,60,.8+.06*i,{lp:3000});p.note('vcpz',p.at(b+i),0,B[i]+s+12>70?B[i]+s:B[i]+s+12,.9);p.note('taiko',p.at(b+i),0,40,.4+.04*i)}
   if(i>=4)p.drum('_bd',b+i,1,i===7?'x.x. x.xx x.xx xxxx':'..x. ..x. ..x. x.x.',.18+.035*(i-4),{m:64,spread:.6})}
  p.roll(p.at(b+7),p.at(b+8)-.06,43+((s+0)%12>7?s-12+3:s),[.05,.42]);p.swell(p.at(b+8)-.03,.17,'M')}
}};
