// Four Chairs, Three Cups: a repeated piano note that will not stop counting, bowed metal, plucked bass creeping upward; the door opens on a chord of C with an F sharp in it.
module.exports={id:'letter-2',kind:'build',key:'Em',bpm:84,bars:6,hit:4,title:'Four Chairs, Three Cups',tail:2,write(p){
 p.harmony(0,[['Em',1],['Em/D#',1],['F#m7b5/E',2],['Cmaj7',2]]);
 // the counting note: B, in eighths, one hand, slightly human; F sharp joins below, then C grinds against it
 for(let i=0;i<32;i++){const b=i/8;const g=(b<1?.26:b<2?.38:.54)*(i%8===0?1.2:i%2?.7:.88);p.note('piano',p.at(0,i/2)+(i%3===2?.008:0),0,71,g);if(b>=1&&i%2===0)p.note('piano',p.at(0,i/2),0,66,g*.6);if(b>=2&&i%4===2)p.note('piano',p.at(0,i/2),0,72,g*.75)}
 p.note('_bow',p.at(0),0,60,.36);p.note('_scrape',p.at(1),0,60,.2);
 // feet in the corridor
 p.tune(0,'E2:1 -:2 E2:1 | D#2:1 -:1 D#2:1 D#2:1 | E2:1 A2:1 C3:1 A2:1 | E2:1 A2:1 C3:1 A2:1',[['cbpz',0,1.0],['vcpz',0,.6]],[.6,1.05]);
 p.note('subs',p.at(0),2*p.barLen,28,[.1,.4],{atk:1,rel:.3});p.note('subs',p.at(2),2*p.barLen-.05,28,[.56,.6],{atk:.3,rel:.08});p.note('cb',p.at(1),p.barLen,28,[.1,.34],{atk:1,rel:.3});p.note('cb',p.at(2),2*p.barLen-.05,28,[.5,.56],{atk:.3,rel:.1});
 for(const[m,g]of[[60,.4],[57,.36],[66,.3]]){p.note('vla',p.at(1.5),.52*p.barLen,m-(m===66?2:0)-(m===60?1:0)+(m===57?2:0),[.05,g*.7],{atk:.7,rel:.3});p.note('vla',p.at(2),2*p.barLen-.05,m,[g*.95,g*1.05],{atk:.3,rel:.1})}
 p.note('vlntr',p.at(1),p.barLen,83,[.03,.2],{atk:1,rel:.4});p.note('vlntr',p.at(2),2*p.barLen-.05,84,[.3,.34],{atk:.3,rel:.1});p.note('vlntr',p.at(2),2*p.barLen-.05,78,[.24,.28],{atk:.3,rel:.1});p.pad('ooh',2,2,[.3,.34],{lo:60,hi:73,n:3,note:{atk:.4,rel:.1}});
 for(let b=0;b<4;b++){p.note('_bd',p.at(b),0,51,[.18,.26,.36,.36][b]);if(b>1){p.note('_bd',p.at(b,2),0,53,.32);p.note('_bd',p.at(b,3.5),0,56,.26)}}for(let i=8;i<32;i++)p.note('vcsp',p.at(0,i/2),.16,i%4===0?52:i<16?51:57,(i<16?.22:.4)*(i%4?.75:1.1));
 // the door
 const t=p.at(4);p.note('_bd',t,0,50,.95);p.note('_timp',t,0,48,.5);p.note('_sub',t,0,33,1.2);p.note('bells',t,0,64,.6);p.note('bells',t,0,71,.4);p.note('_gong',t,0,57,.14);p.note('_harp',t,0,36,.6);
 for(const[i,m,g]of[['cb',36,.55],['vc',48,.55],['vc',55,.5],['vla',64,.5],['vln',71,.46],['choir',67,.5],['choir',76,.44]])p.note(i,t+.02,1.95*p.barLen,m,[g,.03],{atk:.1,rel:1.3});p.note('fl',t+1.3,4,78,[.4,.03],{atk:.4,rel:1});[60,64,67,71,76,78,83].forEach((m,i)=>p.note('_harp',t+.12*i,0,m,.34));
}};
