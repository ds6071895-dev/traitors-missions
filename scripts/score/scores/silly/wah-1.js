// "Oh Dear": four notes on a trombone. Everybody knows which four.
module.exports={id:'wah-1',kind:'hit',key:'Dm',bpm:92,bars:4,hit:0,lead:.05,title:'Oh Dear',write(p){
 p.harmony(0,[['D',.25],['C#',.25],['C',.25],['B',.25],['B',3]]);
 [[62,0,.85],[61,1,.85],[60,2,.85]].forEach(([m,b,l])=>{p.note('tbn',p.at(0,b),p.q*l*.8,m,[.9,.5],{atk:.05,rel:.12});p.note('tbn',p.at(0,b)+p.q*.12,p.q*l*.55,m-12,.45,{atk:.05,rel:.12});p.note('tuba',p.at(0,b),p.q*.3,m-24,.6,{atk:.02,rel:.1})});
 // the long one, wobbling, and giving up
 for(let i=0;i<9;i++){const t=p.at(0,3)+i*.24;p.note('tbn',t,.25,59,[.95-i*.06,.45-i*.04],{atk:.05,rel:.1});p.note('tbn',t,.25,47,[.5-i*.04,.3-i*.03],{atk:.05,rel:.1})}
 p.note('tuba',p.at(0,3),2.4,35,[.7,.2],{atk:.04,rel:.4});p.note('_bd',p.at(2),0,58,.5);p.note('_snare',p.at(1,3.5),0,60,.3);p.note('_snare',p.at(1,3.75),0,60,.35);p.note('_crashm',p.at(2),0,60,.5);
}};
