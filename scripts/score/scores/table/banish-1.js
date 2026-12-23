// "I am..." for drums. One hand on one drum, then every drum in the castle, over a low D that will not let go.
const {riff,blk}=require('./_kit');
module.exports={id:'banish-1',kind:'build',key:'Dm',bpm:120,bars:9,hit:6,title:'I Am... (Drums)',scene:'banish',write(p){p.level=.84;
 p.harmony(0,[['Dm',4],['A7sus4b9',2],['D5',3]]);
 const J=s=>s.replace(/ /g,'');
 // each drum joins on a bar line and never leaves; bars 4 and 5 are the same bar, everybody
 p.drum('taiko',0,1,'X...x...X...x...',[.34,.42],{m:36});p.drum('taiko',1,1,'X..xx..xX..xx.x.',[.42,.52],{m:36});p.drum('taiko',2,2,'X..xx..xX.xxx.xx',[.54,.72],{m:38});p.drum('taiko',4,2,'X..xX.xxX..xX.xx',.82,{m:38});
 p.drum('_logL',1,3,'x.x...x.x.x...xo',[.4,.8]);p.drum('_logH',1,3,'...x.x.....x.x..',[.35,.7]);p.drum('_logL',4,2,'x.x...x.x.x...xo',.9);p.drum('_logH',4,2,'...x.x.x...x.x.x',.85);
 p.drum('_tumba',2,2,'..x..x....x..x.x',[.4,.6]);p.drum('_tumba',4,2,'..x..x.x..x..x.x',.66);
 p.drum('_bd',0,2,'X.......X.......',[.34,.42],{m:54});p.drum('_bd',2,2,'X..x..x.X..x..x.',[.4,.55],{m:58,spread:.7});p.drum('_bd',4,2,'X..x..x.X..x..x.',.62,{m:58,spread:.7});
 p.drum('_snare',3,1,'oooooxoooxoxoxxx',[.3,.8]);p.drum('_snare',4,2,'XoxoXoxoXoxoXoxx',.95);p.drum('_anvil',4,2,'x.......x.......',.3);p.drum('_brake',4,2,'....x.......x...',.36);
 p.drum('_timp',0,4,'X.......x.......',[.3,.5],{m:38});p.drum('_timp',4,2,'X.x.x.x.X.x.x.x.',.62,{m:45});p.roll(p.at(4),p.at(6)-.03,45,[.42,.5]);
 // the string note: it is there from the start, you only notice it later
 p.note('vlntr',p.at(0),p.barLen*4,74,[.04,.62],{atk:1,rel:.2});p.note('vlntr',p.at(2),p.barLen*2,75,[.03,.5],{atk:1,rel:.2});p.note('vc',p.at(0),p.barLen*4,38,[.16,.7],{atk:.5,rel:.2});p.note('cb',p.at(0),p.barLen*4,38,[.2,.6],{atk:.5,rel:.2});p.note('subs',p.at(0),p.barLen*4,38,[.2,.5],{atk:.5,rel:.2});
 blk(p,4,'A4+Bb4:8',[['vlntr',0,.62],['vlntr',1,.5]],[.98,1.04],{atk:.08,rel:.12});blk(p,4,'A3+D4+E4:8',[['hn',0,.6],['choir',0,.5]],[.95,1.04],{atk:.1,rel:.12});blk(p,4,'A2:8',[['cb',0,.7],['vc',0,.7],['tuba',0,.5],['subs',0,.5]],1,{atk:.05,rel:.1});
 blk(p,2,'D3+A3:4 E3+Bb3:4',[['hn',0,.6]],[.2,1],{atk:.4});
 p.swell(p.at(6)-.03,.5,'L');
 // the blow
 p.level=1.08;const h=p.at(6);p.boom(h,1.25,{m:38});p.crash(h,.55);for(const[i,n,g]of[['cb',38,.8],['tuba',38,.7],['tbn',45,.6],['tbn',50,.6],['hn',57,.55],['hn',62,.5],['vc',38,.6],['choir',50,.5],['choir',57,.45]])p.note(i,h,2.2,n,[g,g*.25],{atk:.02,rel:3});
 p.note('subs',h,3.4,38,[.6,.05],{atk:.02,rel:1.5});p.note('taiko',h,0,36,1);p.note('_bd',p.at(7),0,52,.4);p.note('taiko',p.at(7),0,36,.4);p.note('_bd',p.at(8),0,52,.22);p.note('vlntr',h,3.5,81,[.2,.02],{atk:.3,rel:1.5});
}};
