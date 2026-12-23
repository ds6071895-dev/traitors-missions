// Seven beats, two and two and three: nobody can settle into it. A dry cello figure whose last three notes keep asking the same question.
const {riff,blk}=require('./_kit');
module.exports={id:'debate-1',kind:'bed',key:'Dm',bpm:168,meter:7,bars:36,loop:[4,36],title:'Seven Questions',scene:'table',write(p){
 p.harmony(0,[['Dm',6],['Dm/C',2],['Bbmaj7',2],['Em7b5',2],['A7sus4',2],['A7',2],['Dm',2],['F/C',2],['Bm7b5',2],['Bb',2],['Gm',2],['Eb',2],['Em7b5',2],['A7b9',2],['Dm/A',2],['A7',2]]);
 const F={Dm:'D2! . A2 . D3 . A2 . F3! . E3 . C3 .','Dm/C':'C2! . A2 . D3 . A2 . F3! . E3 . A2 .',Bbmaj7:'Bb2! . F3 . A3 . F3 . D3! . F3 . Bb2 .',Em7b5:'E2! . Bb2 . E3 . Bb2 . G3! . D3 . Bb2 .',A7sus4:'A2! . D3 . E3 . D3 . G3! . E3 . D3 .',A7:'A2! . C#3 . E3 . C#3 . G3! . E3 . C#3 .','F/C':'C2! . A2 . C3 . A2 . F3! . E3 . A2 .',Bm7b5:'B2! . D3 . F3 . D3 . A3! . F3 . D3 .',Bb:'Bb2! . D3 . F3 . D3 . Bb3! . F3 . D3 .',Gm:'G2! . D3 . G3 . D3 . Bb3! . A3 . G3 .',Eb:'Eb2! . Bb2 . Eb3 . Bb2 . G3! . F3 . Eb3 .',A7b9:'A2! . C#3 . E3 . G3 . Bb3! . G3 . E3 .','Dm/A':'A2! . D3 . F3 . D3 . F3! . E3 . D3 .'};
 const lv=b=>b<4?.5+.04*b:b<16?.62:b<24?.55:b<32?.72+.02*(b-24):.62;
 for(let b=0;b<36;b++){const n=p.chordAt(b).c.name,g=lv(b);riff(p,'vcsp',b,F[n],g);
  if(b>=8)riff(p,[['marimba',1]],b,F[n].replace(/!/g,''),g*(b>=24&&b<32?.5:.4),{note:{lp:1700}});
  const r=p.bassNote(p.chordAt(b).c,28);p.note('cbsp',p.at(b),.25,r,g*.95);p.note('cbsp',p.at(b,4),.25,r,g*.7);if(b%2)p.note('cbsp',p.at(b,6),.2,r,g*.5);
  // three clicks where the group of three falls
  if(b>=4&&!(b>=16&&b<20)){p.note('_claves',p.at(b,4),0,60,.6);p.note('_claves',p.at(b,5),0,60,.3);p.note('_claves',p.at(b,6),0,60,.4)}
  if(b>=2){p.note('_bd',p.at(b),0,56,g*.48);p.note('_bd',p.at(b,4),0,62,g*.27)}
  if(b>=24&&b<32){p.note('taiko',p.at(b),0,38,.34);p.note('taiko',p.at(b,2),0,43,.18);p.note('taiko',p.at(b,4),0,40,.3);if(b%2)p.note('taiko',p.at(b,5.5),0,43,.2);p.note('taiko',p.at(b,6),0,43,.24)}}
 p.bass(0,36,[.24,.33],{lo:28,sub:.8});
 // the question, very high, every four bars; it is never quite the same
 [[7,'A6','G6','E6'],[11,'G6','F6','D6'],[15,'G6','E6','C#6'],[19,'A6','G6','F6'],[23,'Bb6','A6','F6'],[27,'Bb6','G6','Eb6'],[31,'Bb6','G6','C#6'],[35,'A6','G6','E6']].forEach(([b,...n])=>n.forEach((x,i)=>{p.note('celesta',p.at(b,4+i),0,x,.95-.14*i);p.note('_glock',p.at(b,4+i),0,x,.42-.07*i)}));
 // a clarinet at the very bottom of its reed, thinking aloud
 p.tune(16,'-:4 A3:3 | D4:4 C4:2 A3:1 | -:4 A3:3 | C4:4 A3:3 | -:4 F3:3 | A3:4 B3:3 | -:4 D4:3 | F4:4 D4:3',[['cl',0,.8,{lp:1800}]],[.6,.85]);
 p.tune(24,'-:4 D3:3 | G3:4 Bb3:3 | -:4 G3:3 | Eb3:7 | -:4 G3:3 | Bb3:4 G3:3 | -:4 E3:3 | G3:4 E3:3',[['vc',0,.7],['bn',0,.4]],[.7,1]);
 // two violins holding their breath
 blk(p,4,'A5+D6:14 A5+D6:14 A5+D6:14 G5+D6:14 G5+D6:14 G5+C#6:14',[['vln',0,.36,{lp:3200}]],[.45,.8],{atk:1.6,rel:1.6});
 blk(p,24,'G5+D6:14 G5+Eb6:14 G5+D6:14 G5+Bb5:14 F5+D6:14 E5+C#6:14',[['vlntr',0,.26,{lp:3000}]],[.7,1],{atk:1,rel:1.2});
 blk(p,24,'G3+D4:14 G3+Eb4:14 G3+D4:14 G3+C#4:14 F3+D4:14 G3+C#4:14',[['hn',0,.3,{lp:700}]],[.7,1],{atk:.8});
 p.swell(p.at(24),.16,'M');p.boom(p.at(0),.45,{m:38});p.boom(p.at(24),.5,{m:43});p.boom(p.at(16),.35,{m:38});p.note('_cym',p.at(32),0,60,.4);p.note('_bow',p.at(14),0,60,.3);
}};
