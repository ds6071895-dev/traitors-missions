// The card. Awe first; and the great chord has no third in it, so it will not tell you.
const K=require('./_kit');
module.exports={id:'role-1',kind:'build',key:'Gm',bpm:96,bars:8,hit:5,title:'Turn It Over',scene:'role',write(p){K.mix(p,{_bd:.6,vcsp:1.2,_glock:1.3});
 p.harmony(0,[['Gm',1],['Gm/F',1],['Ebmaj7',1],['D7sus4',2],['G5',1],['Eb/G',1],['G5',1]]);
 p.bass(0,5,[.26,.6],{lo:26});p.bass(5,3,[.6,.12],{lo:31});
 for(const[b,x]of[[0,0],[1,0],[2,0],[2,2]])K.heart(p,p.at(b,x),.4+b*.08,.26);for(let i=0;i<8;i++)K.heart(p,p.at(3,i),.64,.2);
 // one question, three times, a step higher each time, passed upward
 p.tune(0,'D4:1 Eb4:3',[['cl',0,.5],['vla',0,.3]],1);p.tune(1,'D5:1 F5:3',[['ooh',0,.4],['vla',0,.4]],1);p.tune(2,'Eb5:1 G5:3',[['vln',0,.5],['ooh',0,.4]],1);
 p.tune(0,'G5:.5 D5:.5 Bb4:1 -:2 | A5:.5 F5:.5 D5:1 -:2 | Bb5:.5 G5:.5 D5:1 Bb5:.5 G5:.5 D5:1',[['celesta',0,.4],['_glock',1,.15]],1);
 p.ost('vlasp',1,2,'0121',[.16,.44],{div:4,lo:'D3'});p.ost('vlasp',3,2,'0121',.54,{div:4,lo:'D4'});K.pulse(p,'vcsp',2,1,'0.0.0.00',[.3,.5],{div:4,lo:36});K.pulse(p,'vcsp',3,2,'0.000.00',.56,{div:4,lo:36});
 p.pad('choir',1,2,[.1,.4],{lo:'D4',hi:'D5',n:3});p.pad('choir',3,2,[.5,.52],{lo:'D4',hi:'A5',n:4});p.pad('vlntr',3,2,[.42,.44],{lo:'D5',hi:'D6',n:3});K.vox(p,3,'A3,D4,G4:4 A3,D4,G4:4',[['hn',0,.5],['tbn',-1,.3]],1);p.drum('taiko',3,2,'x.xxx.xx',.42,{m:42,spread:.5});p.roll(p.at(3),p.at(5)-.03,38,[.4,.42]);p.swell(p.at(5)-.03,.36,'L');
 p.boom(p.at(5),1.15,{m:43,sub:31});p.crash(p.at(5),.46);K.vox(p,5,'G3,D4,G4,D5:4',[['choir',0,.62],['hn',0,.5,{},[0,1,2]],['tbn',-1,.4,{},[0,1,2]]],[1,.6]);p.note('organ',p.at(5),2.9*p.barLen,'G2',[.4,.06],{rel:1.5});p.tune(5,'G6:12',[['vln',0,.4],['vlntr',0,.2]],[1,.1]);
 p.tune(6,'Eb4:3 D4:1 | D4:4',[['hn',0,.44,{lp:1600}],['ooh',0,.4]],[.8,.3]);p.tune(6,'G5:.5 Eb5:.5 Bb4:1 -:2 | G5:.5 D5:1',[['celesta',0,.34],['_glock',1,.12]],[.9,.6]);
}};
