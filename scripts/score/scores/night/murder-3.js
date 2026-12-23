// "Lacrimosa": the organ falls on them. Then the choir, a ring of minor chords a third apart, and a G major at the end that forgives nobody.
module.exports={id:'murder-3',kind:'hit',key:'Gm',bpm:66,bars:3,hit:0,lead:.05,tail:3.2,title:'Lacrimosa',write(p){
 p.harmony(0,[['Gm',.75],['Ebm/Gb',.5],['Bm/F#',.5],['Gm/D',.25],['D7sus4',.25],['G',.75]]);const n=(i,x,d,m,g,o)=>p.note(i,p.at(0,x),d*p.q,m,g,o);
 p.level=.72;p.boom(p.at(0),1.2,{m:43,sub:31});p.crash(p.at(0),.55);n('bells',0,0,55,.95);n('_timp',.5,0,43,.6);n('_timp',.75,0,43,.5);n('_timp',1,0,43,.8);n('_bd',1,0,54,.7);
 for(const m of[43,50,55,58,62,67,70,74,79])n('organ',0,2.7,m,[.72,.5],{atk:.01,rel:.6});for(const m of[43,55,62,67,70,74,79])n('choir',0,2.8,m,[.85,.5],{atk:.03,rel:.8});
 for(const[i,m,g]of[['tuba',31,.9],['tbn',43,.85],['tbn',50,.7],['hn',58,.7],['hn',62,.7],['tpt',74,.55],['vln',79,.8],['vln',86,.55],['vla',70,.5],['cb',31,.8]])n(i,0,2.2,m,[g,g*.35],{atk:.02,rel:.7});
 p.level=1;
 // SATB, written out: every voice moves by a step or stays
 const V=[['ooh',0,'Bb4:2 B4:2 Bb4:1 A4:1 B4:3'],['choir',0,'Bb4:2 B4:2 Bb4:1 A4:1 B4:3'],['choir',0,'Gb4:2 F#4:2 G4:1 G4:1 G4:3'],['choir',0,'Eb4:2 D4:2 D4:1 D4:1 D4:3'],['choir',0,'Bb3:2 B3:2 Bb3:1 C4:1 B3:3']];V.forEach(([i,o,s],k)=>p.tune(0,s,[[i,o,k?.62:.5,{atk:.22,rel:1.1}]],[1,.5],{beat:3}));
 p.tune(0,'Gb2:2 F#2:2 D2:2 G2:3',[['cb',0,.5,{atk:.25,rel:1}],['vc',0,.4,{atk:.25,rel:1}],['organ',0,.3,{atk:.25,rel:1}]],[1,.45],{beat:3});p.tune(0,'Gb1:4 D1:2 G1:3',[['subs',0,.45,{atk:.3,rel:1}]],[1,.3],{beat:3});
 n('bells',5,0,54,.42);n('bells',9,0,55,.36);p.tune(0,'D5:1 Eb5:.5 D5:.5 G5:2',[['solovln',0,1.5,{atk:.15,rel:1}]],[.8,.5],{beat:8.6});
}};
