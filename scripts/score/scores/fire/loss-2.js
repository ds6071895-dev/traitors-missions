// Lost, the cold way: a slow march out through the gate, drum in black cloth, English horn, a piper who stops halfway.
const K=require('./_kit');
module.exports={id:'loss-2',kind:'bed',key:'Dm',bpm:56,bars:18,loop:[0,18],title:'Out by the Lower Gate',scene:'loss',write(p){K.mix(p,{_bd:0.8,ehorn:1.9,pipes:2.56,_snare:6});
 p.harmony(0,[['Dm',1],['Dm/C',1],['Gm/Bb',1],['A',1],['Dm',1],['Bb',1],['Eb/G',1],['A7',1]]);p.harmony(8,[['F',1],['C/E',1],['Bb/D',1],['Gm',1],['Dm/F',1],['Em7b5',1],['Dm',1],['Bbm/Db',1],['Dm/A',1],['A7sus4',1]]);
 p.bass(0,18,[.28,.36],{lo:31});
 // the muffled drum: ONE, two and three
 p.drum('_bd',0,18,'X.......o.....o.',[.4,.5],{m:48});p.drum('_snare',0,18,'........o..oo...',[.06,.08]);for(let b=0;b<18;b++)p.note('_timp',p.at(b),0,p.bassNote(p.chordAt(b).c,36),.2);
 K.vox(p,0,'D3,A3:4 C3,A3:4 D3,G3:4 C#3,A3:4 D3,A3:4 D3,F3:4 Eb3,G3:4 C#3,G3:4',[['vc',0,.4],['vla',0,.26,{lp:1800}]],[.7,1]);
 p.tune(0,'-:2 A4:1.5 F4:.5 | E4:1.5 F4:.5 D4:2 | G4:1.5 A4:.5 Bb4:1 G4:1 | A4:3 -:1 | D5:1.5 C5:.5 A4:1 F4:1 | G4:1.5 F4:.5 D4:2 | Eb4:1 G4:1 Bb4:1.5 A4:.5 | G4:1 E4:1 C#4:2',[['ehorn',0,.52]],[.8,1]);
 // 8-13: the choir takes the coffin's weight
 p.note('_gong',p.at(8),0,50,.2);K.vox(p,8,'A3,C4,F4:4 G3,C4,E4:4 F3,Bb3,D4:4 G3,Bb3,D4:4 A3,D4,F4:4 G3,Bb3,E4:4',[['choir',0,.42],['hn',0,.34,{lp:1700}]],[.7,1.05]);
 p.tune(8,'C5:2 F5:1.5 E5:.5 | E5:1.5 D5:.5 C5:2 | D5:1.5 F5:.5 Bb5:2 | Bb5:1 A5:1 G5:1.5 D5:.5 | A5:2 F5:1 D5:1 | E5:1.5 D5:.5 Bb4:2',[['vln',0,.58],['vla',0,.26]],[.8,1.1]);
 p.roll(p.at(13),p.at(14),38,[.03,.22]);
 // 14-17: the piper, on the road by now
 p.note('_gong',p.at(14),0,50,.14);p.tune(14,'A4:1.5 D5:.5 F5:1 E5:.5 D5:.5 | Db5:2 F5:1 Db5:1 | D5:1.5 E5:.5 D5:2',[['pipes',0,.42,{send:1.2,lp:3600}]],[.95,.6]);p.pad('ooh',14,4,[.26,.1],{lo:'F3',hi:'F4',n:3});K.vox(p,14,'D3,A3:4 Db3,F3:4 D3,F3:4 D3,G3:4',[['vc',0,.36]],[1,.6]);
}};
