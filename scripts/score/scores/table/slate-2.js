// One rhythm, from the first bar to the last. Over a low D that will not move, the tune is handed up the orchestra, each player a step higher than the last.
const {riff,blk}=require('./_kit');
module.exports={id:'slate-2',kind:'bed',key:'Dm',bpm:88,bars:30,loop:[2,30],title:'One by One',scene:'slate',write(p){
 p.harmony(0,[['Dm',4],['Eb/D',1],['Dm',1],['Dm',1],['Gm/D',1],['Eb/D',1],['A/D',1],['Bb/D',1],['Eb/D',1],['C#dim7/D',1],['Dm',1],['Gm/D',1],['Ab/D',1],['A/D',1],['Bb/D',1],['Bdim7/D',1],['C/D',1],['C#dim7/D',1],['A7/D',1],['Dm',1],['Eb/D',1],['Gm/D',1],['A7/D',1],['Dm',1],['Eb/D',1],['Bb/D',1],['A7/D',1]]);
 const lv=b=>b<2?.5:b<6?.55:b<10?.62:b<14?.72:b<18?.82:b<22?.95:b<26?1.12:.85-.08*(b-26);
 for(let b=0;b<30;b++){const g=lv(b),has=p.chordAt(b).c.pcs.includes(9),R=s=>has?s:s.replace(/A2/g,'D3');
  p.drum('_snare',b,1,b%2?'X.oo x.x. X.oo xooo':'X.oo x.x. X.oo x.x.',1.05*g,{note:{lp:b<14||b>=26?2600:5000}});
  riff(p,[['vcpz',0,1],['_harp',0,.5]],b,R(b%2?'D2! . D2 D2 A2 . D3 . D2! . D2 D2 A2 A2 D3 A2':'D2! . D2 D2 A2 . D3 . D2! . D2 D2 A2 . D3 .'),.62*g,{div:4});
  if(b>=14&&b<26)riff(p,'vcsp',b,R('D2! . D2 D2 A2 . D3 . D2! . D2 D2 A2 . D3 .'),.62*g,{div:4});
  if(b>=6)p.ost('vlapz',b,1,'0.12 1.2. 0.12 1.2.',.4*g,{div:4,lo:57});
  p.note('_timp',p.at(b),0,38,.4*g);if(b>=10)p.note('_timp',p.at(b,2),0,b%4===1&&has?45:38,.3*g);p.note('_bd',p.at(b),0,55,.3*g);if(b>=18&&b<26){p.note('_bd',p.at(b,1.5),0,62,.34*g);p.note('_bd',p.at(b,2),0,57,.4*g);p.note('_bd',p.at(b,3.5),0,64,.34*g)}}
 p.tune(0,'D2:120',[['cb',0,.5]],1);p.note('subs',p.at(0),p.barLen*18,38,[.26,.36]);p.note('subs',p.at(18),p.barLen*8,38,[.4,.46]);p.note('subs',p.at(26),p.barLen*4,38,[.4,.26]);
 p.tune(18,'D2:16 | D2:16',[['tuba',0,.46],['tbn',0,.3]],[.8,1]);
 p.tune(2,'D4:1.5 Eb4:.5 D4:1 A3:1 | D4:1.5 Eb4:.5 F4:2 | G4:1.5 F4:.5 Eb4:1 G4:1 | F4:2 D4:2',[['cl',0,.72]],[.8,.95]);
 p.tune(6,'F4:1.5 G4:.5 F4:1 D4:1 | G4:1.5 A4:.5 Bb4:2 | Bb4:1.5 A4:.5 G4:1 Bb4:1 | A4:2 C#5:1 A4:1',[['ehorn',0,.85],['cl',-1,.3]],[.85,1]);
 p.tune(10,'Bb4:1.5 C5:.5 Bb4:1 F4:1 | Bb4:1.5 C5:.5 Eb5:2 | E5:1.5 D5:.5 C#5:1 E5:1 | F5:2 D5:2',[['hn',-1,.72,{lp:3000}],['fl',0,.5],['vla',0,.4]],[.85,1]);
 p.tune(14,'G4:1.5 A4:.5 Bb4:1 D5:1 | Ab4:1.5 Bb4:.5 C5:1 Eb5:1 | A4:1.5 B4:.5 C#5:1 E5:1 | Bb4:1.5 C5:.5 D5:1 F5:1',[['vln',0,.72],['vln',1,.34],['hn',-1,.6]],[.85,1.1]);
 p.tune(18,'B4:1.5 D5:.5 F5:1 Ab5:1 | C5:1.5 E5:.5 G5:2 | C#5:1.5 E5:.5 G5:1 Bb5:1 | A5:3 C#5:1',[['vln',0,.8],['vla',-1,.6],['tpt',0,.4]],[.95,1.15]);
 p.tune(22,'D5:1.5 Eb5:.5 D5:1 A4:1 | D5:1.5 Eb5:.5 G5:2 | G5:1.5 F5:.5 D5:1 Bb4:1 | A4:1.5 C#5:.5 E5:1 G5:1',[['tpt',0,.55],['hn',-1,.8],['vln',0,.6],['vln',1,.5]],[1,1.05]);
 p.tune(22,'D3:1.5 Eb3:.5 D3:1 A2:1 | D3:1.5 Eb3:.5 G3:2 | G3:1.5 F3:.5 D3:1 Bb2:1 | A2:1.5 C#3:.5 E3:1 G3:1',[['tbn',0,.62]],[1,1.05]);
 p.tune(26,'F4:1.5 G4:.5 F4:1 D4:1 | Eb4:1.5 F4:.5 G4:2 | F4:1.5 Eb4:.5 D4:1 Bb3:1 | A3:2 C#4:2',[['ehorn',0,.7],['vc',-1,.7]],[.95,.7]);
 // the wall behind: voices in close harmony, sliding up
 blk(p,10,'F3+Bb3+D4:4 G3+Bb3+Eb4:4 G3+Bb3+E4:4 A3+D4+F4:4 Bb3+D4+G4:4 C4+Eb4+Ab4:4 C#4+E4+A4:4 D4+F4+Bb4:4 D4+F4+Ab4+B4:4 E4+G4+C5:4 E4+G4+Bb4+C#5:4 E4+G4+A4+C#5:4 D4+F4+A4+D5:4 Eb4+G4+Bb4+Eb5:4 D4+G4+Bb4+D5:4 C#4+E4+G4+A4:4',[['choir',0,.46]],[.4,1.15],{atk:.25});
 blk(p,26,'D4+F4+A4:4 Eb4+G4+Bb4:4 D4+F4+Bb4:4 C#4+E4+A4:4',[['ooh',0,.44]],[.9,.45]);
 blk(p,18,'F3+Ab3+B3:4 G3+C4+E4:4 G3+Bb3+C#4:4 G3+A3+C#4:4 F3+A3+D4:4 G3+Bb3+Eb4:4 G3+Bb3+D4:4 G3+A3+C#4:4',[['hn',0,.4],['tbn',0,.28]],[.8,1.05],{atk:.12});
 p.boom(p.at(0),.4,{m:38});p.swell(p.at(18),.22,'M');p.swell(p.at(22),.4,'L');p.boom(p.at(22),.8,{m:38});p.crash(p.at(22),.3);p.boom(p.at(26),.5,{m:38});p.roll(p.at(21),p.at(22)-.05,45,[.1,.5]);p.note('_tri',p.at(2),0,60,.2);
}};
