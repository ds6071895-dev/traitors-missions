// First Gold: solo violin over a rocking harp, in three. E minor walks up the hill until it can see C and G; the Neapolitan F is the cloud.
const solo=require('./_solo');
module.exports={id:'dawn-2',kind:'bed',key:'Em',bpm:84,meter:3,bars:40,loop:[8,40],title:'First Gold',tail:4,write(p){
 p.harmony(0,[['Em',2],['Cmaj7/E',2],['G/D',2],['Am7',1],['B7sus4',1],['Em',2],['C',2],['G/B',2],['D/F#',2],['Am',2],['Em/G',2],['F',2],['B7sus4',1],['B7',1],
  ['C',2],['D/C',2],['Bm7',2],['Em',1],['Em/D',1],['C',1],['Cm6',1],['G/D',2],['Em',1],['Cmaj7',1],['Am7',1],['B7',1]]);
 const rock=(b,n,g0,g1,wide)=>{for(let i=0;i<n;i++){const t=p.tones(p.chordAt(b+i).c,40,86);const g=g0+(g1-g0)*i/n;const f=wide?[0,2,4,5,7,5]:[0,2,3,4,3,2];f.forEach((k,x)=>{if(!wide&&i%4===3&&x===5)return;p.note('_harp',p.at(b+i,x/2),0,t[Math.min(k,t.length-1)],g*(x?.72+(x%2?0:.1):1.15))})}};
 rock(0,24,.34,.4);rock(24,12,.52,.56,true);rock(36,4,.4,.34);
 // before the sun: one held high E, two horns, breath
 p.note('vln',p.at(0),6*p.barLen,88,[.04,.16],{atk:3,rel:2,lp:5000});p.note('_cym',p.at(0),0,60,.05);
 p.tune(2,'-:1 B3:2 | E4:3 | D4:1 B3:2 | G4:3',[['hn',0,.42,{lp:1400,send:.95}]],[.8,1]);p.bass(0,8,[.14,.26],{lo:33,sub:.8});
 // the tune
 solo(p,8,'B4:2 E5:1 | G5:2 F#5:1 | G5:2 E5:1 | C5:1 D5:1 E5:1 | D5:2 G5:1 | B5:2 A5:1 | A5:3 | F#5:1 G5:1 A5:1 | C6:2 B5:1 | A5:1 E5:2 | G5:2 F#5:1 | E5:1 B4:2 | A4:1 C5:1 F5:1 | A5:2 G5:1 | F#5:2 E5:1 | D#5:2.5 -:.5',1.65,[.8,1]);
 p.pad('vla',8,8,[.12,.24],{lo:50,hi:66,n:2,note:{atk:.7,lp:2600}});p.pad('vla',16,8,[.24,.36],{lo:50,hi:66,n:3});p.pad('ooh',16,8,[.12,.28],{lo:57,hi:72,n:2,note:{atk:.9}});
 p.bass(8,16,[.26,.42],{lo:33});
 // clarinet underneath, going the other way
 p.tune(16,'E4:3 | C4:2 E4:1 | B3:3 | G3:2 B3:1 | C4:3 | F4:2 C4:1 | A4:2 F#4:1 | B4:2 A4:1',[['cl',0,.55],['vc',0,.4]],[.7,1]);
 p.roll(p.at(22),p.at(24)-.05,47,[.03,.3]);p.swell(p.at(24),.3,'L');
 // sunrise
 const S='E5:2 G5:1 | C6:2 B5:1 | A5:2 F#5:1 | D5:1 E5:1 F#5:1 | A5:2 F#5:1 | D5:1 F#5:1 A5:1 | B5:3 | G5:1 A5:1 B5:1 | C6:2 G5:1 | C6:1 A5:1 Eb5:1 | D5:3 | B4:1 D5:1 G5:1';
 p.tune(24,S,[['vln',0,.95],['vln',1,.34],['hn',-1,.72],['vla',-1,.3]],[.9,1.05]);
 p.boom(p.at(24),.5,{m:48,sub:36,gong:.5});p.crash(p.at(24),.16);
 p.pad('hn',24,8,[.32,.36],{lo:50,hi:64,n:2});p.pad('choir',24,12,[.34,.44],{lo:55,hi:76,n:4,note:{atk:.3}});p.pad('vla',24,12,[.32,.3],{lo:52,hi:67,n:2});p.bass(24,12,[.56,.5],{lo:33,note:{atk:.12}});p.pad('tbn',28,6,[.16,.34],{lo:45,hi:60,n:2});
 // celli climbing through it
 p.tune(24,'G3:1 C4:1 E4:1 | G4:3 | F#4:2 A3:1 | D4:3 | D4:1 F#4:1 B3:1 | A3:3 | G3:1 B3:1 E4:1 | G4:3 | E4:2 C4:1 | A3:2 Eb4:1 | B3:3 | D4:3',[['vc',0,.7]],[.85,1]);
 for(const[b,x,m]of[[24,0,88],[25,0,91],[26,0,86],[30,0,95],[32,0,91],[34,0,86]])p.note('_glock',p.at(b,x),0,m,.17);
 for(const b of[28,30,32])p.note('_timp',p.at(b),0,b===32?48:47,.32);p.note('_timp',p.at(34),0,50,.36);
 p.swell(p.at(32),.2,'M');
 // a hand over the eyes
 solo(p,36,'F#5:2 E5:1 | B4:3 | C5:1 E5:1 G5:1 | F#5:1.5 D#5:1 -:.5',1.5,[.85,.7]);p.pad('vla',36,4,[.28,.14],{lo:50,hi:66,n:3});p.pad('ooh',36,4,[.26,.12],{lo:57,hi:72,n:2});p.bass(36,4,[.4,.26],{lo:33});
}};
