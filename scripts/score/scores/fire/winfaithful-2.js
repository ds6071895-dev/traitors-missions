// The Faithful have won, and somebody has found a fiddle: a jig in twelve-eight that the orchestra crashes.
const K=require('./_kit');
const j=s=>K.scale(s,1/3);
module.exports={id:'winfaithful-2',kind:'bed',key:'G',bpm:116,bars:40,loop:[4,40],title:'Ceilidh at Sunrise',scene:'winfaithful',write(p){K.mix(p,{_bd:0.55,fiddle:1.3,_tamb:2.2,pipes:2.25,hn:1.2,_snare:2.1,_tumba:0.85,all:0.95});
 const A=[['G',1],['Am7',1],['G',1],['D',.5],['G',.5]],B=[['Em',1],['D/F#',1],['C',1],['D',1]],C=[['G',2],['Em',2],['G/B',2],['Am7',1],['D',1]];
 p.harmony(0,[['G5',4]]);p.harmony(4,A);p.harmony(8,B);p.harmony(12,A);p.harmony(16,B);p.harmony(20,C);p.harmony(28,A);p.harmony(32,[['Em',1],['D/F#',1],['C',1],['Cm/Eb',1],['G/D',1],['D7sus4',1],['G',1],['G5',1]]);
 const a='G4:2 B4:1 D5:2 B4:1 G4:1 A4:1 B4:1 D5:2 B4:1 | C5:2 E5:1 D5:1 C5:1 B4:1 A4:2 B4:1 A4:3 | G4:2 B4:1 D5:2 B4:1 G4:1 A4:1 B4:1 D5:1 E5:1 G5:1 | F#5:1 E5:1 D5:1 A4:2 F#4:1 G4:3 -:3';
 const b='E5:2 F#5:1 G5:2 E5:1 B4:2 E5:1 G5:1 F#5:1 E5:1 | D5:2 E5:1 F#5:2 D5:1 A4:2 D5:1 F#5:1 E5:1 D5:1 | C5:2 D5:1 E5:2 C5:1 G4:2 C5:1 E5:1 D5:1 C5:1 | D5:1 E5:1 F#5:1 A5:2 F#5:1 D5:3 -:3';
 const bod=(n0,n,g)=>{p.drum('_tumba',n0,n,'X.x x.x X.x xxx',g,{div:3,spread:.3});p.drum('_tamb',n0,n,'..x ..x ..x ..x',g.map(x=>x*.4),{div:3})};
 // 0-3: a drone, a drum, a man tuning up
 K.drone(p,'pipes',0,4,'G3 D4',[.1,.3],{lp:3000});p.bass(0,4,[.2,.36],{lo:31});bod(1,3,[.2,.42]);p.tune(2,j('-:6 D4:3 G4:3 | D4:1 E4:1 F#4:1 G4:1 A4:1 B4:1 C5:1 D5:1 E5:1 F#5:3'),[['fiddle',0,.5]],[.7,1]);
 // 4-11: the fiddle, with nothing but skin and pizzicato for company
 p.tune(4,j(a),[['fiddle',0,.6,{rel:.12}]],.95);p.tune(8,j(b),[['fiddle',0,.6,{rel:.12}],['fl',0,.26,{rel:.12}]],1);bod(4,8,[.36,.44]);K.pulse(p,'cbpz',4,8,'0.. 5.. 0.. 5..',.62,{div:3,lo:31,len:0});K.stabs(p,'vlapz',4,8,'..x ..x ..x ..x',.5,{div:3,lo:'D3',hi:'E4',n:3});p.bass(4,8,[.2,.28],{lo:31});p.pad('vln',8,4,[.06,.24],{lo:'G5',hi:'E6',n:2});
 // 12-19: pipes on the hill join in, and half the strings
 p.boom(p.at(12),.5,{m:43,sub:31,gong:0});p.tune(12,j(a),[['fiddle',0,.56,{rel:.12}],['pipes',0,.36,{rel:.12}],['vlnsp',0,.4]],1);p.tune(16,j(b),[['fiddle',0,.56,{rel:.12}],['vlnsp',0,.5],['vlasp',-1,.4]],1.05);bod(12,8,[.46,.54]);p.drum('_bd',12,8,'x.. ..x x.. ...',[.4,.6],{div:3,m:56});
 K.pulse(p,'vcsp',12,8,'0.. 5.. 0.5 8..',[.46,.6],{div:3,lo:'D2'});p.bass(12,8,[.32,.44],{lo:31});p.pad('hn',12,8,[.16,.44],{lo:'G3',hi:'E4',n:2});K.run(p,'vlnsp',p.at(20),'D4','F#6','D E F# G A B C',p.q*2,[.3,.8]);p.swell(p.at(20)-.05,.34,'M');p.roll(p.at(19),p.at(20)-.05,38,[.06,.4]);
 // 20-27: the castle's own tune strides in over the jig, in a good coat
 p.boom(p.at(20),1,{m:43,sub:31});p.crash(p.at(20),.42);p.tune(20,'G3:3 A3:1 B3:2 A3:1 G3:1 | B3:3 C4:1 B3:2 G3:2 | D4:3 C4:1 B3:2 D4:2 | C4:3 B3:1 A3:4',[['hn',0,.8],['tbn',0,.4],['choir',0,.36],['vc',0,.4]],[.95,1.1]);
 p.ost('vlnsp',20,8,'012 321 012 343',[.34,.44],{div:3,lo:'G4',accent:[1]});p.tune(20,j('D5:9 G5:3 | D5:6 B4:6 | G5:9 B5:3 | G5:6 E5:6 | B5:9 D6:3 | B5:6 G5:6 | E5:6 G5:6 | F#5:6 A5:6'),[['vln',0,.46],['choir',0,.3]],[.85,1.1]);p.bass(20,8,[.5,.56],{lo:31,inst:['cb','tuba']});K.pulse(p,'vcsp',20,8,'0.0 5.. 0.5 8..',.56,{div:3,lo:'D2'});
 bod(20,8,[.5,.54]);p.drum('_bd',20,8,'X.. ..x X.. x..',[.56,.66],{div:3,m:56});p.drum('_snare',20,8,'... x.. ... x.x',.2,{div:3});p.roll(p.at(27),p.at(28)-.05,38,[.08,.45]);
 // 28-35: everyone, up on the tables. then the C minor bar: they remember who is not here
 p.crash(p.at(28),.44);p.boom(p.at(28),1,{m:43,sub:31});p.tune(28,j(a),[['fiddle',0,.5,{rel:.12}],['vlnsp',0,.7],['vln',0,.44,{rel:.1,atk:.02}],['pipes',0,.4,{rel:.12}],['xylo',1,.2]],1.1);p.tune(32,j(b.split(' | ').slice(0,3).join(' | ')+' | Eb5:3 D5:1 C5:1 Eb5:1 G5:6'),[['fiddle',0,.5,{rel:.12}],['vln',0,.5,{rel:.12,atk:.02}],['vlnsp',0,.6]],[1.1,.9]);
 p.pad('choir',28,8,[.44,.36],{lo:'D4',hi:'G5',n:4,note:{atk:.12}});p.pad('hn',28,8,[.44,.4],{lo:'G3',hi:'G4',n:3,note:{atk:.12}});p.pad('tbn',28,8,[.32,.3],{lo:'G2',hi:'D4',n:2});p.bass(28,8,[.56,.5],{lo:31,inst:['cb','tuba'],note:{atk:.08}});K.pulse(p,'vcsp',28,8,'0.0 5.. 0.5 8..',.6,{div:3,lo:'D2'});
 bod(28,8,[.56,.5]);p.drum('_bd',28,8,'X.. ..x X.. x..',[.66,.56],{div:3,m:56});p.drum('_snare',28,7,'..x x.. ..x x.x',.24,{div:3});
 // 36-39: the drum and the drone and a last bow, ready to go round again
 p.boom(p.at(36),.6,{m:38,sub:26,gong:0});p.tune(36,j('B4:2 D5:1 G5:3 D5:2 B4:1 G4:3 | A4:2 C5:1 G5:3 E5:2 D5:1 C5:3 | B4:2 A4:1 G4:6 -:3'),[['fiddle',0,.54,{rel:.14}]],[1,.8]);p.tune(39,j('-:3 D4:1 E4:1 F#4:1 G4:1 A4:1 B4:1 C5:1 D5:1 F#5:1'),[['fiddle',0,.5,{rel:.1}]],[.7,1]);bod(36,4,[.46,.36]);p.bass(36,4,[.36,.26],{lo:31});p.pad('vla',36,4,[.3,.14],{lo:'D3',hi:'G4',n:2});K.pulse(p,'cbpz',36,4,'0.. 5.. 0.. 5..',.6,{div:3,lo:31,len:0});K.drone(p,'pipes',36,4,'G3',[.26,.1],{lp:3000});
}};
