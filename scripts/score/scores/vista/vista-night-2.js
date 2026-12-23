// Claudia after dark, on the gravel: a walking bass with a torch, and something giggling in the yew hedge. (talk)
const K=require('../fire/_kit');
module.exports={id:'vista-night-2',kind:'vista',to:'night',key:'Cm',bpm:92,bars:8,title:'A Walk After Dark',write(p){K.mix(p,{_bd:.6,cl:1.5,celesta:1.4,_claves:2.4,_tri:3,marimba:1.2,vc:1.2});
 p.harmony(0,[['Cm',1],['Cm/Bb',1],['Am7b5',1],['Abmaj7',1],['Fm6',1],['Cm/Eb',1],['Dm7b5',.5],['G7',.5],['Cm',1]]);
 p.tune(0,'C3:1 D3:1 Eb3:1 G2:1 | Bb2:1 C3:1 D3:1 Bb2:1 | A2:1 C3:1 Eb3:1 A2:1 | Ab2:1 C3:1 Eb3:1 G2:1 | F2:1 Ab2:1 C3:1 D3:1 | Eb3:1 D3:1 C3:1 G2:1 | D3:1 F2:1 G2:1 B2:1 | C3:2 -:1 G2:.5 C2:.5',[['cbpz',0,.68],['vcpz',0,.5]],[.9,1]);p.bass(0,8,[.2,.28],{lo:29});
 p.drum('_claves',0,7,'....x... ....x..o',.16);p.drum('_tri',0,8,'x... .... .... ....',.1);p.note('bells',p.at(0),0,'C4',.26);
 p.pad('vlntr',0,8,[.16,.24],{lo:'Eb5',hi:'C6',n:2});p.pad('ooh',2,6,[.08,.3],{lo:'G3',hi:'F4',n:2});
 p.tune(0,'-:2 G5:.5 Eb5:.5 C6:1 | -:4 | -:2 G5:.5 Eb5:.5 C6:1 | -:4 | -:2 Ab5:.5 F5:.5 D6:1',[['celesta',0,.36],['marimba',0,.2]],1);
 p.tune(4,'-:3 G4:.5 Ab4:.5 | G4:1.5 F#4:.5 G4:.5 C5:.5 Eb5:1 | D5:.5 C5:.5 Ab4:1 F4:.5 D4:.5 B3:1 | C4:3',[['cl',0,.5]],[.8,1]);p.tune(5,'G3:4 | F3:2 F3:2 | Eb3:4',[['vc',0,.46]],[.8,1]);p.tune(7,'-:2 C6:.5 G5:.5 Eb6:1',[['celesta',0,.36],['_glock',1,.14]],1);p.note('_timp',p.at(7),0,36,.34);
}};
