// Claudia with a lantern on the way to the fire: one heart, one cello, one bell; then the dark opens a little. (talk)
const K=require('../fire/_kit');
module.exports={id:'vista-finale-2',kind:'vista',to:'finale',key:'Cm',bpm:66,bars:6,title:'By Lantern',write(p){K.mix(p,{_bd:.7,vc:1.2,_bow:1.8,_harp:.8,_glock:1.3});
 p.harmony(0,[['Cm',1],['Abmaj7/C',1],['Fm/C',1],['Db/C',1],['Eb/Bb',.5],['F7/A',.5],['Abmaj7',1]]);K.drone(p,'cb',0,4,'C2',[.36,.42]);K.drone(p,'subs',0,4,'C2',[.34,.36]);p.bass(4,2,[.44,.5],{lo:32});for(let b=0;b<5;b++)K.heart(p,p.at(b),.5+.04*b,.32);p.note('bells',p.at(0,2),0,'C4',.22);p.note('bells',p.at(3,2),0,'Db4',.2);p.note('_bow',p.at(1),0,60,.14);
 p.tune(0,'G2:2 Ab2:1 G2:1 | C3:2.5 Bb2:.5 G2:1 | Ab2:1.5 Bb2:.5 C3:2 | Db3:2 F3:1 Ab3:1 | G3:2 A3:1 Eb3:1 | G3:4',[['vc',0,.8]],[.75,1.1]);p.pad('vlntr',0,6,[.06,.36],{lo:'G5',hi:'Eb6',n:2});p.ost('_harp',0,5,'0...1... 2.......',[.36,.5],{div:4,lo:'C4'});
 p.pad('ooh',2,4,[.08,.4],{lo:'C4',hi:'C5',n:3});p.pad('hn',4,2,[.24,.46],{lo:'C3',hi:'C4',n:3,note:{lp:2200}});p.tune(4,'Bb4:1 G4:1 C5:1 F5:1 | Eb5:1.5 D5:.5 C5:2',[['vln',0,.54],['choir',0,.36]],[.8,1.05]);p.roll(p.at(4),p.at(5)-.04,43,[.05,.36]);p.boom(p.at(5),.75,{m:44,sub:32});p.tune(5,'-:2 C6:.5 G5:.5 Eb5:1',[['_glock',1,.13],['_harp',0,.4]],1);
}};
