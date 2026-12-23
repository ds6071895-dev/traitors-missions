// Claudia among the players: a waltz with good manners and cold hands. Dorian, 3/4. (talk)
const K=require('./_kit');
module.exports={id:'welcome-2',kind:'bed',key:'Dm',bpm:112,meter:3,bars:48,loop:[0,48],title:'Do Come In',scene:'welcome',write(p){K.mix(p,{_bd:.5,_harp:.6,celesta:1.5,_tri:3,_tamb:2.5,_claves:2.5,hpsi:1.6,cbpz:.85,_glock:1.4});
 p.harmony(0,[['Dm',2],['G/D',2],['Dm',2],['G/D',2],['F',1],['C/E',1],['Dm',1],['Bb',1],['Gm',1],['Em7b5',1],['A7',2]]);
 p.harmony(16,[['F',1],['Am/E',1],['Bb/D',1],['F/C',1],['Bb',1],['F/A',1],['Gm7',1],['C7',1],['Db',1],['Ab/C',1],['Bbm',1],['F/A',1],['Gm',1],['Em7b5',1],['A7sus4',1],['A7',1]]);
 p.harmony(32,[['Dm',1],['Dm/C#',1],['Dm/C',1],['Bm7b5',1],['Bb',1],['F/A',1],['Gm',1],['A7',1]]);p.harmony(40,[['Dm',1],['G/B',1],['Bb',1],['F/A',1],['Gm',1],['Em7b5',1],['A7sus4',1],['A7',1]]);
 const oom=(b,n,g)=>{K.pulse(p,'cbpz',b,n,'0..',g,{div:1,lo:28,len:0});K.stabs(p,'vlapz',b,n,'.xo',g*.8,{div:1,lo:'D3',hi:'E4',n:2})};
 // 0-15: bassoon, being charming
 oom(0,16,.55);p.tune(0,'D3:2 E3:1 | F3:1.5 E3:.5 D3:1 | B2:2 A2:1 | G2:3 | A2:2 D3:1 | F3:1.5 G3:.5 A3:1 | B3:2 A3:1 | G3:3 | A3:2 F3:1 | G3:2 E3:1 | F3:1.5 E3:.5 D3:1 | D3:2 F3:1 | Bb2:2 D3:1 | G3:2 E3:1 | C#3:3 | -:3',[['bn',0,.66]],[.75,.95]);
 p.tune(2,'-:1 G5:1 B5:1 | D6:2 -:1 | -:3 | -:3 | -:1 G5:1 D6:1 | B5:2 -:1 | -:3 | -:1 E5:1 G5:1 | -:3 | -:1 F5:1 Bb5:1 | -:3 | -:3 | -:1 G5:1 C#6:1 | E6:2 -:1',[['celesta',0,.36]],1);
 p.bass(0,16,[.16,.26],{lo:28,sub:1.2});p.pad('vln',8,8,[.04,.2],{lo:'A5',hi:'G6',n:2});p.drum('_tri',0,16,'x.. ... ... ...',.12,{div:1});p.drum('_tamb',8,8,'..o',.12,{div:1});
 // 16-31: the doors open: celli and horns, and a corner of the ballroom nobody uses (D flat)
 p.boom(p.at(16),.4,{m:41,sub:29,gong:.4});oom(16,16,.55);p.bass(16,16,[.3,.38],{lo:28});
 p.tune(16,'C4:2 D4:1 | E4:2 C4:1 | D4:1.5 C4:.5 Bb3:1 | A3:3 | D4:2 E4:1 | F4:2 C4:1 | Bb3:1.5 A3:.5 G3:1 | Bb3:3 | Ab3:2 Db4:1 | Eb4:2 C4:1 | Db4:1.5 C4:.5 Bb3:1 | C4:3 | Bb3:2 G3:1 | E3:2 G3:1 | A3:3 | C#4:3',[['vc',0,.62],['hn',0,.3,{lp:1800}]],[.8,1]);
 p.ost('_harp',16,16,'012345',[.26,.32],{div:2,lo:'A3'});p.pad('vln',16,16,[.14,.24],{lo:'A5',hi:'F6',n:2});p.pad('vla',16,16,[.12,.2],{lo:'F3',hi:'F4',n:2});
 p.drum('_timp',16,8,'x.. ...',.16,{div:1,m:41});p.drum('_tri',16,16,'x.. ...',.12,{div:1});p.swell(p.at(24)-.05,.14,'M');p.roll(p.at(30),p.at(32)-.1,45,[.03,.2]);
 // 32-39: nearly nothing. a chromatic step down, a clock, a smile
 p.bass(32,8,[.3,.24],{lo:28});K.pulse(p,'cbpz',32,8,'0..',.55,{div:1,lo:28,len:0});p.ost('hpsi',32,8,'.12 .21',[.22,.2],{div:1,lo:'D4'});p.drum('_claves',32,8,'xo.',.12,{div:1});
 p.tune(32,'A5:2 G#5:1 | A5:3 | -:3 | F5:1 G#5:1 B5:1 | D6:3 | -:3 | Bb5:1 G5:1 D5:1 | C#5:3',[['celesta',1,.34],['_glock',1,.1]],1);p.pad('vlntr',34,6,[.05,.22],{lo:'D6',hi:'D7',n:2});
 // 40-47: one more turn round the floor, bassoon and celli hand in hand
 oom(40,8,.55);p.bass(40,8,[.28,.2],{lo:28});p.tune(40,'F3:2 E3:1 | D3:1.5 E3:.5 F3:1 | F3:2 D3:1 | C3:3 | Bb2:2 D3:1 | G3:2 E3:1 | D3:2 E3:1 | C#3:3',[['bn',0,.62],['vc',0,.3]],[1,.8]);
 p.tune(41,'-:1 G5:1 D6:1 | -:3 | -:1 F5:1 C6:1 | -:3 | -:1 G5:1 Bb5:1 | -:3 | -:1 E5:1 G5:1',[['celesta',1,.28]],[1,.8]);p.drum('_tri',40,8,'x.. ...',.1,{div:1});
}};
