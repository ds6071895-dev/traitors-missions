// Who has been called wise? A tower of bells filling up from the bottom.
const K=require('./_kit');
module.exports={id:'wisebuild-1',kind:'build',key:'Dm',bpm:108,bars:8,hit:5,title:'The Tower Fills with Bells',scene:'wise',write(p){K.mix(p,{_bd:.6,bells:1.2,_harp:.7});
 p.harmony(0,[['Dm',1],['Bb/D',1],['Gm6/D',1],['A7/D',2],['Bb',1],['Gm',1],['Dm',1]]);
 K.drone(p,'cb',0,5,'D2',[.24,.56]);K.drone(p,'subs',0,5,'D2',[.24,.5]);
 // the bells: a peal of four, then the peal over itself
 const peal=(b,L,g)=>L.split(' ').forEach((n,i)=>p.note('bells',p.at(b,i),0,n,g*(i?.8:1.05)));peal(0,'D4',.3);p.note('bells',p.at(0,2),0,'A3',.26);peal(1,'F4 D4 Bb3 D4',.28);peal(2,'G4 E4 D4 Bb3',.32);peal(3,'A4 G4 E4 C#4',.4);peal(4,'A4 G4 E4 C#4',.4);
 p.ost('_glock',2,1,'2.1.',.12,{div:4,lo:'D6'});p.ost('_glock',3,2,'2.1.3.1.',.14,{div:4,lo:'C#6'});p.ost('mbox',1,4,'3210',[.14,.3],{div:4,lo:'D5'});
 p.tune(0,'D3:2 E3:1 F3:1 | F3:2 G3:1 D3:1 | G3:2 A3:1 Bb3:1 | C#4:4 | C#4:4',[['choir',0,.5],['vc',0,.36]],[.6,1.05]);p.pad('ooh',1,2,[.1,.34],{lo:'D4',hi:'Bb4',n:2});p.pad('choir',3,2,.46,{lo:'E4',hi:'G5',n:3});
 K.pulse(p,'vcsp',1,2,'0.0.0.00',[.2,.5],{div:4,lo:'D2'});K.pulse(p,'vcsp',3,2,'0.000.00',.58,{div:4,lo:'D2'});p.ost('vlasp',2,3,'0121',[.3,.46],{div:4,lo:'E3'});K.vox(p,3,'A3,C#4,G4:4 A3,C#4,G4:4',[['hn',0,.46]],1);
 p.drum('_bd',3,2,'X...x...',.6,{m:55});p.drum('_bd',0,3,'x.......',[.4,.6],{m:50});p.roll(p.at(3),p.at(5)-.03,45,[.36,.38]);p.swell(p.at(5)-.03,.34,'L');
 // the hit: not a victory, a door: B flat, wide open
 p.boom(p.at(5),1.05,{m:46,sub:34});p.crash(p.at(5),.4);['Bb3','D4','F4'].forEach((n,i)=>p.note('bells',p.at(5)+i*.07,0,n,.44));K.vox(p,5,'Bb2,F3,D4,F4,Bb4:4 G2,G3,D4,G4,Bb4:4 D3,A3,D4,F4,A4:4',[['choir',0,.54,{},[1,2,3,4]],['tbn',0,.44,{},[0,1]],['hn',0,.46,{},[1,2,3]],['vln',1,.36,{},[3,4]]],[1,.12]);p.bass(5,3,[.56,.1],{lo:31});
 peal(6,'G4',.26);p.note('bells',p.at(7),0,'D4',.2);p.tune(6,'D6:.5 Bb5:.5 G5:1 -:2 | A5:.5 F5:.5 D5:2',[['celesta',0,.3]],[1,.6]);
}};
