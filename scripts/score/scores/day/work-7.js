// A Machine for Being Believed: one marimba counting to eight in threes. Nothing is added but patience, until the wall is gone
// and four great chords, none of them related, go by like headlands. Then only the marimba, still counting.
module.exports={id:'work-7',kind:'bed',key:'Em',bpm:138,bars:56,loop:[0,56],title:'A Machine for Being Believed',write(p){
 const I=[['Em',2],['C/E',2],['Am/E',2],['B/D#',2]];p.harmony(0,I);p.harmony(8,I);p.harmony(16,[['Em',2],['G/D',2],['C#m7b5',2],['C',2],['Am7',2],['Bm7',2],['Cmaj7',2],['D',2]]);p.harmony(32,[['C',2],['Eb',2],['G/D',2],['B/D#',2],['Em',2],['C',2],['Am',2],['B',2]]);p.harmony(48,I);
 const ac=[1.15,.85,.95,.85];
 // counting: 3+3+2
 const mar=(b,n,g,o={})=>p.ost('marimba',b,n,'0213 2102',g,{div:2,lo:52,accent:ac,...o});
 mar(0,16,[.62,.8]);p.ost('marimba',4,12,'3..2 ..4.',[.3,.55],{div:2,lo:64});p.ost('piano',8,8,'0... ..1.',[.4,.52],{div:2,lo:38});p.ost('_harp',12,4,'.3.. 3..4',[.18,.3],{div:2,lo:57});
 p.note('_glock',p.at(4),0,95,.2);p.note('_glock',p.at(6),0,91,.18);p.note('_glock',p.at(10),0,91,.22);p.note('_glock',p.at(14),0,90,.24);p.bass(8,8,[.12,.34],{lo:36,inst:['vc'],sub:.6});
 // sixteen: xylophone and violas run between the marimba's feet; celli find a line four notes long
 mar(16,16,[.8,1]);p.ost('vlasp',16,16,'0212 0232 1213 0212',[.22,.6],{div:4,lo:55});p.ost('piano',16,16,'0..2 ..1. 0..2 ..3.',[.5,.7],{div:2,lo:38});p.ost('xylo',20,12,'1..3 ..2.',[.22,.5],{div:2,lo:76});
 p.tune(16,'B3:6 E4:2 | D4:6 B3:2 | E4:6 G4:2 | G4:4 E4:4 | C4:6 E4:2 | D4:6 F#4:2 | E4:6 G4:2 | F#4:4 A4:4',[['vc',0,.95]],[.7,1.05]);p.tune(24,'C5:6 E5:2 | D5:6 F#5:2 | E5:6 G5:2 | F#5:4 A5:4',[['vln',0,.7],['ooh',0,.3]],[.6,1.1]);p.bass(16,16,[.3,.58],{lo:33});p.pad('hn',22,10,[.06,.46],{lo:52,hi:69,n:3});
 p.ost('vlnsp',26,6,'0123 1234 2343 1234',[.2,.55],{div:4,lo:69});p.drum('_tumba',20,12,'x..x..x.',[.2,.5],{div:2,m:58});p.drum('_bd',24,8,'X..x..x.',[.1,.28],{div:2,m:58});p.drum('_tamb',28,4,'.x.x.x.x',[.15,.4],{div:2});p.roll(p.at(30),p.at(32)-.04,38,[.05,.5]);p.swell(p.at(32),.38,'L');
 // headlands
 p.level=.74;for(const[b,m,s,g]of[[32,48,36,1],[34,51,27,.45],[36,50,26,.45],[38,47,35,.45],[40,40,28,.85],[42,48,36,.4],[44,45,33,.45],[46,47,35,.5]]){p.boom(p.at(b),g,{m,sub:s});p.crash(p.at(b),.12+.24*g)}
 p.tune(32,'E5:6 G5:2 | G5:6 Bb5:2 | B5:6 D6:2 | B5:4 F#5:4 | G5:6 F#5:2 | E5:6 G5:2 | C6:4 B5:2 A5:2 | B5:8',[['vln',0,1.15],['tpt',0,.66],['hn',-1,1],['choir',0,.32]],[.95,1.1]);
 p.tune(32,'C4:6 E4:2 | Eb4:6 G4:2 | G4:6 D4:2 | D#4:4 B3:4 | E4:6 D4:2 | C4:6 E4:2 | E4:4 C4:4 | D#4:4 F#4:4',[['tbn',0,.7],['vc',0,.7],['choir',0,.34]],[.9,1.05]);p.bass(32,16,[.55,.62],{lo:26,inst:['cb','tuba'],note:{atk:.06}});
 mar(32,16,1.1);p.ost('xylo',32,16,'0213 2102',.62,{div:2,lo:76});p.ost('vlasp',32,16,'0212 0232 1213 0212',.75,{div:4,lo:55});p.ost('vlnsp',32,16,'0123 1234 2343 1234',.62,{div:4,lo:67});p.ost('piano',32,16,'0..2 ..1. 0..2 ..3.',.85,{div:2,lo:33});p.ost('vcsp',32,16,'0..0 ..0.',.8,{div:2,lo:38});
 p.drum('_bd',32,16,'X..x..x.',.3,{div:2,m:57});p.drum('taiko',32,16,'X..x..x. X..x..xx',.55,{div:2,m:40,spread:.5});p.drum('_tamb',32,16,'.x.x.x.x',.4,{div:2});p.drum('_snare',40,8,'...x..x.',.5,{div:2});p.level=1;
 // still counting
 p.note('_gong',p.at(48),0,55,.22);p.note('_timp',p.at(48),0,40,.4);mar(48,8,[.8,.62]);p.ost('_harp',48,4,'.3.. 3..4',[.3,.18],{div:2,lo:57});p.pad('vln',48,6,[.26,.1],{lo:67,hi:80,n:2});p.bass(48,8,[.36,.14],{lo:28,sub:.8});p.ost('celesta',50,6,'3..2 ..4.',[.3,.16],{div:2,lo:76});p.note('_glock',p.at(52),0,93,.24);p.note('_glock',p.at(54),0,95,.2);
}};
