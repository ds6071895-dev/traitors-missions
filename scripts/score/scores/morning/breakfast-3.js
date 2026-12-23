// The Butter Knife: nothing but a tick. 3+3+2 on wood and low piano, a bassoon that says four notes and thinks better of it; F major, then B flat, slide in like a bad thought.
module.exports={id:'breakfast-3',kind:'bed',key:'Em',bpm:112,bars:36,loop:[4,36],title:'The Butter Knife',write(p){
 p.harmony(0,[['Em',4],['Em',4],['C/E',2],['Am6/E',2],['Em',2],['F/E',2],['C',2],['B7',2],['Am',2],['Am/G',2],['F#m7b5',2],['B7',2],['Em',2],['Bb/D',2],['C',2],['B7b9',2]]);
 // the clock
 for(let b=0;b<36;b++){const loud=b<4?.7:b<20?.9:b<28?1:1.1;[[0,'_logL',.6],[1.5,'_logH',.44],[3,'_logL',.42]].forEach(([x,i,g])=>p.note(i,p.at(b,x),0,60,g*loud));for(let i=0;i<8;i++){if((b%4===3&&i===7)||(i===3&&b%2))continue;p.note('_claves',p.at(b,i/2),0,60,(i%2?.32:.6)*loud,{pan:i%2?.55:-.5})}}
 // low engine: spiccato celli, a dead piano string
 const eng=(b,n,g0,g1)=>{for(let i=0;i<n;i++){const c=p.chordAt(b+i).c,r=p.bassNote(c,36),f=p.tones(c,r+5,r+9)[0]??r+7,g=g0+(g1-g0)*i/n;[[0,r,1.2],[.5,r,.6],[1,r,.65],[1.5,f,1],[2,r,.6],[2.5,r,.6],[3,Math.min(r+12,60),.95],[3.5,f,.6]].forEach(([x,m,k])=>{if(i%4===3&&x>3)return;p.note('vcsp',p.at(b+i,x),.18,m,g*k)});p.note('cbpz',p.at(b+i),0,r>=40?r-12:r,g*1.25);if(i%2===0)p.note('piano',p.at(b+i),0,r>=38?r-12:r,g*.85)}};
 eng(0,4,.2,.3);eng(4,16,.36,.46);eng(20,8,.48,.6);eng(28,8,.6,.42);
 p.bass(4,16,[.14,.24],{lo:28});p.bass(20,16,[.3,.36],{lo:28});
 // teacups
 for(const[b,x,i,g,m]of[[2,2.5,'_tri',.3],[6,1,'_tri',.35],[9,3.5,'_anvil',.07],[13,2,'_tri',.3],[17,3,'_anvil',.08],[23,2.5,'_tri',.35],[27,3.5,'_anvil',.1],[31,1,'_tri',.35],[35,2,'_anvil',.09]])p.note(i,p.at(b,x),0,60,g*1.6);
 // someone watching
 p.note('vlntr',p.at(8),3.9*p.barLen,88,[.03,.18],{atk:2,rel:1});p.note('vlntr',p.at(14),1.9*p.barLen,89,[.05,.2],{atk:1,rel:.8});p.note('vlntr',p.at(18),1.9*p.barLen,87,[.05,.22],{atk:1,rel:.4});
 // four notes, and thinks better of it
 p.tune(4,'E3:1 -:.5 G3:.5 F#3:.5 E3:.5 -:1 | -:4 | E3:1 -:.5 G3:.5 B3:.5 A3:.5 -:1 | -:4 | G3:1 -:.5 C4:.5 B3:.5 G3:.5 -:1 | -:4 | F#3:1 -:.5 A3:.5 G3:.5 E3:.5 -:1 | -:4',[['bn',0,.72,{atk:.02,rel:.15}]],[.8,1]);
 // marimba finishes the sentence, high and wrong
 p.tune(5,'-:2 B5:.5 -:.5 E6:.5 -:.5 | -:4 | -:2 A#5:.5 -:.5 B5:.5 -:.5 | -:4 | -:2 G5:.5 -:.5 E6:.5 -:.5 | -:4 | -:2 C6:.5 -:.5 F#5:.5 -:.5',[['marimba',0,.85],['vlnpz',0,.45]],1);
 p.ost('marimba',12,8,'0..2 ..1. 0..3 ....',[.4,.55],{div:2,lo:57});p.tune(12,'E3:1 -:.5 G3:.5 F#3:.5 E3:.5 -:1 | -:4 | F3:1 -:.5 A3:.5 G3:.5 F3:.5 -:1 | -:4 | G3:1 -:.5 C4:.5 B3:.5 G3:.5 -:1 | -:4 | F#3:1 -:.5 A3:.5 G3:.5 D#3:.5 -:1 | -:4',[['bn',0,.7,{atk:.02,rel:.15}],['cl',0,.32,{atk:.02,rel:.15}]],[.9,1]);
 // the thought will not go away: long notes at last, celli and horns, falling by step
 p.tune(20,'C4:6 B3:2 | A3:5 G3:3 | A3:4 C4:2 E4:2 | D#4:6 F#3:2',[['vc',0,.85],['hn',0,.34,{lp:1100}]],[.75,1.05]);p.pad('vla',20,8,[.16,.34],{lo:52,hi:66,n:2,note:{lp:1500}});p.ost('vlasp',20,8,'0.1.2.1. 0.2.1.0.',[.24,.42],{div:4,lo:55});p.pad('vlntr',24,4,[.06,.26],{lo:78,hi:92,n:2});
 p.roll(p.at(26.5),p.at(28)-.05,47,[.02,.2]);p.note('_bd',p.at(28),0,55,.42);p.note('_gong',p.at(28),0,55,.12);p.note('_sub',p.at(28),0,28,.5);
 p.ost('marimba',28,8,'0..2 ..1. 0.3. .2..',[.6,.4],{div:2,lo:57});p.ost('vlasp',28,6,'0.1.2.1. 0.2.1.0.',[.42,.2],{div:4,lo:55});p.pad('vlntr',28,8,[.22,.08],{lo:76,hi:90,n:2});
 p.tune(28,'E3:1 -:.5 G3:.5 F#3:.5 E3:.5 -:1 | -:4 | F3:1 -:.5 Bb3:.5 A3:.5 F3:.5 -:1 | -:4 | G3:1 -:.5 C4:.5 B3:.5 G3:.5 -:1 | -:4 | A3:1 -:.5 C4:.5 B3:.5 F#3:.5 -:1 | -:4',[['bn',0,.85,{atk:.02,rel:.15}],['vcpz',0,.6]],[1,.85]);
}};
