// A pouch in the fire: no strings to hold on to. Sticks, skin, a piano's lowest wire, and brass opening like a furnace.
const K=require('./_kit');
module.exports={id:'pouch-2',kind:'build',key:'Cm',bpm:144,bars:8,hit:5,title:'The Colour of the Smoke',scene:'pouch',write(p){K.mix(p,{_bd:0.525,_claves:2.2,_logL:1.4,_logH:1.4,_anvil:2,_brake:2,all:0.931});
 p.harmony(0,[['Cm',2],['Db/C',1],['G7b9',2],['C5',1],['Ab/C',1],['C5',1]]);p.bass(0,5,[.3,.56],{lo:31});
 K.rush(p.at(0),p.at(3),.8,.13).forEach((t,i,L)=>{p.note(i%2?'_logH':'_logL',t,0,60,.24+.34*i/L.length);if(i%2===0)p.note('piano',t,0,'C2',.3+.3*i/L.length)});p.drum('_logL',3,2,'xxxx',.5,{spread:.8});p.drum('_claves',3,2,'x.xx.xx.',.22,{spread:.8});K.pulse(p,'piano',3,2,'0000',.5,{div:2,lo:31,len:0});
 [0,1,2].forEach(b=>K.heart(p,p.at(b),.5+.08*b,.2));p.drum('_bd',3,2,'X.x.X.x.',.66,{m:54});p.drum('taiko',3,2,'x.xxX.xx',.5,{m:41,spread:.6});
 // the furnace: horns and trombones swelling through closed teeth
 K.vox(p,0,'C3,G3:4 C3,Ab3:4 Db3,Ab3,F4:4 G2,F3,B3,Ab4:4 G2,F3,B3,Ab4:4',[['tbn',0,.5,{lp:1500},[0,1]],['hn',0,.56,{lp:2600},[1,2,3]]],[.35,1.1]);p.tune(3,'Ab5:8',[['tpt',0,.34],['choir',0,.4]],1);p.tune(0,'G4:4 | Ab4:4 | F4:4 | F4:8',[['choir',0,.44]],[.3,1]);p.roll(p.at(3),p.at(5)-.03,43,[.42,.44]);p.swell(p.at(5)-.03,.36,'M');
 p.boom(p.at(5),1.2,{m:36,sub:36});p.crash(p.at(5),.5);p.note('_anvil',p.at(5),0,60,.2);K.vox(p,5,'C2,C3,G3,C4,G4:12',[['tbn',0,.6,{},[0,1,2]],['hn',0,.56,{},[2,3,4]],['choir',0,.5,{},[2,3,4]]],[1,.08]);p.bass(5,3,[.6,.12],{lo:36,inst:['cb','tuba']});p.tune(6,'Ab4:2 G4:2 | G4:3',[['choir',0,.4]],[.6,.1]);p.note('piano',p.at(6),0,'C2',.4);p.note('piano',p.at(7),0,'C2',.3);
}};
