// Thirty Seconds, Said the Bell: one great stroke on C, the hall ringing with it, and under the ringing the clocks all start at once.
module.exports={id:'bell-1',kind:'hit',key:'Cm',bpm:120,bars:5,hit:0,lead:.05,title:'Said the Bell',write(p){
 p.harmony(0,[['Cm',2],['Fm/C',1],['Cm',2]]);
 for(const[m,g]of[[48,2.1],[60,1.2],[63,.4],[67,.55]])p.note('bells',p.at(0),0,m,g);p.boom(p.at(0),.7,{m:48,sub:36});p.crash(p.at(0),.2);
 for(const[i,m,g]of[['cb',36,.7],['tuba',36,.5],['tbn',48,.55],['tbn',43,.5],['hn',55,.6],['hn',60,.55],['vc',51,.5],['choir',60,.36],['choir',67,.3]])p.note(i,p.at(0),1.2,m,[g,g*.4],{atk:.02,rel:2});
 p.pad('vlntr',0,4,[.44,.08],{lo:72,hi:87,n:3,note:{atk:.1}});p.ost('vcsp',0,4,'0.00 .00. 0.00 .001',[.72,.3],{div:4,lo:36});p.ost('vlasp',.5,3.5,'0121',[.5,.2],{div:4,lo:60});p.drum('_claves',0,5,'.xxx',[.5,.24],{div:1});p.drum('_logH',1,3,'.x.x.x.x',[.34,.16],{div:2});
 // and again
 for(const[m,g]of[[48,1.5],[60,.7]])p.note('bells',p.at(2),0,m,g);p.note('_timp',p.at(2),0,48,.5);p.note('_bd',p.at(2),0,54,.3);p.tune(0,'-:2 G4:.5 Ab4:.5 G4:1 | -:2 G4:.5 Ab4:.5 G4:1 | -:2 Ab4:.5 C5:.5 Ab4:1 | -:2 G4:.5 Ab4:.5 G4:1',[['hnst',0,.95],['tptst',0,.5]],[1,.45]);
 for(const[m,g]of[[48,1]])p.note('bells',p.at(4),0,m,g);p.note('subs',p.at(0),2.4,36,[.5,.1]);
}};
