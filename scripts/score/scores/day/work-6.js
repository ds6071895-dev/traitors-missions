// Ride for the Causeway: the tide is coming in and somebody must cross first. Strings at the gallop, one big open-hearted tune
// that lands on the wrong side of the world (D flat), a lone horn out on the sand, and the whole castle behind.
module.exports={id:'work-6',kind:'bed',key:'Cm',bpm:156,bars:60,loop:[4,60],title:'Ride for the Causeway',write(p){
 const M=[['Cm',2],['Bb/D',2],['Eb',2],['Ab',2],['Fm',2],['Db/F',2],['G7sus4',2],['G',2]];
 p.harmony(0,[['Cm',4]]);p.harmony(4,[['Cm',2],['Ab/C',2],['Fm',2],['G/B',2]]);p.harmony(12,M);p.harmony(28,[['Abm',2],['Eb/G',2],['Am7b5',2],['G7',2]]);p.harmony(36,M);p.harmony(52,[['Cm',2],['Ab/C',2],['Fm6',2],['G',2]]);
 const ride='C5:3 D5:1 | Eb5:2 G5:2 | F5:3 D5:1 | Bb4:4 | G5:3 Ab5:1 | Bb5:2 G5:2 | C6:3 Bb5:1 | Ab5:2 Eb5:2 | Ab5:3 G5:1 | F5:2 C5:2 | F5:3 Eb5:1 | Db5:2 Ab5:2 | G5:3 F5:1 | D5:2 C5:2 | B4:4 | D5:2 G5:2';
 const gal=(b,n,g,o={})=>{p.ost('vcsp',b,n,'0.00 0.00 0.00 0.12',g,{div:4,lo:38,accent:[1.25,.7,.8,.75],...o});p.ost('cbsp',b,n,'0... 0... 0... 0...',g,{div:4,lo:28})};
 // hoofs on wet sand
 gal(0,4,[.28,.55]);p.note('_bdrub',p.at(0),0,60,.3);p.drum('taiko',2,2,'x..x x..x x..x x.xx',[.1,.32],{m:42});p.note('vlntr',p.at(1),3*p.barLen,79,[.05,.22],{atk:1.5});
 // the low road
 gal(4,8,[.42,.6]);p.tune(4,'C3:3 Eb3:1 | G3:3 F3:1 | Eb3:3 C3:1 | Ab2:4 | F3:3 G3:1 | Ab3:2 C4:2 | B3:3 G3:1 | D4:4',[['vc',0,1],['hn',0,.75],['bn',0,.6]],[.8,1.05]);p.ost('vlasp',4,8,'..12 ..12 ..12 ..32',[.35,.6],{div:4,lo:55});p.drum('taiko',4,8,'X... ..x. x... ..xx',[.28,.4],{m:42});p.drum('_snare',8,4,'x.xx x.xx x.xx x.xx',[.14,.4]);p.bass(4,8,[.3,.45],{lo:33,sub:.6});p.swell(p.at(12),.26,'L');
 // the tune, on the violins, in the saddle
 p.boom(p.at(12),.5,{m:48,sub:36});gal(12,16,[.62,.72]);p.tune(12,ride,[['vln',0,1.05],['vla',0,.6]],[.85,1.08]);p.bass(12,16,[.42,.55],{lo:29,sub:.7});p.pad('hn',12,16,[.16,.42],{lo:51,hi:67,n:3});p.ost('vlasp',12,16,'2.10 2.10 2.10 2.31',[.4,.55],{div:4,lo:55});
 p.drum('taiko',12,16,'X... ..x. x... ..xx',[.34,.46],{m:42});p.drum('_snare',20,8,'x.xx x.xx x.xx x.xx',[.2,.42]);p.tune(14,'-:2 F5:.25 G5:.25 A5:.25 Bb5:.25 C6:.25 D6:.25 Eb6:.25 F6:.25 | -:4 | -:4 | -:4 | -:2 G5:.25 Ab5:.25 Bb5:.25 C6:.25 D6:.25 Eb6:.25 F6:.25 G6:.25',[['fl',0,.6,{atk:.01,rel:.1}]],1);p.tune(25,'G3:4 | B3:3 G3:1 | D4:4',[['tbn',0,.55]],[.5,.95]);p.roll(p.at(26),p.at(28)-.05,43,[.05,.36]);p.swell(p.at(28),.28,'M');
 // alone on the sand, the water round the horse's feet
 p.boom(p.at(28),.5,{m:44,sub:32});p.tune(28,'Eb4:3 Db4:1 | B3:4 | Bb3:3 C4:1 | Eb4:4 | C4:3 D4:1 | Eb4:2 G4:2 | F4:3 D4:1 | B3:2 D4:2',[['hn',0,1,{send:1}]],[.8,1.05]);p.ost('_harp',28,8,'0123 4543 2345 4321',[.18,.34],{div:4,lo:44});p.pad('vlntr',28,8,[.12,.42],{lo:63,hi:80,n:3});p.pad('ooh',28,8,[.12,.3],{lo:55,hi:70,n:2});p.bass(28,8,[.4,.55],{lo:31});p.drum('taiko',28,6,'x... .... ..x. ....',.24,{m:40});
 p.tune(29,'-:2 Eb6:.25 B5:.25 Ab5:.25 Eb5:.25 B5:.25 Ab5:.25 Eb5:.25 B4:.25 | -:4 | -:2 Bb5:.25 G5:.25 Eb5:.25 Bb4:.25 Eb5:.25 G5:.25 Bb5:.25 Eb6:.25',[['cl',0,.5,{atk:.01,rel:.1}],['fl',0,.55,{atk:.01,rel:.1}]],1);gal(32,4,[.25,.75]);p.drum('_snare',33,3,'x.xx x.xx x.xx x.xx',[.12,.6]);p.drum('_bd',34,2,'x..x x.x. x.xx xxxx',[.12,.3],{m:60});p.roll(p.at(34),p.at(36)-.04,43,[.06,.5]);p.swell(p.at(36),.36,'L');
 // everyone
 p.level=.76;for(const[b,g]of[[36,1],[40,.45],[44,.8],[48,.45]]){p.boom(p.at(b),g,{m:b===44?41:48,sub:b===44?29:36});p.crash(p.at(b),.36*g+.06)}
 p.tune(36,ride,[['vln',0,1.05],['hn',-1,1],['tpt',0,.68],['vla',0,.7]],[.95,1.1]);gal(36,16,.8);p.ost('vlasp',36,16,'2.10 2.10 2.10 2.31',.7,{div:4,lo:55});p.ost('vlnsp',36,16,'0123 2101 2343 2123',[.42,.55],{div:4,lo:67});
 p.pad('choir',36,16,[.34,.5],{lo:60,hi:77,n:3,note:{atk:.15}});p.bass(36,16,[.55,.62],{lo:29,inst:['cb','tuba'],note:{atk:.06}});p.tune(36,'G3:4 | C4:3 G3:1 | F3:4 | D3:4 | G3:4 | Bb3:4 | Ab3:4 | C4:3 Bb3:1 | Ab3:4 | F3:4 | Ab3:4 | F3:2 Ab3:2 | C4:4 | G3:4 | G3:4 | B3:2 D4:2',[['tbn',0,.8],['vc',0,.7]],[.85,1.05]);
 p.drum('taiko',36,16,'X..x ..x. X.x. x.xx',.6,{m:41,spread:.7});p.drum('_bd',36,16,'X... ..x. X... ....',.25,{m:55});p.drum('_snare',36,16,'x.xx X.xx x.xx X.xx',.5);p.drum('_tamb',44,8,'x.xx x.xx x.xx x.xx',.3);p.level=1;
 // across; the sea shuts behind. Hoofs again
 p.boom(p.at(52),.8,{m:48,sub:36});p.crash(p.at(52),.24);gal(52,8,[.7,.55]);p.tune(52,'C5:4 | -:2 G4:1 C5:1 | Eb5:4 | C5:4 | D5:3 C5:1 | Ab4:4 | B4:4 | G4:4',[['vln',0,.8],['vla',-1,.6]],[1,.6]);p.pad('hn',52,8,[.38,.14],{lo:51,hi:67,n:2});p.bass(52,8,[.48,.32],{lo:33,sub:.7});p.drum('taiko',52,8,'X... ..x. x... ..xx',[.42,.24],{m:42});
}};
