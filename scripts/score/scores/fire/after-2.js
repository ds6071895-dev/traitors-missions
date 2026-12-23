// Between pouches: seven beats, so nobody can find the door. Piano in the cellar, breath in the rafters.
const K=require('./_kit');
module.exports={id:'after-2',kind:'bed',key:'Cm',bpm:144,meter:7,bars:28,loop:[0,28],title:'Is the Game Over?',scene:'after',write(p){K.mix(p,{_bd:0.55,_tri:3.75,marimba:1.32,tbn:0.68,shaku:1.8,_logH:1.5,vcsp:1.15,_scrape:1.5});
 p.harmony(0,[['Cm',2],['Cm/B',2],['Cm/Bb',2],['Am7b5',1],['Abmaj7',1]]);p.harmony(8,[['Fm',2],['Cm/Eb',2],['Dm7b5',2],['Db',1],['G7b9',1]]);p.harmony(16,[['Cm',1],['Ebm/Bb',1],['Abm',1],['Cm/G',1],['F#dim7',1],['Fm',1],['Db/F',1],['G',1]]);p.harmony(24,[['Cm',2],['Cm/B',1],['G7sus4',1]]);
 p.bass(0,28,[.26,.36],{lo:31});
 // the riff: 4 + 3, low piano and marimba
 const riff=(b,n,g)=>K.pulse(p,'piano',b,n,'0.5.8.5. 0.5.3.',g,{div:2,lo:36,len:0});riff(0,8,[.32,.42]);p.ost('marimba',0,16,'0..1..2. 0..2.1',[.2,.38],{div:2,lo:'G3',accent:[1]});
 p.drum('_logH',4,12,'....x... ..x.x.',[.14,.26],{div:2,spread:.8});for(let b=0;b<16;b+=2)K.heart(p,p.at(b),.4+b*.01,.26);
 // breath: two voices a tone apart that will not agree
 p.tune(1,'-:4 G4:3 | -:7 | -:4 G4:2 F#4:1 | -:7 | -:4 G4:3 | -:4 G4:3 | -:4 Eb5:3',[['shaku',0,.55]],[.8,1]);p.tune(0,'-:7 | Eb5:7 | -:7 | D5:7 | -:7 | D5:7 | C5:7 | C5:7',[['ooh',0,.3]],[.7,1]);p.note('_scrape',p.at(3),0,60,.09);
 // 8-15: strings join from the bottom up, a tune in long steps against the seven
 K.pulse(p,'vcsp',8,8,'0.5.8.5. 0.5.3.',[.36,.56],{div:2,lo:36});p.ost('vlasp',10,6,'0.1.2.1. 0.2.1.',[.24,.46],{div:2,lo:'C4',accent:[1]});p.pad('vlntr',8,8,[.06,.34],{lo:'C5',hi:'F6',n:2});
 p.tune(8,'C4:4 Ab3:3 | F3:4 G3:3 | G3:4 Eb3:3 | C4:7 | D4:4 C4:3 | Ab3:4 F3:3 | F3:4 Ab3:3 | B3:4 Ab3:3',[['vc',0,.6],['hn',0,.42,{lp:1700}]],[.75,1.1]);
 p.drum('_bd',8,8,'x....... x.....',[.36,.6],{m:54,div:2});p.roll(p.at(15),p.at(16)-.05,43,[.06,.45]);p.swell(p.at(16)-.05,.28,'M');
 // 16-23: a wrong-key corridor: E flat minor, A flat minor. brass on the downbeats, violins running
 p.boom(p.at(16),.85,{m:36,sub:36});K.pulse(p,'vcsp',16,8,'0055 8855 0055 33',[.54,.6],{div:2,lo:36});p.ost('vlnsp',16,8,'0123 4321 0123 432 1234 5432 1234 5',[.24,.4],{div:4,lo:'G4',accent:[1.1,.8,.9,.8]});
 K.vox(p,16,'C3,G3,Eb4:4 G3,C4:3 Bb2,Gb3,Eb4:7 Ab2,Eb3,B3:4 Eb3,Ab3:3 G2,Eb3,C4:7 F#2,C3,A3:4 D#3,A3:3 F2,C3,Ab3:7 F2,Db3,Ab3:4 Db3,F3:3 G2,D3,B3:7',[['tbn',0,.46],['hn',0,.4]],[.9,1.1]);
 p.tune(16,'G5:4 Eb5:3 | Gb5:4 Eb5:3 | Eb5:4 Cb5:3 | C5:7 | A5:4 F#5:3 | Ab5:4 C6:3 | Db6:4 Ab5:3 | G5:4 B5:3'.replace('Cb5','B4'),[['vln',0,.52],['choir',0,.46]],[.9,1.1]);
 p.drum('_bd',16,8,'X..x..x. X..x.x',[.5,.6],{m:56,div:2});p.drum('taiko',16,8,'x.xxx.x. x.x.xx',[.3,.44],{m:42,div:2,spread:.6});p.roll(p.at(23),p.at(24)-.3,43,[.06,.4]);
 // 24-27: cut to the cellar. the same riff, as if none of that happened
 p.boom(p.at(24),.6,{m:36,sub:36});riff(24,4,[.44,.3]);p.ost('marimba',24,4,'0..1..2. 0..2.1',[.3,.2],{div:2,lo:'G3',accent:[1]});p.pad('ooh',24,4,[.22,.1],{lo:'G3',hi:'Eb4',n:2});p.tune(25,'-:4 G4:3 | -:4 G4:2 F#4:1 | F4:7',[['shaku',0,.5]],[1,.7]);K.heart(p,p.at(26),.4,.26);p.note('_tri',p.at(24,2),0,60,.1);
}};
