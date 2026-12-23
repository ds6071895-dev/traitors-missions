// The Reel and the Rope: a fiddle reel that starts in a kitchen and ends on a scaffold. In the middle the castle's own tune
// walks through the dancers, in the horns, and after that the dance has the wrong notes in it.
const{THEMES,tr}=require('../../orch');
const six=s=>s.trim().split(/\s+/).map(x=>x==='|'||x.includes(':')?x:x+':.25').join(' ');
module.exports={id:'work-2',kind:'bed',key:'Am',bpm:116,bars:44,loop:[4,44],title:'The Reel and the Rope',write(p){
 const R=[['Am',1],['G',1],['Am',1],['Em',.5],['Am',.5]],B=[['F',1],['G',1],['Am',1],['Em',.5],['E',.5]];
 p.harmony(0,[['Am',4]]);p.harmony(4,R);p.harmony(8,R);p.harmony(12,B);p.harmony(16,B);p.harmony(20,[['Am',2],['F',2],['C',2],['G',2]]);
 p.harmony(28,[['Am',1],['Bb',1],['Am',1],['E7',1],['Dm',1],['Bb',1],['F',1],['E7',1],['Am/E',1],['Bb/E',1],['Am/E',1],['E',1],['Am',2],['Bb/A',1],['Am',1]]);
 const reel=six('A4 E4 A4 C5 E5 A5 G5 E5 C5 A4 C5 E5 D5 C5 B4 C5 | D5 G4 B4 D5 G5 D5 B4 D5 G5 A5 G5 E5 D5 B4 G4 B4 | A4 E4 A4 C5 E5 A5 G5 A5 C6 A5 G5 E5 D5 E5 C5 D5 | B4 E5 D5 B4 G4 B4 A4 G4 A4 E4 A4 B4 A4:1');
 const turn=six('A5 C6 A5 F5 C5 F5 A5 F5 A5 G5 F5 E5 F5 A5 C6 A5 | B5 D6 B5 G5 D5 G5 B5 G5 A5 G5 E5 D5 B4 D5 G5 B5 | C6 B5 A5 E5 C5 E5 A5 B5 C6 A5 E5 A5 G5 E5 D5 C5 | B4 E5 G5 E5 B5 G5 E5 D5 E5 G#5 B5 G#5 E5 D5 C5 B4');
 const dark=six('A4 E4 A4 C5 E5 A5 G5 E5 C5 A4 C5 E5 D5 C5 B4 C5 | D5 F4 Bb4 D5 F5 D5 Bb4 D5 F5 G5 F5 E5 D5 Bb4 F4 Bb4 | A4 E4 A4 C5 E5 A5 G#5 A5 C6 A5 E5 C5 D5 E5 C5 A4 | G#4 B4 E5 B4 G#5 E5 D5 B4 D5 B4 G#4 B4 E5 D5 C5 B4');
 const dark2=six('D5 A4 D5 F5 A5 D6 C6 A5 F5 D5 F5 A5 G5 F5 E5 F5 | D5 Bb4 D5 F5 Bb5 F5 D5 F5 Bb5 C6 Bb5 A5 F5 D5 Bb4 D5 | C5 A4 C5 F5 A5 C6 A5 F5 C6 A5 F5 C5 A4 C5 F5 A5 | G#5 B5 G#5 E5 D5 E5 G#5 B5 D6 B5 G#5 E5 D5 B4 G#4 B4');
 const fid={atk:.008,rel:.12};
 // the room: one drone, one drum, somebody tuning
 p.note('pipes',p.at(0)-.02,4*p.barLen+.3,57,[.12,.3],{atk:1.2,rel:1});p.note('cb',p.at(0),4*p.barLen,33,[.3,.42],{atk:.8});p.note('vc',p.at(1),3*p.barLen,52,[.08,.3],{atk:1.5});
 const bod='X.ox .oxo X.ox .xoo';p.drum('_tumba',0,4,bod,[.3,.55],{m:55});p.tune(2,'-:2 E5:1 A4:.5 E5:.5 | A4:1 -:1 E5:.25 D5:.25 C5:.25 B4:.25 A4:.5 E4:.5',[['fiddle',0,.8,fid]],.8);
 // A: one fiddle, then a dulcimer on her heels
 p.tune(4,reel,[['fiddle',0,1.8,fid],['vlnsp',0,.32]],[.85,1]);p.tune(8,reel,[['fiddle',0,1.85,fid],['vlnsp',0,.5],['dulc',0,.55]],[.95,1.05]);
 p.drum('_tumba',4,8,bod,[.5,.6],{m:55});p.drum('taiko',8,4,'X..x ..x. X..x ..xo',.3,{m:43});
 const bass='A2:1.5 A2:.5 E2:1 A2:1 | G2:1.5 G2:.5 D3:1 B2:1 | A2:1.5 A2:.5 E2:1 A2:1 | E2:1 G2:1 A2:1 E2:1';
 p.note('pipes',p.at(4),4*p.barLen-.1,57,.2,{atk:.5});p.tune(4,bass,[['vcpz',0,.8],['cbpz',0,.6]],.9);p.tune(8,bass,[['vcpz',0,.9],['cbpz',0,.75]],1);
 // B: up on the table; flute above, violas stamp the off-beats
 for(const[b,g]of[[12,.95],[16,1.08]]){p.tune(b,turn,[['fiddle',0,1.8,fid],['vlnsp',0,.6],...(b>12?[['fl',0,.75,{atk:.01,rel:.1}]]:[['dulc',0,.5]])],[g,g*1.05]);
  p.tune(b,'F2:1.5 F2:.5 C3:1 A2:1 | G2:1.5 G2:.5 D3:1 G2:1 | A2:1.5 A2:.5 E2:1 A2:1 | E2:1 E2:1 G#2:1 B2:1',[['cbsp',0,.6],['vcsp',0,.75]],g)}
 for(const d of['.0.0.0.0','.1.1.1.1'])p.ost('vlasp',12,8,d,[.4,.62],{div:2,lo:55,accent:[1,1,1.25,.9]});
 p.drum('_tumba',12,8,bod,.6,{m:55});p.drum('taiko',12,8,'X..x ..x. X..x .xxo',[.32,.44],{m:43});p.drum('_tamb',16,4,'..x. ..x. ..x. ..xx',.36);p.pad('hn',16,4,[.08,.3],{lo:55,hi:69,n:2});p.swell(p.at(20),.26,'M');
 // the castle walks through the dancers
 p.boom(p.at(20),.55,{m:45,sub:33});const half=tr(THEMES.castle,2).split('|').slice(0,4).join('|');
 p.tune(20,half,[['hn',-1,1],['vc',-1,.7]],[.8,1.05]);p.bass(20,8,[.42,.6],{lo:29});p.pad('choir',20,8,[.12,.34],{lo:57,hi:72});
 p.ost('vlnsp',20,8,'0123 2134 3213 2312',[.3,.62],{div:4,lo:69});p.ost('dulc',20,8,'3... 2... 1... 2.1.',.4,{div:4,lo:57});p.drum('_tumba',20,8,bod,[.4,.65],{m:55});p.drum('taiko',24,4,'X... x.x. X..x x.xx',[.3,.55],{m:40});p.ost('vcsp',24,4,'0..0 ..0. 0..0 ..1.',[.3,.55],{div:4,lo:41});
 p.roll(p.at(26,2),p.at(28)-.05,45,[.04,.4]);p.swell(p.at(28),.3,'L');
 // the same dance, the wrong notes
 p.boom(p.at(28),.9,{m:45,sub:33});p.crash(p.at(28),.34);p.boom(p.at(32),.6,{m:50,sub:26});p.crash(p.at(32),.26);
 p.tune(28,dark,[['fiddle',0,1.6,fid],['vlnsp',0,.62],['vlasp',0,.55],['cl',0,.5,{atk:.01,rel:.1}]],[.95,1.05]);p.tune(32,dark2,[['fiddle',0,1.6,fid],['vlnsp',0,.66],['vlasp',0,.58],['fl',0,.7,{atk:.01,rel:.1}]],[1,1.15]);
 p.tune(28,'A2:3 C3:1 | Bb2:3 D3:1 | C3:2 A2:2 | G#2:2 B2:2 | D3:3 F3:1 | Bb2:3 D3:1 | A2:2 C3:2 | B2:2 G#2:2',[['tbn',0,.66],['vc',0,.55],['hn',1,.5]],[.85,1.1]);p.bass(28,8,[.55,.65],{lo:26,inst:['cb','tuba'],note:{atk:.05}});
 p.drum('_bd',28,8,'X... ..x. x..x ..xo',.24,{m:57});p.drum('taiko',28,8,'X..x x.x. X.xx x.xx',[.46,.58],{m:40,spread:.7});p.drum('_tumba',28,8,bod,.6,{m:55});p.drum('_snare',32,4,'..x. ..x. ..x. .xxX',.5);
 p.tune(28,'C5:4 | D5:4 | E5:4 | D5:4 | F5:4 | F5:4 | A5:4 | G#5:4',[['choir',0,.38],['choir',-1,.3]],[.85,1.1]);
 // the rope: one low E, and the reel coming apart above it
 p.boom(p.at(36),.7,{m:40,sub:28});p.note('cb',p.at(36),4*p.barLen-.05,40,[.5,.42]);p.note('subs',p.at(36),4*p.barLen,28,.42);p.pad('vlntr',36,4,[.42,.2],{lo:69,hi:84});
 p.tune(36,six('A4 E4 A4 C5 E5 A5 G5 E5 C5:1 -:1 | D5 F4 Bb4 D5 F5 D5 Bb4 D5 F5:1 -:1 | -:1 E5 A5 G#5 A5 C6:1 -:1 | -:1 G#5 E5 D5 B4 G#4:1 -:1'),[['fiddle',0,1.8,fid],['vlnsp',0,.45]],[1,.75]);
 p.drum('taiko',36,3,'X... .... x... ..x.',[.45,.3],{m:40});p.drum('_tumba',37,3,'.... ..x. .... .oxo',.4,{m:55});p.tune(36,'E3:4 | F3:4 | E3:4 | D3:4',[['hn',0,.45,{lp:1400}],['bn',0,.4]],[.9,.6]);
 // somebody starts it again, as if nothing had happened
 p.note('pipes',p.at(40)-.05,4*p.barLen-.1,57,[.2,.26],{atk:.8});p.note('cb',p.at(40),4*p.barLen-.1,33,[.4,.4],{atk:.3});p.note('vc',p.at(40),2*p.barLen,52,[.26,.2]);p.note('vc',p.at(42),p.barLen,53,.26);p.note('vc',p.at(43),p.barLen-.05,52,.22);p.drum('_tumba',40,4,bod,[.4,.55],{m:55});
 p.tune(41,six('-:2 E5:.5 D5:.5 C5:.5 B4:.5 | A4:1 -:2 E5:.5 F5:.5 | E5:1 -:1 A4 B4 C5 D5 E5:.5 E4:.5'),[['fiddle',0,1.4,fid]],.85);
}};
