// A lark over the east lawn: the sun arrives in G major, three in a bar, from the top down.
const K=require('../fire/_kit');
module.exports={id:'vista-breakfast-1',kind:'vista',to:'breakfast',key:'G',bpm:112,meter:3,bars:14,title:'The Lark Goes Up',write(p){K.mix(p,{_bd:.5,solovln:.8,_harp:.65,hn:1.2,_glock:1.2,fl:1.2});
 p.harmony(0,[['Gadd9',2],['Em7',1],['Em7/D',1],['Cmaj7',2],['G/B',1],['D',1],['C',1],['D/C',1],['G/B',1],['Am7',1],['G',2]]);
 // the lark
 p.tune(0,'D6:1.5 E6:.25 D6:.25 B5:1 | G5:.5 A5:.5 B5:.5 D6:.5 E6:1 | G6:1.5 E6:.25 D6:.25 B5:1 | D6:3 | E6:1 D6:.25 E6:.25 D6:.25 B5:.25 G5:1 | B5:3',[['solovln',0,1.7]],[.8,1]);p.pad('vlntr',0,4,[.3,.2],{lo:'B5',hi:'G6',n:2});p.pad('vln',0,6,[.2,.36],{lo:'G4',hi:'D5',n:2});
 p.ost('_harp',0,13,'0123 45',[.36,.5],{div:2,lo:'B3'});p.bass(0,14,[.22,.5],{lo:28});p.pad('vla',2,12,[.14,.4],{lo:'G3',hi:'E4',n:2});
 p.tune(4,'E4:2 D4:1 | B3:2 G3:1 | B3:1 D4:1 G4:1 | A4:3 | G4:2 E4:1 | F#4:2 A4:1 | G4:1 B4:1 D5:1 | C5:2 A4:1 | B4:6',[['hn',0,.66],['vc',-1,.44]],[.7,1.1]);p.roll(p.at(7),p.at(8)-.05,38,[.04,.34]);p.swell(p.at(8)-.03,.32,'L');
 p.boom(p.at(8),.7,{m:48,sub:36,gong:.5});p.crash(p.at(8),.26);p.tune(8,'G5:2 C6:1 | A5:2 D6:1 | B5:1 D6:1 G6:1 | G6:2 E6:1 | D6:6',[['vln',0,.6],['fl',0,.3]],[.9,1.05]);p.pad('choir',8,6,[.3,.36],{lo:'D4',hi:'E5',n:3});p.ost('vlasp',8,5,'0121 21',[.36,.3],{div:4,lo:'G3'});p.tune(8,'C6:1 E6:1 G6:1 | F#6:1 D6:1 A5:1 | G6:1 D6:1 B5:1 | A5:1 D6:1 G6:1 | G6:1 D6:1 B5:1 | G5:3',[['_glock',1,.13],['celesta',0,.24]],1);p.drum('_timp',12,1,'x..',.4,{div:1,m:43});
}};
