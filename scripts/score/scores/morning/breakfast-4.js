// Minuet for a Missing Guest: a proper little binary minuet for harpsichord, played by somebody whose hand shakes. The cadence lands on A flat instead of G, once, and is corrected; the second time it is not.
module.exports={id:'breakfast-4',kind:'bed',key:'Gm',bpm:108,meter:3,bars:48,loop:[0,48],title:'Minuet for a Missing Guest',write(p){
 const A=[['Gm',1],['D/F#',1],['Gm/F',1],['C/E',1],['Cm/Eb',1],['Gm/D',1],['Am7b5',1],['D7',1],['Gm',1],['F/A',1],['Bb',1],['Eb',1],['Cm',1],['Am7b5',1]];
 p.harmony(0,[...A,['D7',1],['Gm',1],['Bb',1],['F/A',1],['Gm',1],['Dm/F',1],['Eb',1],['Bb/D',1],['Cm',1],['F7',1],['Bb',1],['G7/B',1],['Cm',1],['A7/C#',1],['D',1],['Gm/D',1],['D7b9',2],
  ...A.slice(0,12),['Ab/C',1],['Abm/B',1],['D7',1],['Gm',1]]);
 const h=(b,x,m,g)=>p.note('hpsi',p.at(b,x)+(x%1?.012:0),0,m,g*1.5,{k:1});
 const LH=(b,n,g)=>{for(let i=0;i<n;i++){const c=p.chordAt(b+i).c,r=p.bassNote(c,46),t=p.tones(c,r+3,r+12);h(b+i,0,r,.62*g);if(i%4===3){h(b+i,1,t[0],.4*g);h(b+i,2,t[1]??t[0],.4*g)}else h(b+i,1,t[Math.min(1,t.length-1)],.38*g)}};
 const RH=(b,s,g,oct=0)=>{let x=0;for(const q of s.trim().split(/\s+/)){if(q==='|')continue;const[n,d]=q.split(':');if(n!=='-')p.note('hpsi',p.at(b,x)+((x*2)%6===3?.02:0),0,({C:0,D:2,E:4,F:5,G:7,A:9,B:11})[n[0]]+(n[1]==='b'?-1:n[1]==='#'?1:0)+12*(+n.slice(-1)+1)+12*oct,(x%3===0?.95:.72)*g*1.5);x+=+d}};
 const a1='D5:1 G5:.5 A5:.5 Bb5:1 | A5:1 D5:1 D5:1 | Bb5:1 A5:.5 G5:.5 D5:1 | C6:1 E5:1 G5:1 | C6:1 Bb5:.5 A5:.5 G5:1 | G5:1 Bb5:1 D5:1 | C5:1 Eb5:1 G5:1 | F#5:2 D5:1 | D5:1 G5:.5 A5:.5 Bb5:1 | C6:1 F5:1 A5:1 | D6:1 C6:.5 Bb5:.5 F5:1 | G5:1 Bb5:1 Eb5:1';
 // first strain: harpsichord alone, then a cello who has come in late
 LH(0,16,.8);RH(0,a1+' | C6:1 Eb5:1 G5:1 | A5:.5 G5:.5 Eb5:1 C5:1 | D5:1 A5:1 F#5:1 | Ab5:1 G5:2',.74);
 p.note('piano',p.at(15),0,68,.24);                                                  // the wrong note, doubled by a guilty piano
 p.bass(0,16,[.1,.2],{lo:31,inst:[],sub:1});p.tune(8,'G3:2 D3:1 | A3:3 | Bb3:2 D3:1 | G3:3 | Eb3:2 C3:1 | Eb3:3 | D3:2 C3:1 | G2:3',[['vc',0,.42,{lp:2200}]],[.7,1]);
 for(const[b,x]of[[3,2],[7,1],[11,2],[14,2]])p.note('_tri',p.at(b,x),0,60,.24);
 // second strain: the strings are polite, the bass goes down the cellar stairs
 LH(16,16,.62);
 p.tune(16,'F4:2 D4:1 | C4:2 F4:1 | Bb4:2 G4:1 | A4:2 F4:1 | G4:2 Eb4:1 | D4:2 F4:1 | Eb4:1 G4:1 C5:1 | A4:3 | Bb4:2 F4:1 | F4:1 D4:1 G4:1 | Eb4:2 G4:1 | C#4:1 E4:1 A4:1 | A4:2 F#4:1 | Bb4:2 G4:1 | A4:1 C5:1 Eb5:1 | D5:1 C5:1 F#4:1',[['ob',0,.4],['vla',0,.38]],[.8,1]);
 p.tune(16,'D6:.5 -:2.5 | C6:.5 -:2.5 | G6:.5 -:2.5 | F6:.5 -:2.5 | Eb6:.5 -:2.5 | F6:.5 -:2.5 | G6:.5 Eb6:.5 C6:.5 -:1.5 | A5:.5 -:2.5 | D6:.5 -:2.5 | F6:.5 -:2.5 | Eb6:.5 -:2.5 | E6:.5 C#6:.5 A5:.5 -:1.5',[['vlnpz',0,.62],['celesta',0,.32]],1);
 for(let b=16;b<32;b++){const c=p.chordAt(b).c;p.note('cbpz',p.at(b),0,p.bassNote(c,31),.62)}p.bass(16,16,[.2,.36],{lo:31});p.pad('vlntr',24,8,[.04,.2],{lo:74,hi:88,n:2,note:{lp:5000}});
 p.note('_timp',p.at(28),0,50,.26);p.note('_timp',p.at(30),0,50,.3);p.note('_bow',p.at(28),0,60,.16);
 // the first strain again with everybody at table, and the last cadence taken from the wrong shelf
 LH(32,16,.82);RH(32,a1+' | C6:1 Ab5:1 Eb5:1 | B5:.5 Ab5:.5 Eb5:1 B4:1 | A4:1 C5:1 F#5:1 | G5:1 Ab5:1 -:1',.8);
 p.tune(32,'G4:3 | F#4:3 | F4:3 | E4:3 | Eb4:3 | D4:3 | C4:3 | D4:3 | G4:3 | A4:3 | Bb4:3 | G4:3 | Ab4:3 | Ab4:3 | F#4:3 | G4:2.5 -:.5',[['vla',0,.5],['cl',0,.22]],[.75,1]);
 p.tune(32,'Bb2:3 | A2:3 | F2:3 | C3:3 | Eb3:3 | D3:3 | C3:3 | D3:3 | G3:2 D3:1 | A3:3 | Bb3:2 D3:1 | G3:3 | C3:3 | B2:3 | D3:2 C3:1 | G2:2.5 -:.5',[['vc',0,.52]],[.75,1]);
 for(let b=32;b<48;b++){const c=p.chordAt(b).c,r=p.bassNote(c,31);p.note('cbpz',p.at(b),0,r,.75);if(b%2)p.note('cbpz',p.at(b,2),0,r,.4)}p.bass(32,16,[.24,.3],{lo:31,inst:[],sub:1});
 p.pad('ooh',44,2,[.12,.34],{lo:56,hi:70,n:3,note:{atk:.6}});p.pad('vlntr',44,3,[.1,.26],{lo:74,hi:88,n:2});p.note('_gong',p.at(44),0,54,.1);p.note('_timp',p.at(44),0,48,.26);p.note('mbox',p.at(47,1),0,80,.4);
}};
