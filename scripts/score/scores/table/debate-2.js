// A real fugue for plucked strings: one voice makes an accusation, the next repeats it a fifth higher, and by the end four people are talking over each other (stretto).
const {riff,blk}=require('./_kit');const {tr}=require('../../orch');
const up=(s,n)=>s.replace(/([A-G][b#]?-?\d)([!']?)/g,(m,a,x)=>tr(a+':1',n).split(':')[0]+x);
module.exports={id:'debate-2',kind:'bed',key:'Gm',bpm:108,bars:36,loop:[0,36],title:'Fugue for Accusers',scene:'table',write(p){
 p.harmony(0,[['Gm',2],['Dm',2],['Gm',2],['Dm',2],['Gm',.5],['C7',.5],['F',.5],['Bb',.5],['Eb',.5],['Am7b5',.5],['D7',1],['Bb',2],['Cm',2],['Ab',1],['Eb/G',1],['D/F#',1],['D7',1],['Gm',4],['Cm',4],['Gm/D',1],['C#dim7/D',1],['Cm/D',1],['D7',1],['Gm',3],['D',1]]);
 const S='G3! . D3 . Eb3 D3 . C#3 | D3! . G3 A3 Bb3 A3 G3 F#3',C='. Bb3 . Bb3 G3 . A3 . | . Bb3 . C4 D4 C4 Bb3 A3';
 // exposition
 riff(p,'vlapz',0,S,.9);
 riff(p,'vlnpz',2,up(S,7),1.05);riff(p,'vlapz',2,up(C,-5),.6);
 riff(p,'vcpz',4,up(S,-12),1);riff(p,'vlnpz',4,up(C,12),.6);riff(p,'vlapz',4,'D4 . . D4 . . D4 . | . D4 . . D4 . D4 .',.42);
 riff(p,[['cbpz',0,1],['vcpz',1,.45]],6,up(S,-17),1);riff(p,'vlapz',6,up(C,-5),.62);riff(p,'vlnpz',6,'A4 . . A4 . . F4 . | . F4 . . D5 . A4 .',.42);
 // the tail of it chased round the circle of fifths
 riff(p,'vcpz',8,'G2! . A2 Bb2 C3! . D3 E3 | F3! . G3 A3 Bb3! . A3 G3 | Eb3! . F3 G3 A2! . C3 Eb3 | D3! . D3 . D2 . F#2 A2',.85);
 riff(p,'vlnpz',8,'. D5 C5 Bb4 . E5 D5 C5 | . C5 Bb4 A4 . F5 D5 Bb4 | . Bb4 G4 Eb4 . Eb5 C5 A4 | . A4 C5 D5 F#5 D5 C5 A4',[.75,.95]);
 riff(p,'vlapz',8,'Bb3 . D4 . Bb3 . C4 . | A3 . C4 . D4 . Bb3 . | G3 . Bb3 . C4 . A3 . | F#3 . A3 . C4 . D4 .',.5);
 // in the major it sounds almost innocent; then it does not
 riff(p,'vlnpz',12,'Bb4! . F4 . G4 F4 . E4 | F4! . Bb4 C5 D5 C5 Bb4 A4',1.1);riff(p,'vcpz',12,'Bb2 . D3 D3 Bb2 . C3 . | F2 . D3 Eb3 F3 Eb3 D3 C3',.6);riff(p,'_harp',12,'Bb2 . F3 . D4 . F4 . | Bb2 . F3 . D4 . Bb4 .',.3);
 riff(p,'vcpz',14,'C3! . G2 . Ab2 G2 . F#2 | G2! . C3 D3 Eb3 D3 C3 B2',1);riff(p,'vlnpz',14,up(C,17),.62);riff(p,'_harp',14,'C3 . G3 . Eb4 . G4 . | C3 . G3 . Eb4 . C5 .',.3);
 riff(p,'vlnpz',16,'C5! . Ab4 . Eb5 . C5 . | Bb4! . G4 . Eb5 . Bb4 . | A4! . F#4 . D5 . A4 . | C5! . A4 . F#4 . D4 .',.6);
 riff(p,'vlapz',16,'. Eb4 . C4 . Ab3 . C4 | . Eb4 . Bb3 . G3 . Bb3 | . D4 . A3 . F#3 . A3 | . F#4 . C4 . A3 . F#3',.5);
 riff(p,'vcpz',16,'Ab2! . Eb3 . C3 . Eb3 . | G2! . Eb3 . Bb2 . Eb3 . | F#2! . D3 . A2 . D3 . | D2! . A2 . D3 . C3 .',.8);
 // stretto: each comes in before the last has finished
 riff(p,'vcpz',20,up(S,-12)+' | G2 . D2 . Eb2 D2 . C#2 | D2 . D2 . D2 . D2 .',1);riff(p,'vlapz',21,S+' | D4 . . D4 Bb3 . G3 .',.95);riff(p,'vlnpz',22,up(S,12),1.15);riff(p,'cbpz',23,'G2! . D2 . Eb2 D2 . C#2',1);
 riff(p,'vcpz',24,up(S,-7)+' | C3 . G2 . Ab2 G2 . F#2 | G2 . G2 . G2 . G2 .',1);riff(p,'vlapz',25,up(S,5)+' | G3 . . G3 Eb4 . C4 .',.95);riff(p,'vlnpz',26,up(S,17),1.15);riff(p,'cbpz',27,'C3! . G2 . Ab2 G2 . F#2',1);
 riff(p,'vlnpz',28,'D5! . Bb4 . G4 . Bb4 D5 | E5! . C#5 . Bb4 . G4 E4 | Eb5! . C5 . G4 . C5 Eb5 | D5! C5 A4 F#4 D4 . . .',[.8,.6]);
 riff(p,'vlapz',28,'. G3 . Bb3 . D4 . Bb3 | . G3 . Bb3 . C#4 . Bb3 | . G3 . C4 . Eb4 . C4 | . F#3 . A3 . C4 . .',[.6,.5]);
 riff(p,[['cbpz',0,1],['vcpz',0,.7]],28,'D2! . . D2 . . D2 . | D2! . . D2 . . D2 . | D2! . . D2 . . D2 . | D2! . . D2 . . D2 .',[.9,.7]);
 // and then only the first voice, further down, still sure
 riff(p,[['vcpz',0,1],['cbpz',0,.5]],32,up(S,-12),.72);riff(p,'vcpz',34,'G2 . . D2 . . G2 . | F#2 . . A2 . . D3 C3',.55);riff(p,'vlnpz',34,'. . D5 . . . Bb4 . | . . . . A4 . . .',.35);
 // under it: a pulse in the floor, and later a held breath of voices
 p.bass(4,28,[.2,.32],{lo:31,sub:.8,inst:'cb'});p.bass(32,4,.28,{lo:31});
 blk(p,16,'Eb4+Ab4:4 Eb4+G4:4 D4+F#4:4 C4+F#4:4 Bb3+D4+G4:16 C4+Eb4+G4:16 Bb3+D4+G4:4 Bb3+C#4+G4:4 C4+Eb4+G4:4 A3+C4+F#4:4',[['ooh',0,.3]],[.3,.9],{atk:.9,rel:1.1});
 blk(p,20,'D6:16 Eb6:16 D6:16',[['vlntr',0,.32]],[.4,.9],{atk:1.5,rel:1.5});
 for(let b=0;b<36;b++){const g=b>=20&&b<32?.8:.5;p.note('_logL',p.at(b,1),0,60,.95*g);p.note('_logH',p.at(b,3),0,60,.95*g);if(b>=8&&b<32){p.note('_bd',p.at(b),0,58,.3*g+.03);p.note('_bd',p.at(b,2.5),0,62,.18*g)}}
 for(let b=20;b<32;b++)p.note('_tamb',p.at(b,3.5),0,60,.24);
 p.boom(p.at(0),.4,{m:43});p.boom(p.at(20),.45,{m:43});p.swell(p.at(20),.14,'M');p.note('_glock',p.at(33,3),0,86,.4);p.note('_glock',p.at(35,2),0,81,.34);
}};
