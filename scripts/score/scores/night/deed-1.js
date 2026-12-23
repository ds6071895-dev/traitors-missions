// "The Phial": it is decided, so it runs. A crooked riff in the cellos that never once looks back, and drops falling from a great height.
const{tr,THEMES}=require('../../orch');
module.exports={id:'deed-1',kind:'bed',key:'Cm',bpm:152,bars:48,loop:[0,48],title:'The Phial',write(p){
 p.harmony(0,[['Cm',4],['Ab',2],['G7',2],['Cm',2],['Ab',2],['Fm',2],['G',2],['Cm/Eb',2],['Fm',2],['Db',2],['G7',2],['Cm',4],['Cm',2],['Ab',2],['Fm',2],['Db',2],['Cm/G',2],['G7b9',2],['Cm',2],['Db/C',2],['Cm',2],['G7',2]]);
 // the riff: root root FIFTH root SIXTH fifth third second, leaning on 1, 4 and 7
 const R=[0,0,7,0,8,7,3,2],Mj=[0,0,7,0,9,7,4,2],K=[1.25,.7,.8,1.1,.85,.75,1.05,.75];
 const riff=(b,n,g0,g1=g0,o={})=>{for(let i=0;i<n*8;i++){const c=p.chordAt(b+i/8).c,min=c.pcs.includes((c.root+3)%12);let r=36+c.root%12;if(r>=43)r-=0;let m=r+(min?R:Mj)[i%8];while(m>62)m-=12;const g=(g0+(g1-g0)*i/(n*8))*K[i%8];
  p.note('vcsp',p.at(b,i/2),.2,m,g);if(!o.thin)p.note('vlasp',p.at(b,i/2),.2,m+12,g*.7);if(K[i%8]>1){const lo=p.bassNote(c,28);p.note('cbsp',p.at(b,i/2),.25,lo,g*.95);if(o.pz)p.note('cbpz',p.at(b,i/2),0,lo,g*.7)}}};
 const drops=(b,ns,g)=>ns.forEach((m,i)=>{p.note('celesta',p.at(b,i*.75),0,m,g*(1-.08*i));p.note('_glock',p.at(b,i*.75),0,m,g*.3)});
 p.level=.72;
 // 0-7: go
 riff(0,8,.6,.74,{thin:1,pz:1});p.bass(0,8,[.2,.34],{lo:28});p.note('_timp',p.at(0),0,48,.55);p.note('_bd',p.at(0),0,55,.6);
 drops(1,[87,84,80,79],.5);drops(3,[91,87,84,81],.5);drops(5,[96,92,87,84],.52);drops(7,[95,92,89,86],.55);
 p.drum('_claves',0,8,'x..x..x.',.3,{div:2});p.drum('_bd',4,4,'x..x..x.',[.24,.42],{div:2,m:62});p.pad('vlntr',4,4,[.05,.26],{lo:67,hi:80,n:2});p.swell(p.at(8),.2,'M');
 p.level=.84;
 // 8-15: the horns say what is going to happen
 riff(8,8,.62,.7);p.bass(8,8,[.4,.46],{lo:28});p.note('_bd',p.at(8),0,54,.7);
 const T='C4:1.5 D4:.5 Eb4:1 D4:1 | G4:3.5 -:.5 | Ab4:1.5 G4:.5 Eb4:1 C4:1 | Eb4:3.5 -:.5 | F4:1.5 G4:.5 Ab4:1 C5:1 | Bb4:1 Ab4:1 F4:2 | G4:1.5 Ab4:.5 G4:1 D4:1 | D4:2 B3:2';
 p.tune(8,T,[['hn',0,1.0],['bn',-1,.45],['vc',0,.5]],[.85,1]);p.pad('vlntr',8,8,[.16,.28],{lo:67,hi:81,n:3});p.drum('taiko',8,8,'X..x..x.|X..x.xx.',[.5,.62],{div:2,m:41});p.drum('_bd',8,8,'x.....x.',[.36,.46],{div:2,m:58});p.drum('_claves',8,8,'x..x..x.',.3,{div:2});
 p.level=.88;
 // 16-23: up the stairs, two at a time
 riff(16,8,.7,.78);p.bass(16,8,[.46,.56],{lo:28});p.ost('vlnsp',16,8,'3234 3213 2321 2343',[.28,.46],{div:4,lo:62});p.pad('hn',16,8,[.3,.5],{lo:50,hi:66,n:3});p.pad('choir',18,6,[.12,.42],{lo:55,hi:73,n:3});
 p.tune(16,'Eb4:1.5 F4:.5 G4:1 C5:1 | Eb5:3.5 -:.5 | F5:1.5 Eb5:.5 C5:1 Ab4:1 | C5:3.5 -:.5 | Db5:1.5 C5:.5 Ab4:1 F4:1 | Ab4:2 Db5:2 | D5:1.5 Eb5:.5 D5:1 B4:1 | G4:1 B4:1 D5:1 F5:1',[['vln',0,.92],['vla',0,.5]],[.85,1.1]);
 p.drum('taiko',16,8,'X..x..x.|X..x.xx.',.66,{div:2,m:41});p.drum('_bd',16,8,'X..x..x.',[.4,.56],{div:2,m:57});p.drum('_snare',20,4,'..x...x...x.x.xx',[.16,.36]);p.drum('_timp',20,3,'X.....x.',.4,{div:2,m:49});p.roll(p.at(22),p.at(23,2.6),43,[.06,.5]);
 p.level=.72;
 // 24-27: a landing. she stops, listens; the music box at a run, almost laughing
 p.boom(p.at(24),.7,{m:48,sub:36});riff(24,4,.42,.58,{thin:1,pz:1});const run=tr(THEMES.traitors,5).split(' ').map(s=>{const[n,d]=s.split(':');return n+':'+d/2}).join(' ');
 p.tune(24,run+' '+run.replace(/^C6/,'Eb6'),[['mbox',0,.62],['celesta',0,.26]],1);p.tune(26,run,[['mbox',0,.72],['celesta',0,.3]],1);p.drum('_claves',24,4,'x..x..x.',.32,{div:2});p.pad('vlntr',26,2,[.05,.4],{lo:67,hi:82,n:3});p.drum('_bd',27,1,'x.x.x.xxxxxxxxxx',[.2,.62],{m:59});p.swell(p.at(28),.4,'M');
 // 28-39: the whole thing at once
 p.level=.78;p.boom(p.at(28),1.05,{m:48,sub:36});p.crash(p.at(28),.42);p.boom(p.at(34),.6,{m:49,gong:0,sub:37});p.crash(p.at(34),.26);
 riff(28,12,.85,.9);p.bass(28,12,[.55,.62],{lo:28,inst:['cb','tuba'],note:{atk:.06}});p.ost('vlnsp',28,12,'3234 3213 2321 2343',[.46,.52],{div:4,lo:62});p.pad('choir',28,12,[.5,.62],{lo:55,hi:75,n:4});p.pad('tbn',28,12,[.42,.5],{lo:43,hi:58,n:2,note:{atk:.05}});
 p.tune(28,'C5:1.5 D5:.5 Eb5:1 D5:1 | G5:4 | Ab5:1.5 G5:.5 Eb5:1 C5:1 | Eb5:4 | F5:1.5 G5:.5 Ab5:1 C6:1 | Bb5:1 Ab5:1 F5:2 | F5:1.5 Ab5:.5 Db6:1 C6:1 | Ab5:4 | G5:1.5 Ab5:.5 G5:1 Eb5:1 | C6:3 D6:1 | Ab5:1.5 G5:.5 F5:1 D5:1 | B5:2 D6:2',[['vln',0,1.1],['hn',-1,1.0],['tpt',-1,.62],['vla',-1,.5]],[.95,1.08]);
 // the answer, off the beat, in the trombones' short notes
 for(let i=0;i<12;i+=2){const t=p.tones(p.chordAt(28+i+1).c,48,63).slice(-3);for(const[x,k]of[[1.5,1],[2,.7],[3,1],[3.5,.8]])t.forEach(m=>{p.note('tbnst',p.at(29+i,x),0,m,.5*k);p.note('hnst',p.at(29+i,x),0,m,.4*k)})}
 p.drum('taiko',28,12,'X..x..x.|X..x.xxx',.8,{div:2,m:40});p.drum('_bd',28,12,'X..x..x.',.62,{div:2,m:55});p.drum('_snare',28,12,'x.o.x.o.x.o.x.xx',.36);p.drum('_timp',28,12,'X..x..x.',.42,{div:2,m:43});p.drum('_anvil',28,12,'....X...........|................',.4);
 // 40-47: done, or as good as done. the feet keep going after the mind has stopped
 p.level=.86;p.boom(p.at(40),.8,{m:48,sub:36});p.crash(p.at(40),.24);riff(40,8,.66,.56,{pz:1});p.bass(40,8,[.46,.2],{lo:28});p.pad('choir',40,4,[.4,.08],{lo:52,hi:70,n:3});p.pad('vlntr',40,8,[.3,.04],{lo:67,hi:80,n:2});p.drum('taiko',40,6,'X..x..x.',[.56,.3],{div:2,m:41});p.drum('_claves',40,8,'x..x..x.',.3,{div:2});
 drops(41,[87,84,80,79],.5);drops(43,[89,85,80,77].map(x=>Math.max(x,79)),.5);drops(47,[83,80,79,79],.45);p.tune(44,'C3:1.5 D3:.5 Eb3:1 D3:1 | G3:3 -:1',[['vc',0,.8],['bn',0,.5]],1);
}};
