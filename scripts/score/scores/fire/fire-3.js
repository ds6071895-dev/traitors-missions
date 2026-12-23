// The last circle, epic: monks, war drums a long way under the ground, the castle's tune cut in stone. (talk)
const K=require('./_kit');
module.exports={id:'fire-3',kind:'bed',key:'Cm',bpm:76,bars:28,loop:[0,28],title:'The Stones Remember',scene:'fire',write(p){K.mix(p,{_bd:0.55,_anvil:2.25,vcsp:1.25,vlntr:0.75,bells:1.5});
 p.harmony(0,[['Cm',2],['Db/C',1],['Cm',1],['Ab/C',1],['Fm/C',1],['Db',1],['G',1]]);
 p.harmony(8,[['Cm',1],['Bb/D',1],['Eb',1],['Fm',1],['Ab',1],['Eb/G',1],['Dm7b5',1],['G7sus4',1]]);
 p.harmony(16,[['Cm',1],['Ab',1],['Eb',1],['Bb',1],['Fm',1],['Cm/Eb',1],['Db',1],['G',1]]);p.harmony(24,[['Cm',2],['Db/C',1],['G/C',1]]);
 // the men: an old mode, bare fifths
 const chant=(b,g)=>{const t='C3:1 -:.5 C3:.5 Db3:1 C3:1 | Eb3:1 Db3:.5 C3:.5 Bb2:1 C3:1 | Db3:1.5 Eb3:.5 F3:1 Db3:1 | C3:4';p.tune(b,t,[['choir',0,.62]],g);p.tune(b,t,[['bn',-1,.4]],g)};
 p.bass(0,28,[.38,.46],{lo:29});chant(0,[.7,.85]);p.tune(0,'G3:4 | G3:4 | Ab3:4 | G3:4',[['choir',0,.3]],[.7,.9]);
 const dr=(b,n,g)=>{p.drum('taiko',b,n,'X.....x. X...x... X.....x. X.x.x.xx',g,{m:36,spread:.4});p.drum('_bd',b,n,'X....... ........',[g[0]*1.3,g[1]*1.3],{m:48})};dr(0,8,[.2,.3]);p.note('_bow',p.at(2),0,60,.12);
 // 4-7: horns under their breath
 p.tune(4,'Ab3:2 C4:2 | Ab3:2 F3:2 | F3:3 Ab3:1 | G3:4',[['hn',0,.5,{lp:1200}],['vc',0,.3]],[.8,1]);p.pad('choir',4,4,[.14,.3],{lo:'C3',hi:'Ab3',n:3});p.note('bells',p.at(4),0,'C4',.2);
 // 8-15: a road begins to move under it; the tune, in the basses' own octave
 p.boom(p.at(8),.6,{m:36,sub:36});K.pulse(p,'vcsp',8,8,'0.0. 0.00 0.0. 0.53',[.34,.56],{div:4,lo:36});dr(8,8,[.3,.42]);
 p.tune(8,'C3:3 D3:1 | F3:2 D3:2 | G3:3 F3:1 | Ab3:3 G3:1 | C4:3 Bb3:1 | G3:2 Eb3:2 | F3:3 Ab3:1 | G3:2 F3:2',[['tbn',0,.46,{lp:1900}],['vc',0,.48],['bn',0,.3]],[.8,1.1]);
 p.pad('vlntr',8,8,[.05,.3],{lo:'C6',hi:'C7',n:2});p.pad('ooh',12,4,[.1,.3],{lo:'C3',hi:'C4',n:3});p.roll(p.at(14),p.at(16)-.06,43,[.04,.42]);p.swell(p.at(16)-.05,.3,'L');
 // 16-23: the roof comes off: the castle's tune, twice as slow as anyone remembers, high and low, the middle left open
 p.boom(p.at(16),1,{m:36,sub:36});p.crash(p.at(16),.3);dr(16,8,[.46,.5]);p.drum('_anvil',16,8,'........ ....x...',.12);
 p.tune(16,'C3:3 D3:1 | Eb3:2 C3:2 | G3:3 F3:1 | F3:4 | Ab3:3 G3:1 | G3:2 Eb3:2 | F3:2 Ab3:2 | G3:4',[['hn',0,.86],['tbn',0,.44],['choir',0,.5]],[.95,1.05]);
 p.tune(16,'G5:4 | Ab5:4 | G5:4 | F5:4 | Ab5:4 | G5:4 | Ab5:4 | B5:4',[['vln',0,.4],['choir',0,.3]],[.85,1.05]);p.tune(16,'C6:4 | C6:4 | Bb5:4 | D6:4 | C6:4 | Eb6:4 | Db6:4 | D6:4',[['vln',0,.34]],[.85,1.05]);
 K.pulse(p,'vcsp',16,8,'0.00 0.0. 0.00 0.58',[.6,.62],{div:4,lo:36});p.pad('tuba',16,8,.34,{lo:29,hi:42,n:1});p.pad('choir',16,8,[.22,.3],{lo:'C3',hi:'C4',n:3});
 p.note('bells',p.at(16),0,'C4',.26);p.note('bells',p.at(20),0,'F3',.26);
 // 24-27: the monks have not stopped once
 p.boom(p.at(24),.8,{m:36,sub:36});chant(24,[.9,.7]);p.tune(24,'G3:4 | G3:4 | Ab3:4 | G3:4',[['choir',0,.3],['vla',0,.3]],[.9,.6]);dr(24,4,[.4,.22]);K.pulse(p,'vcsp',24,3,'0.0. 0.00 0.0. 0...',[.44,.16],{div:4,lo:36});
}};
