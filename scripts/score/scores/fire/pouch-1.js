// A pouch in the fire: a heart that runs away with itself, strings sliding up the wall.
const K=require('./_kit');
module.exports={id:'pouch-1',kind:'build',key:'Am',bpm:120,bars:7,hit:4,title:'Into the Fire',scene:'pouch',write(p){K.mix(p,{_bd:0.54,_scrape:1.6});
 p.harmony(0,[['Am',1],['Bb/A',1],['E7',2],['Am',1],['Am6',1],['Am',1]]);
 p.bass(0,2,[.3,.44],{lo:33});p.bass(2,2,.56,{lo:28});
 K.rush(p.at(0),p.at(2),1.0,.42).forEach((t,i)=>K.heart(p,t,.42+i*.05,.2-.012*i));for(let i=0;i<8;i++)K.heart(p,p.at(2,i),.72,.13);
 p.note('_scrape',p.at(0),0,60,.13);p.tune(0,'E5:4 | F5:4',[['vlntr',0,.5]],[.3,.9]);p.pad('vlntr',2,2,.56,{lo:'E5',hi:'D6',n:3});p.tune(0,'-:2 A4:1 Bb4:1 | D5:2 F5:2',[['cl',0,.4],['vln',0,.4]],[.6,1]);
 K.pulse(p,'vcsp',1,1,'0.0. 0.0. 0.00 0000',[.3,.54],{div:4,lo:33+3});K.pulse(p,'vcsp',2,2,'0000',.6,{div:4,lo:40});p.ost('vlasp',2,2,'0123 2123',.5,{div:4,lo:'E3'});p.ost('vlnsp',2,2,'0102 0103',.4,{div:4,lo:'E5'});
 K.vox(p,2,'B3,D4,G#4:4 B3,D4,G#4:4',[['hn',0,.44],['choir',0,.44]],1);p.roll(p.at(2),p.at(4)-.03,40,[.42,.44]);p.swell(p.at(4)-.03,.36,'M');
 // the flare
 p.boom(p.at(4),1.1,{m:45,sub:33});p.crash(p.at(4),.5);p.note('_belltree',p.at(4)+.04,0,60,.16);K.vox(p,4,'A2,E3,A3,C4:4 A2,E3,F#3,C4:4 A2,E3,A3:4',[['tbn',0,.56,{},[0,1]],['hn',0,.5,{},[1,2]],['choir',0,.5]],[1,.1]);p.tune(4,'E6:12',[['vlntr',0,.44]],[1,.06]);p.bass(4,3,[.56,.1],{lo:33});
}};
