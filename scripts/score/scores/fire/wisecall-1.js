// The Wise One is called: three strokes of a great bell, and the choir turns its head.
const K=require('./_kit');
module.exports={id:'wisecall-1',kind:'hit',key:'Em',bpm:72,bars:4,hit:0,lead:.05,title:'The Wise One Speaks',scene:'wise',write(p){K.mix(p,{_bd:.75,bells:1.3,_harp:.8});
 p.harmony(0,[['Em',1],['Cm/G',1],['Em',2]]);p.boom(p.at(0),1.1,{m:40,sub:28,gong:1.3});p.crash(p.at(0),.26);p.note('bells',p.at(0),0,'E4',.6);p.note('bells',p.at(0),0,'E3',.4);p.note('bells',p.at(1),0,'G3',.44);p.note('bells',p.at(2),0,'E3',.4);p.note('_bd',p.at(1),0,50,.6);p.note('_bd',p.at(2),0,50,.4);
 K.vox(p,0,'E3,B3,E4,G4,B4:4 G3,C4,Eb4,G4,C5:4 E3,B3,E4,G4,B4:8',[['choir',0,.6,{atk:.12}],['organ',0,.26,{lp:2400}],['hn',0,.4,{lp:2200},[0,1,2]]],[1.05,.06]);p.bass(0,4,[.6,.08],{lo:28});p.tune(0,'E6:4 | Eb6:4 | E6:6',[['vln',0,.4],['vlntr',0,.3]],[.9,.08]);
 K.run(p,'_harp',p.at(1),'E3','E6'.replace('E6','B5'),'E G B',1.5,[.3,.4]);p.tune(1,'G5:.5 Eb5:.5 C5:1 -:2 | B5:.5 G5:.5 E5:1 B4:2',[['celesta',0,.4],['_glock',1,.14]],[1,.6]);p.note('_belltree',p.at(0)+.1,0,60,.12);
}};
