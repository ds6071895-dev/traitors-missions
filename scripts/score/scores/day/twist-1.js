// There Is Something I Haven't Told You: one enormous breath out of the low brass, G with a D flat in its teeth; then a bassoon,
// examining its nails.
module.exports={id:'twist-1',kind:'hit',key:'Gm',bpm:84,bars:4,hit:0,lead:.05,title:"Something I Haven't Told You",write(p){
 p.harmony(0,[['Gm',.5],['C#dim7/G',1],['Gm',.5],['Ab7',.5],['Gm',1.5]]);
 p.boom(p.at(0),1.15,{m:43,sub:31});p.crash(p.at(0),.3);p.note('_brake',p.at(0),0,44,.4);
 const br=(b,L,ns,g)=>{for(const[i,m,k]of ns)p.note(i,p.at(0,b)-.01,L*p.q,m,[g*k,g*k*.45],{atk:.015,rel:1.1})};
 br(0,1.8,[['cb',31,.9],['tuba',31,.95],['tuba',43,.6],['tbn',38,1],['tbn',43,1],['tbn',50,.8],['hn',55,.8],['hn',58,.7],['vc',43,.7],['vla',58,.6]],1);p.note('subs',p.at(0),4*p.q,31,[.75,.4]);
 p.boom(p.at(0,2),.8,{m:43,sub:31});br(2,3.4,[['cb',31,.9],['tuba',31,.95],['tbn',37,1],['tbn',43,.95],['tbn',52,.8],['hn',55,.8],['hn',61,.85],['hn',64,.6],['vc',49,.7],['vla',61,.6],['choir',61,.6],['choir',70,.4]],1);p.ost('vcsp',.5,1,'0000',[.9,.3],{div:4,lo:43});
 p.pad('vlntr',0,2,[.6,.08],{lo:73,hi:88,n:3,note:{atk:.02}});p.note('_scrape',p.at(1),0,56,.2);p.note('subs',p.at(1),4*p.q,31,[.4,.1]);
 // nails
 p.tune(1,'-:2 -:.5 G3:.5 Bb3:.5 D4:.5 | Gb4:1 F4:.5 Eb4:.5 D4:.75 C#4:.25 D4:1 | G3:.5 -:3.5',[['bn',0,1.05,{atk:.03,rel:.15}]],[.95,.8]);p.tune(2,'Ab2:1 Eb2:1 G2:1 D2:1 | G2:1 -:3',[['vcpz',0,.8],['cbpz',0,.6]],[.9,.8]);p.tune(2,'-:3 A5:.25 Bb5:.25 C#6:.25 D6:.25 | G6:1 -:3',[['celesta',0,.42]],1);p.note('_tri',p.at(3,1),0,60,.3);
}};
