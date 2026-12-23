// You Were Wrong All Along: the full weight, then the castle's tune turned to face the wall: it falls where it used to climb, over a bass that goes down four stairs and stays in the cellar.
module.exports={id:'lose-1',kind:'hit',key:'Dm',bpm:80,bars:4,hit:0,lead:.05,title:'You Were Wrong All Along',tail:3,write(p){
 p.harmony(0,[['Dm',.5],['Dm/C',.5],['Bdim7',.5],['Bb',.5],['Em7b5',.5],['A7b9',.5],['Dm',1]]);const t=p.at(0);p.level=.9;
 p.boom(t,.84,{m:38,sub:38});p.crash(t,.5);p.note('_brake',t,0,60,.5);p.note('piano',t,0,26,1);p.note('piano',t,0,38,.9);
 const fall='A5:2 G5:.5 F5:1.5 | F5:1 E5:.5 D5:.5 D5:2 | Bb4:1.5 G4:.5 C#5:2 | D5:3.5 -:.5';
 p.tune(0,fall,[['vln',0,1.05,{atk:.04}],['vln',1,.5,{atk:.04}],['hn',-1,.85,{atk:.04}]],[1.1,.55]);p.tune(0,fall.split('|').slice(0,2).join('|'),[['tpt',0,.5,{atk:.03}],['tbn',-2,.6,{atk:.03}]],[1.1,.7]);
 p.tune(0,'D3:2 C3:2 | B2:2 Bb2:2 | E3:2 A2:2 | D3:3.5 -:.5',[['vc',0,.8,{atk:.04}],['tuba',-1,.55,{atk:.04}],['cb',-1,.8,{atk:.04}]],[1.1,.5]);p.pad('choir',0,3,[.8,.4],{lo:57,hi:77,n:4,note:{atk:.05,rel:.7}});p.pad('vla',0,3,[.62,.34],{lo:53,hi:67,n:2,note:{atk:.05}});
 p.pad('hn',0,2,[.5,.3],{lo:48,hi:62,n:2,note:{atk:.05}});for(const[b,x,g]of[[0,2,.7],[1,0,.75],[1,2,.6],[2,0,.45],[2,2,.45]]){p.note('_bd',p.at(b,x),0,54,g);p.note('_timp',p.at(b,x),0,b===2&&x===2?45:b===2?40:x?46:50-(b?3:2),g*.7)}p.note('_gong',p.at(1),0,54,.16);
 // the cellar
 p.boom(p.at(3),.5,{m:38,sub:38,gong:.7});for(const[i,m,g]of[['cb',26,.5],['vc',38,.45],['vc',45,.4],['vla',57,.34],['choir',62,.3],['choir',65,.26]])p.note(i,p.at(3),.95*p.barLen,m,[g,.02],{atk:.12,rel:1.6});p.note('subs',p.at(3),.9*p.barLen,26,[.5,.04],{atk:.1,rel:1});
 p.note('bells',p.at(3),0,50,.5);p.note('bells',p.at(3,2),0,50,.3);
}};
