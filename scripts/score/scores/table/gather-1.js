// They come in one behind the other. A slow march with a muffled field drum; the tune is one repeated note that cannot bring itself to move.
const {riff,blk}=require('./_kit');
module.exports={id:'gather-1',kind:'bed',key:'Cm',bpm:66,bars:24,loop:[4,24],title:'Take Your Seats',scene:'table',write(p){
 p.harmony(0,[['Cm',2],['Cm/Bb',1],['G/B',1],
  ['Cm',1],['Cm/Bb',1],['Ab',1],['G7sus4',.5],['G',.5],
  ['Cm',1],['Fm/Ab',1],['Dm7b5',1],['G',1],
  ['Eb',1],['Bb/D',1],['Db',1],['Ab/C',1],
  ['Cm',1],['Fm/Ab',1],['Cm/G',1],['G7',1],
  ['Ab',1],['Fm',1],['Dm7b5',1],['G7sus4',.5],['G',.5]]);
 // the feet: low drum on one, answered on three; the snare has a cloth over it
 for(let b=0;b<24;b++){const big=b>=16&&b<20,g=b<4?.34:big?.8:b>=20?.36:.42;
  p.note('_bd',p.at(b),0,54,g);p.note('_bd',p.at(b,2),0,58,g*.6);
  const lo=[4,8,9,16].includes(b)||b<2?48:43;p.note('_timp',p.at(b),0,lo,g*.62);p.note('_timp',p.at(b,2),0,43,g*.38);if(b%4===3){p.note('_timp',p.at(b,3),0,43,g*.4);p.note('_timp',p.at(b,3.5),0,43,g*.5)}}
 p.drum('_snare',2,22,'x.oo x... x.oo x.x. x.oo x... x.oo xoxo',[.44,.5],{note:{lp:1900}});
 p.drum('_snare',16,4,'X.xx X..x X.xx X.xx',.55,{note:{lp:3600}});
 [0,2,4,8,12,16,20].forEach((b,i)=>p.note('bells',p.at(b),0,b===12?63:b===2?58:60,b===16?1:.8,{lp:b===16?0:2600}));
 // bass that walks down to the dominant and has to start again
 p.tune(0,'C2:8 Bb1:4 B1:4 | C2:4 Bb1:4 Ab1:4 G1:4 | C2:4 Ab1:4 D2:4 G1:4 | Eb2:4 D2:4 Db2:4 C2:4 | C2:4 Ab1:4 G1:4 G1:4 | Ab1:4 F2:4 D2:4 G1:4',[['cb',0,.8],['subs',0,.5]],[.44,.6],{});
 p.tune(12,'Eb2:4 D2:4 Db2:4 C2:4 | C2:4 Ab1:4 G1:4 G1:4',[['tuba',0,.5]],[.5,1]);
 // the tune
 const A='C4:1.5 C4:.5 C4:1 D4:1 | Eb4:2.5 D4:.5 C4:1 | Eb4:1.5 Eb4:.5 Ab4:1 G4:1 | F4:1 Eb4:1 D4:2',A2='Eb4:1.5 Eb4:.5 Eb4:1 F4:1 | Ab4:2.5 G4:.5 F4:1 | F4:1.5 F4:.5 Ab4:1 C5:1 | B4:3 G4:1';
 p.tune(4,A,[['bn',0,.85],['vc',-1,.7]],[.75,.85]);
 p.tune(8,A2,[['vc',0,.8],['ehorn',0,.62],['bn',-1,.45]],[.8,.95]);
 p.tune(12,'Bb4:1.5 Bb4:.5 Bb4:1 C5:1 | D5:2.5 C5:.5 Bb4:1 | Ab4:1.5 Ab4:.5 Db5:1 C5:1 | C5:3 Ab4:1',[['hn',-1,.72],['vla',0,.5],['vln',0,.34]],[.8,1]);
 p.tune(16,'Eb5:1.5 Eb5:.5 D5:1 C5:1 | F5:2.5 Eb5:.5 C5:1 | G5:1.5 F5:.5 Eb5:1 D5:1 | D5:2 B4:2',[['vln',0,.72],['hn',-1,.78],['vla',-1,.5],['tbn',-2,.4]],[.95,1.05]);
 p.tune(20,'C5:3 Ab4:1 | Ab4:3 F4:1 | F4:2 Ab4:2 | G4:2 G4:2',[['ehorn',0,.75],['vc',-1,.7]],[.8,.6]);
 // inner voices written out: choir first as a breath, then as a wall
 blk(p,0,'C3+G3:8 C3+G3:4 D3+G3:4',[['vc',0,.55],['vlntr',1,.6]],[.2,.55],{atk:1.2});
 blk(p,4,'G3+Eb4:4 G3+Eb4:4 Ab3+Eb4:4 G3+C4+D4:2 G3+B3+D4:2',[['vla',0,.62]],[.5,.7]);
 blk(p,8,'G3+C4+Eb4:4 Ab3+C4+F4:4 Ab3+C4+D4:4 G3+B3+D4:4',[['ooh',0,.6],['vla',0,.45]],[.55,.85]);
 blk(p,12,'G3+Bb3+Eb4:4 F3+Bb3+F4:4 F3+Ab3+Db4:4 Eb3+Ab3+Eb4:4',[['choir',0,.5],['tbn',0,.26,{lp:1600}]],[.6,.9]);
 blk(p,16,'G3+C4+Eb4+G4:4 Ab3+C4+F4+Ab4:4 G3+C4+Eb4+G4:4 G3+B3+F4+G4:4',[['choir',0,.62]],[.85,1],{atk:.12});
 blk(p,16,'C3+G3:4 C3+F3:4 C3+G3:4 B2+G3:4',[['tbn',0,.5]],[.8,.95],{atk:.1});
 blk(p,20,'Ab3+C4+Eb4:4 Ab3+C4:4 Ab3+D4:4 G3+C4+D4:2 G3+B3+D4:2',[['ooh',0,.55],['vla',0,.45]],[.65,.45]);
 riff(p,'vlasp',12,'G3 . . G3 G3 . G3 . F3 . . F3 F3 . F3 .| F3 . . F3 F3 . F3 . Eb3 . . Eb3 Eb3 . Eb3 .',[.24,.34],{div:2,oct:0});
 p.swell(p.at(16),.3,'M');p.boom(p.at(16),.75,{m:48});p.crash(p.at(16),.24);p.roll(p.at(15,2),p.at(16)-.04,43,[.05,.36]);p.boom(p.at(4),.35,{m:48,gong:.6});p.boom(p.at(20),.4,{m:44});
}};
