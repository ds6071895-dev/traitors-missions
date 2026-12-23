// Main titles, fast and heroic-dark: the castle's tune ridden at a gallop.
const K=require('./_kit');
module.exports={id:'title-1',kind:'bed',key:'Dm',bpm:126,bars:48,loop:[8,48],title:'The Castle Rides Out',scene:'title',write(p){K.mix(p,{_bd:0.55,tbn:0.8,hn:1.25,vc:1.2,vcsp:1.3,vlasp:1.3,taiko:0.9,_harp:0.8,ehorn:1.3,all:0.855});
 p.harmony(0,[['Dm',2],['Bb/D',2],['Gm/D',2],['A7sus4',1],['A',1]]);
 p.harmony(8,[['Dm',2],['Bb',2],['F',2],['C',2],['Gm',2],['Dm',2],['Em7b5',2],['A',2]]);
 p.harmony(24,[['Bb',1],['C',1],['Am',1],['Dm',1],['Gm',1],['C7',1],['F',1],['A7',1]]);
 p.harmony(32,[['Gm',1],['A7/G',1],['Bb',1],['C',1],['Dm',1],['E7',1],['F',1],['A7/G',1]]);
 p.harmony(40,[['Dm',2],['Bb',2],['F',2],['Em7b5',1],['A7',1]]);
 // 0-7: before dawn. a D that will not move, embers in the harp, one horn far off
 K.drone(p,'cb',0,8,'D2',[.18,.42]);K.drone(p,'subs',0,8,'D2',[.2,.4]);K.drone(p,'vc',0,6,'D3',[.08,.4]);p.pad('vla',2,4,[.05,.24],{lo:'D3',hi:'D4',n:2});
 p.ost('_harp',0,8,'0.2.3.4. 5.4.3.2.',[.24,.4],{div:4,lo:'D3'});
 p.tune(0,'-:4 | D4:3 E4:1 | F4:4 | -:4 | D4:3 E4:1 | G4:3 A4:1 | A4:4',[['hn',0,.5,{lp:1600}]],[.6,.95]);
 p.tune(2,'D6:1 -:1 A5:1 F5:1 | -:4 | Bb5:1 -:1 G5:1 D5:1',[['_glock',1,.2]],1);
 p.pad('vlntr',4,4,[.04,.5],{lo:'D5',hi:'F6',n:2});p.pad('choir',4,4,[.04,.4],{lo:'A3',hi:'D5'});
 K.pulse(p,'vcsp',4,4,'0.0.0.00',[.16,.55],{lo:'D2'});K.heart(p,p.at(0),.55);K.heart(p,p.at(2),.45);K.heart(p,p.at(4),.5);
 p.drum('_bd',6,2,'x...x... x.x.xxxx',[.3,.75],{m:60});p.roll(p.at(6),p.at(8)-.06,45,[.05,.5]);p.swell(p.at(8)-.1,.42,'L');
 K.run(p,'vlnsp',p.at(8),'A4','A5','A B C# D E F G',p.q*2,[.3,.8]);
 // 8-15: horns take the tune, the strings gallop under it
 p.boom(p.at(8),1,{m:38,sub:26});p.crash(p.at(8),.42);
 p.bass(8,16,[.42,.52],{lo:26});K.pulse(p,'vcsp',8,16,'0.55 0.8.0.55 0.88',[.52,.6],{div:2,lo:'D2'});
 p.ost('vlasp',8,16,'0.12 0.21 0.12 3.21',[.34,.5],{div:4,lo:'F3'});
 const A=K.tr(K.THEMES.castle,-5).split(' | '),h1=A.slice(0,4).join(' | '),h2=A.slice(4).join(' | ');
 p.tune(8,h1,[['hn',0,.78],['vla',0,.34],['vc',-1,.3]],[.8,.95]);
 p.pad('tbn',8,8,[.2,.3],{lo:'A2',hi:'E4',n:2,note:{lp:1800}});
 p.drum('taiko',8,8,'X..x..x. X..x..xx',[.42,.52],{m:41,spread:.5});p.drum('_bd',8,16,'X....... x.....x.',[.5,.62],{m:56});
 // 16-23: the violins rise over it, trumpets answer
 p.boom(p.at(16),.8,{m:43,sub:31});p.crash(p.at(16),.3);
 p.tune(16,h2,[['vln',1,.62],['vln',0,.4],['hn',0,.6],['tbn',-1,.28]],[.9,1.05]);
 p.tune(17,'-:2 D5:1 G5:1 | F5:4 | -:4 | -:2 G4:1 Bb4:1 | D5:4 | C#5:4',[['tpt',0,.3]],.9);
 p.pad('choir',16,8,[.34,.5],{lo:'D4',hi:'G5',n:4,note:{atk:.15}});
 p.ost('vlnsp',16,8,'3210 2321',[.2,.42],{div:4,lo:'D5'});
 p.drum('taiko',16,7,'X..x..x. X.xx..xx',[.5,.62],{m:41,spread:.6});p.drum('taiko',23,1,'Xxxxxxxx',[.45,.7],{m:43,div:2,spread:.7});
 p.roll(p.at(22),p.at(24)-.1,45,[.08,.42]);
 // 24-31: over the loch. the drums stop; the celli sing the other tune
 p.boom(p.at(24),.65,{m:46,sub:34,gong:.6});p.bass(24,8,[.36,.42],{lo:28});
 const B='D4:3 F4:1 | E4:3 G4:1 | C5:3 B4:1 | A4:4 | Bb4:3 A4:1 | G4:3 E4:1 | F4:2 C4:2 | E4:4';
 p.tune(24,B,[['vc',0,.62],['vla',0,.4],['ehorn',0,.22]],[.75,.95]);
 p.ost('_harp',24,8,'0123 4321',[.34,.42],{div:2,lo:'F3'});p.pad('ooh',24,8,[.12,.24],{lo:'F4',hi:'D5'});
 p.tune(25,'-:2 C6:1 G5:1 | E5:4 | -:2 D6:1 A5:1 | D5:4 | -:2 Bb5:1 G5:1 | A5:4 | -:2 G5:1 E5:1',[['fl',0,.26],['_glock',1,.13]],1);
 K.pulse(p,'vcpz',24,8,'0...5.8.',.42,{lo:'E2'});
 // 32-39: it climbs a stair, one chord to the bar
 p.bass(32,8,[.42,.6],{lo:31,inst:['cb','tuba']});K.pulse(p,'vcsp',32,8,'00000000',[.4,.66],{lo:'G2'});
 p.ost('vlasp',32,8,'0121 2321',[.3,.55],{div:4,lo:'D4'});p.ost('vlnsp',36,4,'0123 2321',[.26,.5],{div:4,lo:'A4'});
 p.tune(32,'G4:3 Bb4:1 | A4:3 C#5:1 | Bb4:3 D5:1 | C5:3 E5:1 | D5:3 F5:1 | E5:3 G#5:1 | F5:3 A5:1 | A5:4',[['vln',0,.6],['hn',-1,.6]],[.7,1.1]);
 p.pad('choir',32,8,[.2,.52],{lo:'G3',hi:'E5',n:4});p.drum('_bd',32,8,'X...x... x...x.x.',[.36,.66],{m:58});p.drum('_snare',36,4,'x..xx..x x.xxx.xx',[.1,.34]);
 p.roll(p.at(38),p.at(40)-.08,45,[.06,.6]);p.swell(p.at(40)-.1,.4,'M');
 // 40-47: everybody, the tune in canon with itself
 p.boom(p.at(40),1.1,{m:38,sub:26});p.crash(p.at(40),.5);p.crash(p.at(44),.3);
 p.bass(40,8,[.56,.5],{lo:26,inst:['cb','tuba'],note:{atk:.06}});K.pulse(p,'vcsp',40,8,'0.55 0.8.0.55 0.88',[.64,.5],{lo:'D2'});
 p.ost('vlasp',40,8,'0.12 0.21 0.12 3.21',[.5,.36],{div:4,lo:'F3'});p.ost('vlnsp',40,7,'3210 2321',[.38,.28],{div:4,lo:'D5'});
 const C=A.slice(0,3).join(' | ')+' | Bb4:2 G4:2 | A4:3 C#4:1';
 p.tune(40,C,[['hn',0,.7],['vln',1,.6],['tbn',-1,.4]],[1.05,.9]);
 p.tune(41,'D5:3 E5:1 | F5:2 D5:2 | F5:3 -:1 | F5:2 C5:2 | C5:3 A4:1 | G4:2 -:2',[['tpt',0,.36]],[.95,.8]);
 p.pad('choir',40,8,[.56,.34],{lo:'F4',hi:'A5',n:4,note:{atk:.12}});p.pad('tbn',40,6,[.34,.28],{lo:'F2',hi:'D4',n:2});
 p.drum('taiko',40,7,'X..x..x. X.xx..xx',[.6,.46],{m:41,spread:.6});p.drum('_bd',40,7,'X.....x. x...x.x.',[.64,.5],{m:55});
 p.roll(p.at(47),p.at(48)-.05,45,[.1,.36]);
}};
