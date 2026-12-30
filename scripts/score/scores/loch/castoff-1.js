// "Cast Off": a ship's horn's worth of brass, a bell, and the rope going over the side
module.exports={id:'castoff-1',kind:'hit',key:'Em',bpm:84,bars:4,hit:0,lead:.05,title:'Cast Off',write(p){
 p.harmony(0,[['Em',4]]);p.boom(p.at(0),1.15,{m:40,sub:28,gong:.6});p.crash(p.at(0),.42);p.note('bells',p.at(0),0,64,.7);p.note('bells',p.at(2),0,59,.36);
 for(const[i,m,g]of[['tuba',28,.8],['tbn',40,.85],['tbn',47,.75],['hn',52,.8],['hn',55,.6],['cb',28,.7],['vc',40,.6],['vc',47,.5]])p.note(i,p.at(0),p.barLen*1.5,m,[g,g*.15],{atk:.03,rel:1.6});
 p.pad('choir',0,2,[.5,.1],{lo:52,hi:71,n:4,note:{atk:.05,rel:2}});p.pad('vlntr',0,3,[.4,.04],{lo:76,hi:91,n:3,note:{rel:1.6}});p.roll(p.at(0),p.at(2),40,[.4,.03]);
}};
