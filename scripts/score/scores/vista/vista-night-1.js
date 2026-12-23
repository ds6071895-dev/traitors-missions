// Over the black towers at speed: the castle's tune in the horns, strings running under the wing.
const K=require('../fire/_kit');
module.exports={id:'vista-night-1',kind:'vista',to:'night',key:'Dm',bpm:138,bars:12,title:'Black Towers',write(p){K.mix(p,{_bd:0.55,hn:1.3,vlasp:1.2,vcsp:1.15,tbn:0.85,all:0.9});
 p.harmony(0,[['Dm',2],['Bb',2],['F/A',2],['C',1],['A7/C#',1],['Bb',1],['C',1],['Dm',2]]);
 p.boom(p.at(0),.9,{m:38,sub:26});p.crash(p.at(0),.26);p.bass(0,12,[.46,.42],{lo:26});p.ost('vlasp',0,11,'0121 3121 0121 3212',[.44,.5],{div:4,lo:'D4'});K.pulse(p,'vcsp',0,11,'0.55 0.8.',[.5,.56],{lo:'D2'});p.ost('vlnsp',4,7,'3210 1232',[.2,.44],{div:4,lo:'D5'});
 p.tune(0,'-:4 | D4:3 E4:1 | F4:2 E4:1 D4:1 | F4:3 G4:1 | A4:3 G4:1 | F4:2 A4:2 | G4:4 | A4:2 G4:1 E4:1 | F4:3 D4:1 | E4:2 G4:2 | A4:8',[['hn',0,.74],['vla',0,.3],['tbn',-1,.26]],[.85,1.1]);
 p.tune(4,'C6:4 | A5:4 | G5:4 | C#6:4 | D6:4 | E6:4 | F6:6',[['vln',0,.5],['choir',-1,.4]],[.5,1.1]);p.pad('choir',2,8,[.12,.42],{lo:'D4',hi:'D5',n:3});p.pad('tbn',8,4,[.36,.3],{lo:'F2',hi:'A3',n:2});
 p.drum('taiko',0,11,'X..x..x. x...x.x.',[.36,.5],{m:41,spread:.5});p.drum('_bd',4,7,'X....... x.....x.',[.4,.64],{m:55});p.roll(p.at(7),p.at(8)-.05,45,[.08,.4]);p.crash(p.at(8),.34);p.boom(p.at(8),.8,{m:46,sub:34});p.boom(p.at(10),.9,{m:38,sub:26});
 K.run(p,'_harp',p.at(0)+1.2,'D3','D6','D F A C',1.15,[.5,.2]);p.tune(11,'D6:.5 A5:.5 F5:1 D5:2',[['celesta',0,.36],['_glock',1,.16]],1);
}};
