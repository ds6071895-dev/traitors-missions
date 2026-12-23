// Pride of the House: a retreat march for the pipes in three-four. The tune never plays its third, so it cannot tell you
// whether the castle under it is in the major or not. First it is. Then the floor goes down a semitone at a time.
module.exports={id:'work-8',kind:'bed',key:'Dm',meter:3,bpm:104,bars:56,loop:[4,56],title:'Pride of the House',write(p){
 const one='D5:1.5 E5:.5 G5:1 | A5:2 G5:.5 E5:.5 | D5:1.5 C5:.5 A4:1 | C5:2 D5:1 | E5:1.5 D5:.5 C5:1 | A4:1 C5:1 D5:1 | G5:1.5 E5:.5 D5:1 | D5:3';
 const two='A5:1 D6:1.5 C6:.5 | A5:1.5 G5:.5 E5:1 | G5:1 C6:1.5 A5:.5 | G5:2 E5:1 | A5:1 D6:1.5 C6:.5 | A5:1 G5:1 E5:1 | D5:1.5 E5:.5 G5:1 | D5:3';
 const li=s=>s.split(' ').map(n=>[n,1]);
 p.harmony(0,[['D5',4]]);p.harmony(4,li('G/D D Am C C/E F G D'));p.harmony(12,li('D Am/C C C/E D/F# Am G D'));
 p.harmony(20,li('Gm/Bb F/A Bb Ab C/G F Eb Dm'));p.harmony(28,li('Dm Dm/C# Dm/C Bm7b5 Bbmaj7 Gm/Bb A7sus4 A'));
 p.harmony(36,li('Gm F/A Bb Ab C/G F Eb Bb/D'));p.harmony(44,li('Dm F/C Eb Cm/Eb Bbmaj7 F/A Gm A7sus4'));p.harmony(52,[['Eb/D',1],['Dm',1],['A7sus4',1],['D5',1]]);
 const pp={atk:.02,rel:.12};const drone=(b,n,g)=>{p.note('pipes',p.at(b)-.03,n*p.barLen,50,g,{atk:.6,k:.42});p.note('pipes',p.at(b)-.03,n*p.barLen,57,g,{atk:.6,k:.42})};
 const sn='x..x x.xx x.x. | X..x x.x. xxxx';const snare=(b,n,g)=>{p.drum('_snare',b,n,sn,g);};
 // the drones are struck in
 drone(0,4,[.4,1]);snare(1,3,[.2,.5]);p.note('cb',p.at(0),4*p.barLen,38,[.2,.4],{atk:1.2});p.drum('_bd',2,2,'X..',.24,{div:1,m:55});
 // the piper, alone on the wall
 p.tune(4,one,[['pipes',0,1.95,pp]],[.85,1]);p.bass(4,8,[.3,.4],{lo:33,inst:['cb'],sub:.6});p.pad('vla',4,8,[.1,.32],{lo:50,hi:66,n:3});snare(4,8,.5);p.drum('_bd',4,8,'X..',.24,{div:1,m:55});p.drum('taiko',4,8,'x.. x.x',.22,{div:1,m:43});
 // the house comes out to hear, and is proud
 p.tune(12,two,[['pipes',0,1.95,pp],['vln',0,.4]],[.95,1.05]);p.pad('hn',12,8,[.3,.5],{lo:52,hi:69,n:3});p.pad('vla',12,8,.36,{lo:50,hi:66});p.bass(12,8,[.45,.55],{lo:33,sub:.8});p.tune(12,'D3:1 F#3:1 A3:1 | C4:2 A3:1 | G3:1 E3:1 G3:1 | C4:2 G3:1 | F#3:1 A3:1 D4:1 | C4:2 A3:1 | B3:1.5 A3:.5 G3:1 | A3:2 A2:1',[['vc',0,.85],['bn',0,.5]],[.8,1]);snare(12,8,.65);p.drum('_bd',12,8,'X.. X.x',.26,{div:1,m:55});p.drum('taiko',12,8,'x.. x.x',.34,{div:1,m:43});p.swell(p.at(20),.24,'M');
 // the same tune. Look at the floor
 p.boom(p.at(20),.55,{m:46,sub:34});p.tune(20,one,[['pipes',0,1.95,pp],['vln',0,.4]],1);p.pad('tbn',20,8,[.3,.42],{lo:45,hi:62,n:3});p.pad('vlntr',20,8,[.2,.4],{lo:65,hi:79,n:2});p.bass(20,8,[.5,.6],{lo:29,inst:['cb','tuba'],note:{atk:.08}});snare(20,8,.6);p.drum('_bd',20,8,'X.. X.x',.3,{div:1,m:53});p.drum('taiko',20,8,'X.. x.. X.x xx.',.42,{div:2,m:40});
 // the pipes stop. An english horn has half the tune and cannot remember the rest
 p.note('_gong',p.at(28),0,55,.3);p.tune(28,'D4:1.5 E4:.5 F4:1 | A4:3 | D4:1.5 C4:.5 A3:1 | D4:3 | D5:1 C5:.5 A4:.5 F4:1 | G4:3 | D5:1.5 E5:.5 D5:1 | C#5:3',[['ehorn',0,1.3,{atk:.05}],['fl',1,.32]],[.85,1.1]);p.bass(28,8,[.36,.48],{lo:33,inst:['cb','vc'],sub:.8});p.pad('vla',28,8,[.28,.4],{lo:53,hi:67,n:2});p.pad('ooh',30,6,[.1,.28],{lo:57,hi:72,n:2});p.drum('_timp',28,7,'x.. ..x',.24,{div:1,m:38});
 snare(33,3,[.12,.65]);p.roll(p.at(34),p.at(36)-.04,45,[.06,.5]);p.swell(p.at(36),.36,'L');
 // all of it, colours flying, straight down
 p.level=.76;for(const[b,m,s,g]of[[36,43,31,1],[40,43,31,.4],[44,50,26,.8],[48,46,34,.4]]){p.boom(p.at(b),g,{m,sub:s});p.crash(p.at(b),.1+.28*g)}
 p.tune(36,one,[['pipes',0,2.4,pp],['tpt',0,.6],['vln',0,.9],['hn',-1,.85]],1.02);p.tune(44,two,[['pipes',0,2.4,pp],['tpt',0,.62],['vln',0,.95],['hn',-1,.9]],[1.02,1.12]);p.tune(36,'Bb3:2 G3:1 | C4:3 | D4:2 Bb3:1 | Eb4:2 C4:1 | E4:2 C4:1 | C4:1.5 A3:.5 F3:1 | G3:2 Bb3:1 | F3:3 | F3:2 A3:1 | C4:3 | Bb3:2 G3:1 | C4:2 G3:1 | D4:2 A3:1 | C4:2 A3:1 | Bb3:2 G3:1 | A3:2 G3:1',[['tbn',0,.8],['vc',0,.7]],[.9,1.05]);
 p.pad('choir',36,16,[.36,.52],{lo:57,hi:76,n:4,note:{atk:.12}});p.bass(36,16,[.58,.64],{lo:26,inst:['cb','tuba'],note:{atk:.06}});p.ost('vlasp',36,16,'0.12 3.21 0.12',.62,{div:4,lo:55});p.ost('vlnsp',44,8,'0.12 3.21 0.12',.5,{div:4,lo:67});p.ost('vcsp',36,16,'0..0 0.00 0.0.',.62,{div:4,lo:38});
 snare(36,16,.95);p.drum('_bd',36,16,'X.. X.x',.42,{div:1,m:53});p.drum('taiko',36,16,'X..x x.xx x.x. X..x X.x. xxxx',.5,{div:4,m:41,spread:.7});p.level=1;
 // the drones do not mind
 p.note('_gong',p.at(52),0,53,.26);drone(52,4,[1,.7]);p.note('cb',p.at(52),4*p.barLen,38,[.5,.35]);p.note('subs',p.at(52),4*p.barLen,26,[.45,.3]);snare(52,4,[.6,.4]);p.drum('_bd',52,4,'X..',.26,{div:1,m:55});p.tune(52,'Bb3:3 | A3:3 | G3:3 | A3:3',[['vla',0,.6],['hn',0,.4,{lp:1600}]],[1,.6]);
}};
