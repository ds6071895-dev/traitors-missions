// "Last Call": a bell over the water, and twenty seconds. The first twelve bars are those twenty seconds, one long climb; after them it
// only holds on. The boat song is in it, in the brass, at three times the speed anybody can row.
const S=require('./_song');
module.exports={id:'lastcall-1',kind:'bed',key:'Em',bpm:152,bars:40,loop:[4,40],title:'Last Call',write(p){
 const L=[['Em',2],['C/E',2],['Am/E',2],['B7',2]];p.harmony(0,L);p.harmony(8,[['Em',1],['Em/D',1],['C#m7b5',1],['Cmaj7',1],['Am/C',1],['F#dim/C',1],['B7sus4',1],['B7',1]]);p.harmony(16,[['Em',2],['C',2],['G/B',2],['Am',2],['Em/G',2],['F#m7b5',2],['Fmaj7',2],['B7',2]]);p.harmony(32,L);
 const toll=(b,g)=>{p.note('bells',p.at(b),0,64,g);p.note('bells',p.at(b),0,76,g*.45);p.note('_gong',p.at(b),0,52,g*.3)};
 const run=(b,n,g)=>p.ost('vcsp',b,n,'0010 0100 0010 0120',g,{div:4,lo:40,accent:[1.25,.75,.9,.8]});
 const T='X..x..x.X..x..xx';
 for(const b of[0,2,4,6,8,10,12,14])toll(b,.62+b*.02);
 p.boom(p.at(0),.8,{m:40,sub:28});run(0,16,[.5,.86]);p.drum('taiko',0,8,'X.....x.X.....x.',[.36,.54],{div:4,m:40});p.drum('_bd',0,8,'X...x...',[.24,.36],{div:2,m:55});p.bass(0,16,[.34,.56],{lo:28,sub:.5,note:{atk:.06}});p.drum('_claves',0,16,'x.x.',.34,{div:1});
 p.ost('vlasp',2,14,'2.12 .121 2.12 .123',[.24,.66],{div:4,lo:59});p.pad('vlntr',0,8,[.1,.36],{lo:76,hi:90,n:3});
 p.tune(4,'E4:1.5 G4:1.5 B4:1 | C5:4 | B4:1.5 A4:1.5 F#4:1 | D#4:4',[['hn',0,.8],['tbn',-1,.4]],[.75,.95]);p.roll(p.at(6),p.at(8)-.04,40,[.05,.4]);p.swell(p.at(8),.28,'M');
 p.boom(p.at(8),.7,{m:40,sub:28});p.crash(p.at(8),.24);p.drum('taiko',8,8,T,[.5,.66],{div:4,m:40,spread:.6});p.drum('_snare',8,8,'..x...x...x..xxx',[.24,.5],{div:4});p.ost('vlnsp',8,8,'0121 2321 0121 2343',[.24,.6],{div:4,lo:71});p.pad('choir',8,8,[.16,.5],{lo:52,hi:71,n:4,note:{atk:.12}});
 p.tune(8,'B4:4 | D5:4 | E5:4 | G5:4 | A5:2 E5:2 | C5:2 A4:2 | B4:2 E5:2 | D#5:4',[['tpt',0,.6],['hn',-1,.85],['vln',0,.6]],[.8,1.15]);p.roll(p.at(14),p.at(16)-.04,47,[.08,.6]);p.swell(p.at(16),.4,'L');
 // 16-31 no more time: the song itself, flat out
 p.level=.78;p.boom(p.at(16),1,{m:40,sub:28});p.crash(p.at(16),.42);p.boom(p.at(24),.8,{m:43,sub:31});p.crash(p.at(24),.3);for(const b of[16,20,24,28])toll(b,.8);
 const song='B4:3 D5:1 | E5:3 D5:1 | E5:1.5 D5:1.5 B4:1 | G4:4 | B4:3 D5:1 | G5:3 D5:1 | E5:1.5 D5:1.5 C5:1 | A4:4 | B4:3 D5:1 | E5:3 G5:1 | F#5:1.5 E5:1.5 C5:1 | A4:4 | C5:3 E5:1 | A5:3 E5:1 | F#5:1.5 A5:1.5 B5:1 | D#5:4';
 p.tune(16,song,[['hn',-1,1],['tpt',0,.7],['vln',0,.9],['pipes',0,.3]],[1,1.12]);p.tune(16,S.at(song,12),[['vln',0,.5]],[.9,1.05]);run(16,16,.88);p.ost('vlasp',16,16,'2.12 .121 2.12 .123',.72,{div:4,lo:59});p.ost('vlnsp',16,16,'0121 2321 0121 2343',.5,{div:4,lo:71});p.pad('choir',16,16,[.4,.52],{lo:55,hi:76,n:4,note:{atk:.1}});p.bass(16,16,.58,{lo:28,sub:.6,inst:['cb','tuba'],note:{atk:.05}});p.ost('tbn',16,16,'0..0..1.',.56,{div:2,lo:40,hi:60,len:.22});
 p.drum('taiko',16,16,'X..x.xx.X.xx.xxx',.62,{div:4,m:40,spread:.7});p.drum('_bd',16,16,'X.....x.X..x..x.',.25,{div:4,m:55});p.drum('_snare',16,16,'..x...x...x..xxx',.5,{div:4});p.drum('_tamb',16,16,'x.xxx.xx',.28,{div:4});p.level=1;
 // 32-39 only the bell and the running
 p.level=.88;p.boom(p.at(32),.8,{m:40,sub:28});for(const b of[32,34,36,38])toll(b,.8);run(32,8,.8);p.drum('taiko',32,8,T,.56,{div:4,m:40,spread:.6});p.bass(32,8,.5,{lo:28,sub:.5,inst:['cb','tuba'],note:{atk:.05}});p.drum('_claves',32,8,'x.x.',.4,{div:1});p.ost('vlasp',32,8,'2.12 .121 2.12 .123',.6,{div:4,lo:59});p.tune(32,'B4:4 | G5:4 | E5:4 | C5:4 | A4:4 | E5:4 | D#5:4 | F#5:4',[['choir',0,.6],['vlntr',1,.6]],[.8,1]);p.roll(p.at(38),p.at(40)-.04,47,[.06,.4]);
}};
