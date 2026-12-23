// Two wooden drums, left and right, question and answer; between them a plucked bass that has been caught out and is walking round the room.
const {riff,blk}=require('./_kit');
module.exports={id:'debate-5',kind:'bed',key:'Cm',bpm:132,bars:44,loop:[4,44],title:'Interrogation',scene:'table',write(p){
 p.harmony(0,[['Cm',12],['Fm',4],['Cm',4],['Db',4],['Ab',4],['G',4],['Cm',4],['Gb',4],['G7',4]]);
 const R={C1:'C2! . . Eb2 . . F2 . | F#2! . G2 . . Bb2 . .',C2:'C2! . . Eb2 . . F2 . | F#2! . G2 . C3 . Bb2 G2',F1:'F2! . . Ab2 . . Bb2 . | B2! . C3 . . Eb2 . .',D1:'Db2! . . F2 . . Gb2 . | G2! . Ab2 . . F2 . .',A1:'Ab2! . . C3 . . Db3 . | D3! . Eb3 . . C3 . .',G1:'G2! . . B2 . . C3 . | C#3! . D3 . . B2 . .',G2:'G2! . . B2 . . D3 . | F3! . D3 . B2 G2 F2 D2',S1:'Gb2! . . Bb2 . . B2 . | C3! . Db3 . . Bb2 . .'};
 'C1 C1 C1 C2 C1 C2 F1 F1 C1 C2 D1 D1 A1 A1 G1 G2 C1 C1 S1 S1 G1 G2'.split(' ').forEach((k,i)=>{const b=i*2;riff(p,[['vcpz',0,.8],['cbpz',0,1]],b,R[k],b<4?.62:b<20?.7:b<32?.85:b<36?.6:.8);});
 // the interrogation. two bars each; the answers get shorter
 const L='X..x..x. X.x..... ........ ........',H='........ ........ ..X.x..x ..X.....',L2='X.x..x.x X..x.... ........ ..x...x.',H2='........ ......x. X.xx.x.. x.X.....',L3='X..xx.x. X..xx.x. ........ x.......',H3='........ .......x X.x.xx.x ..x.X...';
 for(let b=0;b<44;b+=4){const s=b%8?2:1;const[l,h]=b>=24&&b<32?[L3,H3]:s===1?[L,H]:[L2,H2];const g=b<4?.9:b>=32&&b<36?.75:b>=20&&b<32?1.25:1.05;const J=(x)=>x.replace(/ /g,'');
  // each line is two bars of sixteenths... read as eighth-notes it breathes over four
  p.drum('_logL',b,4,J(l),g,{div:2,note:{pan:-.6}});p.drum('_logH',b,4,J(h),g*.8,{div:2,note:{pan:.6}})}
 p.drum('_tumba',12,20,'.... ..x. .... ..xo .... ..x. ...x x.xo',.4,{note:{pan:.25}});
 for(let b=4;b<44;b++){const big=b>=20&&b<32,q=b>=32&&b<36;if(b%2===0)p.note('taiko',p.at(b),0,36,big?.55:q?.25:.4);if(big&&b%2)p.note('taiko',p.at(b,2.5),0,41,.3);if(!q)p.note('_tamb',p.at(b,3),0,60,big?.42:.28);p.note('_bd',p.at(b),0,56,big?.34:.2)}
 p.bass(4,40,[.2,.28],{lo:31,sub:.85});
 // breath through a bamboo flute: one note, bent away from the truth
 [[7,'G4:3 Gb4:1'],[11,'Bb4:1 G4:3'],[15,'Ab4:3 G4:1'],[19,'Eb5:1.5 D5:.5 C5:2'],[27,'Eb5:3 Db5:1'],[35,'G4:3 Gb4:1'],[39,'Db5:3 Bb4:1']].forEach(([b,s])=>p.tune(b,s,[['shaku',0,.9,{atk:.25,rel:.9}]],.8));
 // low reeds agreeing with each other
 blk(p,12,'C3+Ab3:16 C3+G3:16 Db3+Ab3:16 C3+Ab3:16 B2+G3:16',[['bn',0,.34]],[.5,1],{atk:.7,rel:.8});
 blk(p,36,'Db3+Gb3:16 D3+F3:16',[['bn',0,.36],['vc',0,.3,{lp:800}]],[.7,.9],{atk:.7});
 // brass a long way off, where the harmony slips
 [[20,'Ab3+Db4'],[22,'Ab3+F4'],[24,'Ab3+Eb4'],[28,'B3+G4'],[36,'Bb3+Gb4'],[40,'B3+F4']].forEach(([b,c])=>blk(p,b,c+':1.5',[['hn',0,.7,{lp:900}],['tpt',0,.5,{lp:1300}]],[1,.5],{atk:.05,rel:.9}));
 blk(p,20,'F6+Ab6:16 Eb6+Ab6:16 D6+G6:16',[['vlntr',0,.28]],[.4,1],{atk:2,rel:1.6});blk(p,36,'Db6+Gb6:16 D6+F6:16',[['vlntr',0,.26]],[.6,.8],{atk:2,rel:1.6});
 p.boom(p.at(0),.4,{m:36});p.boom(p.at(20),.5,{m:49,sub:37});p.boom(p.at(36),.45,{m:42});p.note('_ratchet',p.at(31,2),0,60,.3);p.note('_scrape',p.at(18),0,60,.5);p.note('_brake',p.at(32),0,60,.6);p.note('_brake',p.at(24),0,60,.6);
}};
