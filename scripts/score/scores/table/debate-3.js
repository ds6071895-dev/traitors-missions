// A piano at the bottom of the keyboard, turning one thought over: three and three and two, all night. Cello questions, a glint of celesta for an answer.
const {riff,blk}=require('./_kit');
module.exports={id:'debate-3',kind:'bed',key:'Am',bpm:76,bars:28,loop:[4,28],title:'Cross-Examination',scene:'table',write(p){
 p.harmony(0,[['Am',6],['Am/G',2],['F#m7b5',2],['Fmaj7',2],['Dm',2],['Bb',2],['E7sus4',2],['E',2],['Am/C',2],['F',2],['B7/D#',2],['E',2]]);
 const F={'Am':'A1! . . E2 . . A2 . C3! . . B2 . . E2 .','Am/G':'G1! . . E2 . . A2 . C3! . . B2 . . E2 .','F#m7b5':'F#1! . . E2 . . A2 . C3! . . A2 . . E2 .','Fmaj7':'F1! . . E2 . . A2 . C3! . . A2 . . E2 .','Dm':'D2! . . A2 . . D3 . F3! . . E3 . . A2 .','Bb':'Bb1! . . F2 . . Bb2 . D3! . . C3 . . F2 .','E7sus4':'E2! . . B2 . . D3 . A2! . . B2 . . D3 .','E':'E2! . . B2 . . E3 . G#3! . . E3 . . B2 .','Am/C':'C2! . . A2 . . C3 . E3! . . C3 . . A2 .','F':'F1! . . C2 . . F2 . A2! . . G2 . . C2 .','B7/D#':'D#2! . . A2 . . B2 . F#3! . . B2 . . A2 .'};
 for(let b=0;b<28;b++){const g=b<4?.62:b<12?.7:b<20?.8:b<24?.9:.8;riff(p,'piano',b,F[p.chordAt(b).c.name],g,{div:4,len:4.5,note:{damp:1,rel:.7,lp:b>=12&&b<24?2600:1700}});
  p.note('_bd',p.at(b),0,54,b<4?.24:b>=12&&b<24?.4:.27);if(b>=12)p.note('_bd',p.at(b,2),0,60,b<24?.2:.12);if(b>=12&&b<26)p.note('_logL',p.at(b,b%2?3.5:2.75),0,60,.6)}
 p.bass(0,28,[.23,.3],{lo:26,sub:.7});
 // a question, always with its voice going up at the end; the second time round it is a second cello who asks
 p.tune(4,'-:4 | -:2 C3:1 D3:1 | E3:3 -:1 | -:2 E3:1 G3:1 | A3:3.5 -:.5 | -:2 E3:1 A3:1 | G3:2 E3:1.5 -:.5 | -:2 E3:1 F3:1 | A3:2 G3:1 F3:.5 -:.5 | -:2 D3:1 E3:1 | F3:3.5 -:.5 | -:2 F3:1 A3:1 | B3:3.5 -:.5 | -:2 B3:1 D4:1 | E4:3 D4:.5 -:.5 | B3:3 -:1',[['vc',0,.9,{lp:1500}]],[.6,.95]);
 p.tune(20,'C4:1.5 B3:.5 A3:1.5 -:.5 | -:2 A3:1 C4:1 | C4:1.5 A3:.5 F3:1.5 -:.5 | -:2 F3:1 A3:1 | B3:3 A3:.5 -:.5 | -:2 A3:1 F#3:1 | G#3:3.5 -:.5 | -:4',[['vc',0,.85,{lp:1700}],['bn',-1,.35]],[1,.7]);
 // the answers are elsewhere, and cold
 [[5,.5,'E6 C6'],[9,.5,'E6 A5 C6'],[11,.5,'E6 C6'],[13,.5,'F6 D6 A5'],[15,.5,'F6 D6'],[17,.5,'A6 E6 D6'],[19,.5,'B6 G#6 E6'],[21,.5,'E6 C6 A6'],[23,.5,'F6 C6'],[25,.5,'F#6 D#6 B5'],[27,1,'G#6 E6']].forEach(([b,x,s])=>s.split(' ').forEach((n,i)=>{p.note('celesta',p.at(b,x+i*.5),0,n,.9-.12*i);p.note('_harp',p.at(b,x+i*.5),0,n.replace(/\d/,d=>d-1),.32)}));
 // strings: a wall slowly moving closer
 blk(p,2,'A2+E3:16 G2+E3:8 A2+E3:8 A2+E3:8 A2+F3:8 Bb2+F3:8 B2+E3:8 B2+E3:8 C3+E3:8 A2+F3:8 B2+F#3:8 B2+E3:8',[['vc',0,.36,{lp:900}]],[.4,.85],{atk:1.2,rel:1.2});
 blk(p,12,'D6+A6:8 D6+F6:8 D6+A6:8 E6+B6:8 E6+A6:8 F6+A6:8 F#6+A6:8 E6+G#6:8',[['vlntr',0,.36]],[.4,.8],{atk:1.6,rel:1.6});
 blk(p,20,'A3+E4:8 A3+C4:8 A3+D#4:8 G#3+B3:8',[['choir',0,.34,{lp:900}]],[.9,.6],{atk:.9,rel:1.2});
 p.boom(p.at(0),.4,{m:45});p.boom(p.at(20),.5,{m:48});p.swell(p.at(20),.16,'M');[8,16,24].forEach(b=>p.note('_bow',p.at(b,-2),0,60,.32));p.note('_gong',p.at(12),0,55,.34);
}};
