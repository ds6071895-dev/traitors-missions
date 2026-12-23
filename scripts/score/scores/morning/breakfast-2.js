// Everybody Smile: a waltz in C major that is trying much too hard. Every eighth bar the floor tilts (E7, A flat, D flat) and the band pretends it did not.
module.exports={id:'breakfast-2',kind:'bed',key:'C',bpm:126,meter:3,bars:56,loop:[8,56],title:'Everybody Smile',write(p){
 p.harmony(0,[['C',2],['Ab7',2],['Db',2],['G7',2],['C',2],['Am',2],['Dm7',2],['G7',2],['C',2],['E7',2],['Ab',2],['G7',2],
  ['Am',2],['E7/G#',2],['C/G',2],['D7/F#',2],['Fm',2],['C/E',2],['Db',2],['G7',2],['C',2],['Am',2],['Dm7',2],['G7',2],['C',2],['C#dim7',2],['Dm7',1],['Ab7',1],['G7',2]]);
 const oom=(b,n,g,o={})=>{for(let i=0;i<n;i++){const c=p.chordAt(b+i).c,lo=p.bassNote(c,31);const m=i%2&&c.pcs.includes((lo+7)%12)?(lo+7>43?lo-5:lo+7):lo;p.note('cbpz',p.at(b+i),0,Math.max(28,m),.95*g);if(o.vc)p.note('vcpz',p.at(b+i),0,Math.max(36,m+12),.6*g);
   const v=p.tones(c,57,71);for(const x of[1,2]){if(o.lurch&&i%4===3&&x===2)continue;p.note('vlapz',p.at(b+i,x),0,v[0],.62*g*(x===1?1:.8));p.note('vlapz',p.at(b+i,x),0,v[Math.min(2,v.length-1)],.56*g*(x===1?1:.8));if(o.dulc)p.note('dulc',p.at(b+i,x),0,v[1],.34*g)}}};
 // the musical clock is wound
 oom(0,8,.62,{lurch:true});p.tune(0,'G5:1 E5:1 C5:1 | E5:3 | Gb5:1 Eb5:1 C5:1 | Ab5:3 | F5:1 Db5:1 Ab5:1 | F5:3 | D5:1 F5:1 B5:1 | G5:2 -:1',[['mbox',1,.6]],[.7,1]);
 // the tune, for best china
 const T='G5:1 E5:1 G5:1 | C6:2 B5:1 | A5:2 E5:1 | C5:3 | F5:1 D5:1 F5:1 | A5:2 G5:1 | F5:2 D5:1 | B4:2 -:1 | G5:1 E5:1 G5:1 | C6:2 D6:1 | E6:2 D6:1 | B5:1 G#5:2 | C6:2 Eb6:1 | Ab5:3 | G5:1 B5:1 D6:1 | F6:2 -:1';
 oom(8,16,.9,{});p.tune(8,T,[['celesta',0,.8],['_glock',1,.14]],[.85,1]);
 p.tune(12,'-:3 | -:1 A5:.5 G5:.5 F5:1 | -:3 | -:1 D6:.5 B5:.5 G5:1',[['fl',0,.3]],1);
 for(const b of[9,11,13,15,17,21])p.note('_tri',p.at(b,b%4===1?0:2),0,60,.3);
 p.tune(20,'Ab3:3 | C4:3 | B3:3 | F3:3',[['vc',0,.4,{atk:.5}]],[.5,.9]);p.bass(8,16,[.12,.24],{lo:28,inst:[],sub:1});
 // under the tablecloth: bassoon and low clarinet, the bass sliding down by half steps
 oom(24,16,.66,{vc:true});
 p.tune(24,'A3:2 C4:1 | E4:3 | D4:2 B3:1 | G#3:3 | G3:2 C4:1 | E4:3 | C4:2 A3:1 | F#3:3 | F3:2 Ab3:1 | C4:2 Ab3:1 | G3:2 E3:1 | C4:3 | Db4:2 Ab3:1 | F3:3 | G3:1 B3:1 D4:1 | F4:2 D4:1',[['bn',0,.62],['cl',0,.3]],[.85,1.05]);
 p.pad('vlntr',24,16,[.05,.22],{lo:74,hi:88,n:2,note:{lp:5200}});p.bass(24,16,[.22,.4],{lo:28});p.pad('ooh',32,8,[.06,.24],{lo:53,hi:67,n:2,note:{lp:1500}});
 p.note('_bow',p.at(32),0,60,.24);p.tune(33,'-:1 G6:1 Ab6:1 | -:3 | -:1 E6:1 G6:1 | -:3 | -:1 F6:1 Ab6:1',[['celesta',0,.4]],1);
 p.swell(p.at(40),.16,'M');
 // smile wider
 oom(40,16,1.05,{vc:true,dulc:true});
 p.tune(40,'G5:1 E5:1 G5:1 | C6:2 B5:1 | A5:2 E5:1 | C5:3 | F5:1 D5:1 F5:1 | A5:2 G5:1 | F5:2 D5:1 | B5:1 D6:1 F6:1 | E6:1 C6:1 E6:1 | G6:2 E6:1 | G6:2 E6:1 | Bb5:1 E6:2 | F6:1 D6:1 A5:1 | C6:1 Ab5:1 Gb5:1 | F5:1 G5:1 B5:1 | D6:2 -:1',[['mbox',0,.95],['xylo',0,.24],['vlnpz',0,.6]],[.95,1.05]);
 p.tune(40,'E5:3 | -:3 | C5:2 E5:1 | A5:3 | A5:3 | F5:2 D5:1 | B4:3 | G5:3',[['vln',0,.24,{lp:3000}]],.9);p.tune(48,'E4:3 | G4:3 | G4:3 | E4:3 | F4:3 | Gb4:3 | F4:3 | D4:3',[['vla',0,.34],['hn',-1,.18,{lp:1200}]],[.8,1]);
 p.drum('_tamb',40,16,'o.x.o. ..x.x. o.x.o. ..x...',.16,{div:2});p.bass(40,16,[.34,.3],{lo:28});for(const b of[40,48])p.note('_bd',p.at(b),0,60,.18);p.note('_timp',p.at(53),0,44,.24);p.note('_timp',p.at(54),0,43,.26);
}};
