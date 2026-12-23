// It is done. A great door, its bolt, the bell for one person, and four notes going down the steps to the cars.
const {riff,blk}=require('./_kit');
module.exports={id:'banishhit-1',kind:'hit',key:'Am',bpm:63,bars:3,hit:0,lead:.05,tail:2.6,title:'The Vote Is Final',scene:'banish',write(p){p.level=.84;
 p.harmony(0,[['Am',1.25],['Em/G',.5],['F',.5],['E',.5],['Am',.5]]);
 const h=p.at(0);p.boom(h,1.5,{m:45});p.crash(h,.45);p.note('_brake',h,0,60,.9);p.note('_anvil',h+.012,0,60,.7);p.note('taiko',h,0,36,1.1);p.note('piano',h,0,33,1.2);p.note('piano',h,0,28,.9);
 for(const[i,n,g]of[['tuba',33,.9],['cb',33,.9],['vc',45,.8],['tbn',45,.9],['tbn',52,.8],['hn',57,.8],['hn',52,.6]])p.note(i,h,1.3,n,[g,g*.35],{atk:.012,rel:1.2});
 // the bolt
 p.note('_anvil',p.at(0,1.5),0,60,.5,{lp:3000});p.note('_logL',p.at(0,1.5),0,60,1);p.note('_ratchet',p.at(0,1.62),0,60,.3);p.note('_bd',p.at(0,1.5),0,60,.5);
 [[3,.9],[7,.62],[11,.3]].forEach(([x,g])=>{p.note('bells',p.at(0,x),0,57,g);p.note('bells',p.at(0,x),0,64,g*.3);p.note('_bd',p.at(0,x),0,50,g*.4)});
 // down the steps
 p.tune(0,'-:3 A3:1.25 C4:.75 B3:1.25 G3:.75 A3:1.25 F3:.75 G#3:1.4 E3:.6',[['vc',0,.95],['hn',0,.4,{lp:1200}]],[.95,.6]);p.tune(0,'-:3 A1:2 G1:2 F1:2 E1:2',[['cb',0,.8],['subs',0,.6]],[.8,.6]);
 blk(p,0,'-:3 C4+E4:2 B3+E4:2 A3+C4:2 G#3+B3:2',[['choir',0,.5,{lp:1500}],['vla',0,.42]],[.8,.45],{atk:.35,rel:1.2});
 const e=p.at(0,11);for(const[i,n,g]of[['vc',45,.6],['vc',52,.4],['cb',33,.55],['choir',57,.3],['choir',60,.26]])p.note(i,e,1.5,n,[g,g*.1],{atk:.12,rel:2});p.note('subs',e,2.2,33,[.4,.03],{atk:.1,rel:1});
}};
