// Torches on the battlements: war drums in three, pipes on the wall, the castle's tune as a marching song.
const K=require('../fire/_kit');
module.exports={id:'vista-finale-3',kind:'vista',to:'finale',key:'Dm',bpm:108,meter:3,bars:13,title:'Torches on the Wall',write(p){K.mix(p,{_bd:0.495,pipes:1.7,hn:1.2,tbn:0.85,_snare:1.8,taiko:0.924,_anvil:2});
 p.harmony(0,[['D5',2],['Dm',2],['Bb',2],['F/A',2],['C/G',1],['A7/G',1],['Dm/F',1],['Gm',.5],['A',.5],['Dm',1]]);p.boom(p.at(0),1,{m:38,sub:26});p.bass(0,13,[.44,.56],{lo:26});
 p.drum('taiko',0,12,'X..xx.x.x.xx X.x.x.xxx.x.',[.46,.58],{m:39,spread:.7});p.drum('_bd',0,12,'X.....x...x.',[.52,.66],{m:53});p.drum('_snare',4,8,'x..xx.x.xxxx',[.08,.22]);p.note('_anvil',p.at(0),0,60,.14);
 p.note('pipes',p.at(0),11.9*p.barLen,'D3',.2,{atk:.4});p.note('pipes',p.at(0),11.9*p.barLen,'A3',.12,{atk:.4});p.tune(0,'-:3 | A5:1 G5:.5 F5:.5 E5:1',[['pipes',0,.36]],1);
 const t='D4:2 E4:1 | F4:1.5 E4:.5 D4:1 | F4:2 G4:1 | F4:1.5 D4:.5 Bb3:1 | A4:2 G4:1 | F4:1.5 A4:.5 C5:1 | G4:2 E4:1 | E4:1 C#4:1 A3:1 | A4:2 F4:1 | Bb4:1.5 A4:1.5 | D4:3';p.tune(2,t,[['hn',0,.76],['tbn',-1,.4],['choir',0,.34],['pipes',1,.26]],[.9,1.1]);p.tune(6,'C5:2 F5:1 | A5:2 F5:1 | E5:3 | G5:2 E5:1 | F5:2 A5:1 | G5:1.5 C#6:1.5 | D6:3',[['vln',0,.56],['vln',-1,.3],['tpt',0,.24]],[.7,1.15]);
 K.pulse(p,'vcsp',2,10,'0.00 5.00 8.5.',[.44,.6],{div:4,lo:'D2'});p.ost('vlasp',4,8,'0121 2321 2121',[.3,.5],{div:4,lo:'D4'});p.pad('choir',6,7,[.2,.5],{lo:'F3',hi:'F5',n:4});p.roll(p.at(10),p.at(12)-.05,45,[.08,.55]);p.swell(p.at(12)-.03,.34,'M');p.boom(p.at(12),1.1,{m:38,sub:26});p.crash(p.at(12),.46);
}};
