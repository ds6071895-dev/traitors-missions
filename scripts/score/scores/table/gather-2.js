// A court dance for people who no longer trust each other: a cold sarabande, harpsichord, flute, and the weight always on the second beat.
const {riff,blk}=require('./_kit');
module.exports={id:'gather-2',kind:'bed',key:'Em',bpm:80,meter:3,bars:36,loop:[4,36],title:'The Empty Chair',scene:'table',write(p){
 p.harmony(0,[['Em',1],['Am/E',1],['D#dim7/E',1],['Em',1],
  ['Em',1],['Em/D',1],['C',1],['Am',1],['F#m7b5',1],['B7',1],['Em/G',1],['B',1],
  ['Em',1],['G/D',1],['C',1],['G/B',1],['Am',1],['Em/G',1],['F',1],['B7',1],
  ['G',1],['D/F#',1],['Em',1],['Bm',1],['C',1],['G/B',1],['Am6',1],['B',1],
  ['Em',1],['Em/D',1],['C#m7b5',1],['C',1],['Am/C',1],['F/A',1],['B7sus4',1],['B7',1]]);
 // harpsichord: the chord spread on one, struck again on two, a small turn at the end
 const H=['E3 B3 E4 G4','E3 A3 C4 E4','E3 A3 C4 D#4','E3 G3 B3 E4','E3 B3 E4 G4','D3 G3 B3 E4','C3 G3 C4 E4','A3 C4 E4','F#3 A3 C4 E4','B2 F#3 A3 D#4','G3 B3 E4','B2 F#3 B3 D#4',
  'E3 G3 B3 E4','D3 G3 B3 D4','C3 G3 C4 E4','B2 G3 B3 D4','A2 E3 A3 C4','G3 B3 E4','F3 A3 C4','B2 F#3 A3 D#4',
  'G3 B3 D4','F#3 A3 D4','E3 G3 B3 E4','B2 F#3 B3 D4','C3 G3 C4 E4','B2 G3 B3 D4','A2 E3 F#3 C4','B2 F#3 B3 D#4',
  'E3 G3 B3 E4','D3 G3 B3 E4','C#3 G3 B3 E4','C3 G3 C4 E4','C3 E3 A3 C4','A2 F3 A3 C4','B2 E3 A3 B3','B2 F#3 A3 D#4'].map(s=>s.replace('A2 ',''));
 H.forEach((s,b)=>{const n=s.split(' '),g=b<4?.55:b<20?.46:b<28?.5:.48-.012*(b-28);n.forEach((x,i)=>p.note('hpsi',p.at(b)+i*.045,0,x,g*(i?.8:1)));
  n.slice(1).forEach((x,i)=>p.note('hpsi',p.at(b,1)+i*.028,0,x,g*.95));if(b%2)p.note('hpsi',p.at(b,2.5),0,n[n.length-1],g*.5)});
 // bass, and the second-beat weight in the low pizzicato
 p.tune(0,'E2:12 | E2:3 D2:3 C2:3 A1:3 F#1:3 B1:3 G1:3 B1:3 | E2:3 D2:3 C2:3 B1:3 A1:3 G1:3 F1:3 B1:3 | G1:3 F#1:3 E1:3 B1:3 C2:3 B1:3 A1:3 B1:3 | E2:3 D2:3 C#2:3 C2:3 C2:3 A1:3 B1:3 B1:3',[['cb',0,.72],['subs',0,.42]],[.45,.56]);
 for(let b=4;b<36;b++){const c=p.chordAt(b).c,m=p.bassNote(c,40),f=b>=20&&b<28;p.note('cbpz',p.at(b),0,m-(m>50?12:0),.3);p.note('vcpz',p.at(b,1),0,m,f?.62:.55);if(b>=12&&!(b>=30&&b<34))p.note('_timp',p.at(b,1),0,c.pcs.includes(11)?47:c.pcs.includes(4)?40:45,f?.42:.24)}
 p.tune(4,'E4:1 G4:1.5 F#4:.5 | B4:2 A4:1 | G4:1 C5:1.5 B4:.5 | A4:2 E4:1 | F#4:1 A4:1.5 G4:.5 | F#4:1 D#4:2 | E4:1 B4:1.5 A4:.5 | F#4:2 B4:1',[['solovln',0,1.25]],[.8,1]);
 p.tune(12,'E5:1 G5:1.5 F#5:.5 | D5:2 B4:1 | E5:1 C5:1.5 D5:.5 | B4:2 D5:1 | C5:1 E5:1.5 D5:.5 | B4:2 G4:1 | A4:1 F4:1.5 C5:.5 | B4:2 D#5:1',[['fl',0,.6],['ehorn',-1,.4]],[.8,.95]);
 p.tune(12,'B3:3 | B3:2 G3:1 | G3:3 | G3:2 B3:1 | A3:3 | G3:2 E3:1 | F3:1 A3:2 | F#3:3',[['bn',0,.44],['vla',0,.3]],[.6,.85]);
 p.tune(20,'B4:1 D5:1.5 C5:.5 | A4:2 D5:1 | G5:1 E5:1.5 F#5:.5 | F#5:2 D5:1 | E5:1 G5:1.5 F#5:.5 | D5:2 B4:1 | C5:1 E5:1.5 C5:.5 | D#5:2 F#5:1',[['vln',0,.62],['vln',1,.34],['hn',-1,.5]],[.9,1.08]);
 p.tune(20,'G3:2 B3:1 | A3:2 F#3:1 | B3:2 G3:1 | B3:1 D4:2 | C4:2 E4:1 | G3:2 D4:1 | C4:2 A3:1 | B3:3',[['vc',0,.6],['vla',0,.4]],[.85,1]);
 p.tune(28,'G5:1 B5:1.5 A5:.5 | G5:2 E5:1 | E5:1 G5:1.5 F#5:.5 | E5:2 C5:1 | C5:1 E5:1.5 C5:.5 | A4:1 C5:2 | E5:1 B4:2 | A4:1 F#4:1 D#4:1',[['solovln',0,1.15]],[.95,.7]);
 blk(p,4,'G3+E4:3 G3+E4:3 G3+E4:3 A3+E4:3 A3+E4:3 A3+D#4:3 G3+E4:3 F#3+D#4:3',[['vla',0,.55],['vc',0,.3]],[.45,.7]);
 blk(p,20,'G3+B3+D4:3 A3+D4+F#4:3 G3+B3+E4:3 F#3+B3+D4:3 G3+C4+E4:3 G3+B3+D4:3 A3+C4+F#4:3 F#3+B3+D#4:3',[['choir',0,.5],['tbn',0,.24,{lp:1400}]],[.7,.95],{atk:.2});
 blk(p,28,'G3+B3+E4:3 G3+B3+E4:3 G3+B3+E4:3 G3+C4+E4:3 A3+C4+E4:3 A3+C4+F4:3 A3+B3+E4:3 F#3+A3+D#4:3',[['ooh',0,.55],['vla',0,.42]],[.7,.45]);
 p.swell(p.at(20),.26,'M');p.boom(p.at(20),.6,{m:43});p.crash(p.at(20),.16);p.boom(p.at(28),.42,{m:40});p.roll(p.at(19),p.at(20)-.05,47,[.06,.42]);
 [0,4,12,28].forEach(b=>p.note('_bd',p.at(b),0,54,.4));p.note('_bow',p.at(0),0,60,.25);
}};
