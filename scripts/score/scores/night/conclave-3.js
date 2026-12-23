// "Lullaby for Somebody": rocking harp, a music box, men humming. It is a perfectly kind tune. That is what is wrong with it.
module.exports={id:'conclave-3',kind:'bed',talk:true,key:'Em',bpm:72,bars:24,loop:[0,24],title:'Lullaby for Somebody',write(p){
 p.harmony(0,[['Em',1],['Em/D',1],['C',1],['G/B',1],['Am',1],['Em/B',1],['F#m7b5',1],['B7',1],['Em',1],['D/F#',1],['G',1],['Cm/Eb',1],['G/D',1],['C#m7b5',1],['C',1],['B7',1],['Am',1],['F',1],['C',1],['G/B',1],['Am',1],['Bb',1],['F#m7b5/C',1],['B7',1]]);
 const L=.6667,S=.3333,u=s=>s.replace(/L/g,L).replace(/S/g,S);
 const cradle=(b,n,g0,g1,s='024 354 123 454')=>p.ost('_harp',b,n,s,[g0,g1],{div:3,lo:40,accent:[1.15,.75,.85]});
 cradle(0,8,.2,.26);cradle(8,8,.27,.34);cradle(16,6,.42,.42);cradle(22,2,.34,.22);
 // the tune: long-short, like a foot on a rocker
 const A='B5:L C6:S B5:1 G5:1 E5:1 | F#5:L G5:S B5:1 G5:2 | G5:L A5:S G5:1 E5:1 C5:1 | D5:L E5:S D5:1 B4:2 | C5:L E5:S A5:1 C6:1 A5:1 | B5:L C6:S B5:1 G5:2 | A5:L B5:S A5:1 F#5:1 C5:1 | D#5:L E5:S F#5:1 B4:2';
 p.tune(0,u(A),[['mbox',0,.95]],[.85,1]);p.bass(0,8,[.26,.36],{lo:28});p.drum('_bd',0,16,'o..... x.....',.34,{div:3,m:58});p.note('_bow',p.at(3),0,60,.16);
 p.tune(4,'A3:4 | G3:3 B3:1 | C4:3 A3:1 | B3:2 D#4:2',[['ooh',0,.55]],[.6,1]);
 // 8-15: the men hum it themselves, low. G major for a moment; then C minor walks through it
 p.tune(8,u('E3:L F#3:S G3:1 B3:2 | A3:L B3:S A3:1 F#3:2 | G3:L A3:S B3:1 D4:2 | C4:L D4:S C4:1 G3:2 | B3:L C4:S B3:1 G3:2 | G3:L A3:S B3:1 E3:2 | E3:L G3:S C4:1 E4:2 | D#4:L E4:S D#4:1 B3:2'),[['ooh',0,1],['choir',0,.42,{lp:1200}],['vc',0,.5,{lp:1300}]],[.8,1]);
 p.bass(8,8,[.36,.44],{lo:28});p.pad('vla',8,8,[.08,.2],{lo:50,hi:62,n:2,note:{lp:1300}});
 for(const[b,s]of[[9,'-:2 A5:L F#5:S D5:1'],[11,'-:2 G5:L Eb5:S C5:1'],[13,'-:2 B5:L G5:S E5:1'],[15,'-:2 A5:L F#5:S D#5:1']])p.tune(b,u(s),[['mbox',0,.85],['celesta',0,.3]],1);
 // 16-23: sung to the one asleep. a cello under it who knows; B flat, the last breath, and the box runs down
 p.tune(16,u('C6:L D6:S C6:1 A5:1 E5:1 | A5:L Bb5:S A5:1 F5:1 C5:1 | G5:L A5:S G5:1 E5:1 C6:1 | B5:L C6:S B5:1 G5:1 D5:1 | E5:L F5:S E5:1 A5:1 C6:1 | D6:L Eb6:S D6:1 Bb5:1 F5:1 | E5:1 F#5:1 A5:2 | F#5:2 D#5:2'),[['mbox',0,1.05],['celesta',0,.5]],[1.05,.8]);
 p.tune(16,u('A2:2 C3:1 E3:1 | F3:3 E3:1 | E3:2 C3:2 | D3:2 B2:2 | C3:2 E3:1 A3:1 | Bb3:3 A3:1 | C3:2 E3:2 | D#3:2 B2:2'),[['vc',0,.95,{lp:2200}],['bn',0,.32]],[.85,1.05]);
 p.bass(16,8,[.44,.3],{lo:28});p.pad('ooh',16,7,[.34,.16],{lo:52,hi:64,n:3});p.pad('vlntr',18,4,[.04,.22],{lo:76,hi:90,n:2});p.drum('_bd',16,6,'x..... x.....',.38,{div:3,m:56});p.note('bells',p.at(21),0,58,.4);p.note('_gong',p.at(21),0,48,.14);
}};
