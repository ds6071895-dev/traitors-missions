// A pouch in the fire, three in a bar: a breathless waltz going down a drain, celesta sparks.
const K=require('./_kit');
module.exports={id:'pouch-3',kind:'build',key:'Gm',bpm:152,meter:3,bars:12,hit:7,title:'Hold Your Breath',scene:'pouch',write(p){K.mix(p,{_bd:0.562,_harp:0.75,celesta:1.3});
 p.harmony(0,[['Gm',1],['Gm/F#',1],['Gm/F',1],['Em7b5',1],['Eb',1],['D7',2],['Gm',2],['Ebmaj7',1],['Gm',2]]);p.bass(0,7,[.34,.56],{lo:26});p.bass(7,5,[.56,.08],{lo:31});
 K.pulse(p,'cbpz',0,5,'0..',.6,{div:1,lo:26,len:0});K.stabs(p,'vlapz',0,3,'.xx',.4,{div:1,lo:'D3',hi:'D4',n:2});for(let b=0;b<3;b++)K.heart(p,p.at(b),.5,.18);K.heart(p,p.at(3),.55,.16);K.heart(p,p.at(3,1.5),.55,.16);for(let i=0;i<3;i++)K.heart(p,p.at(4,i),.6,.14);for(let i=0;i<6;i++)K.heart(p,p.at(5,i),.72,.13);
 p.tune(0,'G4:2 Bb4:1 | A4:2 Bb4:1 | D5:2 Bb4:1 | E5:2 G5:1 | G5:2 Bb5:1 | A5:3 | A5:3',[['vln',0,.56],['cl',0,.3],['choir',0,.3]],[.6,1.1]);p.ost('vlasp',2,3,'0121 21',[.2,.5],{div:4,lo:'D4'});p.ost('vlasp',5,2,'0121 21',.52,{div:4,lo:'D4'});p.ost('vlnsp',5,2,'3231 21',.46,{div:4,lo:'D5'});K.pulse(p,'vcsp',3,2,'0.0.0.',[.36,.54],{lo:36});K.pulse(p,'vcsp',5,2,'000000',.6,{lo:36});
 p.ost('celesta',0,7,'4.2.3.1.2.0.',[.16,.36],{div:4,lo:'D5'});K.vox(p,5,'C4,F#4:3 C4,F#4:3',[['hn',0,.5],['tbn',-1,.34]],1);p.roll(p.at(5),p.at(7)-.03,38,[.42,.44]);p.swell(p.at(7)-.03,.36,'M');
 p.boom(p.at(7),1.1,{m:43,sub:31});p.crash(p.at(7),.44);K.vox(p,7,'G2,D3,G3,Bb3,D4:6 G2,Eb3,G3,Bb3,D4:3 G2,D3,G3,Bb3:6',[['choir',0,.5,{},[1,2,3,4]],['hn',0,.5,{},[1,2,3]],['tbn',0,.44,{},[0,1]]],[1,.08]);K.run(p,'_harp',p.at(8,1),'G6'.replace('G6','D6'),'G3','G A Bb C D Eb F',1.4,[.5,.2]);p.tune(8,'-:2 D6:1 | Bb5:2 G5:1 | D5:3',[['celesta',0,.32],['_glock',1,.12]],[1,.6]);
}};
