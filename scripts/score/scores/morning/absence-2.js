// Requiem for a Guest: a four-part choir, written as a chorale. Unaccompanied; then organ and celli; a Neapolitan at the summit; E major as if somebody had opened a window.
module.exports={id:'absence-2',kind:'bed',key:'Em',bpm:63,bars:20,loop:[0,20],title:'Requiem for a Guest',tail:5,write(p){
 p.harmony(0,[['Em',1],['C',1],['F#m7b5',1],['B7sus4',.5],['B7',.5],['Em/G',1],['Am',1],['D7sus4',.5],['D7',.5],['G',1],['C',1],['B/D#',1],['Em',1],['Em/D',1],['F',1],['C/E',1],['F#m7b5',1],['B7sus4',.5],['B7',.5],
  ['E',1],['Am/E',1],['E',1],['C',.5],['B7',.5]]);
 const S='B4:2 E5:2 | G5:2 E5:2 | E5:1 C5:1 A4:2 | B4:3.5 -:.5 | B4:2 E5:2 | A5:3 G5:1 | G5:2 F#5:2 | D5:3 B4:.75 -:.25 | E5:2 G5:2 | F#5:4 | G5:2 B5:2 | B5:1 A5:1 G5:2 | A5:3 G5:1 | G5:2 E5:2 | E5:2 C5:2 | B4:3.5 -:.5 | B4:2 E5:2 | E5:2 C5:2 | B4:4 | C5:2 B4:2'.split('|');
 const A='G4:4 | G4:4 | E4:4 | E4:2 D#4:1.5 -:.5 | G4:4 | C5:4 | C5:2 A4:2 | G4:3.75 -:.25 | C5:4 | B4:4 | B4:4 | B4:4 | C5:4 | C5:2 G4:2 | A4:4 | A4:2 F#4:1.5 -:.5 | G#4:4 | A4:4 | G#4:4 | G4:2 F#4:2'.split('|');
 const T='E4:2 B3:2 | C4:4 | C4:2 E4:2 | A3:3.5 -:.5 | B3:4 | E4:4 | D4:4 | B3:3.75 -:.25 | G4:2 E4:2 | F#4:2 B3:2 | E4:4 | G4:2 E4:2 | F4:4 | E4:4 | C4:2 E4:2 | E4:2 D#4:1.5 -:.5 | B3:2 E4:2 | C4:2 E4:2 | B3:4 | E4:2 D#4:2'.split('|');
 const B='E3:4 | C3:4 | F#2:4 | B2:3.5 -:.5 | G2:4 | A2:4 | D3:4 | G2:3.75 -:.25 | C3:4 | D#3:4 | E3:4 | D3:4 | F2:4 | E2:4 | F#2:4 | B2:3.5 -:.5 | E3:4 | E3:4 | E3:4 | C3:2 B2:2'.split('|');
 const v=(b,n,P,ins,g)=>p.tune(b,P.slice(b,b+n).join('|'),ins,g);const sl={atk:.28,rel:.8},ch=(k,pan)=>['choir',0,k,{...sl,pan}];
 // each phrase breathes: swell to the middle, taper to the end
 const sing=(b,n,k,lead)=>{const h=n/2;for(const[P,kk,pan]of[[S,lead,-.2],[A,.72,.25],[T,.74,-.3],[B,.95,.3]]){v(b,h,P,[ch(k*kk,pan)],[.8,1.05]);v(b+h,h,P,[ch(k*kk,pan)],[1.05,.78])}};
 sing(0,4,.72,1.05);sing(4,4,.82,1.1);sing(8,4,.98,1.15);sing(12,4,1.2,1.2);sing(16,4,.7,.55);
 // a distant bell keeps the count
 for(const[b,g]of[[0,.3],[4,.3],[8,.34],[12,.42],[16,.36]])p.note('bells',p.at(b),0,b===12?57:52,g);
 // celli and basses come in under the second phrase, organ under the third
 p.tune(4,B.slice(4,8).join('|'),[['vc',0,.34,{atk:.6}]],[.6,1]);p.bass(8,8,[.26,.62],{lo:28});p.tune(8,B.slice(8,16).join('|'),[['vc',0,.42,{atk:.4}]],[.7,1.1]);
 v(8,8,S,[['vln',0,.42,{atk:.3}],['organ',0,.24,{atk:.3}]],[.55,1.15]);v(8,8,A,[['vla',0,.4,{atk:.3}],['organ',0,.22,{atk:.3}]],[.55,1.15]);v(8,8,T,[['organ',0,.22,{atk:.3}]],[.55,1.15]);
 v(12,3,S,[['vln',1,.42,{atk:.2}],['hn',-1,.5,{atk:.15}]],[1,1]);p.roll(p.at(11),p.at(12)-.05,41,[.02,.34]);p.swell(p.at(12),.24,'L');p.boom(p.at(12),.42,{m:41,sub:29,gong:.6});p.pad('tbn',12,4,[.42,.2],{lo:45,hi:60,n:2,note:{atk:.15}});
 // window: one voice, a harp, E major
 v(16,4,S,[['ooh',0,1.15,{atk:.25,rel:.8,pan:0}]],[1,.8]);p.bass(16,4,[.3,.16],{lo:28});
 [[16,0,52],[16,1,59],[16,2,64],[16,3,68],[17,0,52],[17,1,57],[17,2,60],[17,3,69],[18,0,52],[18,1,56],[18,2,59],[18,3,64],[19,0,48],[19,1,55],[19,2,47],[19,3,54]].forEach(([b,x,m])=>p.note('_harp',p.at(b,x),0,m,x?.4:.5));p.note('_glock',p.at(16,2),0,88,.12);p.note('_glock',p.at(18),0,83,.1);
}};
