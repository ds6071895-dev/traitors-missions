// The loch at midnight; Claudia at the water's edge. A piper two miles off, a cello much nearer. (talk)
const K=require('../fire/_kit');
module.exports={id:'vista-night-4',kind:'vista',to:'night',key:'Am',bpm:69,bars:6,title:'Deep Water',write(p){K.mix(p,{_bd:.6,pipes:1.7,vc:1.15,_bow:1.8,_gong:1.2});
 p.harmony(0,[['Am',1],['F/A',1],['Dm/A',1],['E7/G#',1],['F',.5],['G',.5],['Am',1]]);K.drone(p,'cb',0,3,'A1',[.4,.4]);p.bass(3,3,[.4,.5],{lo:28});K.drone(p,'subs',0,3,'A1',[.36,.36]);p.boom(p.at(0),.5,{m:45,sub:33});p.note('_bow',p.at(0),0,60,.14);
 // water: the harp in the bass clef, slow rings
 p.ost('_harp',0,6,'0.1.2.3. 2.1.....',[.4,.5],{div:4,lo:'A2'});p.pad('vlntr',0,6,[.08,.3],{lo:'E5',hi:'C6',n:2});
 p.tune(0,'-:2 E5:1.5 G5:.5 | A5:3 G5:.5 E5:.5 | F5:1.5 E5:.5 D5:2',[['pipes',0,.4,{send:1.3,lp:2600}]],[.7,.9]);
 p.tune(1,'-:2 A2:1 C3:1 | D3:2.5 C3:.5 A2:1 | B2:2 E3:1 D3:1 | C3:1 F3:1 D3:1 G3:1 | E3:4',[['vc',0,.74]],[.8,1.1]);
 p.pad('choir',3,3,[.1,.4],{lo:'E3',hi:'C5',n:4});p.pad('hn',4,2,[.2,.42],{lo:'C3',hi:'E4',n:3,note:{lp:2200}});p.tune(4,'A5:2 B5:2 | C6:2 B5:.5 A5:1.5',[['vln',0,.46]],[.6,1]);p.roll(p.at(4),p.at(5)-.04,45,[.05,.34]);p.boom(p.at(5),.7,{m:45,sub:33});p.note('bells',p.at(5),0,'A3',.3);
}};
