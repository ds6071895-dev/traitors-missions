// A chaconne: the same eight steps down the cellar stairs, five times. Each time somebody new is standing on them.
const {riff,blk}=require('./_kit');
module.exports={id:'debate-6',kind:'bed',key:'Gm',bpm:84,meter:3,bars:40,loop:[0,40],title:'Chaconne for Liars',scene:'table',write(p){
 const G=['Gm','D/F#','Bb/F','C/E','Eb','Gm/D','Cm','D'],G4=['Gm','D7/F#','Bb/F','Em7b5','Eb','Gm/D','Ab/C','D'],G5=['Gm','F#dim7','Bb/F','C7/E','Ebmaj7','Gm/D','Am7b5/C','D7'];
 [G,G,G,G4,G5].forEach((g,i)=>p.harmony(i*8,g.map(c=>[c,1])));
 // the stairs
 const B='G2:3 F#2:3 F2:3 E2:3 Eb2:3 D2:3 C2:3 D2:3';
 for(let v=0;v<5;v++){p.tune(v*8,B,[['vcpz',0,1],['cbpz',0,.7]],[.95,.9,.9,1,.9][v]);p.tune(v*8,B,[['cb',0,.55],['subs',0,.4]],[.36,.44,.5,.6,.46][v]);
  p.tune(v*8,'-:2 D2:1 -:2 D2:1 -:2 F2:1 -:2 C2:1 -:2 Bb2:1 -:2 G2:1 -:2 Eb2:1 -:2 C#2:1',[['vcpz',0,.5]],v===3?.7:.5)}
 // 1: a harp answers on the second beat
 riff(p,'_harp',0,'. . D4 . Bb3\' . | . . D4 . A3\' . | . . D4 . Bb3\' . | . . C4 . G3\' . | . . Bb3 . G3\' . | . . Bb3 . G3\' . | . . C4 . G3\' . | . . A3 . F#3\' .',.72);
 // 2: a dulcimer, nervous fingers
 riff(p,'dulc',8,'G3! D4 Bb3 D4 A3\' D4 | F#3! D4 A3 D4 C4\' D4 | F3! D4 Bb3 D4 C4\' D4 | E3! C4 G3 C4 D4\' C4 | Eb3! Bb3 G3 Bb3 C4\' Bb3 | D3! Bb3 G3 Bb3 A3\' G3 | C3! G3 Eb3 G3 A3\' G3 | D3! A3 F#3 A3 C4\' A3',[.55,.66]);
 riff(p,'dulc',16,'G3! . Bb3 . D4\' . | F#3! . A3 . D4\' . | F3! . Bb3 . D4\' . | E3! . G3 . C4\' . | Eb3! . G3 . Bb3\' . | D3! . G3 . Bb3\' . | C3! . Eb3 . G3\' . | D3! . F#3 . A3\' .',.45);
 // 3: the cello says what it thinks, low, with the voices behind it
 p.tune(16,'Bb3:2 A3:1 | A3:2 D3:1 | Bb3:1 C4:1 D4:1 | C4:2 G3:1 | Bb3:2 G3:1 | G3:1 A3:1 Bb3:1 | Eb4:2 C4:1 | A3:2 F#3:1',[['vc',0,1,{lp:2200}]],[.62,.85]);
 blk(p,16,'G3+D4:3 F#3+D4:3 F3+D4:3 G3+C4:3 G3+Bb3:3 G3+Bb3:3 G3+C4:3 F#3+A3:3',[['ooh',0,.42,{lp:1100}]],[.6,.8],{atk:.6,rel:.9});
 // 4: everyone at once, but quietly: running violas, drums under the floor, horns like a closed door
 riff(p,'vlasp',24,'G3! D4 Bb3 D4 G4 D4 | F#3! D4 C4 D4 A4 D4 | F3! D4 Bb3 D4 F4 D4 | G3! D4 Bb3 D4 E4 D4 | G3! Eb4 Bb3 Eb4 G4 Eb4 | G3! D4 Bb3 D4 G4 D4 | Ab3! Eb4 C4 Eb4 Ab4 Eb4 | A3! D4 F#3 D4 A4 D4',[.5,.72]);
 riff(p,'vcsp',24,'G2 G2 . G2 G2 . | F#2 F#2 . F#2 F#2 . | F2 F2 . F2 F2 . | E2 E2 . E2 E2 . | Eb2 Eb2 . Eb2 Eb2 . | D2 D2 . D2 D2 . | C2 C2 . C2 C2 . | D2 D2 . D2 D2 D2',[.55,.75]);
 blk(p,24,'G3+Bb3:3 A3+C4:3 Bb3+D4:3 Bb3+D4:3 Bb3+Eb4:3 Bb3+D4:3 Ab3+Eb4:3 A3+D4:3',[['hn',0,.42,{lp:750}]],[.7,1.1],{atk:.35});
 p.drum('taiko',24,8,'X.....x...x.|X...x.x.....|',.4,{m:38});p.drum('_bd',24,8,'X.......x...',.3,{m:58});p.drum('_tamb',24,8,'....x...x...',.34);
 // 5: up in the rafters, somebody who knew all along
 riff(p,[['celesta',0,.8],['_glock',0,.2]],32,'G6! . D6 . Bb5 . | F#6! . C6 . A5 . | F6! . D6 . Bb5 . | E6! . C6 . Bb5 . | G6! . Eb6 . D6 . | G6! . D6 . Bb5 . | G6! . Eb6 . C6 . | F#6! . D6 . C6 A5',[.62,.5]);
 p.tune(32,'D6:3 | C6:3 | D6:2 Bb5:1 | Bb5:2 G5:1 | G5:3 | Bb5:2 G5:1 | A5:3 | F#5:3',[['solovln',0,1.05]],[.6,.7]);
 riff(p,'_harp',32,'. . D4 . Bb3 . | . . C4 . A3 . | . . D4 . Bb3 . | . . C4 . Bb3 . | . . D4 . Bb3 . | . . Bb3 . G3 . | . . Eb4 . A3 . | . . C4 . F#3 .',.5);
 p.boom(p.at(0),.4,{m:43});p.boom(p.at(24),.5,{m:43});p.swell(p.at(24),.16,'M');p.boom(p.at(32),.35,{m:43});[8,16].forEach(b=>p.note('_bd',p.at(b),0,54,.45));p.note('_logL',p.at(7,2),0,60,.8);p.note('_logL',p.at(15,2),0,60,.8);p.note('_bow',p.at(14),0,60,.35);
}};
