// Ten seconds, from the clock's side: wood ticking twice a second, one minor second passed round the strings, a pedal D that
// refuses to move until the very last. The top is two level bars of A with everything on it, then the bell.
module.exports={id:'countdown-1',kind:'build',key:'Dm',bpm:120,bars:8,hit:5,title:'Ten, Nine',write(p){
 p.harmony(0,[['Dm',1],['Eb/D',1],['Gm/D',1],['A7b9',2],['Dm',3]]);
 // the clock: ticks, then ticks between ticks
 p.drum('_claves',0,5,'X.x.X.x.',[.5,.62],{div:2});p.drum('_logH',0,5,'.x.x.x.x',[.3,.5],{div:2,m:64});p.drum('_logL',1,4,'x...x...',[.36,.5],{div:2,m:62});p.ost('vlnpz',0,3,'0.1.',[.6,.85],{div:2,lo:74});
 // the walls come in
 p.note('cb',p.at(0),3*p.barLen,38,[.25,.6],{atk:.2});p.note('subs',p.at(0),3*p.barLen,38-12,[.25,.6]);p.pad('vlntr',0,3,[.16,.6],{lo:69,hi:84,n:2});p.ost('vcsp',0,3,'0.0. 0.0. 0.0. 0.01',[.4,.8],{div:4,lo:38});p.ost('vlasp',1,2,'0121 0121 0121 0123',[.36,.72],{div:4,lo:57});
 p.tune(1,'Bb3:1.5 A3:.5 Bb3:2 | D4:1.5 C#4:.5 D4:1 Eb4:1',[['hn',0,.85],['tbn',-1,.5]],[.6,1]);p.drum('taiko',1,2,'X..x..x.X..x.xxx',[.28,.6],{div:4,m:40});p.drum('_bd',0,3,'x...',[.16,.32],{div:4,m:54});
 // the top: level, so that it can wait
 p.note('cb',p.at(3)-.02,2*p.barLen,33,.66,{atk:.04});p.note('subs',p.at(3),2*p.barLen,33,.62,{atk:.04});p.pad('vlntr',3,2,.78,{lo:73,hi:89,n:3,note:{atk:.05}});p.ost('vcsp',3,2,'0000 0000 0000 0001',.92,{div:4,lo:45});p.ost('vlasp',3,2,'0121 3121 0121 3123',.85,{div:4,lo:57});p.ost('vlnsp',3,2,'0121 3121',.62,{div:4,lo:73});
 for(const b of[3,4]){p.tune(b,'G4:.5 A4:.5 Bb4:1 G4:.5 A4:.5 Bb4:1',[['hn',0,.95],['tpt',0,.5]],1);p.tune(b,'A2:4',[['tbn',0,.7],['tuba',0,.5]],1);p.note('_roll',p.at(b),p.barLen+.05,45,[.44,.44],{atk:.03})}p.pad('choir',3,2,.42,{lo:57,hi:71,n:3,note:{atk:.1}});p.drum('taiko',3,2,'X..x..x.X..x..x.',.62,{div:4,m:42,spread:.6});p.drum('_bd',3,2,'X...X...',.32,{div:2,m:57});
 // the bell
 p.boom(p.at(5),1.1,{m:38,sub:26});p.crash(p.at(5),.44);p.note('bells',p.at(5),0,50,1.1);p.note('bells',p.at(5),0,62,.6);for(const[i,m,g]of[['cb',38,.75],['tuba',38,.6],['tbn',45,.6],['tbn',50,.6],['hn',57,.6],['hn',62,.6],['vla',65,.5],['vln',74,.6],['choir',62,.42],['choir',69,.42]])p.note(i,p.at(5),1.1,m,[g,g*.55],{atk:.02,rel:2});
 p.note('subs',p.at(5),4.5,26,[.6,.02]);p.pad('vlntr',5,3,[.3,.02],{lo:69,hi:82,n:2,note:{atk:.1,rel:1}});p.note('bells',p.at(6,2),0,50,.55);p.drum('_claves',5,2,'..x.x.x.',[.4,.14],{div:1});
}};
