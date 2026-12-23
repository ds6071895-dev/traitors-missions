// "...a TRAITOR." One blow, then everything stops, and in the hole it leaves the music box is playing, perfectly cheerful. Then the low brass laugh.
const {riff,blk}=require('./_kit');const {NOTE}=require('../../orch');
module.exports={id:'reveal-traitor-2',kind:'hit',key:'Gm',bpm:104,bars:5,hit:0,lead:.05,tail:2.4,title:'A Traitor (Music Box)',scene:'reveal',write(p){p.level=.82;
 p.harmony(0,[['Gm',1],['Gm',.75],['F#dim7/G',.75],['Gm',.5],['Eb/G',.5],['Gm',1.5]]);
 const h=p.at(0);p.boom(h,1.5,{m:43});p.crash(h,.7);p.note('_brake',h,0,60,.8);p.note('_snare',h,0,60,1);for(const[i,n]of[['tbnst',43],['tbnst',50],['hnst',55],['hnst',62],['hnst',67],['tptst',70],['tptst',74],['tptst',79],['vcsp',43],['cbsp',31],['vlasp',62],['vlnsp',79],['vlnsp',86]])p.note(i,h,.3,n,1.1);
 for(const n of[43,50,55,58,62])p.note('choir',h,.9,n,[.8,.4],{atk:.02,rel:2.6});p.note('tuba',h,1.2,31,[.9,.3],{atk:.02,rel:1.6});p.note('subs',h,p.barLen*4.4,31,[.6,.14],{atk:.02,rel:1.5});p.note('cb',h+.3,p.barLen*4.2,31,[.4,.12],{atk:.3,rel:1.5});
 // the box, alone. it slows down as the spring runs out
 const N=[[4,'G6'],[5,'D6'],[5.5,'Eb6'],[6,'D6'],[7,'Bb5'],[8.05,'C6'],[9.15,'A5'],[10.3,'Bb5'],[11.6,'G5']];N.forEach(([x,n],i)=>{p.note('mbox',p.at(0,x),0,n,.95-.02*i);p.note('_glock',p.at(0,x),0,NOTE(n)+(NOTE(n)<79?12:0),.3)});
 // the chuckle
 [[12.6,55,51],[13,54,50],[13.4,53,49],[13.8,50,46]].forEach(([x,a,b],i)=>{p.note('tbnst',p.at(0,x),0,b-0,.55-.05*i);p.note('hnst',p.at(0,x),0,a,.4-.04*i);p.note('vcpz',p.at(0,x),0,b-0,.6)});
 // and the voices close over it
 blk(p,1,'G3+Bb3+D4:3 F#3+A3+C4+Eb4:3 G3+Bb3+D4:2 G3+Bb3+Eb4:2',[['choir',0,.42,{lp:1400}],['vlntr',1,.3]],[.35,.7],{atk:.5,rel:.9});
 const e=p.at(3,2.2);p.boom(e,.85,{m:43});for(const[i,n,g]of[['tuba',31,.6],['tbn',43,.55],['tbn',50,.5],['choir',50,.5],['choir',55,.5],['choir',58,.45]])p.note(i,e,1.8,n,[g,g*.12],{atk:.05,rel:2.4});
}};
