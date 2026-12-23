// The Butler's Errand: a habanera for bassoon in soft shoes, a clarinet who suspects nothing (her bass line slides down by
// semitones all the same), and a landing on which he must stand quite still. The music box is there, with two notes bent.
const{stab}=require('./_kit');const{THEMES,tr}=require('../../orch');
module.exports={id:'work-5',kind:'bed',key:'Cm',bpm:96,bars:36,loop:[4,36],title:"The Butler's Errand",write(p){
 const A=[['Cm',2],['Ab7',1],['G7',1],['Cm',1],['Fm',1],['D7',1],['G7',1]];p.harmony(0,[['Cm',4]]);p.harmony(4,A);
 p.harmony(12,[['Eb',1],['Bb/D',1],['Db',1],['Ab/C',1],['Abm/B',1],['Eb/Bb',1],['Am7b5',1],['G7',1]]);p.harmony(20,A);p.harmony(28,[['Cm',1],['Ab/C',1],['F#dim7/C',1],['G7',1],['Cm',1],['Fm6',1],['D7',1],['G7',1]]);
 const sh={atk:.015,rel:.12};
 const tune='G3:.75 Ab3:.25 G3:.5 F#3:.5 G3:1 C4:1 | Eb4:1 D4:.5 C4:.5 G3:2 | Ab3:.75 Bb3:.25 C4:.5 Eb4:.5 Gb4:1 F4:.5 Eb4:.5 | D4:1 B3:.5 G3:.5 F3:1 -:1 | G3:.75 Ab3:.25 G3:.5 F#3:.5 G3:1 Eb4:1 | Ab4:1 G4:.5 F4:.5 C4:2 | F#4:.75 G4:.25 F#4:.5 D4:.5 C4:1 A3:1 | B3:.5 D4:.5 F4:.5 D4:.5 G3:1 -:1';
 const hab='C2:1.5 G2:.5 Eb2:1 G2:1 | C2:1.5 G2:.5 Eb2:1 G2:1 | Ab2:1.5 Eb2:.5 C2:1 Eb2:1 | G2:1.5 D2:.5 B2:1 G2:1 | C2:1.5 G2:.5 Eb2:1 G2:1 | F2:1.5 C3:.5 Ab2:1 C3:1 | D2:1.5 A2:.5 F#2:1 A2:1 | G2:1.5 D2:.5 B2:1 D2:1';
 const off=(b,n,g)=>{for(const d of['..0. .0.0','..1. .1.1'])p.ost('vlapz',b,n,d,g,{div:2,lo:53,accent:[1,.9,1.1,.9]})};
 // soft shoes
 p.tune(0,'C2:1.5 G2:.5 Eb2:1 G2:1 | C2:1.5 G2:.5 Eb2:1 F#2:1 | C2:1.5 G2:.5 Eb2:1 G2:1 | C2:1 -:3',[['cbpz',0,.8],['vcpz',0,.5]],[.75,.95]);p.drum('_logH',1,3,'..x. .x.x',.26,{div:2});p.tune(2,'-:2 C4:.5 B3:.5 Bb3:.5 A3:.5 | Ab3:1 -:3',[['bn',0,.6,sh]],1);p.note('_tri',p.at(3,2),0,60,.32);
 // he has a tray
 p.tune(4,tune,[['bn',0,1]],[.85,1]);p.tune(4,hab,[['cbpz',0,.85],['vcpz',0,.5]],.9);off(4,8,[.36,.46]);p.drum('_logH',4,8,'..x. .x.x',.24,{div:2});p.drum('_claves',4,8,'x..x ..x.',.24,{div:2});
 p.tune(7,'-:3 G5:.25 F5:.25 D5:.25 B4:.25',[['vlnpz',0,.7],['xylo',0,.3]],1);p.tune(11,'-:3 D5:.25 F5:.25 Ab5:.25 G5:.25',[['vlnpz',0,.7],['cl',0,.5,sh]],1);
 // she suspects nothing
 p.tune(12,'Bb4:1.5 C5:.5 Bb4:.5 G4:.5 Eb5:1 | D5:1.5 C5:.5 Bb4:1 F4:1 | Ab4:1.5 Bb4:.5 Ab4:.5 F4:.5 Db5:1 | C5:1.5 Bb4:.5 Ab4:1 Eb4:1 | B4:1.5 Db5:.5 Eb5:1 Ab5:1 | G5:1.5 F5:.5 Eb5:1 Bb4:1 | A4:.5 C5:.5 Eb5:.5 A5:.5 G5:1 Eb5:1 | D5:.5 F5:.5 B4:1 G4:1 -:1',[['cl',0,.95]],[.85,1.05]);
 p.bass(12,8,[.36,.5],{lo:32,inst:['cb','vc'],sub:.5});p.pad('vla',12,8,[.2,.38],{lo:55,hi:68,n:2});p.ost('_harp',12,8,'0.12 .321',[.24,.34],{div:2,lo:51});p.drum('_tri',12,8,'x...',.2,{div:1});p.tune(12,'-:3 G5:.5 Bb5:.5 | -:3 F5:.5 Bb5:.5 | -:3 Ab5:.5 F5:.5 | -:3 Ab5:.5 C6:.5 | -:3 B5:.5 Eb5:.5 | -:3 G5:.5 Eb5:.5 | -:4 | -:4',[['celesta',1,.36],['vlnpz',0,.5]],1);
 p.tune(16,'Ab3:2 B3:2 | Bb3:2 G3:2 | A3:2 C4:2 | B3:3 -:1',[['bn',0,.6]],[.8,1]);p.swell(p.at(20),.2,'M');
 // the errand itself, in good company, and the company is armed
 p.note('_bd',p.at(20),0,54,.4);p.note('_timp',p.at(20),0,48,.4);p.tune(20,tune,[['bn',0,1],['vc',0,.7],['hn',0,.5,{lp:2500}]],[.95,1.1]);p.tune(20,tune.split('|').slice(0,8).join('|'),[['cl',1,.55,sh]],1);p.tune(20,hab,[['cbpz',0,1],['tuba',0,.6,sh],['cbsp',0,.5]],1);off(20,8,[.55,.65]);
 p.drum('_snare',20,8,'x..x x.xx x..x x.x.',.3,{div:4});p.drum('_tumba',20,8,'x..x ..x. x.o. x.x.',.42,{div:4,m:62});p.drum('_bd',20,8,'x..x x.x.',.2,{div:2,m:60});p.drum('_tamb',24,4,'..x. ..x.',.34,{div:2});
 p.tune(20,'Eb5:3 D5:1 | C5:2 G5:2 | Gb5:2 Ab5:2 | F5:2 -:2 | G5:3 Eb5:1 | C5:2 F5:2 | A5:2 F#5:2 | F5:2 -:2',[['vln',0,.72]],[.75,1.05]);
 stab(p,p.at(23,3),.12,[['tbnst',[43,50,53],.7],['hnst',[59,65],.8],['tptst',[67,71],.6],['xylo',[79,83],.4],['vlnsp',[79,83],.8]]);stab(p,p.at(27,3),.12,[['tbnst',[43,50,53],.8],['hnst',[59,65],.9],['tptst',[71,77],.7],['xylo',[83,89],.45],['vlnsp',[83,89],.9]]);p.note('_bd',p.at(23,3),0,58,.4);p.note('_bd',p.at(27,3),0,58,.5);p.pad('tbn',24,4,[.14,.36],{lo:43,hi:60,n:2});
 // a door opens on the landing above. He stands quite still
 p.pad('vlntr',28,4,[.34,.3],{lo:67,hi:80,n:3});p.note('_scrape',p.at(28,1),0,60,.18);p.tune(28,'C6:1 Gb5:.5 G5:.5 Gb5:1 Eb5:1 | F5:1 Db5:1 Eb5:1 C5:1 | C6:1 F#5:.5 G5:.5 F#5:1 Eb5:1 | -:4',[['celesta',0,.55],['mbox',1,.24]],[1,.8]);
 [[28,0],[29,0],[29,2.5],[30,0],[30,2]].forEach(([b,x])=>p.note('cbpz',p.at(b,x),0,36,.7));[[29,1],[29,2],[30,1],[30,2.5],[30,3.5]].forEach(([b,x],i)=>p.note('_logL',p.at(b,x),0,52+i,.3+.03*i));p.bass(28,4,.3,{lo:32});p.tune(31,'-:1 G3:.5 Ab3:.5 G3:.5 -:1.5',[['bn',0,.8,sh]],1);
 // ...and goes on, as if he had been dusting
 p.tune(32,'G3:.75 Ab3:.25 G3:.5 F#3:.5 G3:1 C4:1 | D4:.75 Eb4:.25 D4:.5 C4:.5 Ab3:1 F3:1 | F#3:.5 A3:.5 C4:.5 D4:.5 F#4:1 D4:1 | F4:.5 D4:.5 B3:.5 Ab3:.5 G3:1 -:1',[['bn',0,.95]],[.8,.95]);p.tune(32,'C2:1.5 G2:.5 Eb2:1 G2:1 | F2:1.5 C3:.5 Ab2:1 D2:1 | D2:1.5 A2:.5 F#2:1 A2:1 | G2:1.5 D2:.5 B2:1 D2:1',[['cbpz',0,.85],['vcpz',0,.5]],.9);off(33,3,[.34,.42]);p.drum('_logH',32,4,'..x. .x.x',.24,{div:2});p.drum('_claves',33,3,'x..x ..x.',.24,{div:2});p.tune(35,'-:3 G5:.25 Ab5:.25 G5:.25 F#5:.25',[['vlnpz',0,.7],['cl',0,.5,sh]],1);
}};
