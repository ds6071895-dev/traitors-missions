// The room breathes in, and out, and in. In the silences a music box starts the Traitors' tune and a cello starts the castle's, and neither dares to finish.
const {riff,blk}=require('./_kit');
module.exports={id:'verdictwait-2',kind:'bed',key:'Gm',bpm:63,meter:3,bars:24,loop:[0,24],title:'Say It',scene:'verdict',write(p){
 p.harmony(0,[['Gm',2],['Eb/G',2],['Cm/G',2],['Gm',2],['Abmaj7',2],['Eb',2],['Cm',2],['D7sus4',2],['Gm/D',2],['Eb',2],['Am7b5',2],['D',2]]);
 // breathing: five beats swelling, one of nothing
 const V=['Bb3+D4','Bb3+Eb4','C4+Eb4','Bb3+D4+A4','C4+Eb4+G4','Bb3+Eb4+G4','C4+Eb4+G4','C4+D4+G4','Bb3+D4+G4','Bb3+Eb4+G4','C4+Eb4+A4','C4+D4+F#4'];
 const N=require('../../orch').NOTE;V.forEach((v,i)=>v.split('+').forEach(n=>{const t=p.at(i*2),g=[.48,.5,.52,.55,.6,.62,.66,.72,.58,.66,.74,.8][i];p.note('ooh',t,2.4*p.q,N(n),[.05,g],{atk:1.4,rel:.6});p.note('ooh',t+2.4*p.q,2*p.q,N(n),[g,.04],{atk:.05,rel:.9});p.note('vla',t+.2,2.3*p.q,N(n),[.03,g*.55],{atk:1.4,rel:.5,lp:1500});p.note('vla',t+2.5*p.q,1.8*p.q,N(n),[g*.55,.03],{atk:.05,rel:.9,lp:1500})}));
 p.tune(0,'G1:24 Ab1:6 Eb2:6 C2:6 D2:6 D2:6 Eb2:6 A1:6 D2:6',[['subs',0,.6],['cb',0,.55]],[.4,.52],{});
 // the music box: the first few notes, no more; each time one note further
 const M=[['1',1,'G5 D5'],['3',1,'G5 D5 Eb5'],['7',.5,'G5 D5 Eb5 D5'],['13',.5,'G5 D5 Eb5 D5 Bb4'],['17',.5,'G5 D5 Eb5 D5 Bb4 C5'],['23',.5,'A5 F#5']],R=[0,1,1.5,2,3,4];
 M.forEach(([b,x,s])=>s.split(' ').forEach((n,i)=>{p.note('mbox',p.at(+b,x+R[i]),0,N(n)+12,.7-.05*i);p.note('_glock',p.at(+b,x+R[i]),0,N(n)+12,.2)}));
 // the cello: three notes of the great tune
 [[5,'G3:1.5 A3:.5 Bb3:1'],[9,'G3:1.5 Ab3:.5 C4:1'],[11,'G3:1.5 A3:.5 Bb3:1'],[15,'A3:1.5 C4:.5 D4:1'],[19,'Bb3:1.5 C4:.5 Eb4:1'],[21,'A3:1.5 C4:.5 Eb4:1']].forEach(([b,s])=>p.tune(b,s,[['vc',0,.95,{lp:2200,rel:1.4,atk:.25}],['solovln',1,.75,{rel:1.6,atk:.4}]],[.7,.9]));
 // a pulse one can hardly swear to
 for(let b=0;b<24;b++){p.note('_bd',p.at(b),0,52,b<12?.2:.2+.012*(b-12));if(b>=16)p.note('_bd',p.at(b,1.5),0,56,.14);if(b%2===0)p.note('cbpz',p.at(b),0,p.bassNote(p.chordAt(b).c,31),.6)}
 blk(p,12,'G6:6 G6:6 G6:6 G6:6 A6:6 F#6:6',[['vlntr',0,.3]],[.25,.9],{atk:2,rel:1.6});
 p.note('_bow',p.at(4),0,60,.45);p.note('_bow',p.at(10),0,60,.5);p.note('_bow',p.at(18),0,60,.5);p.note('_gong',p.at(8),0,55,.22);p.swell(p.at(24)-.04,.1,'L');
}};
