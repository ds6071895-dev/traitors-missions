// Almost nothing: a heartbeat, a sine in the floor, one violin note so high it might be in your own ear. The heart gets faster and then pretends it did not.
const {riff,blk}=require('./_kit');
module.exports={id:'debate-4',kind:'bed',key:'Em',bpm:60,bars:20,loop:[0,20],title:'Under the Ribs',scene:'table',write(p){
 p.harmony(0,[['Em',2],['C/E',2],['Am/E',2],['D#dim7/E',2],['Em/G',2],['Cmaj7',2],['F',2],['Am',2],['B7sus4',2],['B',2]]);
 // lub-dub. every beat and a bit when it matters
 const beat=(t,g)=>{g*=.68;p.note('_bd',t,0,52,g);p.note('_bd',t+.27,0,57,g*.62);p.note('_sub',t,0,28,g*.42)};
 for(let b=0;b<20;b++){const w=b<8?[0,2]:b<10?[0,1.5,3]:b<16?[0,1,2,3]:b<18?[0,1.5,3]:[0,2];const g=b<8?.62:b<10?.7:b<16?.74+.025*(b-10):b<18?.74:.62;w.forEach((x,i)=>beat(p.at(b,x),g*(i?.86:1)))}
 p.tune(0,'E1:32 G1:8 C2:8 F1:8 A1:8 B1:16',[['subs',0,.8],['cb',0,.5]],[.36,.46]);
 // breath of low strings: two notes, a sigh
 p.tune(0,'-:2 B2:4 -:2 | -:2 C3:3 B2:1 -:2 | -:2 C3:3 A2:1 -:2 | -:2 C3:3 A2:1 -:2',[['vc',0,.75,{lp:1000}],['vla',1,.4,{lp:900}]],[.6,.95],{});
 p.tune(8,'-:2 B2:3 E3:1 -:2 | -:2 E3:3 B2:1 -:2 | -:2 C3:3 F3:1 -:2 | -:2 E3:3 C3:1 -:2 | -:2 E3:4 -:2 | -:2 D#3:4 -:2',[['vc',0,.8,{lp:1200}],['vla',1,.42,{lp:1000}],['hn',0,.22,{lp:500}]],[.85,1]);
 // the note in your ear: it leans on its neighbour and comes back
 blk(p,0,'B6:8 C7:8 C7:8 C7:8 B6:8',[['solovln',0,.6]],[.35,.6],{atk:2.4,rel:2.2});
 blk(p,0,'E6:16 E6:8 F#6:8 E6:8 E6:8 F6:8 E6:8 E6:8 D#6:8',[['vln',0,.32]],[.5,.9],{atk:2,rel:2});
 blk(p,10,'B5+G6:8 A5+C6:8 C6+A6:8 A5+B5:8 F#5+B5:8',[['vlntr',0,.3]],[.5,.7],{atk:2,rel:2});
 // harp and glass, a drip in another room
 [[1,1,'E3'],[1,1.5,'B5'],[3,1,'E3'],[3,2.5,'G5'],[5,1,'A3'],[5,1.5,'C6'],[7,1,'D#3'],[7,2.5,'F#5'],[9,.5,'G3'],[9,1,'E6'],[11,.5,'C3'],[11,1,'B5'],[12,2.5,'F3'],[13,.5,'C6'],[13,1,'A5'],[14,2.5,'A3'],[15,.5,'E6'],[15,1,'C6'],[17,1,'A5'],[17,1.5,'E6'],[19,1,'D#6'],[19,1.5,'B5']].forEach(([b,x,n])=>{p.note('_harp',p.at(b,x),0,n.replace('6','5'),.6);if(/[56]/.test(n))p.note('celesta',p.at(b,x),0,n
   .replace('5','6'),.6)});
 blk(p,10,'G3+B3:8 A3+C4:8 A3+C4:8 A3+B3:8 F#3+B3:8',[['ooh',0,.34,{lp:900}]],[.6,.7],{atk:1.6,rel:1.8});
 // a clock that only starts when the heart does
 for(let b=10;b<17;b++)for(let i=0;i<8;i++)p.note('_claves',p.at(b,i/2),0,60,(b<11?.14:.22)*(i%2?.6:1),{lp:4000});
 p.note('_bow',p.at(3,2),0,60,.45);p.note('_bow',p.at(9),0,60,.5);p.note('_bow',p.at(17,2),0,60,.42);p.note('_bdrub',p.at(7),0,60,.6);p.note('_bdrub',p.at(15),0,60,.7);p.swell(p.at(14),.2,'L');
}};
