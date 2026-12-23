// Pass the Toast: a jig. Fiddle and dulcimer first, then the pipes barge in. In the middle the dance keeps going but the lights change: E flat, slow horns, one dancer watching the others.
const{tr,THEMES}=require('../../orch');
module.exports={id:'saved-2',kind:'bed',key:'G',bpm:118,bars:40,loop:[4,40],title:'Pass the Toast',write(p){
 const J=[['G',.5],['C',.5],['G',.5],['D',.5],['Em',.5],['C',.5],['Am',.5],['D',.5],['G',.5],['C',.5],['Em',.5],['Bm',.5],['C',.5],['G/B',.5],['Am',.25],['D',.25],['G',.5]];
 p.harmony(0,[['G',2],['C/G',1],['D',1],...J,...J,['Eb',1],['Bb/D',1],['Cm',1],['D',1],['Gm',1],['Eb',1],['Am7b5',1],['D7',1],...J,['G',1],['C/G',1],['Eb',1],['D7',1]]);
 // everything here is counted in jig eighths, twelve to the bar
 const j=s=>s.trim().split(/\s+/).map(x=>{if(x==='|')return x;const[n,d]=x.split(':');return n+':'+(+d/3)}).join(' ');
 const T='D5:2 G5:1 G5:1 A5:1 B5:1 C6:2 B5:1 A5:1 G5:1 E5:1 | D5:2 G5:1 B5:2 G5:1 A5:3 F#5:1 E5:1 D5:1 | E5:2 G5:1 B5:1 A5:1 G5:1 E5:2 G5:1 C6:3 | C6:1 B5:1 A5:1 E5:1 A5:1 C6:1 A5:1 G5:1 F#5:1 E5:1 F#5:1 D5:1 | D5:2 G5:1 G5:1 A5:1 B5:1 C6:2 B5:1 A5:1 G5:1 E5:1 | G5:2 B5:1 E6:2 D6:1 B5:2 F#5:1 D5:3 | E5:1 G5:1 C6:1 E6:2 D6:1 D6:1 B5:1 G5:1 D5:3 | C6:1 A5:1 E5:1 F#5:1 A5:1 D5:1 G5:5 -:1';
 const TP=T.replace('E6','B5').replace(/E6/g,'C6'); // the chanter stops at D
 const cut=(b,g)=>{for(let i=0;i<8;i+=1)for(const x of i%2?[0]:[0,2])p.note('fiddle',p.at(b+i,x)-.07,.045,(i*3+x)%5?81:83,g,{atk:.004,rel:.04})};
 const reel=(b,n,g,full)=>{for(let i=0;i<n*4;i++){const c=p.chordAt(b+i/4).c,r=p.bassNote(c,31),t=p.tones(c,55,72);p.note('cbpz',p.at(b,i),0,i%2?(r+7<44?r+7:r-5):r,g*(i%4?.75:1));if(full)p.note('vcpz',p.at(b,i),0,r+12<36?r+24:r+12,g*.5);p.note('vlapz',p.at(b,i+2/3),0,t[0],g*.55);p.note('vlapz',p.at(b,i+2/3),0,t[2],g*.55);const u=p.tones(c,62,82);[0,1,2].forEach(k=>p.note('dulc',p.at(b,i+k/3),0,u[(k*2+i%2)%u.length],g*(k===0?.62:k===2?.5:.32)))}};
 const skin=(b,n,g)=>{for(let i=0;i<n*4;i++){p.note('_tamb',p.at(b,i),0,60,g*(i%2?.5:.3));p.note('_tamb',p.at(b,i+2/3),0,60,g*.3);if(i%4===0)p.note('_tumba',p.at(b,i),0,60,g*1.5);if(i%4===2)p.note('_tumba',p.at(b,i),0,60,g);p.note('_tumba',p.at(b,i+2/3),0,60,g*.55);if(i%8===7)p.note('_tumba',p.at(b,i+1/3),0,60,g*.5)}};
 // in through the door, stamping
 reel(0,4,.6,false);skin(1,3,.3);p.tune(2,j('-:6 G4:1 A4:1 B4:1 C5:1 D5:1 E5:1 | F#5:3 E5:1 D5:1 C5:1 A4:1 B4:1 C5:1 D5:1 E5:1 F#5:1'),[['fiddle',0,.85,{atk:.02,rel:.12}]],[.7,1]);p.pad('vla',0,4,[.1,.26],{lo:55,hi:69,n:2});
 reel(4,8,.72,false);skin(4,8,.32);p.tune(4,j(T),[['fiddle',0,1.0,{atk:.02,rel:.12}]],[.9,1]);cut(4,.8);p.bass(4,8,[.2,.28],{lo:31,inst:[],sub:1});
 // the pipes barge in
 reel(12,8,.88,true);skin(12,8,.44);p.tune(12,j(T),[['fiddle',0,.85,{atk:.02,rel:.12}]],[.95,1.05]);p.tune(12,j(TP),[['pipes',0,1.35,{atk:.015,rel:.08}]],[.95,1.05]);p.note('pipes',p.at(12),8*p.barLen-.2,55,.42,{atk:.2});cut(12,.7);
 p.tune(12,'B3:2 C4:2 | D4:2 A3:2 | E4:2 G4:2 | E4:2 D4:2 | B3:2 E4:2 | G4:2 F#4:2 | E4:2 D4:2 | C4:1 D4:1 B3:1.75 -:.25',[['hn',0,.7],['vc',0,.42]],[.8,1.05]);p.pad('vla',12,8,.34,{lo:55,hi:69,n:2});p.bass(12,8,[.34,.44],{lo:31});p.drum('_bd',12,8,'x..o',.24,{div:1,m:58});p.crash(p.at(12),.12);p.swell(p.at(12),.18,'M');
 // the lights change
 reel(20,8,.46,false);p.note('_gong',p.at(20),0,54,.1);p.note('_timp',p.at(20),0,51,.4);
 p.tune(20,'G4:2 Bb4:1 Eb4:1 | F4:2 D4:2 | Eb4:1 G4:1 C5:2 | A4:2 F#4:2 | Bb4:2 A4:1 G4:1 | G4:2 Eb4:2 | C5:1 Eb4:1 A4:1 G4:1 | F#4:3 D4:1',[['hn',0,.9],['vla',0,.4]],[.85,1.05]);
 p.tune(20,'G5:4 | F5:4 | G5:2 Eb5:2 | F#5:4 | G5:2 D5:2 | G5:2 Bb5:2 | A5:2 C6:2 | A5:2 D6:2',[['vln',0,.7]],[.6,1.1]);p.pad('ooh',20,8,[.26,.44],{lo:55,hi:74,n:3,note:{atk:.5}});p.bass(20,8,[.46,.6],{lo:31});p.tune(24,tr(THEMES.traitors,0),[['mbox',0,.5]],1);
 p.roll(p.at(26.5),p.at(28)-.05,50,[.04,.36]);p.swell(p.at(28),.28,'L');
 // nobody died, everybody dance
 p.boom(p.at(28),.42,{m:43,sub:31,gong:0});p.crash(p.at(28),.2);reel(28,8,1.0,true);skin(28,8,.54);p.tune(28,j(T),[['fiddle',0,.85,{atk:.02,rel:.12}],['vln',0,.55,{atk:.02,rel:.12}]],[1,1.05]);p.tune(28,j(TP),[['pipes',0,1.3,{atk:.015,rel:.08}]],[1,1.05]);cut(28,.7);
 p.tune(28,'G4:2 E4:2 | D4:2 F#4:2 | G4:2 E4:2 | C4:2 A4:2 | G4:2 C5:2 | B4:2 F#4:2 | G4:2 B4:2 | A4:1 F#4:1 G4:1.75 -:.25',[['hn',0,.95],['tbn',-1,.4]],[.95,1.05]);p.pad('choir',28,8,[.36,.4],{lo:57,hi:76,n:3,note:{atk:.12}});p.pad('vla',28,8,.36,{lo:55,hi:69,n:2});p.bass(28,8,.5,{lo:31});p.drum('_bd',28,8,'X.xo',.28,{div:1,m:58});for(const b of[30,32,34])p.note('_timp',p.at(b),0,b===30?52:43,.4);
 // out of breath
 reel(36,4,.66,false);skin(36,4,.3);p.tune(36,j('G5:3 D5:3 B4:3 D5:3 | E5:2 G5:1 C6:3 B5:1 A5:1 G5:1 E5:3 | Bb5:3 G5:3 Eb5:3 G5:3 | F#5:2 E5:1 D5:1 C5:1 A4:1 F#4:3 A4:1 C5:1 -:1'),[['fiddle',0,.95,{atk:.02,rel:.12}]],[1,.85]);p.pad('vla',36,4,[.36,.2],{lo:55,hi:69,n:2});p.bass(36,4,[.4,.24],{lo:31});p.pad('ooh',38,2,[.3,.14],{lo:57,hi:72,n:3});
}};
