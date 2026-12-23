// Counting, out loud, in the dark: a piano clock, a second hand, and a line of half-steps that keeps leaning forward to see.
const {riff,blk}=require('./_kit');
module.exports={id:'count-2',kind:'build',key:'Em',bpm:120,meter:3,bars:12,hit:8,title:'Still Counting',scene:'count',write(p){p.level=.84;
 p.harmony(0,[['Em',2],['Em/D',1],['C#m7b5',1],['C',1],['Am6',1],['B7b9',2],['E5',4]]);
 riff(p,'piano',0,'E2! . B3\' . B3\' . | E2! . B3 . C4 . | D2! . B3\' . C4 . | C#2! . B3 . C#4 . | C2! . C4 . D4 . | A1! . C4 E4 D#4 E4',[.6,.95],{});riff(p,'piano',6,'B1! F#4 A4 C5 B4 D#5',1,{times:2});
 p.tune(1,'-:1 B4:1 C5:1 | B4:2 C5:1 | C#5:2 D5:1 | E5:1.5 D#5:.5 E5:1 | E5:1 F#5:2',[['solovln',0,.95],['vla',-1,.5],['cl',0,.4]],[.4,1.05],{});p.tune(3,'E5:2 F#5:1 | G5:1.5 F#5:.5 G5:1 | G5:1 A5:2',[['vln',0,.7]],[.5,1]);
 blk(p,6,'A5+C6:6',[['vlntr',0,.66]],[.97,1.05],{atk:.05,rel:.08});blk(p,6,'D#4+A4+C5:6',[['choir',0,.6]],[.95,1.05],{atk:.08,rel:.08});riff(p,[['vlnsp',0,1],['vlasp',-1,1]],6,'B4! C5 B4 C5 B4 C5 B4! C5 B4 C5 B4 C5',.85,{div:4,times:2});
 blk(p,2,'G3+B3+E4:3 G3+B3+E4:3 G3+C4+E4:3 F#3+C4+E4:3',[['vla',0,.5],['ooh',0,.5]],[.3,.95],{atk:.3,rel:.3});blk(p,6,'A3+D#4:6',[['hn',0,.6]],[.95,1.05],{atk:.06,rel:.08});
 p.tune(0,'E2:6 D2:3 C#2:3 C2:3 A1:3',[['cb',0,.7],['subs',0,.6]],[.4,.85]);blk(p,6,'B1:6',[['cb',0,.7],['subs',0,.6],['tuba',0,.5]],1,{atk:.04,rel:.08});riff(p,'vcsp',4,'C2! C2 C3 C2 C3 C2 | A2! E2 A2 E2 A2 E2',[.6,.85]);riff(p,'vcsp',6,'B2! B2 F#2 B2 B2 F#2',.95,{times:2});
 p.drum('_claves',0,8,'x.o.o.',[.6,.9],{div:2});p.drum('_logH',2,6,'.o.o.o',[.6,1],{div:2});p.drum('_tri',4,4,'..x...',.4,{div:2});p.drum('_bd',0,6,'X.....',[.36,.52],{div:2,m:55});p.drum('_bd',6,2,'X.x.x.',.5,{div:2,m:57});p.drum('_timp',6,2,'X.x.x.',.55,{div:2,m:47});p.drum('_snare',6,2,'xoxoxxxoxoxx',.6);p.roll(p.at(4),p.at(6),45,[.06,.4]);p.swell(p.at(8)-.03,.5,'L');
 p.level=1.08;const h=p.at(8);p.boom(h,1.15,{m:40});p.crash(h,.45);p.note('piano',h,0,28,1.1);p.note('piano',h,0,40,1);p.note('piano',h,0,47,.8);for(const[i,n,g]of[['cb',28,.8],['vc',40,.75],['vc',47,.6],['tbn',40,.6],['tbn',47,.55],['hn',59,.6],['hn',52,.6],['vla',59,.5],['choir',52,.55],['choir',59,.5],['vln',71,.45]])p.note(i,h,1.9,n,[g,g*.2],{atk:.02,rel:2.8});p.note('subs',h,3,28,[.6,.05],{atk:.01,rel:1.4});
 [[9,0],[10,0],[11,0]].forEach(([b],i)=>{p.note('piano',p.at(b),0,40,.4-.11*i,{lp:1500});p.note('_claves',p.at(b,1),0,60,.3-.08*i)});
}};
