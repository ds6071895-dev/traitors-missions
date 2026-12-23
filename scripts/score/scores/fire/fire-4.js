// The last circle, epic: five beats to the bar, wood and skin and a fiddle that has seen this before. (talk)
const K=require('./_kit');
module.exports={id:'fire-4',kind:'bed',key:'Em',bpm:98,meter:5,bars:28,loop:[0,28],title:'Five Round the Fire',scene:'fire',write(p){K.mix(p,{_bd:0.55,fiddle:1.2,_logL:1.56,_logH:1.8,vcsp:1.4,cbsp:1.2,_tumba:1.4,_bow:1.5,ooh:1.3});
 p.harmony(0,[['Em',4],['Em',2],['F/E',1],['Em',1],['C',1],['Bm/D',1],['Em',2],['C',1],['Am',1],['F',1],['B',1]]);
 p.harmony(16,[['Em',1],['D/F#',1],['G',1],['A',1],['C',1],['G/B',1],['Am',1],['B7',1],['Em',2],['F/E',1],['B/E',1]]);
 // wood: 3 + 2
 const wood=(b,n,g)=>{p.drum('_logL',b,n,'X..x.. X.x.',g,{div:2,spread:.5});p.drum('_logH',b,n,'..x..x ..xx',[g[0]*.6,g[1]*.6],{div:2,spread:.8});p.drum('_tumba',b,n,'x..x..x..x',[g[0]*.8,g[1]*.8],{div:2,spread:.6})};
 const riff=(b,n,g)=>{for(let i=0;i<n;i++){const c=p.chordAt(b+i).c;const r=p.bassNote(c,39);const five=((c.pcs[2]-c.bass+12)%12)||12;[[0,0],[1,0],[1.5,five],[2.5,0],[3,12],[4,five],[4.5,0]].forEach(([x,iv],j)=>{const k=(g[0]+(g[1]-g[0])*i/n)*(x===0?1.2:x===3?1.05:.8);p.note('vcsp',p.at(b+i,x),.22,r+iv>=36?r+iv:r+iv+12,k);if(!j||x===3)p.note('cbsp',p.at(b+i,x),.25,r>=43?r-12:r,k*.8)})}};
 p.bass(0,28,[.3,.42],{lo:28});wood(0,8,[.2,.34]);K.heart(p,p.at(0),.5);K.heart(p,p.at(2),.4);p.pad('ooh',0,4,[.05,.2],{lo:'E3',hi:'B3',n:2});
 // 0-7: the fiddle, once, from the dark
 p.tune(1,'-:3 E4:.5 F#4:.5 G4:1 | B4:3 A4:1 G4:1 | F#4:1.5 G4:.5 E4:3',[['fiddle',0,.5]],[.7,1]);p.note('_bow',p.at(4),0,60,.12);riff(4,4,[.26,.4]);p.tune(5,'-:3 B3:1 E4:1 | F4:3 E4:1 C4:1 | B3:5',[['fiddle',0,.46],['vla',0,.26]],1);
 p.drum('taiko',4,4,'X..... x...',[.24,.32],{div:2,m:38});
 // 8-15: horns in fourths come round the circle
 p.boom(p.at(8),.6,{m:36,sub:36});riff(8,8,[.4,.54]);wood(8,8,[.3,.4]);
 K.vox(p,8,'E3,G3:3 G3,C4:2 F#3,B3:5 G3,B3:3 F#3,B3:2 E3,B3:5 E3,G3:3 G3,C4:2 A3,C4:3 E3,A3:2 F3,A3:3 F3,C4:2 F#3,B3:3 D#3,B3:2',[['hn',0,.56,{lp:2400}]],[.75,1.15]);
 p.drum('taiko',8,8,'X..x.. X.x.',[.3,.44],{div:2,m:38,spread:.4});p.pad('vlntr',12,4,[.05,.36],{lo:'E5',hi:'C7',n:3});p.roll(p.at(15),p.at(16)-.06,47,[.04,.45]);p.swell(p.at(16)-.05,.3,'L');
 // 16-23: the choir stands up. tune up high, drums down low, the talking in between
 p.boom(p.at(16),1,{m:40,sub:28});p.crash(p.at(16),.3);riff(16,8,[.58,.62]);wood(16,8,[.4,.46]);p.drum('taiko',16,8,'X..x.x X.xx',[.44,.52],{div:2,m:38,spread:.5});p.drum('_bd',16,8,'X..... X...',[.6,.66],{div:2,m:50});
 p.tune(16,'E5:3 F#5:2 | A5:3 F#5:2 | B5:3 G5:2 | C#6:3 A5:2 | E6:3 C6:2 | D6:3 B5:2 | C6:3 A5:1 C6:1 | B5:3 A5:2',[['vln',0,.6],['choir',-1,.42]],[.85,1.1]);
 p.tune(16,'E3:5 | D3:5 | D3:5 | C#3:5 | C3:3 E3:2 | D3:5 | E3:3 C3:2 | D#3:5',[['tbn',0,.46],['choir',0,.4],['tuba',-1,.36]],[.9,1.1]);
 p.tune(16,'B3:5 | A3:5 | B3:5 | A3:5 | G3:5 | G3:5 | A3:5 | B3:5',[['hn',0,.42,{lp:2000}],['choir',0,.3]],[.9,1.1]);
 // 24-27: they sit. the fiddle again
 p.boom(p.at(24),.8,{m:40,sub:28});riff(24,4,[.46,.2]);wood(24,4,[.36,.2]);p.tune(24,'B4:3 A4:1 G4:1 | F#4:1.5 G4:.5 E4:3 | F4:3 A4:1 F4:1 | F#4:2 D#4:3',[['fiddle',0,.5],['ehorn',0,.2]],[1,.7]);p.pad('ooh',24,4,[.3,.1],{lo:'E3',hi:'B3',n:2});
}};
