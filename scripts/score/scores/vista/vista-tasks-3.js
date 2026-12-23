// Low and fast along the river: a hunt. Horn calls bouncing between the hills, trumpets, a galloping drum.
const K=require('../fire/_kit');
module.exports={id:'vista-tasks-3',kind:'vista',to:'tasks',key:'Am',bpm:160,bars:14,title:'The Hunt Is Up',write(p){K.mix(p,{_bd:.5,hnst:1.2,hn:1.2,tptst:1.2,_snare:1.6,vcsp:1.2,vlasp:1.15,tbn:.8});
 p.harmony(0,[['Am',2],['G/A',1],['Am',1],['F',2],['C/E',1],['G/D',1],['Dm',1],['F',1],['E7',2],['Am',2]]);p.boom(p.at(0),.9,{m:45,sub:33});p.bass(0,14,[.44,.5],{lo:28});
 const gal='0.00 0.00 0.00 0.50';K.pulse(p,'vcsp',0,13,gal,[.54,.62],{div:4,lo:38});p.ost('vlasp',0,13,'2.11 2.11 2.11 0.12',[.44,.54],{div:4,lo:'E3'});p.ost('vlnsp',4,9,'3210 2321 3210 1234',[.3,.5],{div:4,lo:'E5'});
 // call left, answer right
 p.tune(0,'A3:.75 A3:.25 E4:1 A4:2 | -:4 | B3:.75 B3:.25 G4:1 B4:2 | -:4',[['hn',0,.7,{pan:-.6,atk:.03}],['hnst',0,.5,{pan:-.6}]],1.05);p.tune(1,'E4:.75 E4:.25 C5:1 E5:2 | -:4 | C5:.75 B4:.25 A4:1 E5:2',[['tpt',0,.4,{pan:.5,atk:.03}],['tptst',0,.4,{pan:.5}]],1);
 p.tune(4,'A4:3 G4:1 | F4:2 C5:2 | G4:3 E4:1 | D4:2 G4:2 | F4:3 E4:1 | F4:2 A4:2 | B4:4 | G#4:2 E4:2 | A4:8',[['hn',0,.78],['tbn',-1,.4],['vla',0,.3]],[.9,1.1]);p.tune(8,'D5:2 F5:2 | A5:2 C6:2 | B5:2 E6:2 | D6:2 B5:2 | C6:2 B5:1 A5:1 | A5:4',[['vln',0,.56],['choir',-1,.36]],[.8,1.1]);p.tune(12,'E4:.75 E4:.25 A4:1 C5:1 E5:1 | E5:4',[['tpt',0,.4,{atk:.03}]],1);
 p.drum('_bd',0,13,'X..xx..xX..xx.x.',[.48,.62],{m:57});p.drum('_snare',4,8,'x.xxx.xxx.xxx.xx',[.08,.24]);p.drum('taiko',0,13,'X.......x...x...',[.34,.46],{m:43});p.roll(p.at(10),p.at(12)-.05,40,[.08,.5]);p.crash(p.at(4),.3);p.crash(p.at(12),.42);p.boom(p.at(12),1,{m:45,sub:33});p.pad('choir',10,4,[.3,.44],{lo:'E4',hi:'E5',n:3});
}};
