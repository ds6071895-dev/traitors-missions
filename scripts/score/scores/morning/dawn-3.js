// Rain on the Glass: drops (marimba, pizzicato, harp, piano) falling in threes against four; a clarinet at the window; the strings open it.
module.exports={id:'dawn-3',kind:'bed',key:'Gm',bpm:96,bars:32,loop:[0,32],title:'Rain on the Glass',tail:4,write(p){
 p.harmony(0,[['Gm',2],['Ebmaj7/G',2],['Gm',1],['Gm/F',1],['Ebmaj7',1],['Cm7',1],['Bb',1],['F/A',1],['Abmaj7',1],['D7',1],
  ['Gm',1],['Gm/F',1],['Em7b5',1],['Ebmaj7',1],['Bb/D',1],['Cm7',1],['Am7b5',1],['D7sus4',.5],['D',.5],
  ['Eb',1],['F/Eb',1],['Dm7',1],['Gm',1],['Cm',1],['F',1],['Bb',1],['Bb/Ab',1],['Eb/G',1],['Cm',1],['Am7b5',1],['D7',1]]);
 // rain: a 3-against-4 figure handed between plucked things so no two bars fall alike
 const rain=(inst,b,n,lo,hi,g0,g1,seq,gap)=>{const N=n*16;let k=0;for(let i=0;i<N;i++){if(gap[i%gap.length]==='.')continue;const t=p.tones(p.chordAt(b+i/16).c,lo,hi);const m=t[Math.min(seq[k++%seq.length],t.length-1)];const g=(g0+(g1-g0)*i/N)*(i%16===0?1.2:i%4===0?1:.6+.25*((i*7)%5)/5);p.note(inst,p.at(b)+i*p.q/4,0,m,g)}};
 rain('marimba',0,20,58,82,.36,.56,[0,2,4,1,3,5,2,4],'x..x..x..x..x.x.');
 rain('_harp',2,18,55,86,.26,.42,[5,3,1,4,2,0,3],'..x..x..x.x...x.');
 rain('vlnpz',4,16,67,91,.2,.42,[4,2,5,3,1,3],'....x.....x..x.....x..x.');
 rain('celesta',8,12,74,96,.12,.24,[3,1,4,2,0],'.x......x....x......');
 for(const[b,x,m]of[[0,0,55],[1,2.5,50],[2,0,51],[3,3,58]])p.note('piano',p.at(b,x),0,m,.4);
 p.note('_bdrub',p.at(0),0,60,.3);p.note('_bdrub',p.at(16),0,60,.26);p.note('_gong',p.at(10),0,53,.07);
 p.bass(0,12,[.2,.34],{lo:29});p.bass(12,8,[.36,.5],{lo:29});
 p.pad('ooh',2,10,[.08,.22],{lo:55,hi:70,n:2,note:{atk:1}});
 // the clarinet, always a half-beat late, sighing on every second bar
 p.tune(4,'-:.5 D4:.5 G4:1 Bb4:1.5 A4:.5 | A4:.5 G4:1.5 D4:2 | -:.5 D4:.5 G4:1 Bb4:1.5 C5:.5 | D5:.5 C5:1.5 G4:2 | -:.5 F4:.5 Bb4:1 D5:1.5 Eb5:.5 | Eb5:.5 C5:1.5 A4:2 | -:.5 G4:.5 C5:1 Eb5:1.5 C5:.5 | D5:.5 C5:1.5 A4:1 F#4:1',[['cl',0,1.0]],[.75,.95]);
 // violins join, celli answer in the gaps
 p.tune(12,'-:.5 G4:.5 D5:1 G5:1.5 F5:.5 | F5:.5 D5:1.5 Bb4:2 | -:.5 Bb4:.5 E5:1 G5:1.5 A5:.5 | G5:.5 Eb5:1.5 D5:2 | -:.5 D5:.5 F5:1 Bb5:1.5 A5:.5 | Bb5:.5 G5:1.5 Eb5:2 | -:.5 C5:.5 Eb5:1 A5:1.5 G5:.5 | G5:2 F#5:2',[['vln',0,.8],['cl',0,.55]],[.7,1]);
 p.tune(12,'Bb3:3 A3:1 | F3:1 A3:.5 Bb3:.5 D4:2 | G3:3 Bb3:1 | G3:1 Bb3:.5 D4:.5 G4:2 | F3:3 Bb3:1 | C4:1 Eb4:.5 F4:.5 G4:2 | Eb4:3 C4:1 | D4:2 A3:2',[['vc',0,.72]],[.7,1]);
 p.pad('vla',12,8,[.2,.42],{lo:50,hi:65,n:2});p.pad('choir',16,4,[.08,.3],{lo:55,hi:72,n:3});p.pad('hn',16,4,[.1,.34],{lo:50,hi:65,n:2,note:{lp:1800}});
 p.roll(p.at(18),p.at(20)-.05,50,[.03,.32]);p.swell(p.at(20),.28,'L');
 // the window flies open
 p.boom(p.at(20),.55,{m:51,sub:39,gong:.5});p.crash(p.at(20),.16);
 p.tune(20,'G5:3 Bb5:1 | A5:3 F5:1 | A5:1.5 G5:.5 F5:1 D5:1 | Bb5:2 A5:1 G5:1 | Eb6:3 D6:1 | C6:2 A5:1 F5:1 | D6:3 C6:1 | Bb5:2 F5:2',[['vln',0,1.0],['vla',-1,.3]],[.9,1.05]);
 p.tune(20,'G4:3 Bb4:1 | A4:3 F4:1 | A4:1.5 G4:.5 F4:1 D4:1 | Bb4:2 A4:1 G4:1 | C5:3 Bb4:1 | A4:2 C5:1 A4:1 | Bb4:3 F4:1 | D5:2 Bb4:2',[['hn',0,.85]],[.9,1.05]);
 p.pad('choir',20,8,[.55,.55],{lo:55,hi:75,n:4,note:{atk:.25}});p.pad('vla',20,8,.4,{lo:53,hi:67,n:2});p.pad('tbn',20,8,[.26,.3],{lo:46,hi:62,n:2,note:{lp:2200}});p.bass(20,8,.56,{lo:29,note:{atk:.12}});
 p.tune(20,'-:2 Eb4:1 G4:1 | F4:4 | -:2 A3:1 C4:1 | D4:4 | -:2 G3:1 C4:1 | F4:4 | -:2 Bb3:1 F4:1 | D4:4',[['vc',0,.7]],.95);
 rain('_harp',20,8,58,86,.48,.44,[0,2,4,6,5,3,1],'x.x.x.x.x.x.x.x.');rain('marimba',20,8,60,86,.54,.5,[0,3,1,4,2,5],'x..x..x..x..x.x.');
 for(const b of[22,24,26])p.note('_timp',p.at(b),0,b===22?50:b===24?48:46,.34);p.swell(p.at(24),.22,'M');
 // and closes
 p.tune(28,'G5:2 Eb5:2 | Eb5:1.5 D5:.5 C5:2 | C5:1 Bb4:1 A4:1 Eb5:1 | D5:2 F#4:1.5 -:.5',[['cl',0,.85],['vln',0,.4]],[.9,.6]);
 p.pad('vla',28,4,[.36,.16],{lo:50,hi:65,n:3});p.pad('ooh',28,4,[.3,.12],{lo:55,hi:72,n:3});p.bass(28,4,[.44,.24],{lo:29});
 rain('marimba',28,4,58,82,.48,.36,[5,3,1,4,2,0],'x..x..x..x..x.x.');rain('_harp',28,3,55,86,.36,.26,[5,3,1,4,2,0,3],'..x..x..x.x...x.');
}};
