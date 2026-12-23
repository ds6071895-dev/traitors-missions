// They Were Faithful: one slow idea that will not be argued with. A pulse on low piano and organ; each eight bars somebody else understands; B flat is the moment it hurts; A major is the moment it is forgiven.
const solo=require('./_solo');
module.exports={id:'walkout-3',kind:'bed',key:'Am',bpm:100,bars:36,loop:[0,36],title:'They Were Faithful',tail:5,write(p){
 p.harmony(0,[['Am',2],['Em/G',2],['Fmaj7',2],['Dm',1],['E7sus4',1],['Am',2],['C/G',2],['F',2],['Dm7',1],['E',1],['C',2],['G/B',2],['Bb',2],['F/A',1],['E/G#',1],['Am',2],['F',2],['C/G',2],['G',1],['E/G#',1],['A',2],['Dm/F',1],['E7sus4',1]]);
 // the pulse: always there, never the same hand for long
 const pulse=(ins,b,n,g0,g1,lo,seq)=>{for(let i=0;i<n*8;i++){const k=seq[i%seq.length];if(k==='.')continue;const t=p.tones(p.chordAt(b+i/8).c,lo,lo+22),g=(g0+(g1-g0)*i/n/8)*(i%8===0?1.2:i%2?.7:.92);p.note(ins,p.at(b,i/2),.22,t[Math.min(+k,t.length-1)],g)}};
 pulse('piano',0,16,.46,.55,57,'02120212');pulse('piano',16,16,.55,.75,57,'02420242');pulse('piano',32,4,.44,.28,57,'0212021.');
 for(let i=0;i<36;i+=1){const g=i<8?.5:i<16?.5:i<32?.62:.4;if(i%2===0||i>=16)p.note('piano',p.at(i),0,p.bassNote(p.chordAt(i).c,31),g)}
 pulse('vcsp',8,24,.22,.66,43,'00100010');pulse('vlasp',16,16,.26,.62,55,'01210121');
 for(let i=0;i<16*16;i++){const b=24+i/16;if(b>=32)break;const t=p.tones(p.chordAt(b).c,67,91);p.note('vlnsp',p.at(24)+i*p.q/4,.12,t[Math.min([3,1,2,1,4,1,2,1][i%8],t.length-1)],(.34+.16*i/128)*(i%4===0?1.15:i%2?.62:.8))}
 // organ breath
 p.pad('organ',0,16,[.2,.34],{lo:48,hi:64,n:2,note:{atk:.9,rel:1}});p.pad('organ',16,16,[.34,.5],{lo:48,hi:67,n:3,note:{atk:.5}});p.pad('organ',32,4,[.4,.12],{lo:49,hi:66,n:3,note:{atk:.2,rel:1.2}});
 p.bass(0,16,[.16,.4],{lo:29});p.bass(16,16,[.46,.76],{lo:29});p.bass(32,4,[.6,.18],{lo:29});
 // I: a violin a long way up: just two notes. II: the celli find the tune
 p.tune(2,'B5:8 | A5:8 | F5:4 A5:4',[['vln',1,.2,{atk:1,rel:1,lp:5200}]],[.6,1]);
 p.tune(8,'E4:6 D4:1 C4:1 | G4:6 E4:2 | A4:6 G4:1 F4:1 | F4:4 E4:2 G#4:2',[['vc',0,1.0,{atk:.14}]],[.75,1]);p.pad('vla',10,6,[.12,.32],{lo:55,hi:69,n:2,note:{atk:.9,lp:2200}});
 // III: horns, and the hurt
 p.tune(16,'E4:5 D4:1 C4:2 | D4:5 G3:3 | F4:5 D4:3 | C4:2 F4:2 E4:2 B3:2',[['hn',0,1.0],['vc',0,.5]],[.85,1.05]);p.tune(16,'G5:8 | G5:4 D5:4 | D5:4 F5:4 | A5:4 G#5:4',[['vln',0,.7],['cl',0,.26]],[.6,1.05]);
 p.pad('choir',18,6,[.14,.46],{lo:57,hi:74,n:3});p.pad('vla',16,8,[.32,.48],{lo:52,hi:67,n:2});
 p.drum('_bd',16,8,'X... .... o... ..o.',[.26,.44],{m:56});for(const[b,m]of[[20,46],[22,45],[23,44]])p.note('_timp',p.at(b),0,m,.42);p.roll(p.at(22),p.at(24)-.05,45,[.05,.52]);p.swell(p.at(24),.42,'L');
 // IV: everyone
 p.level=.88;
 p.boom(p.at(24),.9,{m:45,sub:33});p.crash(p.at(24),.36);
 p.tune(24,'C6:5 B5:1 A5:2 | C6:4 F6:4 | E6:5 D6:1 C6:2 | D6:2 B5:2 B5:2 E6:2',[['vln',0,1.15],['vln',-1,.6]],[1,1.1]);p.tune(24,'E4:5 D4:1 C4:2 | A4:4 F4:4 | G4:5 F4:1 E4:2 | B4:2 G4:2 G#4:2 B4:2',[['hn',0,1.05],['tbn',-1,.5]],[1,1.08]);
 p.tune(24,'A3:2 E4:4 C4:2 | F3:2 C4:4 A3:2 | G3:2 E4:4 C4:2 | D4:2 G3:2 E4:2 B3:2',[['vc',0,.8]],1);
 p.pad('choir',24,8,[.62,.76],{lo:57,hi:77,n:4,note:{atk:.14}});p.pad('vla',24,8,.5,{lo:53,hi:69,n:2,note:{atk:.14}});p.pad('tbn',24,8,[.42,.5],{lo:45,hi:60,n:2,note:{atk:.08}});for(const s of p.spans(24,8))p.note('tuba',p.at(s.bar),s.bars*p.barLen-.06,p.bassNote(s.c,28),.44,{atk:.06});
 p.drum('_bd',24,8,'X... ..x. x... ..x. X... ..x. x.x. x.xx',.33,{m:56});p.drum('taiko',24,8,'x.x. o.x. x.x. o.xx',[.32,.46],{m:40,spread:.7});for(const[b,m]of[[26,41],[28,43],[30,43]])p.note('_timp',p.at(b),0,m,.6);p.note('_timp',p.at(31),0,44,.6);p.crash(p.at(28),.24);p.swell(p.at(28),.28,'M');
 // V: forgiven
 p.level=1;
 p.note('_bd',p.at(32),0,52,.5);p.note('_sub',p.at(32),0,33,.8);p.crash(p.at(32),.12);p.pad('choir',32,4,[.56,.06],{lo:57,hi:74,n:4,note:{atk:.16,rel:1.4}});p.pad('vla',32,4,[.46,.1],{lo:52,hi:67,n:3,note:{rel:1.2}});p.tune(32,'C#4:4 A3:4 | A3:4 | B3:3 -:1',[['hn',0,.6]],[1,.45]);
 solo(p,32,'C#5:4 E5:4 | F5:3 D5:1 | D5:2 B4:1.5 -:.5',1.7,[1.05,.7],{atk:.2,send:.75});
}};
