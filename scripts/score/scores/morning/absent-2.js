// The Cup Stops Halfway: no drum at all to speak of: a teaspoon, an indrawn breath of strings that will not resolve, a girl's voice asking twice, and low A for an answer.
module.exports={id:'absent-2',kind:'hit',key:'Am',bpm:66,bars:3,hit:0,lead:.05,title:'The Cup Stops Halfway',tail:2,write(p){
 p.harmony(0,[['Am',1],['Fm/Ab',1],['Am',1]]);const t=p.at(0);
 p.note('_anvil',t,0,64,.3);p.note('_tri',t,0,60,1.0);p.note('_glock',t,0,95,.6);p.note('_glock',t+.02,0,96,.5);p.note('piano',t,0,33,.8);p.note('piano',t,0,45,.6);p.note('_sub',t,0,33,1.2);p.note('_bd',t,0,50,.6);p.note('cbpz',t,0,33,1.2);p.note('_bow',t,0,60,.4);
 // the breath: every violin on one seventh, sharp, then thinning
 for(const[i,m,a,b]of[['vlntr',76,.8,.12],['vlntr',84,.7,.1],['vlntr',83,.55,.05],['vla',60,.6,.1],['vla',64,.55,.1],['choir',71,.5,.08],['choir',76,.46,.08]])p.note(i,t,p.barLen-.05,m,[a,b],{atk:.015,rel:.9});
 p.note('cb',t+.3,p.barLen-.3,33,[.5,.4],{atk:.5,rel:.4});
 // the voice asks, and asks again lower
 p.tune(0,'-:1.5 E5:1 D#5:.5 E5:1 | C5:2 -:.5 Ab4:.5 C5:1 | B4:1 A4:2.5 -:.5',[['ooh',0,1.4,{atk:.14,rel:1,pan:0}]],[1,.55]);
 for(const[m,g]of[[53,.44],[56,.4],[60,.4]])p.note('vla',p.at(1),p.barLen,m,[g,.24],{atk:.5,rel:.8});p.note('vc',p.at(1),p.barLen,44,[.5,.3],{atk:.4,rel:.6});p.note('subs',p.at(1),p.barLen,32,[.44,.3],{atk:.4,rel:.5});
 p.note('_bd',p.at(1),0,50,.4);p.note('_bd',p.at(1,.5),0,52,.24);
 for(const[i,m,g]of[['cb',33,.4],['vc',45,.4],['vla',52,.34],['vla',60,.3]])p.note(i,p.at(2),.8*p.barLen,m,[g,.02],{atk:.3,rel:1.2});p.note('subs',p.at(2),.8*p.barLen,33,[.36,.04],{atk:.3,rel:.8});p.note('_harp',p.at(2),0,45,.4);p.note('_harp',p.at(2,1),0,64,.24);p.note('_harp',p.at(2,2),0,69,.18);
}};
