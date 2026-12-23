// "...a FAITHFUL." The floor goes: a wrong chord, every string running down the stairs at once, and at the bottom one violin.
const {riff,blk}=require('./_kit');
module.exports={id:'reveal-faithful-1',kind:'hit',key:'Dm',bpm:60,bars:3,hit:0,lead:.05,tail:1.8,title:'A Faithful (The Fall)',scene:'reveal',write(p){p.level=.82;
 p.harmony(0,[['Bdim7',.625],['Dm',.625],['Bb',.5],['Gm',.5],['Dm/A',.5],['Dm',.25]]);
 const h=p.at(0);p.boom(h,1.5,{m:38});p.crash(h,.7);p.note('_anvil',h,0,60,.5);
 for(const[i,n,g]of[['tuba',35,.8],['cb',35,.8],['tbn',47,.8],['tbn',50,.8],['tbn',53,.7],['hn',56,.8],['hn',62,.8],['hn',65,.7],['tpt',68,.5],['tpt',74,.45],['choir',56,.7],['choir',59,.6],['choir',62,.7],['choir',65,.6],['choir',74,.6]])p.note(i,h,.62,n,[g,g*.6],{atk:.012,rel:1.1});
 // the fall: two octaves and a half in a second and a quarter, a pluck of silence, a last thud
 const run=[86,83,80,77,74,71,68,65,62,59,56,53,50,47,44,41,38];run.forEach((n,i)=>{const t=h+.5+i*.095+i*i*.0016,g=.95-.03*i;if(n>=57)p.note('vlnsp',t,.1,n,g);if(n>=50&&n<=74)p.note('vlasp',t,.1,n,g*.9);if(n<=62)p.note('vcsp',t,.12,n,g);if(n<=50)p.note('cbsp',t,.12,n,g);p.note('_harp',t,0,n,g*.4)});
 p.boom(p.at(0,2.62),.8,{m:38});p.note('subs',p.at(0,2.6),7,38,[.5,.12],{atk:.05,rel:2});
 // what is left in the room
 p.tune(0,'-:3 A5:1.5 F5:.5 | E5:.75 D5:1.25 G5:1.4 Bb4:.6 | A4:2.8 -:.2 D5:1',[['solovln',0,1.7,{rel:.9,atk:.14}]],[.95,.6]);
 blk(p,0,'-:2.6 A2+F3+D4:2.4 Bb2+F3+D4:2 G2+G3+D4:2 A2+F3+D4:2 D2+A2+F3:1',[['vc',0,.55]],[.75,.35],{atk:.5,rel:1.2});blk(p,0,'-:3 F3+D4:2 F3+D4:2 G3+Bb3:2 F3+D4:2.6',[['ooh',0,.7],['vla',0,.42]],[.6,.3],{atk:.7,rel:1.4});
 p.note('_harp',p.at(1,1),0,58,.4);p.note('_harp',p.at(1,3),0,55,.4);p.note('_harp',p.at(2,1),0,57,.36);p.note('celesta',p.at(2,3),0,86,.36);p.note('_bd',p.at(2,1),0,50,.24);
}};
