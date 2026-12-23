// A Name Nobody Says: the blow, and then the violins falling, very slowly, down a C minor staircase with one wrong stair (A flat minor).
module.exports={id:'absent-1',kind:'hit',key:'Cm',bpm:60,bars:3,hit:0,lead:.05,title:'A Name Nobody Says',tail:2,write(p){
 p.harmony(0,[['Cm',1],['Abm/B',.5],['Fm/C',.5],['Cm',1]]);const t=p.at(0);
 p.boom(t,.74,{m:48,sub:36});p.note('piano',t,0,24+12,.9);p.note('piano',t,0,31,.8);p.note('bells',t,0,48,.6);p.note('_crashm',t,0,60,.3);
 for(const[i,m,g]of[['tuba',36,.6],['tbn',48,.6],['tbn',55,.5],['hn',60,.5],['hn',63,.5]])p.note(i,t,1.6,m,[g,.12],{atk:.02,rel:1.2});
 for(const[m,g]of[[67,.6],[72,.6],[75,.55],[84,.45]])p.note('vln',t,2.05,m,[g,.4],{atk:.03,rel:.5});p.note('choir',t,3.7,63,[.5,.16],{atk:.06,rel:1});p.note('choir',t,3.7,67,[.5,.16],{atk:.06,rel:1});
 p.tune(0,'-:2 G5:1.5 F5:.5 | Eb5:2 D5:1 C5:1 | G4:3 -:1',[['vln',0,.9,{atk:.12,rel:.7}]],[1,.45]);p.tune(1,'Eb5:2 C5:2 | Eb4:3.5 -:.5',[['ooh',0,.7,{atk:.3,rel:1.2}]],[.9,.4]);
 p.tune(0,'C3:4 | B2:2 C3:2 | C3:3 -:1',[['vc',0,.6,{atk:.1,rel:1}],['cb',0,.5,{atk:.1,rel:1}]],[.9,.3]);p.tune(1,'Ab3:2 Ab3:2 | G3:3 -:1',[['vla',0,.5,{atk:.4,rel:1}]],[.8,.3]);p.note('subs',p.at(1),6,36,[.4,.04],{atk:.5,rel:1});
 p.note('_bd',p.at(1),0,50,.34);p.note('_bd',p.at(2),0,50,.2);p.note('_harp',p.at(2),0,48,.34);p.note('_harp',p.at(2,1),0,67,.2);p.note('_glock',p.at(2,2),0,84,.1);
}};
