// "Down the Corridor": a scherzo at a dead run, three in a bar, with the old chant for the dead going past underneath at one note a bar.
module.exports={id:'deed-3',kind:'bed',key:'Dm',bpm:160,meter:3,bars:64,loop:[0,64],title:'Down the Corridor',write(p){
 const D=[['Dm/F',1],['A7/E',1],['Dm/F',1],['Dm',1],['A7/E',1],['F/C',1],['Bb/D',1],['Dm',1]],B=[['Gm',2],['Eb',2],['Cm',2],['A7b9',2]];
 p.harmony(0,[...D,...D,...D,...B,['Bbm',2],['Gb/Bb',2],['Dm/A',2],['A7',2],...D,...D,['Bb',2],['Gm',2],['Dm',2],['A7',2]]);
 const dies='F3:3 | E3:3 | F3:3 | D3:3 | E3:3 | C3:3 | D3:6',tune='A4:1 D5:1 F5:1 | E5:1.5 F5:.5 E5:1 | D5:1 A4:1 F4:1 | A4:2.5 -:.5 | C#5:1 E5:1 G5:1 | F5:1.5 G5:.5 A5:1 | Bb5:1 A5:1 F5:1 | D5:2.5 -:.5';
 const legs=(b,n,g0,g1,o={})=>{p.ost('vcsp',b,n,'020121',[g0,g1],{div:2,lo:45,accent:[1.25,.8,.8,.95]});p.ost('cbsp',b,n,'0.....',[g0*1.2,g1*1.2],{div:2,lo:28,hi:44});for(let i=0;i<n;i++)p.note('cbpz',p.at(b+i),0,p.bassNote(p.chordAt(b+i).c,28),(g0+(g1-g0)*i/n)*.9);if(!o.thin)p.ost('vlasp',b,n,'.12.12',[g0*.75,g1*.75],{div:2,lo:57})};
 const kick=(b,n,g,o)=>{p.drum('_timp',b,n,'X...x.|X.x.x.',g,{div:2,m:50});p.drum('_bd',b,n,'X...o.|X.o.x.',g*.9,{div:2,m:57})};
 p.level=.76;
 // 0-7 one runner
 legs(0,8,.66,.72,{thin:1});p.bass(0,8,[.2,.3],{lo:26});p.note('_timp',p.at(0),0,50,.5);p.note('_bd',p.at(0),0,55,.55);p.drum('_logL',0,8,'x...x.|x.x.x.',.4,{div:2});p.drum('_logL',8,8,'x...x.|x.x.x.',.34,{div:2});p.pad('vlntr',4,4,[.04,.2],{lo:69,hi:81,n:2});
 p.level=.8;
 // 8-15 and the thing he is running from
 legs(8,8,.68,.72);p.tune(8,dies,[['choir',0,.95,{atk:.06}],['bn',0,.6],['tbn',-1,.4,{lp:1500}]],[.85,1]);p.bass(8,8,[.34,.4],{lo:26});p.drum('_bd',8,8,'X...o.|X.o.x.',.42,{div:2,m:57});p.note('bells',p.at(8),0,53,.45);p.note('bells',p.at(12),0,52,.4);p.pad('vlntr',12,4,[.1,.24],{lo:69,hi:81,n:2});
 p.level=.84;
 // 16-23 the scherzo proper
 legs(16,8,.72,.74);p.tune(16,tune,[['vln',0,1.0],['cl',0,.5],['vla',-1,.36]],[.95,1.05]);p.bass(16,8,[.38,.44],{lo:26});kick(16,8,.42);p.tune(16,'D4:3 | C#4:3 | D4:2 F4:1 | F4:3 | G4:3 | A4:2 F4:1 | D4:3 | F4:2 D4:1',[['hn',0,.62]],1);
 p.level=.88;
 // 24-31 hemiola: it trips, and trips again
 legs(24,8,.74,.84);p.bass(24,8,[.44,.54],{lo:26});p.tune(24,'Bb5:2 A5:1 | A5:1 G5:2 | G5:2 F5:1 | F5:1 Eb5:2 | Eb5:2 G5:1 | G5:1 C6:2 | Bb5:2 A5:1 | A5:1 C#6:2',[['vln',0,1.05],['vln',-1,.6],['tpt',-1,.4]],[.95,1.1]);
 for(let i=0;i<4;i++)for(const x of[0,2,4]){const t=p.tones(p.chordAt(24+i*2).c,48,65).slice(-4);t.forEach(m=>{p.note('tbnst',p.at(24+i*2,x),0,m,.44+.03*i);p.note('hnst',p.at(24+i*2,x),0,m,.36+.03*i)})}
 p.drum('_bd',24,8,'X...X.|..X...',.55,{div:2,m:56});p.drum('_snare',28,4,'x.xxx.xxx.xx',.34);p.roll(p.at(30),p.at(32)-.08,45,[.08,.5]);
 p.level=.74;
 // 32-39 a door, held shut from inside. whispering; a semitone too high; somebody's heart
 p.note('_bd',p.at(32),0,53,.85);p.note('_gong',p.at(32),0,50,.24);p.bass(32,8,[.34,.44],{lo:27});p.pad('vlntr',32,8,[.2,.5],{lo:69,hi:85,n:3});p.ost('vlapz',32,8,'0.1.2. 3.2.1.',[.5,.62],{div:2,lo:58});p.ost('cbpz',32,8,'0.....',[.7,.8],{div:2,lo:28});p.drum('_bd',33,7,'x.o...',[.34,.5],{div:2,m:58});
 p.tune(33,'F5:1.5 Gb5:.5 F5:1 | -:3 | Gb5:1.5 Ab5:.5 Gb5:1 | -:3 | A5:1.5 Bb5:.5 A5:1',[['cl',0,.62],['celesta',0,.5]],[.85,1.1]);p.pad('hn',36,4,[.2,.6],{lo:50,hi:66,n:3});p.drum('taiko',38,2,'x.x.x.|xxxxxx',[.45,.75],{div:2,m:42});p.roll(p.at(37),p.at(40)-.06,45,[.05,.55]);p.swell(p.at(40),.44,'M');
 // 40-55 caught up
 p.level=.74;for(const[b,g]of[[40,1.05],[48,.8]]){p.boom(p.at(b),g,{m:50,sub:29});p.crash(p.at(b),.42*g)}
 legs(40,16,.95,1);p.bass(40,16,[.55,.6],{lo:26,note:{atk:.05}});kick(40,16,.68);p.drum('taiko',40,16,'X...x.|X.xxx.',.78,{div:2,m:40});p.drum('_snare',40,16,'x.o.x.x.xxx.',.34);
 for(const b of[40,48]){p.tune(b,dies,[['tuba',0,.9,{atk:.04}],['tbn',0,.95,{atk:.04}],['choir',0,.9,{atk:.05}],['choir',1,.7,{atk:.05}]],1);for(const x of[0,4])p.note('bells',p.at(b+x),0,[53,52][x/4],.6)}
 p.tune(40,tune,[['vln',0,1.15],['vln',1,.5],['hn',-1,.8],['fl',1,.24]],[1,1.05]);
 p.tune(48,'D5:1 F5:1 A5:1 | G5:1.5 A5:.5 G5:1 | F5:1 A5:1 D6:1 | F6:2.5 -:.5 | E6:1 C#6:1 G5:1 | A5:1.5 Bb5:.5 C6:1 | D6:1 Bb5:1 F5:1 | A5:3',[['vln',0,1.2],['vln',-1,.6],['tpt',-1,.75],['vla',-1,.6],['fl',0,.3]],[1.02,1.12]);p.ost('vlnsp',40,16,'323432 123212',.4,{div:4,lo:69});
 // 56-63 past him, and on down the corridor
 p.level=.72;p.boom(p.at(56),.8,{m:46,sub:34});p.crash(p.at(56),.22);legs(56,8,.74,.64);p.bass(56,8,[.46,.24],{lo:26});p.pad('choir',56,6,[.42,.06],{lo:50,hi:69,n:3});p.pad('vlntr',56,6,[.3,.06],{lo:69,hi:81,n:2});p.tune(56,'F3:6 | D3:6 | F3:3 | E3:3 | E3:6',[['bn',0,.7],['hn',0,.5,{lp:1500}]],[1,.7]);p.drum('_bd',56,8,'X...o.|X.o.x.',[.5,.3],{div:2,m:57});p.drum('_logL',58,6,'x...x.|x.x.x.',.38,{div:2});
}};
