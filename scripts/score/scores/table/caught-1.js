// It WAS a Traitor. The castle's own tune, which has been in the minor all night, throws the shutters open in G major.
const {riff,blk}=require('./_kit');
module.exports={id:'caught-1',kind:'bed',key:'G',bpm:148,bars:48,loop:[0,48],title:'The Castle Wins',scene:'caught',write(p){p.level=.74;
 const A=[['G',2],['Em',2],['Bm',2],['F',2],['C',2],['G/B',2],['Am7',2],['D7',2]];
 p.harmony(0,[...A,['Eb',2],['Bb/D',2],['C',2],['D7sus4',1],['D7',1],...A,['Eb',2],['F',2],['C/E',1],['Cm/Eb',1],['D7sus4',1],['D7',1]]);
 const TH='G4:3 A4:1 B4:2 A4:1 G4:1 | B4:3 C5:1 B4:2 G4:2 | D5:3 C5:1 B4:2 D5:2 | C5:3 B4:1 A4:4 | E5:3 D5:1 C5:2 E5:2 | D5:3 C5:1 B4:4 | C5:2 B4:2 A4:2 E5:2 | D5:5 C5:1 A4:1 F#4:1';
 const full=[[0,16,.84],[24,16,1.04],[40,8,1.1]];
 for(const[b,n,g]of full){p.ost('vcsp',b,n,'0020 1020',.52*g,{div:2,lo:43});p.ost('vlasp',b,n,'0121 3121',.42*g,{div:2,lo:59});p.ost('vlnsp',b,n,'3231 2321',.36*g,{div:4,lo:67});
  p.bass(b,n,.44*g,{lo:28,inst:['cb','tuba'],sub:.8,note:{atk:.06}});}
 // the tune: horns, then with trumpets and the high strings
 p.tune(0,TH,[['hn',-1,.86],['vln',0,.44],['vla',0,.34],['tbn',-1,.32]],[.9,1]);
 p.tune(24,TH,[['tpt',0,.5],['hn',-1,.8],['vln',1,.52],['vln',0,.34]],[.95,1.08]);
 // underneath, somebody laughing: an answering line in the celli and trombones the second time
 p.tune(24,'B3:2 D4:2 G3:4 | G3:2 B3:2 E3:4 | F#3:2 B3:2 D4:4 | A3:2 C4:2 F4:4 | G3:2 C4:2 E4:4 | D4:2 G3:2 B3:4 | A3:4 G3:4 | F#3:2 A3:2 C4:4',[['tbn',0,.5],['vc',0,.5]],[.8,1]);
 blk(p,0,'G3+B3+D4:8 G3+B3+E4:8 F#3+B3+D4:8 F3+A3+C4:8 G3+C4+E4:8 G3+B3+D4:8 G3+A3+E4:8 F#3+A3+C4+D4:8',[['choir',0,.46]],[.66,.82],{atk:.12});
 blk(p,0,'G2+D3:8 E2+B2:8 B2+F#3:8 F2+C3:8 C3+G3:8 B2+G3:8 A2+E3:8 D3+A3:8',[['tbn',0,.42]],.95,{atk:.05});
 blk(p,24,'D4+G4+B4:8 E4+G4+B4:8 D4+F#4+B4:8 C4+F4+A4:8 E4+G4+C5:8 D4+G4+B4:8 E4+G4+A4:8 D4+F#4+A4+C5:8',[['choir',0,.54]],[.95,1.05],{atk:.12});
 blk(p,24,'G2:8 E2:8 B2:8 F2:8 C3:8 B2:8 A2:8 D3:8',[['tbn',0,.5]],1,{atk:.05});
 // a breath in the middle: harp and flute running down the stairs to tell everyone
 p.tune(16,'G5:1 Eb5:1 Bb4:1 Eb5:1 G5:1.5 F5:.5 Eb5:2 | F5:1 D5:1 Bb4:1 D5:1 F5:1.5 Eb5:.5 D5:2 | E5:1 C5:1 G4:1 C5:1 E5:1.5 D5:.5 C5:1 E5:1 | D5:2 G5:2 F#5:2 A5:2',[['fl',0,.7],['vln',0,.36]],[.62,1.1]);
 riff(p,'_harp',16,'Eb3 G3 Bb3 Eb4 G4 Eb4 Bb3 G3 | Eb3 G3 Bb3 Eb4 G4 Eb4 Bb3 G3 | D3 F3 Bb3 D4 F4 D4 Bb3 F3 | D3 F3 Bb3 D4 F4 D4 Bb3 F3 | C3 E3 G3 C4 E4 C4 G3 E3 | C3 E3 G3 C4 E4 C4 G3 E3 | D3 G3 A3 C4 D4 G4 A4 C5 | D3 F#3 A3 C4 D4 F#4 A4 C5',[.17,.3]);
 p.ost('vlnpz',16,8,'0.1. 2.1.',.42,{div:2,lo:62});p.ost('vcpz',16,8,'0..0 ..2.',.5,{div:2,lo:43});p.bass(16,8,[.24,.42],{lo:28});p.ost('vlasp',20,4,'0121 0121',[.2,.5],{div:4,lo:60});
 blk(p,16,'G3+Bb3+Eb4:8 F3+Bb3+D4:8 G3+C4+E4:8 G3+C4+D4:4 F#3+C4+D4:4',[['hn',0,.42,{lp:2200}]],[.36,1.1],{atk:.2});
 // and over the top
 p.tune(40,'G5:3 F5:1 Eb5:2 Bb4:2 | A5:3 G5:1 F5:2 C5:2 | G5:3 E5:1 | G5:2 Eb5:2 | D5:1 G5:1 A5:2 | F#5:2 A5:1 F#5:1',[['vln',0,.6],['vln',1,.4],['tpt',0,.5],['hn',-1,.8]],[1,1.1]);
 blk(p,40,'G3+Bb3+Eb4+G4:8 A3+C4+F4+A4:8 G3+C4+E4+G4:4 G3+C4+Eb4+G4:4 G3+C4+D4+G4:4 F#3+C4+D4+A4:4',[['choir',0,.56]],[.95,1.1],{atk:.1});blk(p,40,'Eb3+Bb3:8 F3+C4:8 E3+C4:4 Eb3+C4:4 D3+A3:4 D3+A3:4',[['tbn',0,.46]],1.05,{atk:.05});
 // drums: a gallop with a skip in it
 const D='X..x x.x. X.xx x.x. | X..x x.x. x.xx X.xx';for(const[b,n,g]of full){p.drum('_bd',b,n,D,.32*g,{m:60,spread:.7});p.drum('taiko',b,n,'X... ..x. X... x... | X... ..x. ..x. X.x.',.5*g,{m:40});p.drum('_snare',b,n,'..x. X..x ..x. X... | ..x. X..x ..x. X.xx',.3*g);p.drum('_tamb',b,n,'x.xx X.xx x.xx X.xx',.3*g)}
 p.drum('_snare',20,4,'o.o. o.o. o.o. o.o. | o.o. oooo o.o. oooo | x.x. xxxx x.x. xxxx | xxxx xxxx xxxx XXXX',[.2,.5]);p.drum('_bd',16,8,'X... .... .... ....',.3,{m:56});
 for(const[b,m]of[[0,43],[2,40],[4,47],[6,41],[8,48],[10,47],[12,45],[14,50]])for(const o of[0,24]){p.note('_timp',p.at(o+b),0,m,.55);p.note('_timp',p.at(o+b,3),0,m,.36);p.note('_timp',p.at(o+b+1),0,m,.42)}
 p.boom(p.at(0),.9,{m:43});p.crash(p.at(0),.42);p.crash(p.at(8),.26);p.boom(p.at(16),.4,{m:51});p.boom(p.at(24),1,{m:43});p.crash(p.at(24),.46);p.crash(p.at(32),.3);p.boom(p.at(40),.8,{m:51});p.crash(p.at(40),.36);p.swell(p.at(24)-.04,.4,'L');p.swell(p.at(48)-.04,.3,'M');p.roll(p.at(22),p.at(24)-.05,50,[.08,.6]);p.roll(p.at(46),p.at(48)-.05,50,[.2,.5]);
 [[0,'G5'],[4,'D5'],[8,'C5'],[24,'G5'],[28,'D5'],[32,'C5'],[40,'Eb5'],[42,'F5']].forEach(([b,n])=>p.note('bells',p.at(b),0,n,.7));p.note('_belltree',p.at(24),0,60,.4);
}};
