// The Long Gallery: windows down one side, rain gone over, nobody about. An air for flute and harp; a violin that remembers it better.
module.exports={id:'explore-1',kind:'bed',key:'Em',bpm:92,bars:32,loop:[0,32],title:'The Long Gallery',write(p){
 const A=[['Em',1],['D/F#',1],['G',1],['A',1],['C',1],['G/B',1],['Am7',1],['Bm',1]];p.harmony(0,A);
 p.harmony(8,[['Cmaj7',1],['D',1],['Bm7',1],['Em7',1],['Am7',1],['G/B',1],['C',1],['D',1]]);p.harmony(16,A);p.harmony(24,[['C',1],['Cm6',1],['G/B',1],['Bbmaj7',1],['Am7',1],['F#m7b5',1],['B7sus4',1],['B7',1]]);
 const air='B4:1.5 E5:.5 F#5:.5 G5:.5 E5:1 | F#5:1.5 E5:.5 D5:1 A4:1 | B4:1.5 D5:.5 G5:1.5 A5:.5 | E5:3 C#5:1 | E5:1.5 G5:.5 B5:1 G5:1 | D5:2 B4:1 D5:1 | C5:1.5 B4:.5 A4:1 G4:1 | F#4:3 B4:1';
 // flute, harp, one long bow under them
 p.tune(0,air,[['fl',0,1]],[.8,1]);p.ost('_harp',0,8,'0.12 .3.2',[.34,.42],{div:2,lo:47});p.bass(0,8,[.26,.36],{lo:36,inst:['vc'],sub:.5});p.pad('vla',4,4,[.08,.24],{lo:52,hi:66,n:2});p.note('pipes',p.at(0)-.03,4*p.barLen,52,[.1,.16],{atk:2,rel:1.5,lp:1500});
 // the violin remembers it better
 p.tune(8,'E5:1 G5:1 B5:2 | A5:1.5 G5:.5 F#5:1 D5:1 | F#5:1.5 E5:.5 D5:1 B4:1 | E5:3 D5:1 | C5:1 E5:1 A5:1.5 G5:.5 | G5:1 D5:1 B4:2 | C5:1.5 D5:.5 E5:1 G5:1 | F#5:2 D5:2',[['solovln',0,1.7,{atk:.03}],['vln',0,.32]],[.85,1.05]);
 p.pad('vla',8,8,[.3,.46],{lo:52,hi:67});p.bass(8,8,[.36,.5],{lo:31,sub:.6});p.ost('_harp',8,8,'0123 4321',[.32,.4],{div:2,lo:48});p.tune(8,'-:2 G4:1 B4:1 | A4:3 -:1 | -:2 F#4:1 A4:1 | G4:3 -:1 | -:2 E4:1 G4:1 | B4:3 -:1 | G4:2 C5:2 | A4:3 -:1',[['cl',0,.42]],.9);
 // the sun comes round. Everything in the room is somebody's grandmother's
 p.swell(p.at(16),.16,'M');p.tune(16,air,[['vln',0,1],['ehorn',0,.9],['fl',1,.36]],[.95,1.1]);p.tune(16,'E3:2 G3:2 | F#3:2 A3:2 | G3:2 B3:2 | C#4:2 A3:2 | C4:3 E4:1 | D4:2 B3:2 | E4:2 C4:2 | D4:3 B3:1',[['vc',0,.8],['hn',0,.5]],[.85,1]);p.pad('vla',16,8,.45,{lo:52,hi:67});p.pad('hn',20,4,[.1,.24],{lo:55,hi:67,n:2});p.bass(16,8,[.5,.55],{lo:31,sub:.7});p.ost('_harp',16,8,'0123 4543',[.38,.42],{div:2,lo:48});p.note('_glock',p.at(16),0,88,.18);p.note('_glock',p.at(20),0,91,.18);p.tune(19,'-:2 A5:.5 B5:.5 C#6:.5 E6:.5',[['fl',0,.5]],1);
 // a door at the end that was open a moment ago
 p.tune(24,'G5:3 E5:1 | Eb5:3 C5:1 | D5:3 B4:1 | A5:2 F5:2 | E5:3 C5:1 | A4:3 E4:1 | F#4:3 E4:1 | F#4:2 D#4:2',[['fl',0,.85]],[.95,.7]);p.ost('_harp',24,8,'0.12 .3.2',[.36,.28],{div:2,lo:47});p.bass(24,8,[.4,.28],{lo:34,inst:['cb','vc'],sub:.5});p.pad('vlntr',25,3,[.12,.2],{lo:67,hi:80,n:2});p.pad('vla',27,5,[.28,.16],{lo:52,hi:66,n:2});p.tune(30,'-:2 E6:1 F#6:1 | D#6:2 -:2',[['celesta',0,.3]],1);
}};
