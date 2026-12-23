// From the Battlements: the castle's own tune as an old slow air, five beats to the bar, over far-off pipes. You would hardly know it.
module.exports={id:'explore-3',kind:'bed',key:'Am',meter:5,bpm:108,bars:28,loop:[0,28],title:'From the Battlements',write(p){
 p.harmony(0,[['A5',2],['Am',2],['Am',2],['F',2],['C/E',2],['G',2],['Dm',2],['Am/C',2],['Bm7b5',2],['E',2],['Fmaj7',2],['C/E',2],['Dm7',2],['Em',2]]);
 const drone=(b,n,g)=>{p.note('pipes',p.at(b)-.03,n*p.barLen,45+12,g,{atk:2,rel:2,lp:1300,k:.7});p.note('pipes',p.at(b)-.03,n*p.barLen,52,g,{atk:2,rel:2,lp:1300,k:.5})};
 // wind, stone, a long way down
 drone(0,6,[.3,.4]);p.ost('_harp',0,20,'0.2.1 .3.21',[.28,.42],{div:2,lo:45});p.note('cb',p.at(0),4*p.barLen,33,[.24,.38],{atk:1.5});p.tune(1,'-:3 E5:1 G5:1 | A5:3 E5:2 | D5:1 E5:4',[['shaku',0,.6]],.85);
 // the old air
 p.tune(4,'A4:4 B4:1 | C5:2 B4:1 A4:2 | C5:4 D5:1 | C5:3 A4:2 | E5:4 D5:1 | C5:2 E5:3 | D5:4 C5:1 | B4:5',[['solovln',0,1.7,{atk:.03}],['ehorn',0,.7]],[.75,1]);p.bass(4,8,[.34,.44],{lo:33,inst:['cb','vc'],sub:.6});p.pad('vla',6,6,[.12,.36],{lo:52,hi:67,n:2});p.pad('ooh',8,4,[.06,.18],{lo:57,hi:72,n:2});p.tune(6,'-:5 | -:1 F4:1 A4:1 C5:2 | -:5 | -:2 G4:1 C5:2 | -:5 | -:2 D5:1 B4:2',[['fl',1,.4]],.9);
 // the second half: the whole country, out to the water
 p.swell(p.at(12),.2,'L');p.note('_timp',p.at(12),0,38,.3);p.note('_bd',p.at(12),0,54,.22);
 p.tune(12,'F5:4 E5:1 | D5:2 F5:3 | E5:4 D5:1 | C5:5 | D5:2 C5:1 B4:2 | F5:5 | E5:4 D5:1 | B4:2 G#4:3',[['vln',0,1.15],['vla',-1,.7],['fl',0,.4]],[.95,1.1]);p.tune(12,'D4:3 A3:2 | F3:2 A3:3 | C4:3 E4:2 | A3:5 | B3:3 D4:2 | A3:2 D4:3 | G#3:3 B3:2 | E3:5',[['vc',0,.75],['hn',0,.6]],[.9,1]);p.bass(12,8,[.5,.55],{lo:28,sub:.8});p.pad('hn',12,8,[.22,.32],{lo:52,hi:67,n:2});p.pad('choir',12,8,[.14,.3],{lo:57,hi:74,n:3});p.ost('_harp',12,8,'01234 54321',.24,{div:2,lo:45});p.note('_timp',p.at(16),0,47,.26);
 // and the wind again
 p.tune(20,'A4:4 E5:1 | C5:5 | G4:4 C5:1 | E5:5 | F5:3 E5:1 D5:1 | A4:5 | B4:4 A4:1 | G4:5',[['ehorn',0,1.1,{atk:.05}],['solovln',1,.55]],[.95,.7]);p.ost('_harp',20,8,'0.2.1 .3.21',[.38,.26],{div:2,lo:45});p.bass(20,8,[.44,.28],{lo:28,inst:['cb','vc'],sub:.6});p.pad('vla',20,7,[.34,.16],{lo:52,hi:67,n:2});p.note('pipes',p.at(26)-.03,2*p.barLen+.2,52,[.12,.24],{atk:2,rel:2,lp:1300,k:.7});p.note('_glock',p.at(22),0,88,.14);p.note('_glock',p.at(24),0,93,.14);
}};
