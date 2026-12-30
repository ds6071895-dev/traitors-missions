// "Say You'll Row With Me": the same quay and a friendlier face on it. A hammered dulcimer and claves in five-and-three, a bass that
// climbs a step for every promise, and horns that do not believe a word.
module.exports={id:'boats-2',kind:'bed',talk:true,key:'Dm',bpm:120,bars:40,loop:[4,40],title:"Say You'll Row With Me",write(p){
 p.harmony(0,[['Dm',4],['Dm',2],['C/D',2],['Bb/D',2],['Dm',2],['Gm',2],['Dm/F',2],['Ebmaj7',2],['A7',2],['Dm',2],['C/E',2],['F',2],['Gm',2],['Bb',2],['Dm/A',2],['Em7b5',2],['A7',2],['Dm',2],['Bb/D',2],['Eb/D',2],['A7',2]]);
 const F='X..x..x.x..x..x.';
 const knock=(b,n,g)=>{p.drum('_claves',b,n,'x....x....x.....',g,{div:4});};
 const walk=(b,n,g)=>{const[g0,g1]=[].concat(g,g);for(let i=0;i<n;i++){const r=p.bassNote(p.chordAt(b+i).c,26),k=g0+((g1??g0)-g0)*i/n;for(const[x,o,v]of[[0,0,1],[.75,0,.7],[1.5,0,.8],[2,0,.9],[3,12,.55]])p.note('cbpz',p.at(b+i,x),.4,r+o,k*v)}};
 const strings=(b,n,g)=>p.ost('dulc',b,n,'0.1. 2.1. 3.1. 2.1.',g,{div:4,lo:62,accent:[1.1,.7,.9,.7]});
 // 0-3 a smile
 p.boom(p.at(0),.4,{m:38,sub:26});walk(0,4,[.4,.56]);knock(0,4,.24);strings(2,2,[.16,.26]);p.pad('vlntr',0,4,[.04,.14],{lo:74,hi:86,n:2});
 // 4-11 a promise
 walk(4,8,[.6,.68]);knock(4,8,.3);strings(4,8,[.28,.34]);p.pad('vc',4,8,[.12,.24],{lo:38,hi:50,n:2,note:{lp:900}});p.tune(5,'-:1 A5:1 F5:1 D5:1 | E5:3 G5:1 | E5:4',[['cl',0,.36]],.8);p.tune(9,'-:1 Bb5:1 F5:1 D5:1 | A5:3 F5:1 | D5:4',[['cl',0,.38]],.85);p.drum('_bd',8,4,'X.......x.......',.32,{div:4,m:55});
 // 12-19 the same promise, to somebody else
 walk(12,8,[.7,.78]);knock(12,8,.32);strings(12,8,[.34,.4]);p.ost('vcsp',12,8,'0..0 ..0. 0..0 ..1.',[.3,.46],{div:4,lo:38});p.pad('choir',14,6,[.06,.26],{lo:45,hi:58,n:2,note:{lp:1100}});p.tune(12,'D3:3 F3:1 | Bb3:4 | A3:3 G3:1 | F3:4 | G3:3 Bb3:1 | D4:2 Eb4:2 | C#4:3 E4:1 | A3:4',[['hn',0,.34,{lp:1200}],['vc',0,.42]],[.75,1]);p.drum('_bd',12,8,'X.....x...x.....',[.34,.44],{div:4,m:55});p.tune(18,'-:1 G6:1 E6:1 C#6:1 | A5:4',[['mbox',0,.3]],.8);p.roll(p.at(19),p.at(20)-.05,38,[.04,.28]);p.swell(p.at(20),.2,'M');
 // 20-27 hands shaken; it almost sounds like luck
 p.boom(p.at(20),.5,{m:38,sub:26});walk(20,8,.8);knock(20,8,.32);strings(20,8,[.4,.46]);p.ost('vcsp',20,8,'0..0 ..0. 0..0 ..1.',[.46,.56],{div:4,lo:38});p.ost('vlasp',20,8,'2.1. .2.1 2.1. .3.2',[.26,.38],{div:4,lo:57});p.pad('vla',20,8,[.12,.34],{lo:50,hi:64,n:3,note:{lp:1500}});p.tune(20,'A4:2 D5:1 F5:1 | E5:3 D5:1 | G4:2 C5:1 E5:1 | D5:3 C5:1 | A4:2 C5:1 F5:1 | A5:3 G5:1 | Bb5:2 A5:1 G5:1 | D5:4',[['fiddle',0,.48],['ob',0,.16]],[.8,1]);p.drum('taiko',20,8,F,[.26,.4],{div:4,m:43,spread:.4});
 // 28-35 it is not luck. the horns say so
 p.boom(p.at(28),.65,{m:38,sub:26});walk(28,8,.84);strings(28,8,[.46,.4]);knock(28,8,.36);p.ost('vcsp',28,8,'0..0 .10. 0..0 .10.',[.58,.66],{div:4,lo:38});p.ost('vlasp',28,8,'2.1. .2.1 2.1. .3.2',[.4,.48],{div:4,lo:57});p.bass(28,8,[.36,.48],{lo:26,note:{lp:1200}});p.pad('choir',28,8,[.24,.42],{lo:45,hi:60,n:3,note:{lp:1300}});p.tune(28,'D3:2 F3:2 | Bb3:4 | A3:2 F3:2 | D3:4 | E3:2 G3:2 | Bb3:4 | A3:2 G3:2 | C#3:4',[['tbn',0,.46,{lp:1300}],['hn',0,.4]],[.9,1.1]);p.drum('taiko',28,8,F,[.44,.54],{div:4,m:43,spread:.5});p.ost('vlnsp',32,4,'0..1 ..2. 0..1 ..3.',[.2,.36],{div:4,lo:76});p.roll(p.at(34),p.at(36)-.05,38,[.04,.36]);
 // 36-39 round to the next face
 p.boom(p.at(36),.45,{m:38,sub:26});walk(36,4,[.72,.6]);knock(36,4,.28);strings(36,4,[.34,.26]);p.pad('vlntr',36,4,[.24,.1],{lo:74,hi:87,n:2});p.tune(36,'-:1 A5:1 F5:1 D5:1 | F5:3 D5:1 | Bb4:4 | G4:2 E4:2',[['cl',0,.36]],.8);
}};
