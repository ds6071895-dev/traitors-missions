// Claudia on the drive while a pipe band practises behind the stables: side drums, a stride, a grin. (talk)
const K=require('../fire/_kit');
module.exports={id:'vista-tasks-4',kind:'vista',to:'tasks',key:'Gm',bpm:104,bars:9,title:'Behind the Stables',write(p){K.mix(p,{_bd:.55,_snare:3,pipes:1.6,hn:1.15,cbpz:.95,ehorn:1.2,_harp:.7});
 p.harmony(0,[['Gm',1],['F/G',1],['Gm',1],['C/G',1],['Eb',1],['F',1],['Gm',1],['Dm/F',.5],['F',.5],['G5',1]]);
 p.tune(0,'G2:1 D3:1 G2:1 Bb2:1 | G2:1 C3:1 F2:1 A2:1 | G2:1 D3:1 G2:1 D2:1 | G2:1 C3:1 E3:1 D3:1 | Eb3:1 Bb2:1 G2:1 Bb2:1 | F2:1 A2:1 C3:1 F3:1 | G3:1 F3:1 D3:1 Bb2:1 | F2:1 A2:1 F2:1 F#2:1 | G2:4',[['cbpz',0,.66],['vcpz',0,.46]],[.9,1]);p.bass(0,9,[.2,.4],{lo:29});
 p.drum('_snare',0,8,'x..xx.xxx..xx.x. x.xxx.xxx.xxxxxx',[.05,.12],{spread:.2,note:{send:.9}});p.drum('_bd',0,8,'x.......o.......',[.3,.46],{m:54});
 const reel='D5:1 G5:.75 F5:.25 D5:1 C5:.5 D5:.5 | F5:1 C5:.75 D5:.25 C5:1 A4:1 | D5:1 G5:.75 A5:.25 Bb5:1 A5:.5 G5:.5 | G5:1 E5:.75 D5:.25 C5:2';p.note('pipes',p.at(0),7.8*p.barLen,'G3',.12,{lp:1500,send:1.2});p.tune(0,reel,[['pipes',0,.3,{lp:2600,send:1.3,rel:.1}]],[.8,1]);
 p.tune(4,'Bb4:1.5 A4:.5 G4:2 | A4:1.5 Bb4:.5 C5:1 F4:1 | G4:1.5 A4:.5 Bb4:1 D5:1 | D5:1 A4:1 C5:2 | D5:4',[['hn',0,.66],['vla',0,.36],['pipes',0,.26,{lp:3600}]],[.75,1.1]);p.pad('vln',4,5,[.14,.42],{lo:'G5',hi:'D6',n:2});p.ost('vlasp',4,4,'0.12 0.12 0.12 3.2.',[.3,.46],{div:4,lo:'Bb3'});p.pad('choir',6,3,[.1,.36],{lo:'G3',hi:'D5',n:3});p.roll(p.at(7),p.at(8)-.05,41,[.05,.36]);p.boom(p.at(8),.75,{m:43,sub:31});p.crash(p.at(8),.2);
}};
