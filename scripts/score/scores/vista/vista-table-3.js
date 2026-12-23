// Weather coming up the loch at the castle windows: three against two in the strings, trombones like thunder a valley off.
const K=require('../fire/_kit');
module.exports={id:'vista-table-3',kind:'vista',to:'table',key:'Em',bpm:126,bars:11,title:'Weather from the West',write(p){K.mix(p,{_bd:0.52,tbn:0.72,hn:1.2,vcsp:1.25,vlnsp:1.15,all:0.94});
 p.harmony(0,[['Em',2],['F/E',1],['Em',1],['C',1],['Bb',1],['Am',1],['B7',1],['Em',3]]);p.boom(p.at(0),.8,{m:40,sub:28});p.bass(0,11,[.46,.52],{lo:28});
 K.pulse(p,'vcsp',0,10,'0.0 0.5 0.0 8.5',[.54,.6],{div:3,lo:36+0});p.ost('vlasp',0,10,'0213 0213 0213 0213',[.34,.5],{div:4,lo:'E4',accent:[1.1,.8,.9,.8]});p.ost('vlnsp',4,6,'321 432 321 210',[.3,.5],{div:3,lo:'E5',accent:[1]});
 K.vox(p,0,'E2,B2,G3:3 -:1 E2,B2,E3:4 F2,C3,A3:3 -:1 E2,B2,G3:4 C2,G2,E3:4 Bb2,D3,F3:4 A2,C3,E3:4 B2,D#3,F#3:4 E2,B2,E3:10',[['tbn',0,.56,{atk:.06}],['tuba',0,.36,{},[0]]],[.8,1.05]);
 p.tune(1,'-:2 B3:1 C4:1 | C4:3 A3:1 | B3:4 | E4:2 G4:2 | F4:2 D4:2 | E4:2 A4:2 | F#4:2 B4:2 | G4:3 F#4:1 | E4:8',[['hn',0,.7],['choir',0,.4]],[.7,1.1]);p.tune(4,'G5:4 | Bb5:4 | C6:4 | D#6:4 | E6:12',[['vln',0,.5],['vlntr',0,.4]],[.6,1.05]);p.pad('choir',6,5,[.2,.5],{lo:'B3',hi:'G5',n:4});
 p.drum('_bd',0,10,'X..x....x..x....',[.44,.62],{m:52});p.drum('taiko',4,6,'x.xx.xx.x.xx.xxx',[.24,.46],{m:39,spread:.7});p.roll(p.at(2),p.at(3),40,[.05,.3]);p.roll(p.at(6),p.at(8)-.05,47,[.06,.5]);p.swell(p.at(4)-.03,.24,'M');p.crash(p.at(8),.42);p.boom(p.at(8),1.05,{m:40,sub:28});p.note('_scrape',p.at(9),0,60,.12);
}};
