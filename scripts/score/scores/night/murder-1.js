// "The Blow": everything at once, then a room with one violin in it.
module.exports={id:'murder-1',kind:'hit',key:'Cm',bpm:60,bars:3,hit:0,lead:.05,tail:3,title:'The Blow',write(p){
 p.harmony(0,[['Cm',.75],['Ab/C',.75],['Fm/C',.5],['Cm',1]]);const n=(i,x,d,m,g,o)=>p.note(i,p.at(0,x),d,m,g,o);
 p.level=.78;
 // the blow, and its echo half a heartbeat later. D flat grinds against the C and then gives way
 p.boom(p.at(0),1.25,{m:48,sub:36});p.crash(p.at(0),.6);n('_anvil',0,0,60,.5);n('bells',0,0,48,.8);n('_brake',0,0,60,.4);
 for(const[i,m,g]of[['tbn',36,.95],['tbn',43,.8],['tbn',49,.6],['tuba',36,.9],['hn',60,.8],['hn',63,.8],['hn',55,.7],['tpt',72,.5],['tpt',73,.4],['vln',84,.6],['vln',85,.42],['vln',79,.5],['vla',63,.6],['vc',48,.7],['cb',36,.8]])n(i,0,.75,m,[g,g*.5],{atk:.01,rel:.5});
 for(const m of[55,60,63,67,72,73])n('choir',0,1.9,m,[.7,.12],{atk:.03,rel:1.2});p.boom(p.at(0,.62),.7,{m:43,sub:31,gong:0});for(const m of[36,43])n('tbnst',.62,0,m,.8);
 p.level=1;
 // what falls after it
 ['C6','Ab5','G5','Eb5','D5','C5','Ab4','G4'].forEach((m,i)=>n('_harp',.9+i*.13,0,m,.5-.04*i));n('_scrape',.4,0,60,.3);
 p.note('subs',p.at(0,1),7.5,36,[.6,.1],{atk:.4,rel:1.5});for(const[m,g]of[[36,.36],[48,.3]])n(m<40?'cb':'vc',1.2,8.5,m,[g,.05],{atk:1,rel:2});
 p.pad('vla',.75,2.25,[.2,.05],{lo:51,hi:64,n:2,note:{lp:1800,rel:1.6}});p.pad('choir',1.25,1.75,[.14,.04],{lo:55,hi:68,n:2,note:{rel:1.6}});
 // the violin: the box's little turn, slowed until it is grief
 p.tune(0,'G5:1.6 Ab5:.8 G5:1.1 Eb5:1.4 F5:1.3 D5:.6 C5:2.4',[['solovln',0,1.75,{atk:.18,rel:.8}]],[.9,.6],{beat:2.4});
}};
