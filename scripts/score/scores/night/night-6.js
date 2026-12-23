// "Procession of the Cloaks": seven times round the Traitors' music box tune, but it is in the tubas now, four times as slow, and it walks.
const{tr}=require('../../orch');
module.exports={id:'night-6',kind:'bed',key:'Gm',bpm:80,bars:28,loop:[0,28],title:'Procession of the Cloaks',write(p){
 // the ground: G  D Eb | D  Bb | C  A | Bb  G
 const H=[['Gm',.5],['Gm/D',.25],['Eb',.25],['D7',.5],['Gm/Bb',.5],['Cm',.5],['Am7b5',.5],['Bb',.5],['Gm',.5]],Hc=[['Cm',.5],['Cm/G',.25],['Ab',.25],['G7',.5],['Cm/Eb',.5],['Fm',.5],['Dm7b5',.5],['Eb',.5],['D7',.5]];
 const Hz=[...H.slice(0,-1),['D7/F#',.5]];for(let c=0;c<7;c++)p.harmony(c*4,c===3?Hc:c===6?Hz:H);
 const G0='G2:2 D2:1 Eb2:1 | D2:2 Bb2:2 | C3:2 A2:2 | Bb2:2 G2:2',Gc='C3:2 G2:1 Ab2:1 | G2:2 Eb3:2 | F3:2 D3:2 | Eb3:2 D3:2',Gz='G2:2 D2:1 Eb2:1 | D2:2 Bb2:2 | C3:2 A2:2 | Bb2:2 F#2:2';
 const ground=(b,s,g,L)=>p.tune(b,s,L.map(([i,o,k,op])=>[i,o,k,{atk:.06,rel:.25,...op}]),g,{});
 const subs=(b,s,g)=>p.tune(b,s.replace('C3','C2').replace('Bb2:2 G2','Bb1:2 G2').replace('D2:2 Bb2','D2:2 Bb1'),[['subs',0,g,{atk:.08,rel:.25}]],1);
 // footsteps: heavy on one and three, the drag of a hem between
 const steps=(b,n,g0,g1,m=[43,38])=>{for(let i=0;i<n;i++){const g=g0+(g1-g0)*i/n;p.note('_timp',p.at(b+i),0,m[0],g);p.note('_timp',p.at(b+i,2),0,m[1],g*.8);p.note('_bd',p.at(b+i),0,57,g*.62);p.note('_bd',p.at(b+i,2),0,60,g*.45);if(i%2)p.note('_timp',p.at(b+i,3.5),0,m[1],g*.45);p.note('_tamb',p.at(b+i,1),0,60,g*.22);p.note('_tamb',p.at(b+i,3),0,60,g*.22)}};
 // 0-3 they are only a sound on the stair
 p.level=.72;steps(0,4,.46,.52);ground(0,G0,1,[['cb',0,.62],['bn',0,.5],['cbpz',0,.5]]);p.note('bells',p.at(0),0,55,.5);p.note('_bow',p.at(2),0,60,.22);p.note('vlntr',p.at(1),2.9*p.barLen,79,[.04,.16],{atk:1.5,rel:1});
 p.level=.86;
 // 4-7 the chant: men, one line, hardly moving
 const CH='D4:1.5 D4:.5 D4:1 Eb4:1 | D4:1 C4:1 Bb3:2 | C4:1 Eb4:1 C4:1 A3:1 | Bb3:1 D4:1 G3:1.5 -:.5';
 steps(4,4,.46,.5);ground(4,G0,1,[['cb',0,.62],['bn',0,.55],['vc',0,.34]]);p.tune(4,CH,[['choir',0,1.0,{atk:.1,rel:.7}],['choir',-1,.7,{atk:.1,rel:.7}]],[.85,1]);p.note('bells',p.at(4),0,55,.42);p.note('vlntr',p.at(4),3.95*p.barLen,79,[.14,.2],{atk:.8,rel:1});
 p.level=.94;
 // 8-11 horns above it, going the other way
 steps(8,4,.54,.6);ground(8,G0,1,[['cb',0,.6],['tuba',0,.62],['vc',0,.4]]);subs(8,G0,.5);p.tune(8,CH,[['choir',0,.8,{atk:.1,rel:.7}],['bn',0,.3]],1);
 p.tune(8,'D4:3 Eb4:1 | F#4:2 G4:2 | G4:3 Eb4:1 | F4:1 D4:1 Bb3:2',[['hn',0,.95,{lp:3000}]],[.8,1.05]);p.pad('vla',8,4,[.24,.36],{lo:58,hi:70,n:2});p.ost('vlapz',8,4,'..1...2.',.5,{div:2,lo:60});p.note('_gong',p.at(8),0,52,.22);
 // 12-15 they pass the window: the ground lifts into C minor, trumpets a long way off, the box is heard for a moment
 steps(12,4,.52,.6,[48,43]);ground(12,Gc,1,[['cb',0,.55],['tbn',0,.56,{lp:1800}],['vc',0,.5]]);p.pad('choir',12,4,[.2,.38],{lo:55,hi:72,n:3});p.pad('vlntr',12,4,[.14,.32],{lo:67,hi:82,n:3});
 p.tune(12,tr('G5:1 D5:.5 Eb5:.5 D5:1 Bb4:1 | -:4',5),[['mbox',0,.75],['celesta',0,.3]],1);p.tune(14,'C6:.5 Ab5:.5 F5:1 Ab5:.5 F5:.5 D5:1 | -:4',[['mbox',0,.7],['celesta',0,.3]],1);
 p.tune(13,'D5:1.5 D5:.5 Eb5:2 | -:4 | G4:.5 Bb4:.5 Eb5:1 D5:2',[['tpt',0,.55,{lp:2200,send:1.1}],['tpt',-1,.3,{lp:2000,send:1.1}]],[.8,1]);
 p.roll(p.at(15),p.at(16)-.05,50,[.05,.5]);p.swell(p.at(16),.36,'L');p.drum('_snroll',15,1,'o...',.3);p.drum('_bd',15,1,'x...x...x.x.xxxx',[.25,.55],{m:58});
 // 16-23 the doors are open: ground in all the brass, the chant in octaves, and at last a tune over the top
 p.level=.84;
 const snare='X..xx.x.X..xx.xx';steps(16,8,.8,.86);p.drum('_snare',16,8,snare,[.34,.44]);p.drum('_bd',16,8,'....x.....x.x...',.5,{m:62});
 for(const c of[16,20]){p.boom(p.at(c),c===16?1:.8,{m:43});p.crash(p.at(c),c===16?.42:.34);ground(c,G0,1,[['cb',0,.6],['tuba',0,.8],['tbn',0,.72],['vc',0,.55]]);subs(c,G0,.55);p.tune(c,CH,[['choir',0,.95,{atk:.06}],['choir',1,.5,{atk:.06}],['hn',0,.5]],1);p.ost('vlasp',c,4,'0121 3121',.5,{div:4,lo:55});p.ost('vcsp',c,4,'0.00 0.0.',.5,{div:4,lo:43})}
 p.tune(16,'Bb4:3 G4:1 | A4:2 D5:2 | Eb5:3 C5:1 | D5:2 Bb4:2',[['vln',0,.95],['vla',0,.45],['hn',-1,.5]],[.9,1]);
 p.tune(20,'G5:2 A5:1 Bb5:1 | A5:2 G5:2 | C6:2 Eb6:2 | D6:2 Bb5:2',[['vln',0,1.05],['vln',-1,.7],['tpt',-1,.5]],[.95,1.05]);p.ost('vlnsp',20,4,'3231 2123',.36,{div:4,lo:67});p.pad('hn',20,4,[.4,.46],{lo:50,hi:65,n:2});p.tune(23,'-:2 G4:.5 A4:.5 Bb4:.5 D5:.5',[['tptst',0,.6]],1);
 p.level=.9;
 // 24-27 and past. somebody at the back is humming the box
 p.boom(p.at(24),.7,{m:43});steps(24,4,.56,.42);ground(24,Gz,[1,.8],[['cb',0,.62],['bn',0,.55]]);p.tune(24,'D4:1.5 D4:.5 D4:1 Eb4:1 | D4:1 C4:1 Bb3:2 | -:4 | -:4',[['choir',0,.75,{atk:.1,rel:.9}],['choir',-1,.5,{atk:.1,rel:.9}]],[1,.6]);
 p.tune(26,'C5:1 G4:.5 Ab4:.5 G4:1 Eb4:1 | D5:1 F5:1 D5:2',[['ooh',0,.75]],[1,.7]);p.note('vlntr',p.at(24),3.4*p.barLen,79,[.24,.04],{atk:.5,rel:1.4});p.note('bells',p.at(26),0,55,.36);
}};
