// The Tower Loses Count: four bells tumbling over one another down to a low E, brass answering a semitone out, jackdaws in the violins.
module.exports={id:'bell-2',kind:'hit',key:'Em',bpm:132,bars:6,hit:0,lead:.05,title:'The Tower Loses Count',write(p){
 p.harmony(0,[['Em',2],['F/E',1],['Em',3]]);
 for(const[b,m,g]of[[0,52,1.2],[0,64,.8],[0,71,.5],[1.5,67,.6],[2.5,64,.55],[3.5,59,.6],[5,52,.9],[8,53,.9],[8,65,.5],[9.5,60,.5],[11,57,.5],[12,52,1],[12,59,.4],[15,59,.3],[17,52,.4]])p.note('bells',p.at(0,b),0,m,g*1.35);
 p.boom(p.at(0),.9,{m:40,sub:28});p.crash(p.at(0),.26);p.note('_anvil',p.at(0),0,56,.5);
 for(const[t,L,k]of[[0,1.6,1],[2,.8,.9],[3,1.4,.7]])for(const[i,m,g]of t===2?[['cb',40,.7],['tbn',41,.62],['tbn',48,.55],['hn',57,.66],['hn',60,.55],['tpt',65,.34]]:[['cb',40,.7],['tuba',40,.5],['tbn',47,.6],['tbn',52,.55],['hn',55,.62],['hn',59,.6],['tpt',64,.34]])p.note(i,p.at(t),L*p.barLen*.8,m,[g*k,g*k*.4],{atk:.02,rel:.7});
 // jackdaws
 for(const[b,k]of[[0,1],[1,.75],[2,.85],[3,.45]])p.tune(b,b===2?'C6:.25 A5:.25 F5:.25 C6:.25 A5:.25 F5:.25 C5:.25 A4:.25 -:2':'B5:.25 G5:.25 E5:.25 B5:.25 G5:.25 E5:.25 B4:.25 G4:.25 E5:.25 B4:.25 G4:.25 E4:.25 -:1',[['vlnsp',0,.95],['fl',0,.5,{atk:.01,rel:.1}]],[k,k*.7]);
 p.drum('taiko',0,4,'X..x..x.X.......',[.6,.28],{div:4,m:40});p.note('_timp',p.at(2),0,41,.6);p.note('_timp',p.at(3),0,40,.55);p.pad('choir',0,2,[.4,.2],{lo:59,hi:71,n:2,note:{atk:.08}});p.pad('choir',2,1,.36,{lo:59,hi:72,n:2,note:{atk:.06}});p.pad('vlntr',2,3.4,[.4,.03],{lo:71,hi:86,n:2,note:{atk:.1}});p.drum('_claves',3,3,'x.x.',[.42,.14],{div:1});p.note('subs',p.at(0),5*p.barLen,28,[.55,.04]);p.note('_swellS',p.at(2)-1.55,0,60,.22);
}};
