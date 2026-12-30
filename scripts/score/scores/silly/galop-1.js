// "Orpheus Was Underinsured": Offenbach's galop out of the underworld, for somebody who has just been to it and complained.
module.exports={id:'galop-1',kind:'bed',key:'D',bpm:160,bars:42,loop:[2,42],title:'Orpheus Was Underinsured',write(p){
 const H=[['D',1],['A7',1],['A7',1],['D',.5],['A7',.5]],V=[['D',1],['A7',1],['D',1],['A7',1]];
 p.harmony(0,[['A7',2]]);for(const b of[2,6,10,14,26,30,34,38])p.harmony(b,H);p.harmony(18,V);p.harmony(22,[['Bm',1],['E7',1],['A7',2]]);
 const C1='D5:2 E5:.5 G5:.5 F#5:.5 E5:.5 | A5:1 A5:1 A5:.5 B5:.5 F#5:.5 G5:.5 | E5:1 E5:1 E5:.5 G5:.5 F#5:.5 E5:.5 | D5:.5 D6:.5 C#6:.5 B5:.5 A5:.5 G5:.5 F#5:.5 E5:.5',C2='D5:2 E5:.5 G5:.5 F#5:.5 E5:.5 | A5:1 A5:1 A5:.5 B5:.5 F#5:.5 G5:.5 | E5:1 E5:1 E5:.5 G5:.5 F#5:.5 E5:.5 | D5:1 A5:1 D5:1 -:1';
 const oom=(b,n,g)=>{for(const s of p.spans(b,n))for(let i=0;i<s.bars*4;i++){const t=p.at(s.bar,i);const r=p.bassNote(s.c,31),five=p.tones(s.c,31,50).find(m=>m%12===(s.c.root+7)%12)??r;p.note('tuba',t,p.q*.4,i%2?five:r,g,{atk:.015,rel:.1});p.note('cbsp',t,0,i%2?five:r,g*.8);for(const m of p.tones(s.c,57,70).slice(0,3))p.note('hnst',t+p.q/2,0,m,g*.4)}};
 // the run-up: out of the fire
 p.boom(p.at(0),.75,{m:45,sub:33});p.crash(p.at(0),.4);p.tune(0,'A4:.5 B4:.5 C#5:.5 D5:.5 E5:.5 F#5:.5 G5:.5 G#5:.5 | A5:.5 B5:.5 C#6:.5 D6:.5 E6:1 -:1',[['cl',0,.8],['fl',0,.7],['xylo',0,.55],['vlnsp',0,.7]],[.6,1]);p.roll(p.at(0),p.at(2)-.05,45,[.1,.6]);p.note('_belltree',p.at(1),0,60,.45);
 const kit=(b,n,g)=>{p.drum('_snare',b,n,'x.xxx.xx',g,{div:2});p.drum('_bd',b,n,'x.x.',g*1.1,{div:1,m:60});p.drum('_tamb',b,n,'.x',g,{div:2})};
 p.crash(p.at(2),.35);oom(2,16,.5);kit(2,16,.26);p.tune(2,C1,[['cl',0,.8],['fl',0,.7],['vln',0,.6]],.85);p.tune(6,C2,[['cl',0,.8],['fl',0,.7],['vln',0,.6]],.88);
 p.tune(10,C1,[['tpt',0,.62],['xylo',0,.6],['vln',0,.8],['fl',0,.7]],.92);p.tune(14,C2,[['tpt',0,.62],['xylo',0,.6],['vln',0,.8],['fl',0,.7]],.95);
 // the middle, where the skirts go round: a fiddle, a bagpipe that was not booked
 oom(18,8,.46);kit(18,8,.22);p.tune(18,'F#5:.5 A5:.5 D6:.5 A5:.5 F#5:.5 A5:.5 D6:1 | G5:.5 A5:.5 C#6:.5 A5:.5 E5:.5 A5:.5 C#6:1 | F#5:.5 A5:.5 D6:.5 A5:.5 F#5:.5 A5:.5 D6:1 | E6:.5 D6:.5 C#6:.5 B5:.5 A5:1 A5:1 | B5:.5 D6:.5 F#6:.5 D6:.5 B5:.5 D6:.5 F#6:1 | E6:.5 D6:.5 B5:.5 G#5:.5 E5:1 E6:1 | A5:.5 B5:.5 C#6:.5 D6:.5 E6:.5 D6:.5 C#6:.5 B5:.5 | A5:.5 G5:.5 F#5:.5 G5:.5 A5:1 -:1',[['fiddle',0,.95],['pipes',-1,.34]],.9);p.roll(p.at(24),p.at(26)-.05,45,[.05,.5]);p.swell(p.at(26),.35,'S');
 // and everybody kicks
 p.crash(p.at(26),.34);p.boom(p.at(26),.45,{m:38,sub:33});oom(26,16,.6);kit(26,16,.34);for(const b of[26,34])p.tune(b,C1,[['tpt',0,.8],['xylo',0,.7],['vln',0,.9],['fl',0,.8],['pipes',-1,.3]],1);for(const b of[30,38])p.tune(b,C2,[['tpt',0,.8],['xylo',0,.7],['vln',0,.9],['fl',0,.8],['pipes',-1,.3]],1.02);p.crash(p.at(34),.4);p.tune(26,'D4:2 F#4:2 | G4:2 E4:2 | C#4:2 E4:2 | D4:1 F#4:1 A3:1 G3:1',[['tbn',0,.6],['hn',0,.6]],.9);p.tune(34,'D4:2 F#4:2 | G4:2 E4:2 | C#4:2 E4:2 | D4:1 F#4:1 A3:1 G3:1',[['tbn',0,.6],['hn',0,.6]],.9);
}};
