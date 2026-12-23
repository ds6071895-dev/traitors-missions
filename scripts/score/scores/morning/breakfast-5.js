// Who Slept Well?: coffee and noir. Walking bass, smoky piano, the chords sliding down D - C - B - B flat; the Traitors' music box passes through the kitchen twice and nobody mentions it.
const{tr,THEMES}=require('../../orch');
module.exports={id:'breakfast-5',kind:'bed',key:'Dm',bpm:76,bars:28,loop:[4,28],title:'Who Slept Well?',write(p){
 p.harmony(0,[['Dm',1],['Dm/C',1],['Bm7b5',1],['Bb7',1],['Dm',1],['Dm/C',1],['Bm7b5',1],['Bb7',1],['Gm7',1],['Em7b5',1],['A7sus4',1],['A7b9',1],
  ['Gm7',1],['C7',1],['Fmaj7',1],['Bbmaj7',1],['Em7b5',1],['A7',1],['Dm',1],['D7b9',1],['Gm7',1],['F/A',1],['Em7b5/Bb',1],['Bdim7',1],['Bbmaj7',1],['Em7b5',1],['A7sus4',1],['A7',1]]);
 // the walk
 const W='D3 F3 A3 D3|C3 A2 C3 E3|B2 D3 F3 C3|Bb2 D3 Ab2 C#3|D3 E3 F3 A3|C3 D3 F3 A3|B2 D3 A3 F3|Bb2 F3 D3 Ab2|G2 Bb2 D3 F3|E3 G3 Bb2 G#2|A2 D3 E3 G3|A2 C#3 E3 F#2|G2 A2 Bb2 D3|C3 E3 G3 E3|F3 E3 D3 C3|Bb2 D3 F3 Bb2|E3 D3 Bb2 G2|A2 B2 C#3 E3|D3 F3 A3 F3|D3 C3 A2 F#2|G2 Bb2 D3 F3|A2 C3 F3 C3|Bb2 D3 E3 G3|B2 D3 F3 G#3|Bb2 A2 F2 A2|E2 G2 Bb2 D3|A2 D3 E3 G3|A2 G2 E3 C#3'.split('|');
 W.forEach((w,b)=>{const g=b<4?.75:b<20?.95:1.1;w.split(' ').forEach((n,x)=>{const m=({C:0,D:2,E:4,F:5,G:7,A:9,B:11})[n[0]]+(n[1]==='b'?-1:n[1]==='#'?1:0)+12*(+n.slice(-1)+1)-12;p.note('cbpz',p.at(b,x)+(x%2?.015:0),0,Math.max(26,m),g*(x===0?1:x===2?.85:.68));if(x===0)p.note('vcpz',p.at(b),0,m+12<36?m+24:m+12,g*.3)});if(b%3===2)p.note('cbpz',p.at(b,3.66),0,Math.max(28,p.bassNote(p.chordAt((b+1)%28).c,28)+1),g*.4)});
 // brushes: tambourine skin and a quiet cymbal on two and four
 for(let b=2;b<28;b++){p.note('_tamb',p.at(b,1),0,60,.09);p.note('_tamb',p.at(b,3),0,60,.11);if(b%2)p.note('_tamb',p.at(b,3.66),0,60,.05);if(b%4===0)p.note('_cym',p.at(b),0,60,.035)}
 // piano: rootless, off the beat, always leaving
 const V=(b,x,ns,g=.3,roll=0)=>ns.split(' ').forEach((n,i)=>p.tune(b,`${n}:.5`,[['piano',0,g*(i===0?.85:1)]],1,{beat:x+i*roll}));
 [[0,.66,'F3 A3 C4 E4'],[1,.66,'E3 A3 D4'],[1,2.66,'F3 A3 D4'],[2,.66,'F3 A3 D4 E4'],[3,1.66,'F3 Ab3 D4 E4'],[4,.66,'F3 A3 E4'],[6,.66,'F3 A3 D4'],[6,2.66,'F3 A3 E4'],[7,1.66,'Ab3 D4 F4'],[8,.66,'F3 Bb3 D4'],[9,1.66,'G3 Bb3 D4'],[10,.66,'G3 B3 D4'],[11,.66,'G3 Bb3 C#4 E4'],
  [12,.66,'F3 Bb3 D4 A4'],[13,.66,'E3 Bb3 D4 A4'],[14,.66,'E3 A3 C4 G4'],[15,1.66,'D3 A3 C4 F4'],[16,.66,'G3 Bb3 D4 E4'],[17,1.66,'G3 C#4 E4'],[18,.66,'F3 A3 C4 E4'],[19,1.66,'F#3 C4 Eb4'],[20,.66,'F3 Bb3 D4 A4'],[21,.66,'F3 A3 C4 E4'],[22,1.66,'G3 Bb3 D4 E4'],[23,.66,'F3 G#3 D4'],[24,.66,'D3 A3 C4 F4'],[25,1.66,'G3 Bb3 D4'],[26,.66,'G3 B3 D4'],[27,.66,'G3 C#4 E4']].forEach(([b,x,n],i)=>V(b,x,n,b<12?.34:.42,i%3===0?.035:0));
 // the ghost, in D minor, an octave too high to be sure of
 p.tune(4,tr(THEMES.traitors,7),[['mbox',0,.44,{send:.95}]],[1,.85]);
 // low clarinet, half asleep; then celli tell the truth
 p.tune(8,'-:1 D4:1 F4:1.66 E4:.34 | D4:1 Bb3:3 | -:1 A3:1 D4:1.66 E4:.34 | C#4:3 -:1',[['cl',0,.58]],[.8,1]);
 p.tune(12,'D4:1.66 C4:.34 Bb3:2 | -:1 E4:1 G4:1.66 E4:.34 | C4:3 A3:1 | D4:2 A3:2 | G3:1 Bb3:1 E4:1.66 D4:.34 | C#4:3 E4:1 | F4:3 E4:1 | Eb4:2 C4:1 A3:1',[['vc',0,.72]],[.75,1]);
 p.pad('vla',12,8,[.12,.26],{lo:52,hi:67,n:2,note:{lp:1500}});p.pad('vlntr',12,8,[.04,.14],{lo:74,hi:88,n:2,note:{lp:4500}});p.bass(4,16,[.08,.22],{lo:26,inst:[],sub:1});
 p.tune(14,'-:2 G6:.5 E6:.5 C6:1 | -:4 | -:2 Bb5:.5 D6:.5 G6:1 | -:4 | -:2 A6:.5 F6:.5 E6:1',[['celesta',0,.36]],1);
 // the ghost again, at half speed, in the left hand: you were standing on it
 p.tune(20,'D4:2 A3:1 Bb3:1 | A3:2 F3:2 | G3:2 E3:2 | F3:2 D3:2',[['piano',-1,.6],['bn',0,.4],['vc',-1,.4]],[.8,1]);
 p.pad('vla',20,8,[.26,.16],{lo:50,hi:65,n:3,note:{lp:1500}});p.pad('hn',20,4,[.1,.24],{lo:46,hi:60,n:2,note:{lp:900}});p.bass(20,8,[.3,.2],{lo:26,inst:[],sub:1});p.pad('ooh',22,4,[.08,.2],{lo:57,hi:70,n:2});
 p.tune(24,'F4:2 D4:1 A3:1 | Bb3:1.66 D4:.34 G4:2 | E4:1.66 D4:.34 A3:2 | C#4:2 -:2',[['cl',0,.62]],[1,.8]);p.note('_bow',p.at(22),0,60,.14);
}};
