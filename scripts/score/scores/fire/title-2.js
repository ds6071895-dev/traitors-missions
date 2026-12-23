// Main titles, vast and slow: a piper on the far hill, then the whole valley answers. 3/4.
const K=require('./_kit');
module.exports={id:'title-2',kind:'bed',key:'Em',bpm:72,meter:3,bars:36,loop:[8,36],title:'Stone and Sky',scene:'title',tail:5,write(p){K.mix(p,{_bd:.6,pipes:1.8,hn:1.25,_harp:.7,shaku:1.9,_bow:1.8,bells:1.4,tbn:.8,tuba:.8,vc:1.2,taiko:.85});
 p.harmony(0,[['Em',4],['Cmaj7/E',2],['Am/E',1],['B/E',1]]);
 p.harmony(8,[['Em',2],['C',2],['G',2],['D/F#',2],['Am',2],['Em/G',2],['F#m7b5',2],['B7',1],['B',1]]);
 p.harmony(24,[['Em',1],['Em/D',1],['C',1],['Cmaj7',1],['G/B',1],['G',1],['Dsus4',1],['D',1],['Am7',1],['F',1],['B7sus4',1],['B',1]]);
 // 0-7: mist. fifths, wind, a bell a long way down
 K.drone(p,'cb',0,8,'E2',[.2,.36]);K.drone(p,'subs',0,8,'E1',[.25,.4]);K.drone(p,'organ',0,7,'E3 B3',[.03,.16],{lp:900});K.drone(p,'ooh',1,5,'B4',[.02,.26],{atk:3});
 p.note('_bow',p.at(0),0,60,.12);p.note('bells',p.at(0),0,'E3',.22);p.note('bells',p.at(4),0,'E3',.26);p.boom(p.at(0),.45,{m:40,sub:28});
 p.tune(2,'B4:2 D5:1 | E5:3 | -:3 | -:1 B4:1 D5:1 | C5:2 B4:1 | F#4:3',[['shaku',0,.36]],1);
 p.pad('vlntr',4,4,[.02,.22],{lo:'E5',hi:'G6',n:2});p.roll(p.at(6),p.at(8),40,[.02,.22]);p.swell(p.at(8),.2,'L');
 // 8-15: the piper
 const t1='E4:2 F#4:1 | G4:1.5 F#4:.5 E4:1 | G4:2 A4:1 | G4:1.5 E4:1.5 | B4:2 A4:1 | G4:1.5 B4:1.5 | A4:2 G4:1 | F#4:3';
 const t2='C5:2 B4:1 | A4:1.5 C5:1.5 | B4:2 A4:1 | G4:3 | A4:1.5 G4:1.5 | F#4:1.5 C5:1.5 | B4:2 A4:1 | F#4:2 D#4:1';
 p.boom(p.at(8),.5,{m:40,sub:28});p.bass(8,8,[.34,.42],{lo:28});
 p.tune(8,t1,[['pipes',1,.62,{send:1}]],[.85,1]);p.note('pipes',p.at(8),5.9*p.barLen,'E3',[.2,.24],{atk:1});
 K.vox(p,8,'E3,B3,G4:6 E3,C4,G4:6 D3,B3,G4:6 F#3,A3,D4:6',[['vla',0,.32,{},[1,2]],['vc',0,.34,{},[0]]],[.7,.95]);
 p.ost('_harp',8,16,'012345',[.2,.34],{div:2,lo:'E3'});
 // 16-23: choir and horns come up over the ridge
 p.boom(p.at(16),.7,{m:45,sub:33});p.bass(16,8,[.42,.56],{lo:28,inst:['cb','tuba']});
 p.tune(16,t2,[['hn',0,.66],['vc',0,.4],['pipes',1,.42]],[.85,1.05]);
 K.vox(p,16,'A3,E4,A4,C5:6 B3,E4,G4,B4:6 A3,E4,F#4,C5:6 B3,D#4,F#4,A4:3 B3,D#4,F#4,B4:3',[['choir',0,.44],['vla',0,.3,{},[0,1]]],[.75,1.1]);
 p.drum('taiko',16,8,'X..... X...xx',[.3,.55],{div:2,m:38});p.pad('vlntr',20,4,[.1,.4],{lo:'B4',hi:'C6',n:2});
 p.roll(p.at(22),p.at(24)-.08,47,[.05,.6]);p.swell(p.at(24)-.05,.42,'L');K.run(p,'_harp',p.at(24),'B2','B5','B C# D# E F# G A',1.3,[.2,.5]);
 // 24-31: the valley opens
 p.boom(p.at(24),1.1,{m:40,sub:28});p.crash(p.at(24),.42);p.crash(p.at(28),.28);
 p.bass(24,8,[.6,.5],{lo:28,inst:['cb','tuba'],note:{atk:.08}});
 const t3='E5:2 F#5:1 | G5:1.5 F#5:.5 E5:1 | G5:2 A5:1 | G5:1.5 E5:1.5 | B5:2 A5:1 | G5:1.5 B5:1.5 | A5:2 G5:1 | F#5:3';
 p.tune(24,t3,[['vln',0,.6],['vln',-1,.36],['hn',-1,.72],['pipes',0,.4],['tpt',-1,.24]],[1.05,.95]);
 // a second voice walks against it
 p.tune(24,'B3:3 | B3:2 D4:1 | E4:3 | E4:2 C4:1 | D4:2 E4:1 | D4:3 | G4:1.5 E4:1.5 | F#4:2 D4:1',[['tbn',0,.42],['vc',0,.44]],[1,.9]);
 K.vox(p,24,'E4,G4,B4,E5:3 D4,G4,B4,E5:3 E4,G4,C5,E5:3 E4,G4,B4,E5:3 D4,G4,B4,D5:3 D4,G4,B4,G5:3 D4,G4,A4,D5:3 D4,F#4,A4,D5:3',[['choir',0,.5,{atk:.15}],['vla',0,.3,{},[0,1]]],[1.05,.85]);
 p.ost('vlasp',24,8,'012321',[.34,.24],{div:4,lo:'E4'});p.drum('taiko',24,8,'X..xx. X.xxxx',[.6,.42],{div:2,m:38,spread:.4});p.drum('_bd',24,8,'X..... X.....',[.6,.4],{div:2,m:52});
 // 32-35: and closes again
 p.bass(32,4,[.44,.28],{lo:28});p.tune(32,'A4:2 C5:1 | A4:3 | E4:2 F#4:1 | D#4:3',[['ooh',0,.5],['ehorn',0,.34]],[.95,.7]);
 K.vox(p,32,'A3,C4,G4:3 A3,C4,F4:3 A3,B3,F#4:3 B3,D#4,F#4:3',[['vla',0,.38],['choir',0,.24]],[.9,.55]);p.ost('_harp',32,4,'012345',[.34,.2],{div:2,lo:'E3'});
 p.note('taiko',p.at(32),0,38,.4);p.note('taiko',p.at(34),0,38,.26);p.note('bells',p.at(35),0,'B3',.16);
}};
