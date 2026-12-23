// Everyone Is Here: D major, and nobody trusts it at first. Flute and violins counting heads, a horn that laughs; a cloud of B flat goes over the table; the sun wins, for now.
module.exports={id:'saved-1',kind:'bed',key:'D',bpm:88,bars:28,loop:[4,28],title:'Everyone Is Here',tail:4,write(p){
 p.harmony(0,[['D',1],['G/D',1],['D',1],['A7sus4',1],['D',1],['Bm7',1],['Em7',1],['A7sus4',.5],['A',.5],['D/F#',1],['G',1],['E7/G#',1],['A',1],
  ['G',1],['A/G',1],['F#m7',1],['Bm',1],['Em7',1],['Gm',1],['D/F#',1],['A7',1],['Bb',2],['F/A',1],['Gm',1],['D/A',1],['G',1],['Em7',1],['A7',1]]);
 // counting heads: one, two, three, four, five
 for(const[b,x,m]of[[0,0,74],[0,1,78],[0,2,81],[0,3,86],[1,0,91],[2,0,78],[2,1,81],[2,2,86],[2,3,90],[3,0,93]]){p.note('celesta',p.at(b,x),0,m,.5);p.note('vlnpz',p.at(b,x),0,m,.42)}
 p.pad('vla',0,4,[.08,.26],{lo:54,hi:69,n:3,note:{atk:1}});p.bass(0,4,[.12,.3],{lo:33});p.tune(2,'-:2 A3:1 D4:1 | E4:4',[['hn',0,.5,{lp:1800}]],[.7,1]);p.swell(p.at(4),.14,'M');
 const lilt=(b,n,g)=>{for(let i=0;i<n;i++)for(let x=0;x<8;x++){const t=p.tones(p.chordAt(b+i+x/8).c,47,83);if(i%4===3&&x===7)continue;p.note('_harp',p.at(b+i,x/2)+(x%2?.02:0),0,t[Math.min([0,2,3,5,4,3,5,2][x],t.length-1)],g*(x===0?1.2:x%2?.68:.9))}};
 lilt(4,8,.33);lilt(12,8,.4);lilt(20,4,.28);lilt(24,4,.4);
 const bounce=(b,n,g)=>{for(let i=0;i<n;i++){const c=p.chordAt(b+i).c,r=p.bassNote(c,33);p.note('cbpz',p.at(b+i),0,r,g);p.note('vcpz',p.at(b+i),0,r+12,g*.7);p.note('cbpz',p.at(b+i,2),0,p.bassNote(p.chordAt(b+i+.5).c,33),g*.7);p.note('vcpz',p.at(b+i,3.5),0,r+12,g*.5)}};
 bounce(4,16,.8);bounce(24,4,.8);
 // relief
 const A='F#5:1 A5:1 D6:1.5 C#6:.5 | B5:1 A5:1 F#5:2 | G5:1 B5:1 E6:1.5 D6:.5 | D6:2 C#6:1.75 -:.25 | A5:1 F#5:1 D5:1 F#5:1 | B5:1.5 A5:.5 G5:2 | G#5:1 B5:1 D6:1 B5:1 | C#6:2 A5:1.75 -:.25';
 p.tune(4,A,[['fl',0,.95]],[.8,1]);p.tune(8,A.split('|').slice(4).join('|'),[['vln',0,.6]],[.7,1]);
 p.pad('vla',4,8,[.22,.32],{lo:52,hi:67,n:2});p.bass(4,16,[.2,.42],{lo:33,inst:[],sub:1});
 p.tune(4,'-:4 | -:2 D4:.66 F#4:.34 A4:1 | -:4 | -:2 E4:.66 A4:.34 C#5:1 | D4:3 C4:1 | B3:2 D4:2 | E4:2 D4:2 | C#4:1 E4:1 A4:2',[['hn',0,.62]],[.8,1]);
 // everyone hugging the wrong people
 p.tune(12,'B5:3 D6:1 | C#6:3 A5:1 | A5:1 C#6:1 E6:1 C#6:1 | D6:3 B5:1 | G5:1 B5:1 E6:1 D6:1 | Bb5:3 D6:1 | A5:3 F#5:1 | E5:1 G5:1 C#6:2',[['vln',0,1.0],['vln',-1,.45],['fl',0,.4]],[.9,1.08]);
 p.tune(12,'D4:1 E4:1 G4:2 | E4:1 F#4:1 A4:2 | A4:2 F#4:2 | B3:1 D4:1 F#4:2 | E4:2 G4:2 | D4:2 G4:1 Bb4:1 | A4:2 F#4:1 D4:1 | C#4:2 E4:2',[['hn',0,.72],['vc',0,.6]],[.85,1.05]);
 p.pad('vla',12,8,[.4,.46],{lo:52,hi:67,n:2});p.pad('choir',12,8,[.26,.42],{lo:57,hi:76,n:3});p.bass(12,8,[.3,.42],{lo:33,sub:0});p.note('_timp',p.at(12),0,43,.4);p.note('_timp',p.at(16),0,40,.4);p.note('_timp',p.at(17),0,43,.42);p.crash(p.at(12),.12);
 p.drum('_tamb',12,8,'..o. ..x. ..o. ..xo',.13);for(const[b,m]of[[12,91],[13,93],[15,90],[16,91]])p.note('_glock',p.at(b),0,m,.18);
 // the cloud: somebody at this table is very good at looking relieved
 p.tune(20,'D5:3 F5:1 | Bb5:2 F5:2 | A5:3 C6:1 | Bb5:2 A5:1 G5:1',[['cl',0,.7],['vln',0,.42]],[.9,1]);p.pad('ooh',20,4,[.34,.42],{lo:55,hi:72,n:3,note:{atk:.6}});p.bass(20,4,[.48,.5],{lo:29});p.tune(20,'Bb3:4 | D4:2 Bb3:2 | C4:3 A3:1 | G3:2 Bb3:2',[['vc',0,.6]],.9);p.note('_gong',p.at(20),0,55,.08);p.pad('vlntr',20,4,[.1,.24],{lo:74,hi:88,n:2,note:{lp:5200}});
 p.swell(p.at(24),.2,'M');
 // and the sun again
 p.tune(24,'F#5:1 A5:1 D6:1.5 C#6:.5 | B5:1 D6:1 G5:2 | G5:1 B5:1 E6:1.5 D6:.5 | C#6:2 G5:1.5 -:.5',[['vln',0,.95],['fl',0,.55]],[1.08,.8]);p.tune(24,'F#4:3 D4:1 | G4:2 D4:2 | E4:3 G4:1 | E4:2 C#4:2',[['hn',0,.66],['vc',0,.45]],[1.05,.8]);p.pad('vla',24,4,[.44,.24],{lo:52,hi:67,n:2});p.pad('choir',24,4,[.44,.16],{lo:57,hi:74,n:3,note:{atk:.2}});p.bass(24,4,[.48,.3],{lo:33});p.note('_timp',p.at(24),0,45,.44);p.crash(p.at(24),.14);
}};
