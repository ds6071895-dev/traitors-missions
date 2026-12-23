// "The Glass Casket": a music box waltz over tolling bells. Its first bar is the Traitors' figure turned into three.
// The poison is in the harmony: E minor keeps opening onto A flat major, its opposite pole, where every note has slid by a semitone.
module.exports={id:'night-2',kind:'bed',key:'Em',bpm:108,meter:3,bars:48,loop:[0,48],title:'The Glass Casket',write(p){
 const A=['Em','Em','C','C','Am','Am','F#m7b5','B7'];
 p.harmony(0,[...A,...A].map(c=>[c,1]));
 p.harmony(16,[['Em',2],['Ab',2],['Em',2],['Ab/C',2]]);
 p.harmony(24,[['Am',1],['Am/G',1],['F#m7b5',1],['F',1],['Em/B',2],['B7',2]]);
 p.harmony(32,[['Em',2],['C',1],['Ab/C',1],['Am',2],['F#m7b5',1],['B7',1]]);
 p.harmony(40,[['Em',2],['Ab/Eb',2],['Em',2],['F#m7b5',1],['B7',1]]);
 const boxA='E5:1 B4:.5 C5:.5 B4:1 | G4:1 B4:1 E5:1 | G5:2 E5:1 | C5:2 E5:1 | A5:1 E5:.5 F5:.5 E5:1 | C5:1 E5:1 A5:1 | C6:2 A5:1 | F#5:1 D#5:2';
 // oom - pah - pah, with uneven hands
 const waltz=(b,n,g0,g1,big)=>{for(let i=0;i<n;i++){const c=p.chordAt(b+i).c,g=g0+(g1-g0)*i/n,lo=p.bassNote(c,33);p.note('cbpz',p.at(b+i),0,lo,g*1.15);p.note('vcpz',p.at(b+i),0,lo+12,g*.7);
  const t=p.tones(c,55,68).slice(0,3);for(const[x,k]of[[1,.75],[2,.6]])t.forEach((m,j)=>p.note('vlapz',p.at(b+i,x)+j*.012,0,m,g*k*(j?.8:1)));if(big)p.tones(c,60,73).slice(0,3).forEach(m=>{p.note('vlnpz',p.at(b+i,1),0,m+12,g*.5);p.note('vlnpz',p.at(b+i,2),0,m+12,g*.42)})}};
 // 0-7: a box is opened in the dark
 p.tune(0,boxA,[['mbox',0,.9],['_harp',-1,.3]],[.85,1]);
 for(const[b,m,g]of[[0,52,.6],[3,52,.34],[6,54,.4],[8,52,.55],[12,57,.42]])p.note('bells',p.at(b),0,m,g);
 p.note('_bow',p.at(0),0,60,.13);p.bass(0,8,[.24,.34],{lo:28,sub:.8});p.pad('vlntr',2,6,[.05,.16],{lo:64,hi:79,n:2});
 // 8-15: a second voice, and somebody begins to dance alone
 p.tune(8,boxA,[['mbox',0,.85],['celesta',0,.34]],[.95,1]);
 p.tune(8,'B4:3 | E4:2 G4:1 | E4:3 | G4:2 C5:1 | C5:3 | A4:2 C5:1 | E5:3 | D#5:2 B4:1',[['ooh',0,1],['cl',0,.45]],[.6,.95]);
 waltz(8,8,.55,.7);p.bass(8,8,[.2,.26],{lo:28,sub:.9});p.pad('vla',8,8,[.10,.2],{lo:52,hi:66,n:2,note:{lp:1600}});
 // 16-23: the figure goes down into the cellos, slow, and the box answers from the wrong key
 p.note('bells',p.at(16),0,52,.6);p.note('bells',p.at(18),0,56,.6);p.note('bells',p.at(20),0,52,.6);p.note('bells',p.at(22),0,56,.65);
 p.tune(16,'E3:2 B2:1 | C3:1 B2:2 | Eb3:2 C3:1 | Db3:1 C3:2 | G3:2 E3:1 | F#3:1 G3:2 | Ab3:2 Eb3:1 | F3:1 Eb3:2',[['vc',0,1.15],['bn',0,.5]],[.85,1.1]);
 p.tune(17,'E6:.5 B5:.25 C6:.25 B5:1 -:1 | -:3 | Eb6:.5 C6:.25 Db6:.25 C6:1 -:1 | -:3 | G6:.5 E6:.25 F#6:.25 E6:1 -:1 | -:3 | Ab6:.5 Eb6:.25 F6:.25 Eb6:1 Ab5:1',[['mbox',0,.55],['_glock',0,.2]],[.8,1.1]);
 p.pad('vlntr',16,8,[.14,.36],{lo:64,hi:80,n:3});p.pad('choir',18,6,[.08,.3],{lo:52,hi:68,n:3});p.bass(16,8,[.3,.42],{lo:28});
 p.ost('vlasp',20,4,'0.12.1 2.10.1',[.2,.36],{div:4,lo:55});p.drum('_bdrub',16,4,'x...........|............',.4);p.drum('_bd',20,4,'X.......x...|X.......x.x.',[.22,.4],{m:56});
 // 24-31: the floor starts to turn
 waltz(24,8,.55,.75);p.bass(24,8,[.36,.5],{lo:28});p.ost('vlasp',24,8,'012321',[.3,.48],{div:2,lo:57});p.ost('vlnsp',28,4,'012343 212343',[.2,.42],{div:4,lo:67});
 p.tune(24,'C5:2 B4:1 | A4:1 B4:1 C5:1 | E5:2 C5:1 | A5:2 F5:1 | G5:2 F#5:1 | E5:1 F#5:1 G5:1 | A5:2 B5:1 | F#5:1 A5:1 B5:1',[['vln',0,.95],['solovln',0,.45],['vla',-1,.46]],[.7,1.1]);
 p.tune(24,'E3:3 | G3:3 | A3:3 | C4:3 | B3:3 | G3:2 B3:1 | D#4:3 | F#4:3',[['hn',0,.6,{lp:2200}]],[.5,1]);
 p.pad('choir',28,4,[.14,.42],{lo:55,hi:74,n:3});p.drum('_bd',28,4,'X...x...x...',[.3,.6],{m:57});
 p.swell(p.at(32),.34,'L');p.roll(p.at(30),p.at(32)-.06,47,[.05,.5]);
 p.level=.88;
 // 32-39: the ballroom, full of the dead
 p.boom(p.at(32),1,{m:40,sub:28});p.crash(p.at(32),.4);p.boom(p.at(36),.6,{m:45,gong:0,sub:33});p.crash(p.at(36),.2);
 waltz(32,8,.85,.85,1);p.bass(32,8,[.55,.5],{lo:28,inst:['cb','tuba']});
 p.tune(32,'E6:1 B5:.5 C6:.5 B5:1 | G5:1 B5:1 E6:1 | G6:2 E6:1 | Eb6:2 C6:1 | E6:1 C6:.5 D6:.5 C6:1 | A5:1 C6:1 E6:1 | E6:2 C6:1 | D#6:2 B5:1',[['vln',0,.95],['vln',-1,.7],['fl',0,.3],['_glock',0,.3]],[1,.95]);
 p.tune(32,'G4:3 | E4:3 | E4:2 G4:1 | Ab4:3 | C5:2 B4:1 | A4:3 | A4:2 E4:1 | F#4:2 D#4:1',[['hn',0,.85],['hn',-1,.6],['choir',0,.55]],1);
 p.tune(32,'E3:2 F#3:1 | G3:1 F#3:1 E3:1 | C3:2 G3:1 | Eb3:2 C3:1 | A2:1 C3:1 E3:1 | A3:2 G3:1 | F#3:2 E3:1 | D#3:1 F#3:1 B2:1',[['tbn',0,.5],['vc',0,.6]],1);
 p.ost('vlasp',32,8,'012321',.5,{div:2,lo:57});p.ost('vlnsp',32,8,'012343 212343',.4,{div:4,lo:67});
 for(const b of[32,34,36,38])p.note('bells',p.at(b),0,[52,55,57,54][(b-32)/2],.6);
 p.drum('_timp',32,8,'X.......x...|X...x...x...',.6,{m:47});p.drum('_bd',32,8,'X...o...o...',.62,{m:56});p.drum('_snare',32,8,'....x...x.o.',.26);
 p.level=1;
 // 40-47: the lid comes down slowly. one turn in the wrong key, then home by a hair
 p.boom(p.at(40),.7,{m:40,sub:28});waltz(40,4,.55,.4);p.bass(40,8,[.36,.16],{lo:28});p.pad('vlntr',40,6,[.26,.06],{lo:64,hi:79,n:2});p.pad('choir',40,4,[.32,.06],{lo:52,hi:67,n:3});
 p.tune(40,'E5:1 B4:.5 C5:.5 B4:1 | G4:1 B4:1 E5:1 | Eb5:1 C5:.5 Db5:.5 C5:1 | Ab4:2 -:1 | E5:1 B4:.5 C5:.5 B4:1 | G4:2 B4:1 | A4:2 C5:1 | B4:2 D#5:1',[['mbox',0,.85],['celesta',0,.3]],[1,.85]);
 for(const[b,m,g]of[[40,52,.6],[42,56,.5],[44,52,.42]])p.note('bells',p.at(b),0,m,g);
}};
