// Lost. A solo violin and a piano in an empty hall; the castle's tune, remembered wrong. 
const K=require('./_kit');
module.exports={id:'loss-1',kind:'bed',key:'Am',bpm:63,bars:20,loop:[0,20],title:'The Empty Chair',scene:'loss',write(p){K.mix(p,{solovln:0.85,_bd:0.5,piano:1.2});
 p.harmony(0,[['Am',1],['Em/G',1],['F',1],['C/E',1],['Dm7',1],['Am/C',1],['Bm7b5',1],['E7',1]]);p.harmony(8,[['Am',1],['F/A',1],['Fm/Ab',1],['C/G',1],['D7/F#',1],['Fmaj7',1],['Am/E',1],['E7',1]]);p.harmony(16,[['F',1],['Dm/F',1],['Am/E',1],['E7sus4',1]]);
 // piano, left hand and a few right-hand notes, never hurried
 p.ost('piano',0,16,'0.2.4.3.',[.3,.4],{div:2,lo:'E3',accent:[1.1,.7,.85,.7],len:0});for(let b=0;b<20;b++){const m=p.bassNote(p.chordAt(b).c,33);p.note('piano',p.at(b),0,m,.4)}p.ost('piano',16,4,'0..2..4.',[.34,.24],{div:2,lo:'E3',len:0});
 p.bass(0,20,[.14,.3],{lo:28});
 // the violin
 p.tune(0,'-:4 | -:2 B4:1 C5:1 | C5:2.5 A4:.5 F4:1 | E4:4 | F4:1.5 G4:.5 A4:1 D5:1 | C5:2 A4:2 | B4:1 A4:1 F4:1.5 D4:.5 | E4:3 -:1',[['solovln',0,1.9]],[.7,.95]);
 p.pad('vc',4,12,[.12,.34],{lo:'E3',hi:'E4',n:2});p.pad('vla',6,10,[.08,.26],{lo:'C4',hi:'C5',n:2,note:{lp:2600}});
 p.tune(8,'A4:1.5 B4:.5 C5:2 | F5:2 C5:1.5 A4:.5 | F5:1.5 Eb5:.5 C5:2 | E5:3 D5:.5 C5:.5 | D5:1.5 C5:.5 A4:1 F#5:1 | E5:2 A5:2 | C6:1.5 B5:.5 A5:1 E5:1 | G#5:3 B4:1',[['solovln',0,2]],[.9,1.15]);
 p.tune(8,'E4:4 | F4:4 | F4:4 | E4:4 | D4:4 | C4:4 | E4:2 C4:2 | D4:4',[['ehorn',0,.26],['ooh',0,.22]],[.7,1]);p.pad('vln',12,5,[.06,.3],{lo:'E5',hi:'C6',n:2,note:{atk:1}});p.roll(p.at(14),p.at(16),40,[.02,.2]);
 p.note('_gong',p.at(16),0,50,.15);p.note('_bd',p.at(16),0,46,.4);p.tune(16,'A5:2 G5:.5 F5:.5 C5:1 | A4:2 F4:1.5 D4:.5 | E4:2 C5:1.5 B4:.5 | A4:3 -:1',[['solovln',0,1.9]],[1,.6]);p.pad('vla',16,4,[.24,.08],{lo:'C4',hi:'C5',n:2,note:{lp:2200}});p.pad('ooh',16,4,[.2,.06],{lo:'A3',hi:'F4',n:2});
}};
