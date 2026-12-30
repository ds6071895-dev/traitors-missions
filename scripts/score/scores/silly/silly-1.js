// "Terms and Conditions": a bassoon trying to walk through a room without being noticed, and a tuba that has been told to help.
module.exports={id:'silly-1',kind:'bed',key:'C',bpm:116,bars:36,loop:[4,36],title:'Terms and Conditions',write(p){
 const A=[['C',1],['C#dim7',1],['Dm7',1],['G7',1],['C',1],['C7/E',1],['F',.5],['F#dim7',.5],['C/G',.25],['G7',.25],['C',.5]],B=[['Am',1],['E7/G#',1],['C7/G',1],['F#dim7',1],['F',1],['F#dim7',1],['C/G',1],['G7',1]];
 p.harmony(0,[['C',4]]);p.harmony(4,A);p.harmony(12,A);p.harmony(20,B);p.harmony(28,A);
 const oom=(b,n,g,hi=true)=>{for(const s of p.spans(b,n))for(let i=0;i<s.bars*2;i++){const t=p.at(s.bar,i*2);const root=p.bassNote(s.c,31),alt=p.tones(s.c,31,46).find(m=>m!==root&&m%12!==s.c.bass)??root;p.note('tuba',t,p.q*.5,i%2?alt:root,g,{atk:.02,rel:.12});p.note('cbpz',t,0,i%2?alt:root,g*.8);if(hi)for(const m of p.tones(s.c,57,72).slice(0,3))p.note('vlapz',t+p.q,0,m,g*.55)}};
 // tiptoe
 p.drum('_claves',0,4,'x...x...x...x.xx',.34,{div:4});p.ost('cbpz',0,4,'0...1...',.5,{div:2,lo:31});p.note('_ratchet',p.at(3,2),p.q,60,.25);
 const T='C3:.5 -:.5 E3:.5 -:.5 G3:.5 A3:.5 G3:1 | E3:.5 -:.5 G3:.5 -:.5 Bb3:.5 A3:.5 G3:1 | F3:.5 -:.5 A3:.5 -:.5 D4:.5 C4:.5 A3:1 | G3:.5 F3:.5 D3:.5 B2:.5 G2:1 -:1 | C3:.5 -:.5 E3:.5 -:.5 G3:.5 A3:.5 G3:1 | Bb3:.5 -:.5 C4:.5 -:.5 Bb3:.5 G3:.5 E3:1 | F3:.5 A3:.5 C4:1 F#3:.5 A3:.5 C4:1 | G3:.5 E3:.5 D3:.5 B2:.5 C3:1 -:1';
 const st={atk:.02,rel:.1};
 oom(4,8,.42);p.tune(4,T,[['bn',0,1,st]],.9);p.drum('_tri',4,8,'...x',.2,{div:1});
 // the clarinet has noticed, and is copying it
 oom(12,8,.46);p.tune(12,T,[['bn',0,.75,st],['cl',2,.7,st],['xylo',2,.42]],.9);p.drum('_snare',12,8,'..x...x...x...xx',.16,{div:4});p.drum('_tri',12,8,'...x',.24,{div:1});
 p.note('_anvil',p.at(15,3),0,60,.35);p.note('_belltree',p.at(19,2),0,60,.3);
 // for eight bars everybody pretends it is a tragedy
 oom(20,8,.38,false);p.pad('vlntr',20,8,[.16,.34],{lo:64,hi:81,n:3});p.tune(20,'E4:3 D4:.5 C4:.5 | B3:3 G#3:1 | E4:3 F4:.5 E4:.5 | D#4:4 | C4:2 A4:2 | C5:3 A4:1 | G4:1.5 E4:.5 G4:1.5 E4:.5 | D4:.5 B3:.5 D4:.5 F4:.5 G4:1 -:1',[['ob',1,.7],['fiddle',1,.45]],.85);p.note('tbnst',p.at(27,3),0,43,.8);
 // and back to sneaking, with the whole band sneaking too
 oom(28,8,.5);p.tune(28,T,[['bn',0,.9,st],['cl',2,.7,st],['fl',2,.5,st],['xylo',2,.5],['tptst',1,.34]],.95);p.drum('_snare',28,8,'..x...x...x.xxxx',.22,{div:4});p.drum('_bd',28,8,'x...',.2,{div:1,m:60});p.drum('_tri',28,8,'...x',.26,{div:1});p.note('_anvil',p.at(31,3),0,60,.4);p.note('_ratchet',p.at(34,2),p.q*1.5,60,.3);
}};
