// "I am..." for brass and bells. A bell counts; each time it strikes another player stands up, and they stand in fourths, so it cannot be happy or sad yet.
const {riff,blk}=require('./_kit');const {NOTE}=require('../../orch');
module.exports={id:'banish-3',kind:'build',key:'Em',bpm:88,meter:3,bars:9,hit:6,title:'I Am... (Bells)',scene:'banish',write(p){p.level=.84;
 p.harmony(0,[['Em',1],['Em7',1],['Am/E',1],['C/E',1],['B7sus4b9',2],['E5',3]]);
 const bell=(b,x,n,g)=>{p.note('bells',p.at(b,x),0,n,g);p.note('piano',p.at(b,x),0,n,g*.5)};
 bell(0,0,'E3',.8);bell(1,0,'E3',.85);bell(1,2,'B3',.6);bell(2,0,'E3',.9);bell(2,1.5,'A3',.75);bell(3,0,'E3',.95);bell(3,1,'G3',.8);bell(3,2,'C4',.9);
 for(const b of[4,5])['B3','E4','F#4','B4','E4','F#4'].forEach((n,i)=>bell(b,i/2,n,i%2?.75:1));
 // they stand up one at a time
 const st=(b,x,i,n,g0,g1)=>p.note(i,p.at(b,x),p.at(4)-p.at(b,x),NOTE(n),[g0,g1],{atk:.35,rel:.15});
 st(0,0,'tuba','E2',.3,.75);st(0,0,'cb','E2',.4,.7);st(0,0,'subs','E2',.3,.5);st(1,0,'tbn','B2',.25,.7);st(1,2,'tbn','E3',.25,.65);st(2,0,'hn','A3',.3,.7);st(3,0,'hn','E4',.4,.7);st(3,1,'hn','G4',.4,.66);
 p.tune(0,'-:3 E4:3 A4:3 G4:1 C5:2',[['tpt',0,.4,{lp:3500}]],[.4,1]);
 // the edge: fourths on B with a C grinding in the middle
 blk(p,4,'B1:6',[['tuba',0,.75],['cb',0,.7],['subs',0,.55],['tbn',1,.6]],1,{atk:.05,rel:.1});blk(p,4,'F#3+A3:6',[['tbn',0,.62]],[.97,1.05],{atk:.06,rel:.1});blk(p,4,'B3+E4:6',[['hn',0,.72]],[.97,1.05],{atk:.06,rel:.1});blk(p,4,'C5+E5:6',[['tpt',0,.5]],[.97,1.05],{atk:.06,rel:.1});
 riff(p,[['tbnst',0,.7],['hnst',1,.6]],4,'B2! . B2 B2 B2 . B2! . B2 B2 B2 B2',.9,{div:4,times:2});
 blk(p,2,'E6:3 G6:3 B6:6',[['vlntr',0,.45]],[.3,1.1],{atk:.3,rel:.1});
 p.drum('_timp',0,2,'X.....',.42,{div:2,m:40});p.drum('_timp',2,2,'X..x.x',[.45,.6],{div:2,m:40});p.drum('_timp',4,2,'X.x.x.X.x.x.',.66,{div:4,m:47});p.drum('_bd',0,4,'X.....',[.34,.5],{div:2,m:54});p.drum('_bd',4,2,'X.x.x.',.55,{div:2,m:56});p.drum('_anvil',4,2,'x.....',.34,{div:2});
 p.swell(p.at(6)-.03,.55,'L');p.roll(p.at(3),p.at(6)-.03,47,[.08,.5]);
 p.level=1.08;const h=p.at(6);p.boom(h,1.25,{m:40});p.crash(h,.55);[['E3',1],['E4',1],['B3',.7]].forEach(([n,g])=>bell(6,0,n,g));for(const[i,n,g]of[['tuba',28,.8],['cb',28,.8],['tbn',40,.75],['tbn',47,.7],['hn',52,.75],['hn',59,.65],['hn',64,.5],['tpt',64,.35],['choir',52,.5],['choir',59,.4]])p.note(i,h,2,n,[g,g*.22],{atk:.02,rel:3});p.note('subs',h,3.2,28,[.6,.05],{atk:.02,rel:1.5});
 bell(7,0,'E3',.5);bell(8,0,'E3',.3);
}};
