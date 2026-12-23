// Frost and starlight on the roofs: nothing low at all until the moon comes round the tower. 3/4.
const K=require('../fire/_kit');
module.exports={id:'vista-night-3',kind:'vista',to:'night',key:'Em',bpm:100,meter:3,bars:12,title:'Frost on the Leads',write(p){K.mix(p,{_bd:.55,_harp:.62,celesta:1.35,shaku:1.7,solovln:.85,_belltree:1.6,hn:1.15});
 p.harmony(0,[['Em',1],['Em/D',1],['Cmaj7',1],['Cmaj7/B',1],['Am7',1],['F#m7b5/A',1],['G/B',1],['B7/A',1],['C/G',1],['Am6/F#',1],['Em',2]]);
 p.note('_belltree',p.at(0),0,60,.2);p.ost('celesta',0,10,'5342 3142 3120',[.28,.4],{div:4,lo:'B4',accent:[1.15,.7,.85,.7]});p.ost('_harp',0,10,'0123 45',[.4,.48],{div:2,lo:'E3'});p.ost('_glock',0,10,'2.... .',.12,{div:2,lo:'G6'});
 p.tune(0,'B5:3 | F#5:2 G5:1 | E5:3 | B5:2 D6:1 | C6:3 | A5:2 E6:1 | D6:3 | D#6:2 F#6:1 | E6:3 | F#6:2 C6:1 | B5:6',[['solovln',0,1.7],['ooh',-1,.4]],[.7,1.1]);
 p.pad('ooh',0,6,[.14,.3],{lo:'E4',hi:'C5',n:2});p.bass(4,8,[.22,.46],{lo:28});p.pad('choir',6,6,[.2,.44],{lo:'G3',hi:'E5',n:4});K.vox(p,6,'D3,G3:3 D#3,F#3:3 E3,G3:3 E3,A3:3 E3,B3:6',[['hn',0,.52,{lp:2600}],['vc',0,.4]],[.7,1]);p.pad('vla',4,7,[.14,.34],{lo:'B3',hi:'A4',n:2});
 p.roll(p.at(7),p.at(8)-.05,47,[.04,.36]);p.swell(p.at(8)-.03,.3,'L');p.boom(p.at(8),.7,{m:43,sub:31});p.boom(p.at(10),.55,{m:40,sub:28});p.tune(10,'E6:.5 B5:.5 G5:.5 F#5:.5 E5:1 | -:1 B4:1 E5:1',[['celesta',0,.4],['_glock',1,.14]],1);p.tune(4,'-:1 E5:1 G5:1 | -:3 | -:1 B4:1 D5:1',[['shaku',0,.4]],1);
}};
