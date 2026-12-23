// A dead heat: the same blow twice, once from each side of the room, exactly as hard. Then two clocks, a hair apart.
const {riff,blk}=require('./_kit');
module.exports={id:'tie-1',kind:'hit',key:'Gm',bpm:84,bars:4,hit:0,lead:.05,tail:2.2,title:'Dead Heat',scene:'tie',write(p){p.level=.86;
 p.harmony(0,[['Gm',.5],['Ebm',.5],['Gm',1],['Ebm',1],['D7b9',1]]);
 const side=(t,ns,pan,o)=>{p.boom(t,1.15,{m:o,sub:31,gong:.6});p.note('_crashm',t,0,60,.45,{pan});ns.forEach(([i,n,g])=>p.note(i,t,1.05,n,[g,g*.4],{atk:.015,rel:.5,pan}))};
 side(p.at(0),[['tbn',43,.8],['tbn',50,.8],['hn',58,.75],['hn',62,.75],['tuba',31,.7],['vla',67,.6],['vln',74,.5]],-.7,43);
 side(p.at(0,2),[['tbn',46,.8],['tbn',51,.8],['hn',58,.75],['hn',54,.75],['tuba',39,.7],['vla',66,.6],['vln',75,.5]],.7,39);
 // both, held against each other: D and E flat
 p.note('vlntr',p.at(1),p.barLen*2.7,74,[.5,.12],{atk:.3,rel:1,pan:-.8});p.note('vlntr',p.at(1),p.barLen*2.7,75,[.5,.12],{atk:.3,rel:1,pan:.8});p.note('vln',p.at(1),p.barLen*2.6,86,[.2,.14],{atk:1.2,rel:1.4,pan:0,lp:3000});
 [[1,43,-.6],[1.5,46,.6],[2,42,-.6],[2.5,39,.6],[3,38,0]].forEach(([b,n,pan])=>{p.note('vc',p.at(b),p.barLen*(b===3?.9:.48),n<36?n+12:n,[.5,.4],{atk:.15,rel:.9,pan});p.note('cbpz',p.at(b),0,n>50?n-12:n,.8,{pan})});
 for(let i=0;i<12;i++){p.note('_logL',p.at(1,i),0,60,.8-.045*i,{pan:-.85});p.note('_logH',p.at(1,i+.5+i*.012),0,60,.8-.045*i,{pan:.85})}
 blk(p,1,'G3+Bb3+D4:4 Gb3+Bb3+Eb4:4 F#3+C4+Eb4:3.4',[['choir',0,.42,{lp:1300}]],[.7,.8],{atk:.5,rel:1.2});p.note('subs',p.at(1),p.barLen*2.9,31,[.4,.3],{atk:.4,rel:1});
 p.note('bells',p.at(1),0,55,.7);p.note('bells',p.at(3),0,54,.5);
}};
