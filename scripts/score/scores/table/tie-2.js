// A dead heat: two choirs who will not give way, D minor and E flat minor by turns, each quieter and more certain than the last.
const {riff,blk}=require('./_kit');
module.exports={id:'tie-2',kind:'hit',key:'Dm',bpm:66,meter:3,bars:4,hit:0,lead:.05,tail:2.4,title:'Neither Will Give',scene:'tie',write(p){p.level=.84;
 p.harmony(0,[['Dm',.667],['Ebm',.667],['Dm',.667],['Bb/D',.667],['A7sus4',1.334]]);
 const h=p.at(0);p.boom(h,1.4,{m:38});p.crash(h,.6);p.note('bells',h,0,62,.8);p.note('bells',h,0,63,.7);
 // the blow is both answers at the same time
 for(const[i,n,g]of[['tuba',38,.8],['cb',38,.8],['tbn',45,.75],['tbn',50,.75],['tbn',51,.6],['hn',57,.7],['hn',58,.7],['hn',62,.7],['tpt',69,.45],['tpt',70,.45],['vlntr',81,.6],['vlntr',82,.6]])p.note(i,h,1,n,[g,g*.35],{atk:.012,rel:1.2});
 const L={pan:-.7},R={pan:.7};
 blk(p,0,'D3+F3+A3+D4+F4:2',[['choir',0,.8,L]],[1,.7],{atk:.015,rel:.5});blk(p,0,'-:2 Eb3+Gb3+Bb3+Eb4+Gb4:2',[['choir',0,.7,R]],[1,.8],{atk:.08,rel:.5});blk(p,0,'-:4 D3+F3+A3+D4+F4:2',[['choir',0,.56,L]],[1,.8],{atk:.12,rel:.6});blk(p,0,'-:6 D3+F3+Bb3+D4+F4:2',[['choir',0,.44,R]],[1,.8],{atk:.2,rel:.6});blk(p,0,'-:8 E3+A3+D4+E4:3.6',[['choir',0,.38]],[1,.3],{atk:.4,rel:1.6});
 p.tune(0,'D2:2 Eb2:2 D2:2 D2:2 A1:3.8',[['cb',0,.75],['subs',0,.6]],[.9,.6]);[[2,39],[4,38],[6,38],[8,45]].forEach(([x,m],i)=>{p.note('_timp',p.at(0,x),0,m,.6-.09*i);p.note('_bd',p.at(0,x),0,54,.5-.08*i)});
 // a coin still spinning on the table
 for(let i=0;i<22;i++){const t=2.2+9.2*(1-Math.pow(1-i/22,1.6));p.note('_tri',p.at(0,t),0,60,.55-.018*i,{pan:Math.sin(i)*.6});if(i%2)p.note('celesta',p.at(0,t),0,i%4===1?93:94,.42-.012*i)}
 p.note('solovln',p.at(0,5),p.q*6.4,81,[.3,.4],{atk:1.5,rel:1.6});
}};
