// Frost: a cold hymn. High voices alone, glass, and A flat minor breathing under C minor; then the organ and low brass, and one bar of C major like sun on ice.
module.exports={id:'dawn-4',kind:'bed',key:'Cm',bpm:58,bars:20,loop:[4,20],title:'Frost',tail:4.5,write(p){
 p.harmony(0,[['Cm',1],['Abm/B',1],['Cm',1],['G',1],['Cm',1],['Ebmaj7/Bb',1],['Abmaj7',1],['Fm7',.5],['G7',.5],['Cm/Eb',1],['Abm/Eb',1],['Eb/Bb',1],['Bb7sus4',.5],['Bb',.5],
  ['Ab',1],['Bb/Ab',1],['Gm7',1],['Cm',1],['Fm7',1],['G7sus4',.5],['G',.5],['C',1],['Fm/Ab',.5],['G7',.5]]);
 // glass: falling, unhurried, high
 const ice=(b,n,g,dens)=>{for(let i=0;i<n;i++)for(const[x,k]of dens){const t=p.tones(p.chordAt(b+i+x/4).c,79,98);p.note(x%1?'celesta':'_glock',p.at(b+i,x),0,t[Math.min((k+(i%2))%t.length,t.length-1)],g*(x%1?1.25:.75)*(x===0?1.1:.8))}};
 ice(0,4,.24,[[0,3],[1.5,2],[2.5,1]]);ice(4,8,.24,[[.5,3],[1,2],[2.5,1],[3.5,0]]);ice(12,6,.28,[[0,4],[.5,3],[1.5,2],[2,1],[2.5,3],[3.5,1]]);ice(18,2,.3,[[0,4],[.5,3],[1,2],[1.5,1],[2,3],[3.5,1]]);
 for(const[b,k]of[[0,1],[1,.9],[2,1],[3,1]])for(const m of p.tones(p.chordAt(b).c,74,88).slice(-2))p.note('vlntr',p.at(b),p.barLen,m,[.05*k,.11*k],{atk:1.4,rel:1.4,lp:5200});
 p.pad('ooh',0,4,[.1,.26],{lo:58,hi:74,n:3,note:{atk:1.2,rel:1.2}});p.note('_bow',p.at(1),0,60,.18);p.note('piano',p.at(0),0,36,.42);p.note('piano',p.at(1),0,35,.4);p.note('piano',p.at(2),0,36,.42);p.note('piano',p.at(3),0,31,.44);
 p.note('subs',p.at(0),4*p.barLen,36,[.08,.16],{atk:2});
 // the hymn: one high voice, then two
 const H='G5:3 Eb5:1 | D5:3 G5:1 | C5:2 Eb5:1 G5:1 | Ab5:2 G5:1 F5:1 | Eb5:3 D5:1 | B4:3 Eb5:1 | Bb4:1 Eb5:1 G5:1 Bb5:1 | Ab5:2 F5:1.5 -:.5';
 p.tune(4,H,[['ooh',0,1.15,{atk:.2,rel:.7,pan:0}]],[.8,1]);
 p.tune(4,'Eb4:4 | D4:4 | C4:3 Eb4:1 | C4:2 D4:2 | G4:4 | Ab4:3 B4:1 | G4:4 | F4:2 D4:2',[['choir',0,.42],['vla',0,.26]],[.7,.95]);
 p.tune(8,'C4:3 Bb3:1 | Eb4:4 | Eb4:2 Bb3:2 | Eb4:2 D4:2',[['vc',0,.5]],[.7,1]);
 p.bass(4,8,[.18,.34],{lo:31,sub:.9});
 // solo strings and fl double the second strain; organ enters
 p.pad('organ',12,6,[.2,.42],{lo:48,hi:67,n:3,note:{atk:.5}});
 p.tune(12,'C6:3 Bb5:1 | Bb5:2 F5:1 D5:1 | D5:1 F5:1 Bb5:2 | G5:3 Eb5:1 | Ab5:1.5 G5:.5 F5:1 C6:1 | C6:2 B5:2',[['vln',0,.9],['ooh',0,.7],['fl',0,.36]],[.75,1.05]);
 p.tune(12,'Eb4:2 Ab4:2 | F4:2 D4:2 | Bb3:2 D4:1 F4:1 | Eb4:2 G4:2 | C4:2 Eb4:2 | G4:2 D4:2',[['hn',0,.6],['vla',0,.45]],[.6,1]);
 p.tune(12,'C3:4 | D3:4 | G3:2 F3:2 | Eb3:2 C3:2 | F3:2 Ab3:2 | G3:4',[['vc',0,.55],['tbn',0,.4]],[.55,1]);
 p.bass(12,6,[.36,.62],{lo:31});p.pad('choir',14,4,[.12,.44],{lo:55,hi:75,n:3});
 p.roll(p.at(16),p.at(18)-.05,43,[.03,.4]);p.swell(p.at(18),.3,'L');p.note('bells',p.at(12),0,60,.22);p.note('bells',p.at(16),0,65,.24);
 // sun on ice
 p.boom(p.at(18),.6,{m:48,sub:36,gong:.6});p.crash(p.at(18),.18);p.note('bells',p.at(18),0,72,.34);p.note('bells',p.at(18,2),0,67,.26);
 p.tune(18,'C6:2 G5:1 E5:1 | F5:1 Ab5:1 G5:1 D5:.75 -:.25',[['vln',0,1.0],['vln',1,.4],['hn',-1,.7],['ooh',0,.6]],[1.05,.6]);
 p.pad('choir',18,2,[.56,.14],{lo:55,hi:76,n:4,note:{atk:.12}});p.pad('organ',18,1,[.46,.3],{lo:48,hi:67,n:4,note:{atk:.1,rel:1.5}});p.pad('tbn',18,1,[.42,.25],{lo:43,hi:60,n:3,note:{atk:.08}});p.pad('vla',18,2,[.5,.16],{lo:50,hi:67,n:3});
 p.bass(18,2,[.64,.26],{lo:31,note:{atk:.1}});p.note('tuba',p.at(18),p.barLen,36,[.45,.25]);
}};
