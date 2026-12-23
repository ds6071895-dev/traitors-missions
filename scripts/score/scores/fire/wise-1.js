// The Traitors choose a Wise One. Bells, a clock, chords that turn like a lock: minor thirds, nobody's key.
const K=require('./_kit');
module.exports={id:'wise-1',kind:'bed',key:'Em',bpm:92,bars:32,loop:[0,32],title:'Who Is Wise?',scene:'wise',write(p){K.mix(p,{_bd:.55,_harp:.62,shaku:1.7,celesta:1.4,_claves:2.6,_logL:1.4,_logH:1.5,mbox:1.4,ooh:1.15});
 p.harmony(0,[['Em',2],['Gm/D',2],['Bbm/Db',2],['Cmaj7',1],['B7',1]]);
 p.harmony(8,[['Em',1],['C/E',1],['Ebm',1],['B/D#',1],['Dm',1],['Bb/D',1],['F#7',1],['B7',1]]);
 p.harmony(16,[['Em',2],['C',2],['G/B',2],['D/A',1],['A#dim7',1]]);p.harmony(24,[['B7sus4',2],['Gm/Bb',2],['Am6',2],['F#m7b5',1],['B7',1]]);
 // the clock: tick, tock, never late
 for(let b=0;b<32;b++)for(let i=0;i<4;i++){if(b===31&&i>1)continue;const g=.2+(b>=16&&b<24?.1:0);p.note(i%2?'_logL':'_claves',p.at(b,i),0,60,g*(i%2?.9:.7),{pan:i%2?-.35:.35});if(b>=16&&b<24)p.note('_logH',p.at(b,i+.5),0,60,.1)}
 // the tower: it strikes on the two, out of the way
 [[0,'E4'],[4,'Bb3'],[8,'E4'],[12,'D4'],[16,'E4'],[20,'B3'],[24,'B3'],[28,'A3']].forEach(([b,n])=>{p.note('bells',p.at(b),0,n,.34);p.note('bells',p.at(b,2),0,n,.12)});
 p.bass(0,32,[.3,.36],{lo:28});
 // 0-7: three notes that ask a question
 p.tune(0,'-:4 | B4:1.5 C5:.5 F#5:2 | -:4 | Bb4:1.5 A4:.5 G4:2 | -:4 | F4:1.5 Gb4:.5 C5:2 | B4:4 | A4:2 D#5:2',[['shaku',0,.5]],[.8,1]);
 p.tune(0,'G5:.5 E5:.5 B4:3 | -:4 | Bb5:.5 G5:.5 D5:3 | -:4 | Db6:.5 Bb5:.5 F5:3',[['celesta',0,.36],['mbox',1,.16]],1);
 p.pad('ooh',0,8,[.1,.26],{lo:'G3',hi:'E5',n:3,note:{atk:1}});p.pad('vlntr',4,4,[.04,.24],{lo:'F5',hi:'D6',n:2});
 // 8-15: the choir sinks by half steps and the harp counts candidates
 p.ost('_harp',8,8,'0123 4321 0123 5432',[.26,.36],{div:4,lo:'E3'});
 p.tune(8,'E3:4 | G3:4 | Gb3:4 | F#3:4 | F3:4 | F3:2 D3:2 | E3:4 | D#3:4',[['vc',0,.5],['cl',0,.2]],1);
 p.tune(8,'B4:4 | C5:4 | Bb4:4 | B4:4 | A4:4 | Bb4:4 | A#4:4 | A4:4',[['ooh',0,.4],['choir',0,.24]],[.7,1]);p.tune(8,'G4:4 | G4:4 | Gb4:4 | F#4:4 | F4:4 | F4:4 | E4:4 | D#4:4',[['ooh',0,.34],['vla',0,.2]],[.7,1]);
 p.drum('_bd',8,8,'x...............',.4,{m:50});p.roll(p.at(14),p.at(16)-.05,47,[.03,.3]);p.swell(p.at(16)-.05,.24,'L');
 // 16-23: the castle's own tune, very old, in monks' octaves over the running clock
 p.boom(p.at(16),.75,{m:40,sub:28});p.tune(16,K.tr(K.THEMES.castle,-3).split(' | ').slice(0,3).join(' | ')+' | F#4:3 A4:1 | G4:3 C#4:1',[['choir',0,.5],['choir',-1,.42],['hn',-1,.44,{lp:1800}]],[.9,1.05]);
 K.pulse(p,'vcsp',16,8,'0.0.0.00',[.36,.46],{lo:36});p.ost('vlasp',16,8,'0121 2321',[.16,.34],{div:4,lo:'B3'});p.pad('organ',16,8,[.08,.16],{lo:'E3',hi:'E4',n:2,note:{lp:1200}});
 p.tune(16,'E6:.5 B5:.5 G5:1 -:2 | -:4 | E6:.5 C6:.5 G5:1 -:2 | -:4 | D6:.5 B5:.5 G5:1 -:2 | -:4 | D6:.5 A5:.5 F#5:1 -:2',[['celesta',0,.34],['_glock',1,.12]],1);
 p.drum('taiko',16,8,'x...x... x...x.x.',[.2,.34],{m:38,div:2});
 // 24-31: and nobody answers. everything thins to the tick
 p.boom(p.at(24),.5,{m:47,sub:35});p.pad('vla',24,8,[.24,.14],{lo:'D3',hi:'E4',n:3});p.pad('ooh',24,8,[.24,.14],{lo:'A4',hi:'F5',n:2});
 p.tune(25,'-:4 | D5:1.5 Eb5:.5 A4:2 | -:4 | -:4 | C5:1.5 B4:.5 F#4:2 | -:4 | D#4:4',[['shaku',0,.46]],[1,.7]);
 p.tune(24,'F#5:.5 E5:.5 B4:3 | -:4 | -:4 | Bb5:.5 G5:.5 D5:3 | -:4 | A5:.5 F#5:.5 C5:3',[['celesta',0,.34],['mbox',1,.14]],[1,.8]);
}};
