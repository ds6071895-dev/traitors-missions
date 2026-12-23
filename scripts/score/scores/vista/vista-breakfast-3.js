// Out over the glens: horns that leap a whole valley at a time, violins like water off the hill. C mixolydian.
const K=require('../fire/_kit');
module.exports={id:'vista-breakfast-3',kind:'vista',to:'breakfast',key:'C',bpm:120,bars:11,title:'Over the Glens',write(p){K.mix(p,{_bd:0.52,hn:1.35,tbn:0.8,vlnsp:1.15,vlasp:1.15,tpt:0.95,_snare:1.4,all:0.9});
 p.harmony(0,[['C',2],['Bb/C',1],['F/C',1],['Am',1],['F',1],['Bb',1],['G7sus4',1],['C',3]]);
 p.boom(p.at(0),.85,{m:36,sub:36});p.crash(p.at(0),.3);p.bass(0,11,[.46,.5],{lo:29});p.ost('vlnsp',0,10,'3421 3210 4321 2343',[.44,.52],{div:4,lo:'G4'});p.ost('vlasp',0,10,'0121 0121',[.4,.5],{div:4,lo:'G3'});K.pulse(p,'vcsp',0,10,'0.55 8.5.',[.46,.58],{lo:36});
 p.tune(0,'G3:.75 C4:.25 G4:3 | E4:1 D4:.5 C4:.5 G4:2 | F4:1.5 D4:.5 Bb3:2 | C4:1 F4:1 A4:2 | C5:1.5 B4:.5 A4:1 E4:1 | F4:1.5 G4:.5 A4:1 C5:1 | D5:2 Bb4:1 F4:1 | G4:2 C5:1 D5:1 | C5:1.5 G4:.5 E4:2 | G4:8',[['hn',0,.76],['vc',-1,.34]],[.95,1.1]);
 p.tune(4,'E5:2 C5:2 | A5:2 F5:2 | F5:2 D6:2 | C6:2 F5:1 G5:1 | E5:.75 G5:.25 C6:3 | D6:1 C6:.5 G5:.5 E5:2 | G5:4',[['vln',0,.6],['fl',0,.3],['choir',0,.3]],[.8,1.1]);p.tune(8,'-:2 G4:.75 C5:.25 E5:1 | G5:4 | E5:4',[['tpt',0,.4]],[1,.7]);p.pad('tbn',4,7,[.26,.36],{lo:'C2',hi:'G3',n:2});p.pad('choir',6,5,[.2,.46],{lo:'E4',hi:'G5',n:3});
 p.drum('_bd',0,10,'X..x..x. x.....x.',[.44,.6],{m:56});p.drum('_snare',4,4,'x.xxx.xx x.xxxxxx',[.06,.24]);p.roll(p.at(7),p.at(8)-.05,43,[.08,.5]);p.crash(p.at(8),.42);p.boom(p.at(8),.95,{m:36,sub:36});p.note('_timp',p.at(10),0,36,.44);
}};
