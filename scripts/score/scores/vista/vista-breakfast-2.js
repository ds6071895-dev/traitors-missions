// Claudia crosses the dew in very good boots: pizzicato, harp, a flute with opinions. D with a flat seventh. (talk)
const K=require('../fire/_kit');
module.exports={id:'vista-breakfast-2',kind:'vista',to:'breakfast',key:'D',bpm:100,bars:9,title:'Dew and Good Boots',write(p){K.mix(p,{_bd:.5,_harp:.7,fl:1.4,bn:1.1,_tri:3,vlapz:.9,celesta:1.3});
 p.harmony(0,[['D',1],['C/D',1],['G/D',1],['D',1],['Bm7',1],['G',1],['Em7',.5],['A7',.5],['D',2]]);
 p.tune(0,'D3:1 A2:1 F#2:1 A2:1 | D3:1 C3:1 G2:1 E2:1 | D2:1 G2:1 B2:1 C#3:1 | D3:1 A2:1 F#2:1 A2:1 | B2:1 F#2:1 D3:1 A2:1 | G2:1 B2:1 D3:1 F#3:1 | E3:1 B2:1 A2:1 C#3:1 | D3:1 A2:1 D2:2',[['cbpz',0,.62],['vcpz',0,.44]],[.9,1]);p.bass(0,9,[.18,.34],{lo:31});
 K.stabs(p,'vlapz',0,6,'..x. ..x. ..x. .xo.',.5,{lo:'D3',hi:'E4',n:2});p.drum('_tri',0,8,'x.......',.1,{div:2});p.pad('vln',0,9,[.14,.34],{lo:'A5',hi:'F#6',n:2});
 p.tune(1,'-:2 G5:.5 A5:.25 G5:.25 E5:1 | -:4 | -:2 A5:.5 B5:.5 D6:1 | -:4 | -:2.5 B5:.5 D6:.5 E6:.5 | G6:1 E6:1 C#6:1 A5:1 | F#6:3',[['fl',0,.42],['celesta',0,.22]],[.85,1]);
 p.tune(4,'B3:1.5 C#4:.5 D4:2 | B3:1.5 D4:.5 G4:2 | G4:2 E4:1 C#4:1 | D4:6',[['hn',0,.5],['vc',0,.4],['vla',0,.3]],[.7,1.1]);p.pad('ooh',5,4,[.14,.32],{lo:'A3',hi:'A4',n:2});p.ost('_harp',5,3,'0123 4321',[.4,.5],{div:4,lo:'A3'});p.roll(p.at(6),p.at(7)-.04,45,[.03,.24]);p.boom(p.at(7),.45,{m:38,sub:26,gong:.4});K.run(p,'_harp',p.at(8),'D4','D6','D E F# A B',1.1,[.4,.24]);
}};
