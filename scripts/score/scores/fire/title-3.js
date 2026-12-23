// Main titles, sly and spiky: the castle's tune on tiptoe, in a harlequin mask.
const K=require('./_kit');
module.exports={id:'title-3',kind:'bed',key:'Am',bpm:112,bars:40,loop:[8,40],title:'A Smile With Too Many Teeth',scene:'title',write(p){K.mix(p,{_bd:.52,tbn:.85,cl:1.4,solovln:.9,vlnpz:1.4,hpsi:1.3,xylo:1.7,vc:1.2,tptst:1.2,bn:1.2,_claves:2.6,_ratchet:2,_snare:1.5});
 p.harmony(0,[['Am',1],['Am/G#',1],['Am/G',1],['Am/F#',1],['F',1],['Dm6/F',1],['E7sus4',1],['E7',1]]);
 p.harmony(8,[['Am',1],['F',1],['C',1],['G',1],['Dm',1],['Am',1],['Bm7b5',1],['E',1]]);
 p.harmony(16,[['Am',1],['F/A',1],['C/G',1],['G/F',1],['Dm/F',1],['Am/E',1],['Bb',1],['E7',1]]);
 p.harmony(24,[['Dm',1],['Am/C',1],['E7/B',1],['Am',1],['Bb',1],['F/A',1],['B7',1],['E7',1]]);
 p.harmony(32,[['Am',1],['F',1],['C',1],['G',1],['Dm',1],['Bb',1],['E7sus4',1],['E7',1]]);
 // 0-7: someone is in the corridor
 p.bass(0,8,[.14,.26],{lo:28});K.pulse(p,'cbpz',0,8,'0..5..0.',.55,{lo:28});p.drum('_claves',0,8,'....o... ....o.o.',.24);
 p.tune(0,'-:2 E5:.5 F5:.5 E5:.5 Eb5:.5 | E5:2 -:2 | -:2 E5:.5 F5:.5 E5:.5 C5:.5 | A4:1.5 -:2.5 | -:2 C5:.5 D5:.5 C5:.5 B4:.5 | A4:1.5 F4:.5 D4:2 | A4:1 B4:1 D5:1 E5:1',[['cl',0,.44]],[.75,1]);
 p.tune(0,'-:4 | -:2.5 B5:.5 C6:.5 E6:.5 | -:4 | -:2.5 A5:.5 C6:.5 F#6:.5',[['xylo',0,.34],['vlnpz',0,.5]],1);
 p.ost('vlapz',4,4,'0.1.2.1.',[.26,.42],{lo:'E3'});p.note('_ratchet',p.at(3,2),0,60,.12);p.pad('vlntr',6,2,[.03,.45],{lo:'E5',hi:'G#6',n:3});p.swell(p.at(8)-.05,.26,'M');
 K.run(p,'cl',p.at(8),'E4','E5','E F G# A B C D',p.q*1.5,[.3,.6]);
 // 8-15: the tune, half its size and twice as quick
 const T=K.scale(K.tr(K.THEMES.castle,2),.5);
 p.note('_timp',p.at(8),0,45,.5);p.note('_brake',p.at(8),0,60,.22);
 p.tune(8,T,[['hpsi',0,.52],['vlnpz',0,.62],['cl',0,.36,{rel:.12}]],[.85,1]);
 K.pulse(p,'cbpz',8,8,'0.5.0.5.',.56,{lo:28});K.pulse(p,'vcpz',8,8,'..8...8.',.4,{lo:40});p.bass(8,8,.2,{lo:28});
 K.stabs(p,'vlasp',8,8,'..o...x. ..o...xo',[.34,.5],{div:4,lo:'E3',hi:'E4'});p.drum('_tamb',8,8,'..x...x.',.2);p.drum('_claves',8,8,'....x...',.2);
 p.tune(8,'-:3 E3:.5 G#3:.5 | -:4 | -:4 | -:2 G3:.5 F3:.5 E3:.5 D3:.5 | -:4 | -:3 A3:.5 C4:.5',[['bn',0,.5],['tuba',-1,.3]],1);
 // 16-23: the fat men laugh. low brass has the tune, the violins snigger
 p.boom(p.at(16),.5,{m:45,sub:33,gong:0});
 p.tune(16,T.replace(/D5:1 C5:1 B4:1 F5:1/,'D5:1 C5:1 Bb4:1 F5:1'),[['tbn',-1,.56],['tuba',-2,.4],['hnst',-1,.4]],[.9,1.05]);
 K.pulse(p,'vcsp',16,8,'0.0.0.00',[.46,.6],{lo:40});p.bass(16,8,.34,{lo:28});
 p.tune(17,'-:2.5 A5:.25 B5:.25 C6:.5 A5:.5 | -:4 | -:2.5 B5:.25 A5:.25 G5:.5 D5:.5 | -:4 | -:2.5 E6:.25 D6:.25 C6:.5 A5:.5 | -:4 | -:2 G#5:.5 B5:.5 D6:.5 E6:.5',[['vlnsp',0,.62],['xylo',0,.3]],1);
 K.stabs(p,'choir',16,8,'....x... ....x.x.',[.4,.6],{lo:'C4',hi:'A4',len:.2,note:{atk:.02,rel:.25}});
 p.drum('_bd',16,8,'X...x... X...x.x.',.5,{m:58});p.drum('_snare',16,8,'....x... ....x.xx',.18);
 // 24-31: a tango with the lights off
 K.pulse(p,'cbpz',24,8,'0..05.8.',.6,{lo:28});p.bass(24,8,.24,{lo:28});K.stabs(p,'vlapz',24,8,'...x..x.',.5,{div:2,lo:'D3',hi:'F4'});
 p.tune(24,'-:1 A4:1 D5:1 F5:1 | E5:3 C5:1 | D5:1 G#4:1 B4:1 D5:1 | C5:3 -:1 | D5:1 F5:1 Bb5:1.5 A5:.5 | A5:2 F5:2 | D#5:1 F#5:1 B5:1.5 A5:.5 | G#5:2 E5:2',[['solovln',0,1.9],['fiddle',0,.16]],[.8,1.05]);
 p.tune(24,'F3:4 | E3:4 | D3:4 | E3:2 G3:2 | F3:4 | F3:2 C4:2 | D#4:4 | D4:4',[['vc',0,.36],['cl',0,.2]],1);
 p.drum('_tamb',24,8,'x...x.x.',.15,{div:2});p.drum('_logL',24,8,'x..x x.x.',.3,{div:2});p.pad('vlntr',28,4,[.05,.36],{lo:'F5',hi:'B6',n:2});
 p.roll(p.at(31),p.at(32)-.12,40,[.05,.42]);K.run(p,'vlnsp',p.at(32),'E4','E6','E F G# A B C D',p.q*2,[.3,.7]);
 // 32-39: masks off: everybody, all teeth
 p.boom(p.at(32),.9,{m:45,sub:33});p.crash(p.at(32),.36);p.note('_anvil',p.at(32),0,60,.16);
 const T4='A4:1.5 B4:.5 C5:1 B4:.5 A4:.5 | C5:1.5 D5:.5 C5:1 A4:1 | E5:1.5 D5:.5 C5:1 E5:1 | D5:1.5 C5:.5 B4:2 | F5:1.5 E5:.5 D5:1 F5:1 | D5:1.5 C5:.5 Bb4:1 F5:1 | E5:1';
 p.tune(32,T4,[['tptst',0,.5],['vlnsp',1,.7],['vlnsp',0,.5],['hnst',-1,.56],['xylo',1,.22]],1);
 p.tune(32,'A3:2 E4:2 | F4:2 C4:2 | G4:2 E4:2 | D4:2 G4:2 | A4:2 F4:2 | F4:2 D4:2',[['hn',0,.5],['vla',0,.4]],1);
 K.pulse(p,'vcsp',32,6,'0.0.0.00',.6,{lo:40});p.bass(32,6,.44,{lo:28,inst:['cb','tuba']});
 K.stabs(p,'tptst',32,6,'....x... ....x.x.',.36,{lo:'A4',hi:'A5'});K.stabs(p,'choir',32,6,'X...x... X...x.x.',.5,{lo:'C4',hi:'C5',len:.22,note:{atk:.02,rel:.25}});
 p.drum('_bd',32,6,'X..xx... X..xx.x.',.56,{m:57});p.drum('_snare',32,6,'....x..x ....x.xx',.24);p.drum('_tamb',32,6,'..x...x.',.24);
 // 38: a silence, and the clarinet, who was here the whole time
 p.note('_brake',p.at(38),0,60,.24);p.note('cbpz',p.at(38),0,'E2',.6);p.bass(38,2,.2,{lo:28});p.tune(38,'-:1 A4:.5 B4:.5 D5:.5 E5:1.5 | F5:.5 E5:.5 D5:.5 C5:.5 B4:.5 A4:.5 G#4:.5 E4:.5',[['cl',0,.5]],.95);
 p.tune(39,'E2:1 -:1 G#2:1 B2:1',[['cbpz',0,.6]],1);p.pad('vlntr',38,2,[.06,.3],{lo:'E5',hi:'E6',n:2});
}};
