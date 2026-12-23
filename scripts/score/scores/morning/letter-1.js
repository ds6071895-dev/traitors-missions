// The Last Knock: a heart, a held G, and a line of celli climbing by half steps towards a door. Then the knock. It does not say who.
module.exports={id:'letter-1',kind:'build',key:'Gm',bpm:72,bars:6,hit:4,title:'The Last Knock',tail:2,write(p){
 p.harmony(0,[['Gm',1],['Gm/F#',1],['Ebmaj7/G',1],['D7sus4b9/G',1],['G5',2]]);
 // lub-dub, and it does not speed up, it only gets nearer
 for(let b=0;b<4;b++)for(const x of[0,2]){const g=[.22,.28,.35,.35][b];p.note('_bd',p.at(b,x),0,50,g);p.note('_bd',p.at(b,x+.42),0,53,g*.62);p.note('taiko',p.at(b,x),0,36,g*.3)}
 p.note('cb',p.at(0),4*p.barLen-.1,31,[.1,.62],{atk:1,rel:.12});p.note('subs',p.at(0),4*p.barLen-.1,31,[.16,.5],{atk:.8,rel:.08});
 // the climb, G to E flat, in halves
 p.tune(0,'G2:4 | A2:2 Bb2:2',[['vc',0,.95,{atk:.4}]],[.35,.8]);p.tune(2,'D3:2 Eb3:2 | D3:2 Eb3:2',[['vc',0,1.15,{atk:.3,rel:.12}]],[.85,.9]);
 p.note('vlntr',p.at(0,2),1.45*p.barLen,79,[.05,.3],{atk:1.2,rel:.6});p.note('vlntr',p.at(2),2*p.barLen-.05,80,[.42,.44],{atk:.5,rel:.1});p.note('vlntr',p.at(2),2*p.barLen-.05,79,[.34,.36],{atk:.5,rel:.1});
 p.note('ooh',p.at(1),p.barLen,62,[.06,.24],{atk:1,rel:.6});p.note('ooh',p.at(2),2*p.barLen-.05,63,[.5,.52],{atk:.4,rel:.1});p.note('ooh',p.at(2),2*p.barLen-.05,67,[.42,.44],{atk:.4,rel:.1});p.note('hn',p.at(2),2*p.barLen-.05,50,[.42,.46],{atk:.6,rel:.1,lp:900});
 // the clock on the mantelpiece
 for(let i=0;i<16;i++)p.note('_claves',p.at(0,i),0,60,(i%2?.5:.9)*(.5+i/20));for(let i=0;i<4;i++)p.note('piano',p.at(i),0,74,.32+.08*i);
 // knock
 const t=p.at(4);p.note('_bd',t,0,48,.62);p.note('taiko',t,0,36,.7);p.note('_logL',t,0,56,.7);p.note('_sub',t,0,31,.95);p.note('_timp',t,0,43,.42);p.note('_gong',t,0,55,.2);p.note('piano',t,0,31,.6);p.note('piano',t,0,43,.5);
 // and an open fifth in the doorway: neither good news nor bad
 for(const[i,m,g]of[['cb',31,.6],['vc',43,.62],['vc',50,.56],['vla',62,.5]])p.note(i,t+.05,1.9*p.barLen,m,[g,.03],{atk:.12,rel:1.4});p.note('ooh',t+.6,1.7*p.barLen,67,[.6,.03],{atk:.9,rel:1.4});p.note('_glock',t+1.6,0,86,.14);
}};
