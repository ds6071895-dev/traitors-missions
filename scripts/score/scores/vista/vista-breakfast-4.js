// Claudia by the walled garden, mist lifting: dulcimer, a low whistle, chords that keep brightening a fifth at a time. 3/4. (talk)
const K=require('../fire/_kit');
module.exports={id:'vista-breakfast-4',kind:'vista',to:'breakfast',key:'Am',bpm:92,meter:3,bars:11,title:'The Walled Garden',write(p){K.mix(p,{dulc:1.4,panfl:1.2,_bd:.5,fiddle:1.2,mbox:1.3,hn:1.1});
 p.harmony(0,[['Am',1],['Am/G',1],['D/F#',1],['F',1],['C/E',1],['G/D',1],['Dm7',1],['Em7',1],['F',1],['G',1],['A',1]]);p.bass(0,11,[.28,.42],{lo:28});
 p.ost('dulc',0,10,'0.21 3.21 2.1.',[.34,.44],{div:4,lo:'C3',accent:[1.15,.7,.9,.7]});p.pad('vln',0,11,[.14,.32],{lo:'A5',hi:'G6',n:2});p.pad('vla',2,9,[.1,.3],{lo:'D3',hi:'C4',n:2,note:{lp:2000}});
 p.tune(1,'-:1.5 E5:.5 G5:1 | F#5:3 | -:1.5 C5:.5 A5:1 | G5:3',[['panfl',0,.4]],[.8,1]);p.tune(0,'E6:1 -:2 | -:3 | D6:1 -:2 | -:3 | C6:1 -:2 | -:3 | A5:1 -:2',[['mbox',0,.24]],1);
 p.tune(5,'B3:1.5 D4:.5 G4:1 | F4:2 E4:.5 D4:.5 | G4:1.5 F#4:.5 E4:1 | A4:1.5 C5:.5 F5:1 | D5:2 B4:1 | C#5:3',[['fiddle',0,.5],['vc',-1,.5]],[.7,1.1]);K.vox(p,7,'B3,E4:3 C4,F4:3 B3,G4:3 C#4,E4,A4:3',[['hn',0,.44,{lp:2400}],['ooh',0,.34]],[.7,1]);p.roll(p.at(9),p.at(10)-.04,45,[.03,.24]);p.boom(p.at(10),.4,{m:45,sub:33,gong:.4});K.run(p,'_harp',p.at(10)+1,'A3','A5','A C# E',.9,[.4,.24]);
}};
