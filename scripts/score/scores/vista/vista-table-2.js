// Claudia on the stair, counting place cards: harpsichord, a clock, a bass that already knows. (talk)
const K=require('../fire/_kit');
module.exports={id:'vista-table-2',kind:'vista',to:'table',key:'Gm',bpm:112,bars:10,title:'Place Cards',write(p){K.mix(p,{_claves:2.4,_logL:1.2,hpsi:1.5,_bd:.55,vc:1.15,bn:1.1,_ratchet:1.6});
 p.harmony(0,[['Gm',1],['Gm/F',1],['Ebmaj7',1],['D7',1],['Gm',1],['Bbm/Db',1],['Cm',1],['A7/C#',1],['D7',1],['Gm',1]]);
 p.tune(0,'G2:1 A2:1 Bb2:1 D3:1 | F2:1 G2:1 Bb2:1 D3:1 | Eb2:1 G2:1 Bb2:1 Eb3:1 | D2:1 F#2:1 A2:1 C3:1 | G2:1 Bb2:1 D3:1 G2:1 | Db3:1 Bb2:1 F2:1 Db3:1 | C3:1 G2:1 Eb2:1 C3:1 | C#3:1 A2:1 G2:1 E2:1 | D2:1 F#2:1 A2:1 D3:1 | G2:3',[['cbpz',0,.7],['vcpz',0,.4]],[.9,1.05]);p.bass(0,10,[.16,.3],{lo:26});
 p.drum('_claves',0,9,'x...o...x...o...',.12);p.ost('hpsi',0,4,'...1 .2.. ...3 .2.1',.26,{div:4,lo:'G4'});p.ost('hpsi',4,5,'.1.2 .3.2 .1.2 .3.4',[.26,.36],{div:4,lo:'G4'});p.note('_ratchet',p.at(3,2),0,60,.12);p.pad('vlntr',2,8,[.05,.32],{lo:'D5',hi:'C6',n:2});
 p.tune(5,'-:3 F3:1 | G3:1.5 F3:.5 Eb3:1 C3:1 | E3:1.5 G3:.5 A3:1 C#4:1 | D4:1 C4:.5 A3:.5 F#3:1 A3:1 | G3:3',[['bn',0,.5],['vc',0,.5]],[.8,1.1]);p.pad('choir',7,3,[.1,.36],{lo:'G3',hi:'D5',n:3});p.drum('_bd',7,2,'x...x... x.x.xxxx',[.3,.6],{m:57});p.roll(p.at(8),p.at(9)-.05,38,[.05,.4]);p.boom(p.at(9),.75,{m:43,sub:31});K.stabs(p,'vlasp',9,1,'X...',.6,{lo:'D3',hi:'D4'});p.tune(9,'-:1 D5:.5 Bb4:.5 G4:1',[['hpsi',0,.36]],1);
}};
