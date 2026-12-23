// End credits II: when the cars have gone. The castle's tune as a song for piano and one violin; the piper gets the last word.
const K=require('./_kit');
module.exports={id:'credits-2',kind:'bed',key:'Em',bpm:76,bars:28,loop:[0,28],title:'Lights Out in the East Wing',scene:'credits',write(p){K.mix(p,{_bd:0.5,solovln:0.85,piano:1.38,pipes:2,hn:1.15,_harp:0.525});
 p.harmony(0,[['Em',1],['Em/D',1],['Cmaj7',1],['G/B',1],['G',1],['D/F#',1],['Am7',1],['B7',1]]);p.harmony(8,[['Am',1],['F#m7b5',1],['Em/G',1],['C',1],['F#m7b5',1],['B7',1],['Em',1],['E7/G#',1]]);p.harmony(16,[['Am',1],['D/F#',1],['G',1],['C',1],['F',1],['Em/B',1],['B7sus4',1],['B7',1]]);p.harmony(24,[['Em',1],['Am/E',1],['Em',1],['B7sus4',1]]);
 // piano: left hand wide, right hand between the lines
 p.ost('piano',0,16,'0.2.3.4. 5.4.3.2.',[.3,.4],{div:4,lo:'B2',len:0,accent:[1.1,.8,.85,.8]});for(let b=0;b<28;b++)p.note('piano',p.at(b),0,p.bassNote(p.chordAt(b).c,31),.42);p.ost('piano',24,4,'0.2.3.4. 5.4.3.2.',[.36,.26],{div:4,lo:'B2',len:0,accent:[1.1,.8,.85,.8]});p.bass(0,28,[.16,.34],{lo:28});
 // 0-7: the tune, first half, as if telling it to a child
 const a='E4:1.5 F#4:.5 G4:1 F#4:.5 E4:.5 | G4:1.5 A4:.5 G4:1 E4:1 | B4:1.5 A4:.5 G4:1 B4:1 | G4:3 D4:1 | B4:1.5 A4:.5 G4:1 D5:1 | A4:1.5 G4:.5 F#4:2 | C5:1.5 B4:.5 A4:1 G4:1 | F#4:3 D#4:1';
 p.tune(0,a,[['piano',1,.44]],[.85,1]);p.pad('vc',4,12,[.1,.32],{lo:'G2',hi:'B3',n:2});
 // 8-15: the violin has the second half
 p.tune(8,'C5:1.5 B4:.5 A4:1 C5:1 | A4:1.5 G4:.5 F#4:1 E5:1 | B4:1.5 A4:.5 G4:1 B4:1 | E5:3 D5:.5 C5:.5 | C5:1 E5:1 A5:1.5 G5:.5 | F#5:2 D#5:1 B4:1 | G5:1.5 F#5:.5 E5:2 | D5:2 B4:2',[['solovln',0,1.9]],[.8,1.1]);
 p.tune(8,'E4:4 | E4:4 | D4:4 | G4:4 | E4:4 | D#4:2 A4:2 | G4:4 | G#4:4',[['ooh',0,.3],['vla',0,.26]],[.7,1]);p.roll(p.at(15),p.at(16)-.05,40,[.03,.26]);p.swell(p.at(16)-.05,.2,'M');
 // 16-23: strings, horns; the night forgives nobody but it was a good night
 p.note('_gong',p.at(16),0,52,.2);p.note('_bd',p.at(16),0,48,.6);p.tune(16,'C5:1.5 D5:.5 E5:2 | F#5:1.5 E5:.5 D5:2 | G5:1.5 A5:.5 B5:1 G5:1 | E5:3 G5:1 | A5:1.5 G5:.5 F5:1 C6:1 | B5:2 G5:2 | A5:1.5 F#5:.5 E5:1 F#5:1 | D#5:3 -:1',[['vln',0,.6],['vln',1,.24],['vla',-0,.3]],[.9,1.1]);
 p.tune(16,'E3:2 A3:2 | A3:2 D4:2 | B3:2 D4:2 | C4:2 E4:2 | C4:2 A3:2 | G3:2 B3:2 | B3:2 E4:2 | D#4:2 A3:2',[['hn',0,.52],['vc',0,.42]],[.9,1.1]);p.ost('_harp',16,8,'0123 4543',[.36,.42],{div:4,lo:'B2'});p.pad('choir',18,6,[.12,.36],{lo:'G3',hi:'E5',n:3});for(let b=16;b<24;b++)p.note('_timp',p.at(b),0,p.bassNote(p.chordAt(b).c,36),.16+.012*(b-16));
 // 24-27: the piper, on the ramparts, and the piano going round
 p.tune(24,'E4:1.5 F#4:.5 G4:1 F#4:.5 E4:.5 | A4:1.5 B4:.5 C5:1 A4:1 | G4:1.5 F#4:.5 E4:2 | F#4:3 -:1',[['pipes',1,.36,{send:1.2,lp:4200}]],[1,.8]);p.pad('vln',24,4,[.2,.06],{lo:'E5',hi:'B5',n:2});p.pad('ooh',24,4,[.22,.08],{lo:'G3',hi:'E4',n:2});
}};
