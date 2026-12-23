// "Heart Under the Floor": a pulse that is much too calm, a piano that only knows four notes, and the floor of C that everything else slides over.
module.exports={id:'conclave-2',kind:'bed',talk:true,key:'Cm',bpm:126,bars:40,loop:[0,40],title:'Heart Under the Floor',write(p){
 p.harmony(0,[['Cm',4],['Db/C',4],['Cm',2],['Ab/C',2],['Fm/C',2],['Bdim7/C',2],['Ab',2],['Fm',2],['Db',2],['G7b9',2],['Cm',2],['Gbmaj7',2],['Fm/Ab',2],['G7',2],['Cm',4],['Db/C',2],['G7b9',2]]);
 // lub-dub
 const heart=(b,n,g0,g1=g0)=>{for(let i=0;i<n*2;i++){const g=(g0+(g1-g0)*i/(n*2))*.62;p.note('_bd',p.at(b,i*2),0,54,g);p.note('_bd',p.at(b,i*2+.62),0,57,g*.55);p.note('subs',p.at(b,i*2),.3,p.bassNote(p.chordAt(b+i/2).c,25),g*1.1,{atk:.02,rel:.25,tight:1})}};
 heart(0,24,.42,.56);heart(24,8,.62,.66);heart(32,8,.5,.42);
 // four notes, low; four notes, very high, later and slower
 const low=(b,s,g)=>p.tune(b,s,[['piano',0,1.15],['piano',-1,.85]],g),hi=(b,s,g)=>p.tune(b,s,[['piano',0,.62],...(/[A-G]b?5/.test(s)?[]:[['_glock',0,.16]])],g);
 low(0,'C3:.5 Db3:.5 C3:1 G2:2 | -:4',.85);low(2,'C3:.5 Db3:.5 C3:1 Eb3:2 | -:4',.88);hi(3,'-:1 G6:1 Ab6:1 G6:1 | F6:3 -:1',.9);
 low(4,'Db3:.5 C3:.5 Db3:1 Ab2:2 | -:4',.9);low(6,'Db3:.5 C3:.5 Db3:1 F3:2 | -:4',.92);hi(7,'-:1 Ab6:1 G6:1 F6:1 | Eb6:3 -:1',.9);
 p.pad('vlntr',2,6,[.02,.12],{lo:79,hi:92,n:2});p.note('_bow',p.at(4),0,60,.2);p.ost('marimba',4,12,'0.1. ..1. 0..1 ..2.',[.16,.3],{div:4,lo:60});
 // 8-15 the floor stays, the walls lean in
 p.bass(8,8,[.26,.4],{lo:31});p.ost('vcsp',8,8,'0.00 0.00 0.00 0.01',[.3,.44],{div:4,lo:36});p.pad('vla',8,8,[.10,.3],{lo:50,hi:63,n:2,note:{lp:1200}});
 for(const[b,s]of[[8,'C3:.5 Db3:.5 C3:1 G2:2'],[10,'C3:.5 Db3:.5 C3:1 Ab2:2'],[12,'C3:.5 Db3:.5 C3:1 F2:2'],[14,'C3:.5 D3:.5 B2:1 Ab2:2']])low(b,s,.9);hi(9,'-:1 G6:1 Eb6:1 C6:1',.85);hi(11,'-:1 Ab6:1 Eb6:1 C6:1',.9);hi(13,'-:1 Ab6:1 F6:1 C6:1',.95);hi(15,'-:1 Ab6:1 F6:1 D6:1 | C6:3 -:1',1);
 // 16-23 the bass at last lets go of the C and goes looking
 p.bass(16,8,[.44,.56],{lo:29,inst:['cb','vc'],note:{lp:1600}});p.ost('vcsp',16,8,'0.01 0.20 0.01 2.10',[.42,.56],{div:4,lo:40});p.pad('choir',16,8,[.12,.4],{lo:48,hi:61,n:3,note:{lp:1400}});p.pad('vlntr',16,8,[.1,.3],{lo:78,hi:92,n:3});p.ost('marimba',16,8,'0.1. ..1. 0..1 ..2.',[.3,.4],{div:4,lo:60});
 p.tune(16,'C3:3 Bb2:1 | Ab2:4 | Ab3:3 G3:1 | F3:4 | F3:3 Eb3:1 | Db3:4 | B2:3 D3:1 | F3:2 Ab3:2',[['tbn',0,.6,{lp:1100}],['bn',0,.45]],[.75,1.1]);hi(17,'-:1 Eb6:1 C6:1 Ab5:1',.9);hi(19,'-:1 C7:1 Ab6:1 F6:1',.95);hi(21,'-:1 Ab6:1 F6:1 Db6:1',1);hi(23,'-:1 Ab6:1 F6:1 B5:1',1.05);
 p.drum('_snroll',23,1,'..o.',.2);p.swell(p.at(24),.26,'M');p.roll(p.at(23),p.at(24)-.05,43,[.03,.34]);
 // 24-31 a name is said. G flat: the furthest room in the house
 p.boom(p.at(24),.6,{m:48,sub:36});p.note('_gong',p.at(26),0,47,.26);p.note('_bd',p.at(26),0,52,.7);p.bass(24,8,[.55,.5],{lo:29,inst:['cb','tuba'],note:{lp:1200}});p.ost('vcsp',24,8,'0.01 0.20 0.01 2.10',.58,{div:4,lo:40});p.pad('choir',24,8,[.42,.36],{lo:46,hi:60,n:3,note:{lp:1600}});p.pad('vlntr',24,8,[.32,.24],{lo:78,hi:93,n:3});
 low(24,'C3:.5 Db3:.5 C3:1 G2:2 | -:4',1.05);low(26,'Db3:.5 C3:.5 Db3:1 Bb2:2 | -:4',1.1);low(28,'C3:.5 Db3:.5 C3:1 Ab2:2 | -:4',1.05);low(30,'B2:.5 C3:.5 B2:1 G2:2 | -:4',1);hi(25,'-:1 G6:1 Ab6:1 G6:1',1);hi(27,'-:1 F6:1 Db6:1 Bb5:1',1.05);hi(29,'-:1 C6:1 Ab5:1 F5:1',1);hi(31,'-:1 F6:1 D6:1 B5:1',.9);p.drum('_logL',24,8,'x..x..x...x..x..',.3);
 // 32-39 and then they all look at the candle
 low(32,'C3:.5 Db3:.5 C3:1 G2:2 | -:4',.85);low(34,'C3:.5 Db3:.5 C3:1 Eb3:2 | -:4',.8);p.bass(32,6,[.34,.22],{lo:31});p.bass(38,2,.3,{lo:31});p.pad('vla',32,6,[.26,.06],{lo:50,hi:62,n:2,note:{lp:1100}});p.note('_scrape',p.at(33),0,60,.22);p.ost('marimba',34,6,'0.1. ..1. 0..1 ..2.',[.28,.16],{div:4,lo:60});hi(35,'-:1 G6:1 Ab6:1 G6:1',.8);low(36,'Db3:.5 C3:.5 Db3:1 Ab2:2',.8);hi(37,'-:1 Ab6:1 F6:1 Db6:1',.75);low(38,'B2:.5 C3:.5 B2:1 G2:2',.8);
}};
