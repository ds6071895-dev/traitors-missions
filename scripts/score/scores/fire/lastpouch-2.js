// The last pouch: a crack like a beam giving way, strings screaming downhill, then only the violas' breathing.
const K=require('./_kit');
module.exports={id:'lastpouch-2',kind:'hit',key:'Am',bpm:80,bars:3,hit:0,lead:.05,title:'Nothing Left to Burn',scene:'pouch',write(p){K.mix(p,{_bd:0.8,_brake:2.4,_anvil:2,all:0.83});
 p.harmony(0,[['Bdim7/A',1],['Am',2]]);p.boom(p.at(0),1.2,{m:45,sub:33});p.crash(p.at(0),.56);p.note('_brake',p.at(0),0,60,.3);p.note('_anvil',p.at(0),0,60,.24);p.drum('taiko',0,1,'X..X.x.x o.o..o..',[.66,.3],{m:41,spread:.6});
 K.vox(p,0,'A2,F3,B3,D4,G#4:3 A2,E3,A3,C4:9',[['hn',0,.6,{atk:.02},[1,2,3]],['tbn',0,.56,{atk:.02},[0,1]],['choir',0,.54,{atk:.04}]],[1.1,.08]);p.bass(0,3,[.62,.1],{lo:33,inst:['cb','tuba']});
 K.run(p,'vlnsp',p.at(0,3),'D6','D4','D F G# B',p.q*2.6,[.9,.4]);K.run(p,'vlasp',p.at(0,3),'D5','D3','D F G# B',p.q*2.4,[.7,.4]);p.tune(0,'G#5:3 A5:9',[['vlntr',0,.6]],[1,.05]);p.tune(1,'E4:3 F4:1 | E4:4',[['vla',0,.5],['cl',0,.3]],[.8,.15]);K.heart(p,p.at(1,2),.36,.3);
}};
