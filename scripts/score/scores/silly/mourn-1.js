// "She Was Flammable": Chopin's funeral march, for a church organ, a tuba and one violinist who really did know her.
module.exports={id:'mourn-1',kind:'bed',key:'Cm',bpm:60,bars:20,loop:[4,20],title:'She Was Flammable',write(p){
 p.harmony(0,[['Cm',1],['Ab/C',1],['Cm',1],['Ab/C',1]]);p.harmony(4,[['Cm',1],['Fm',1],['Bb7',1],['Eb',1],['Ab',1],['Dm7b5',1],['G7',2]]);p.harmony(12,[['Cm',1],['Fm',1],['Bb7',1],['Eb',.5],['C7/E',.5],['Fm',1],['F#dim7',1],['Cm/G',1],['G7',1]]);
 const toll=(b,g)=>{p.note('bells',p.at(b),0,60,g);p.note('_gong',p.at(b),0,52,g*.3)};
 for(let b=0;b<20;b+=2)toll(b,b<4?.8:.5);
 const m='C3:1 C3:.75 C3:.25 C3:2 | Eb3:.75 D3:.25 D3:.75 C3:.25 C3:.75 B2:.25 C3:1 | C3:1 C3:.75 C3:.25 C3:2 | Eb3:.75 D3:.25 D3:.75 C3:.25 C3:.75 B2:.25 C3:1';
 p.tune(0,m,[['organ',1,.6],['tuba',0,.8],['tbn',0,.55]],.95);p.drum('_snare',0,4,'x.x.x...',.12,{div:2});p.drum('_bd',0,4,'x...',.4,{div:1,m:50});
 // the violinist cannot go on. The violinist goes on
 p.pad('organ',4,16,[.3,.6],{lo:48,hi:67,n:4,note:{atk:.2,rel:.6}});p.bass(4,16,[.35,.55],{lo:31,sub:.4});p.drum('_bd',4,16,'x...',.24,{div:1,m:50});p.pad('ooh',4,16,[.16,.44],{lo:55,hi:74,n:3});
 const t1='G4:1.5 C5:.5 Eb5:2 | D5:1 C5:.5 Ab4:.5 F5:2 | F5:1.5 D5:.5 Bb4:1.5 Ab4:.5 | G4:3 Bb4:1 | C5:1.5 Eb5:.5 Ab5:2 | Ab5:1 F5:1 D5:1 C5:1 | B4:2 D5:1 F5:1 | Ab5:1 G5:.5 F5:.5 D5:1 B4:1';
 p.tune(4,t1,[['solovln',0,1]],[.8,1.05]);
 const t2='G5:1.5 Eb5:.5 C6:2 | Ab5:1 G5:.5 F5:.5 C6:2 | D6:1.5 C6:.5 Bb5:1 Ab5:1 | G5:2 Bb5:1 C6:1 | C6:1.5 Ab5:.5 F6:2 | Eb6:1 C6:1 A5:1 F#5:1 | G5:2 Eb5:1 C5:1 | D5:1 Eb5:.5 D5:.5 B4:2';
 p.tune(12,t2,[['solovln',0,1],['vln',0,.55]],[.95,1.1]);p.pad('choir',12,8,[.3,.55],{lo:52,hi:72,n:4});p.roll(p.at(16),p.at(18)-.05,43,[.04,.35]);p.swell(p.at(18),.28,'M');
 // the tuba player's mind has wandered: one note, all on its own, every time
 p.note('tuba',p.at(11,3.5),p.q*.4,47,.75,{atk:.02,rel:.15});p.note('tuba',p.at(19,3.5),p.q*.4,47,.8,{atk:.02,rel:.15});
}};
