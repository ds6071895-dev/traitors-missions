// "Tarantella": the dance you do when you have been bitten. Fiddle, tambourine, 12/8, and nobody is allowed to stop.
module.exports={id:'deed-2',kind:'bed',key:'Am',bpm:138,bars:44,loop:[0,44],title:'Tarantella',write(p){
 const A=[['Am',1],['E7/G#',1],['Am',1],['E7',1],['F',1],['C/E',1],['Dm6',1],['E7',1]],B=[['Dm',1],['Am/C',1],['Bb',1],['F/A',1],['Gm',1],['D7/F#',1],['F7',1],['E7',1]];
 p.harmony(0,[['Am',4],...A,...A,...B,...A,['Am',1],['Cm',1],['Ebm',1],['F#dim7',1],['Am/E',1],['E7',1],['Am',1],['E7',1]]);
 // triplets, twelve to a bar: 'E5 F5 E5 D5 ...', '-' holds, '.' rests
 const run=(b,s,L,g=1)=>s.split('|').forEach((bar,i)=>{const n=bar.trim().split(/\s+/);n.forEach((x,j)=>{if(x==='-'||x==='.')return;let d=1;while(n[j+d]==='-')d++;for(const[ins,o,k,op]of L)p.tune(b+i,`${x}:${(d/3*.92).toFixed(4)}`,[[ins,o,k*(j%3===0?1.1:.85),{atk:.02,rel:.14,...op}]],g,{beat:j/3})})});
 const T='E5 F5 E5 D5 C5 B4 A4 - C5 E5 - - | D5 E5 D5 C5 B4 A4 G#4 - B4 E5 - - | E5 F5 E5 D5 C5 B4 A4 B4 C5 D5 E5 F5 | E5 - D5 B4 - G#4 E4 - - . . . | A5 Bb5 A5 G5 F5 E5 F5 - C5 A4 - - | G5 A5 G5 F5 E5 D5 E5 - C5 G4 - - | F5 G5 F5 E5 D5 C5 B4 - D5 F5 - - | E5 - F5 E5 - D#5 E5 - - . . .';
 const boot=(b,n,g0,g1,full)=>{for(let i=0;i<n;i++){const c=p.chordAt(b+i).c,lo=p.bassNote(c,28),g=g0+(g1-g0)*i/n,t=p.tones(c,55,69).slice(0,3);for(let q=0;q<4;q++){const m=q%2?lo+(c.pcs.includes((c.bass+7)%12)?7:12):lo;p.note('cbpz',p.at(b+i,q),0,m,g);p.note('vcsp',p.at(b+i,q),.2,m+12,g*.75);if(full)p.note('cbsp',p.at(b+i,q),.2,m,g*.8);
  for(const x of[.3333,.6667])t.forEach(m=>p.note(full?'vlasp':'vlapz',p.at(b+i,q+x),.15,m,g*(x>.5?.62:.48)))}}};
 const tamb=(b,n,g)=>{p.drum('_tamb',b,n,'X.xx.xX.xxxx',g,{div:3});p.drum('_bd',b,n,'X..o..x..o.o',g*.85,{div:3,m:60})};
 p.level=.7;
 // 0-3: heels on stone
 tamb(0,4,.5);boot(0,4,.62,.7);p.note('_gong',p.at(0),0,52,.14);p.bass(0,4,.24,{lo:28});p.tune(2,'E4:3 F4:1 | E4:3.5 -:.5',[['solovln',0,1.4],['vla',0,.4]],[.6,1]);
 // 4-11: the fiddle
 boot(4,8,.72,.76);tamb(4,8,.52);run(4,T,[['fiddle',0,1.7],['solovln',0,1.1]],[.95,1]);p.bass(4,8,[.24,.3],{lo:28});
 p.level=.82;
 // 12-19: it spreads. clarinet a third below, something slow and awful in the horns
 boot(12,8,.72,.8,1);tamb(12,8,.6);run(12,T,[['vln',0,.95],['fiddle',0,.8]],1);const{NOTE}=require('../../orch'),nm='C C# D Eb E F F# G Ab A Bb B'.split(' ');run(12,T.split('|').map((B,i)=>B.trim().split(/\s+/).map(x=>{if(x==='-'||x==='.')return x;const t=p.tones(p.chordAt(12+i).c,48,NOTE(x)-3),m=t[t.length-1];return nm[m%12]+(Math.floor(m/12)-1)}).join(' ')).join('|'),[['cl',0,.8]],1);
 p.bass(12,8,[.36,.44],{lo:28});p.tune(12,'A3:4 | G#3:4 | A3:2 C4:2 | B3:4 | C4:2 A3:2 | G3:2 C4:2 | D4:2 F4:2 | E4:3 G#3:1',[['hn',0,.85],['bn',0,.35]],[.8,1.05]);p.drum('taiko',12,8,'X..x..x..xx.',[.4,.55],{div:3,m:42});
 p.level=.86;
 // 20-27: the middle of the floor. hemiola: the brass count two while the feet count three
 boot(20,8,.78,.84,1);tamb(20,8,.6);p.bass(20,8,[.44,.5],{lo:28,inst:['cb']});
 p.tune(20,'D4:1 F4:1 A4:2 | C5:1 A4:1 E4:2 | F4:1 Bb4:1 D5:2 | C5:1 A4:1 F4:2 | Bb4:1 D5:1 G5:2 | F#5:1 D5:1 A4:2 | A4:1 C5:1 Eb5:2 | D5:1 B4:1 G#4:2',[['vla',0,.6],['vln',0,.95],['tpt',0,.42]],[.9,1.05]);
 for(let i=0;i<8;i++){const t=p.tones(p.chordAt(20+i).c,50,65).slice(-3);for(let x=0;x<6;x++)t.forEach(m=>p.note(x%2?'hnst':'tbnst',p.at(20+i,x*.6667),0,m,x%3===0?.52:.36))}
 p.ost('vlnsp',20,8,'321 432 321 234',[.34,.46],{div:3,lo:67});p.pad('choir',24,4,[.1,.42],{lo:55,hi:73,n:3});p.drum('taiko',20,8,'X.x.x.X.x.x.',.55,{div:3,m:42});p.drum('_snroll',27,1,'o..',.3,{div:3});p.roll(p.at(27),p.at(28)-.05,40,[.08,.5]);p.swell(p.at(28),.36,'M');
 // 28-35: bitten
 p.level=.76;p.boom(p.at(28),1,{m:45,sub:33});p.crash(p.at(28),.4);p.boom(p.at(32),.55,{m:41,gong:0,sub:29});p.crash(p.at(32),.24);
 boot(28,14,.95,1,1);tamb(28,14,.75);p.drum('taiko',28,14,'X..x.xX..xxx',.72,{div:3,m:40});p.drum('_timp',28,8,'X.....X..x..',.5,{div:3,m:45});p.drum('_snare',28,14,'..x..x..x.xx',.34,{div:3});p.bass(28,14,[.55,.6],{lo:28,inst:['cb','tuba'],note:{atk:.06}});
 run(28,T,[['vln',0,1.05],['vln',1,.42],['fiddle',0,.5],['fl',0,.3],['xylo',0,.4]],1.05);p.pad('choir',28,14,[.46,.6],{lo:55,hi:74,n:4});
 p.tune(28,'A3:2 E4:2 | G#4:2 E4:2 | A4:2 C5:2 | B4:4 | C5:2 A4:2 | G4:2 C5:2 | B4:2 D5:2 | E4:2 G#4:2',[['hn',0,1.0],['tbn',-1,.7]],[.95,1.1]);
 // 36-41: spinning. every bar the room has turned another quarter
 run(36,'E5 F5 E5 D5 C5 B4 A4 B4 C5 E5 - - | G5 Ab5 G5 F5 Eb5 D5 C5 D5 Eb5 G5 - - | Bb5 Cb6 Bb5 Ab5 Gb5 F5 Eb5 F5 Gb5 Bb5 - - | C6 - A5 F#5 - Eb5 F#5 - A5 C6 - Eb6 | E6 F6 E6 D6 C6 B5 A5 B5 C6 D6 E6 F6 | E6 - D6 B5 - G#5 E5 - G#5 B5 - D6'.replace(/Cb6/g,'B5'),[['vln',0,1.1],['vln',-1,.6],['fiddle',0,.5],['xylo',0,.4]],[1,1.1]);
 p.tune(36,'A3:3 E4:1 | Eb4:3 G4:1 | Gb4:3 Bb4:1 | A4:2 C5:2 | E4:2 A4:2 | G#4:2 B4:2',[['hn',0,1.05],['tbn',-1,.75],['tpt',0,.4]],[1,1.1]);p.drum('_timp',36,6,'X..X..X..X.x',.5,{div:3,m:45});p.swell(p.at(42),.36,'M');
 // 42-43: somebody drops. one bar of held breath, and the fiddle picks itself up
 p.level=.74;p.boom(p.at(42),1,{m:45,sub:33});p.crash(p.at(42),.36);p.pad('vlntr',42,2,[.34,.08],{lo:67,hi:80,n:2});p.bass(42,2,[.4,.24],{lo:28});p.drum('_tamb',43,1,'x.xx.xx.xxxx',.5,{div:3});run(43,'. . . . . . E4 F4 G#4 B4 D5 E5',[['fiddle',0,1.6],['solovln',0,1]],1);
}};
