// The Clock Is Wrong: a minuet for escapement. It ticks, it charms, a tooth breaks (a tick in seven, a chord that slips
// by one note), it runs away with itself, and somebody winds it up again before anyone asks.
const{THEMES}=require('../../orch');
module.exports={id:'work-3',kind:'bed',key:'Gm',bpm:104,bars:40,loop:[0,40],title:'The Clock Is Wrong',write(p){
 const A=[['Gm',1],['D/F#',1],['Gm/F',1],['Cm/Eb',1],['Gm/D',1],['Am7b5',1],['D7',1],['Gm',1]];
 p.harmony(0,A);p.harmony(8,A);p.harmony(16,[['Gm',1],['Ebm/Gb',1],['Gm',1],['Bm/F#',1],['Cm',1],['Abm/Eb',1],['D7b9',2]]);
 p.harmony(24,[['Gm',1],['D/F#',1],['Gm/F',1],['Em7b5',1],['Eb',1],['Cm',1],['A7/C#',1],['D7',1],['Gm',2],['Eb/G',2],['Am7b5',2],['D7',2]]);
 const m1='G5:.5 Bb5:.5 D6:1 D6:.5 C6:.5 Bb5:1 | A5:.5 C6:.5 A5:.5 F#5:.5 D5:2 | Bb5:.5 D6:.5 F6:1 F6:.5 D6:.5 Bb5:1 | C6:.5 Eb6:.5 C6:.5 G5:.5 Eb5:2 | D5:.5 G5:.5 Bb5:1 A5:.5 G5:.5 D6:1 | C6:1 Eb6:1 C6:1 A5:1 | F#5:.5 A5:.5 C6:.5 A5:.5 F#5:1 D5:1 | G5:1 D5:1 G5:2';
 // tick (claves, high log), tock (low log)
 p.drum('_claves',0,16,'X.x.',.42,{div:1});p.drum('_logH',0,16,'.x.x',.3,{div:1});p.drum('_logL',8,8,'x.....x.',.34,{div:2});
 // A: celesta over a harpsichord's left hand
 p.tune(0,m1,[['celesta',0,.72]],[.85,1]);p.ost('hpsi',0,8,'0213 0213',.42,{div:2,lo:50});p.bass(0,8,.24,{lo:36,inst:['vc'],sub:.6,note:{atk:.2}});
 p.tune(3,'-:2 C5:.5 Eb5:.5 G5:.5 C6:.5',[['mbox',1,.3]],1);p.tune(7,'-:2 D6:.25 C6:.25 Bb5:.25 A5:.25 G5:.5 D5:.5',[['mbox',0,.35]],1);
 // A': the figures come out of their doors: pizzicati, and a clarinet lady turning slowly
 p.tune(8,m1,[['celesta',0,.75],['vlnpz',0,.65]],[.95,1.05]);p.tune(8,'D5:3 C5:1 | A4:2 C5:2 | Bb4:3 D5:1 | C5:2 G4:2 | Bb4:2 G4:2 | A4:2 C5:1 Eb5:1 | D5:2 C5:2 | Bb4:3 -:1',[['cl',0,.68]],[.85,1]);
 p.ost('hpsi',8,8,'0213 0213',.4,{div:2,lo:50});p.ost('vcpz',8,8,'0.1. 2.1.',.6,{div:2,lo:41});p.tune(8,'G2:2 G2:2 | F#2:2 F#2:2 | F2:2 F2:2 | Eb2:2 Eb2:2 | D2:2 D2:2 | A2:2 A2:2 | D2:2 D2:2 | G2:2 D2:2',[['cbpz',0,.85]],.9);p.drum('_tri',8,8,'x...',.22,{div:1});
 p.ost('vlapz',12,4,'.012 .012',[.3,.45],{div:4,lo:55});p.note('_ratchet',p.at(15,2),0,60,.28);
 // a tooth breaks. Seven where there should be eight, five where there should be four
 p.drum('_claves',16,8,'X..x.x.',[.4,.55],{div:2});p.drum('_logH',16,8,'x.x..',[.24,.42],{div:4,m:62});p.drum('_logL',16,8,'x.....x....',.42,{div:2});p.ost('hpsi',16,8,'0123 210',[.42,.55],{div:2,lo:50});p.ost('mbox',18,6,'3.1.2',[.22,.42],{div:4,lo:74});
 p.pad('vla',16,8,[.18,.55],{lo:52,hi:67});p.bass(16,8,[.36,.6],{lo:31,note:{atk:.1}});p.ost('piano',16,8,'0... ..0.',[.35,.6],{div:2,lo:31});
 p.tune(16,'-:1 D5:.5 G5:.5 Bb5:1 G5:1 | -:1 Eb5:.5 Gb5:.5 Bb5:1 Gb5:1 | -:.5 D5:.5 G5:.5 Bb5:.5 D6:1 Bb5:1 | -:1 D5:.5 F#5:.5 B5:1 F#5:1 | -:.5 G5:.5 C6:.5 Eb6:.5 G6:1 Eb6:1 | -:1 Eb5:.5 Ab5:.5 B5:1 Eb6:1 | F#5:.5 A5:.5 C6:.5 Eb6:.5 D6:.5 C6:.5 A5:.5 F#5:.5 | Eb6:.25 D6:.25 C6:.25 A5:.25 F#5:.25 A5:.25 C6:.25 D6:.25 Eb6:.25 D6:.25 C6:.25 A5:.25 F#5:.25 Eb5:.25 D5:.5',[['celesta',0,.8]],[.8,1.1]);p.tune(22,'F#5:.5 A5:.5 C6:.5 Eb6:.5 D6:.5 C6:.5 A5:.5 F#5:.5 | Eb6:.25 D6:.25 C6:.25 A5:.25 F#5:.25 A5:.25 C6:.25 D6:.25 Eb6:.25 D6:.25 C6:.25 A5:.25 F#5:.25 Eb5:.25 D5:.5',[['xylo',0,.55],['fl',0,.6,{atk:.01,rel:.1}]],[.8,1.1]);
 p.drum('_anvil',20,4,'x......',[.25,.45],{div:2});p.swell(p.at(24),.3,'M');p.roll(p.at(22),p.at(24)-.05,38,[.04,.42]);
 // it runs away: every wheel at once
 p.boom(p.at(24),.8,{m:43,sub:31});p.crash(p.at(24),.3);p.note('bells',p.at(24),0,55,.55);p.note('bells',p.at(28),0,63,.5);
 const m2='G5:.5 Bb5:.5 D6:1 D6:.5 C6:.5 Bb5:1 | A5:.5 C6:.5 A5:.5 F#5:.5 D5:2 | Bb5:.5 D6:.5 F6:1 F6:.5 D6:.5 Bb5:1 | Bb5:.5 D6:.5 Bb5:.5 G5:.5 E5:2 | Eb5:.5 G5:.5 Bb5:1 Bb5:.5 G5:.5 Eb6:1 | Eb6:1 C6:1 G5:1 Eb5:1 | E5:.5 G5:.5 A5:.5 C#6:.5 E6:1 C#6:1 | D6:1 C6:1 A5:1 F#5:1';
 p.tune(24,m2,[['xylo',0,.75],['vlnsp',0,.85],['tptst',-1,.9],['celesta',0,.5]],[.95,1.1]);p.tune(24,'G4:4 | F#4:4 | F4:4 | E4:4 | Eb4:4 | Eb4:2 C4:2 | C#4:4 | D4:2 C4:2',[['hn',0,.8],['vc',0,.6],['choir',1,.26]],[.85,1.1]);
 p.ost('vlasp',24,8,'0121 3212 0121 2321',[.6,.72],{div:4,lo:55});p.ost('hpsi',24,8,'0213 0213',.5,{div:2,lo:50});p.tune(24,'G1:1 G2:1 G1:1 G2:1 | F#1:1 F#2:1 F#1:1 F#2:1 | F1:1 F2:1 F1:1 F2:1 | E1:1 E2:1 E1:1 E2:1 | Eb1:1 Eb2:1 Eb1:1 Eb2:1 | C2:1 G2:1 C2:1 G2:1 | C#2:1 A2:1 C#2:1 A2:1 | D2:1 A2:1 D2:1 F#2:1',[['cbsp',0,.75],['piano',0,.55],['tuba',0,.42,{atk:.02,rel:.12}]],1);
 p.drum('_anvil',24,8,'..x. ..x.',.34,{div:2});p.drum('_brake',24,8,'...x...X',.3,{div:2});p.drum('_claves',24,8,'X.x.',.5,{div:1});p.drum('_bd',24,8,'X...x...',.26,{div:2,m:58});p.drum('_snare',24,8,'..x...xx',.42,{div:2});p.drum('_logL',24,8,'X..x..x.',.45,{div:4,m:58});p.drum('_logH',24,8,'.xx.x.xx',.34,{div:4,m:62});
 // the spring is spent. A key in the back, turned by someone who knows this house
 p.note('_gong',p.at(32),0,55,.2);p.note('_timp',p.at(32),0,43,.4);p.level=1.35;p.drum('_claves',32,8,'x.x. x... x.x. x.x.',[.4,.44],{div:1});p.drum('_logH',36,4,'.x.x',.28,{div:1});p.tune(32,THEMES.traitors,[['mbox',1,.42]],.9);
 p.tune(34,'G5:1 Eb5:.5 E5:.5 Eb5:1 Bb4:1 | C5:1 -:1 Bb4:1 G4:1',[['mbox',1,.36]],.9);p.bass(32,8,[.34,.24],{lo:36,inst:['vc'],sub:.7});p.pad('vlntr',32,4,[.22,.14],{lo:70,hi:80,n:2});p.pad('ooh',34,6,[.06,.16],{lo:58,hi:70,n:2});
 p.tune(36,'A4:2 C5:1 Eb5:1 | G5:3 Eb5:1 | D5:2 F#5:1 A5:1 | C6:1 A5:1 F#5:1 D5:1',[['cl',0,.55]],[.7,.95]);p.ost('hpsi',36,4,'0213 0213',[.25,.42],{div:2,lo:50});p.note('_ratchet',p.at(37,2),0,60,.3);p.note('_ratchet',p.at(38,2),0,60,.34);p.note('_ratchet',p.at(39,1),0,64,.36);p.ost('vlapz',38,2,'0123 4321',[.3,.5],{div:4,lo:62});
}};
