// They Were Laughing: the Traitors' music box, still running after the blow, in two voices a beat apart; G minor drops through the floor to E flat minor; the last note of the tune is left out.
const{tr,THEMES}=require('../../orch');
module.exports={id:'lose-2',kind:'hit',key:'Gm',bpm:104,bars:6,hit:0,lead:.05,title:'They Were Laughing',tail:2.5,write(p){
 p.harmony(0,[['Gm',2],['Ebm/Gb',1],['D7b9',1],['Gm',2]]);const t=p.at(0);p.level=.92;
 p.boom(t,.84,{m:43,sub:31});p.crash(t,.4);p.note('_anvil',t,0,60,.4);
 for(const[i,m,g]of[['tuba',31,.7],['tbn',43,.75],['tbn',50,.65],['hn',55,.7],['hn',58,.65],['hn',62,.6],['tpt',67,.4]])p.note(i,t,1.7,m,[g,.1],{atk:.015,rel:.9});for(const m of[55,62,67,70,74])p.note('choir',t,2*p.barLen-.1,m,[.75,.16],{atk:.03,rel:.8});for(const m of[62,67,70])p.note('vla',t,2*p.barLen-.1,m,[.6,.16],{atk:.02,rel:.6});
 p.bass(0,4,[.8,.5],{lo:26,note:{atk:.05}});
 // the box, and its echo
 const box=(b,s,g,beat=0)=>p.tune(b,s,[['mbox',0,g],['_glock',1,g*.2]],1,{beat});const Q=THEMES.traitors.split(' ');box(0,Q.slice(0,7).join(' '),1.0,2);p.tune(0,Q.slice(0,5).join(' '),[['celesta',0,.6,{pan:-.5}]],1,{beat:3});
 // the floor goes
 p.note('_bd',p.at(2),0,52,.6);p.note('_timp',p.at(2),0,42,.5);p.pad('choir',2,2,[.46,.4],{lo:58,hi:75,n:3,note:{atk:.12}});p.tune(2,'Bb4:2 Gb4:2 | F#4:2 Eb4:1 D4:1',[['hn',0,.8],['vc',-1,.6]],[1,.8]);p.pad('vlntr',2,2,[.5,.34],{lo:74,hi:88,n:3,note:{atk:.08}});for(const x of[1.5,3])p.note('_bd',p.at(2,x),0,56,.36);p.note('_bd',p.at(3),0,54,.44);p.roll(p.at(3),p.at(4)-.05,38,[.3,.12]);
 // it runs down. one note short
 p.note('_bd',p.at(4),0,50,.5);p.note('_sub',p.at(4),0,31,.8);for(const[i,m,g]of[['cb',31,.5],['vc',43,.4],['vla',55,.3],['ooh',62,.36]])p.note(i,p.at(4),1.7*p.barLen,m,[g,.02],{atk:.15,rel:1.2});
 [[0,79],[1.1,74],[1.7,75],[2.35,74],[3.6,70],[5.0,72],[6.6,69]].forEach(([x,m],i)=>{p.note('mbox',p.at(4,x),0,m,.85-.07*i);p.note('_glock',p.at(4,x),0,m+12,.14-.012*i)});
}};
