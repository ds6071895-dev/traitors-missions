// Between pouches: the bass goes up by half steps and never gets there.
const K=require('./_kit');
module.exports={id:'after-1',kind:'bed',key:'Am',bpm:116,bars:36,loop:[0,36],title:'And One More',scene:'after',write(p){K.mix(p,{_bd:0.55,_claves:2.4,_bow:1.6,celesta:1.3,_glock:1.3,vcsp:1.2,cl:1.2});
 const st=[['Am',2],['Bbmaj7',2],['G7/B',2],['Am/C',2],['A7/C#',2],['Dm',2],['B7/D#',2],['E',2]];
 p.harmony(0,st);p.harmony(16,[['Am',1],['Bb',1],['Bdim',1],['C',1],['C#dim7',1],['Dm',1],['D#dim7',1],['E7',1]]);p.harmony(24,[['F',2],['Bb/F',1],['F#dim7',1],['Am/E',2],['Bb/E',1],['E7sus4',1],['Am',2],['Am/G#',1],['E/G#',1]]);
 p.bass(0,36,[.28,.4],{lo:33});
 // the fuse: sixteenths that skip like a held breath
 const fuse=(b,n,g)=>p.drum('_claves',b,n,'x..o ..x. o..x ....',g,{spread:.7});fuse(0,16,[.14,.24]);fuse(24,12,[.22,.14]);
 K.pulse(p,'vcsp',0,16,'0... ..0. 0... 0.0.',[.26,.52],{div:4,lo:33+3});K.pulse(p,'cbsp',0,16,'0... .... 0... ....',[.26,.5],{div:4,lo:33});
 p.ost('vlasp',4,12,'0..1 ..2. .1.. 2..1',[.16,.46],{div:4,lo:'E3'});p.ost('vlnsp',10,6,'2.1. 2.3. 2.1. 3.4.',[.16,.44],{div:4,lo:'E5'});
 // the only tune anybody can manage: a semitone, higher each time it is asked
 p.tune(0,'-:4 | E4:3 F4:1 | -:4 | D4:3 F4:1 | -:4 | D4:3 G4:1 | -:4 | E4:3 G4:1 | -:4 | G4:3 A4:1 | -:4 | A4:3 F4:1 | -:4 | B4:3 A4:1 | -:4 | G#4:4',[['cl',0,.46],['vla',0,.3]],[.6,1.05]);
 p.tune(1,'E6:1 F6:3 | -:4 | F6:1 D6:3 | -:4 | G6:1 F6:3 | -:4 | G6:1 E6:3 | -:4 | A6:1 G6:3 | -:4 | A6:1 F6:3 | -:4 | B6:1 A6:3 | -:4 | B6:1 G#6:3',[['_glock',0,.17],['celesta',0,.26]],1);
 p.pad('vlntr',0,16,[.06,.4],{lo:'A4',hi:'D6',n:2});p.pad('hn',8,8,[.1,.36],{lo:'A3',hi:'E4',n:2,note:{lp:1700}});for(const b of[0,4,8,12])K.heart(p,p.at(b),.4+b*.012);
 p.drum('_bd',12,4,'x... .... x... x.x.',[.36,.6],{m:56});p.roll(p.at(14),p.at(16)-.05,40,[.04,.42]);p.swell(p.at(16)-.05,.26,'M');
 // 16-23: the same stair, twice as fast, no air
 p.boom(p.at(16),.8,{m:45,sub:33});K.pulse(p,'vcsp',16,8,'0.00 0.0. 0.00 0.5.',[.5,.66],{div:4,lo:33+3});K.pulse(p,'cbsp',16,8,'0...0...',[.46,.6],{div:2,lo:33});p.ost('vlasp',16,8,'0121 0121',[.38,.56],{div:4,lo:'E4'});
 K.stabs(p,'tbnst',16,8,'X... ..x. .... ....',[.34,.56],{lo:'A2',hi:'E4',n:2});K.stabs(p,'hnst',16,8,'.... ..x. .... x...',[.4,.6],{lo:'A3',hi:'A4',n:2});
 p.tune(16,'E5:2 C5:2 | F5:2 D5:2 | F5:2 D5:2 | G5:2 E5:2 | G5:2 Bb5:2 | A5:2 F5:2 | A5:2 C6:2 | B5:2 D6:2',[['vln',0,.5],['vlntr',0,.4]],[.75,1.1]);p.pad('choir',18,6,[.1,.46],{lo:'A3',hi:'E5',n:3});
 p.drum('_bd',16,8,'X..x ..x. X..x x.x.',[.44,.66],{m:57});p.drum('taiko',20,4,'x.x.X.x. x.x.Xxxx',[.3,.5],{m:41,spread:.6});
 p.roll(p.at(22),p.at(24)-.06,39,[.05,.5]);p.swell(p.at(24)-.05,.32,'M');
 // 24-31: it does not arrive. the floor is F, and everything hangs from the ceiling
 p.boom(p.at(24),.9,{m:41,sub:29});p.crash(p.at(24),.2);p.pad('vlntr',24,8,[.36,.12],{lo:'A5',hi:'F6',n:3});p.note('_bow',p.at(25),0,60,.14);p.note('_scrape',p.at(28),0,60,.1);
 K.vox(p,24,'A3,C4,F4:8 Bb3,D4,F4:4 A3,C4,D#4:4 A3,C4,E4:8 Bb3,D4,F4:4 A3,B3,E4:4',[['choir',0,.32],['ooh',0,.3]],[1,.7]);
 p.tune(24,'A3:3 Bb3:1 | A3:4 | F3:3 A3:1 | D#3:4 | E3:3 F3:1 | E3:4 | D3:3 F3:1 | E3:4',[['vc',0,.6],['bn',0,.36]],[1,.8]);K.heart(p,p.at(26),.44);K.heart(p,p.at(28),.4);K.heart(p,p.at(30),.44);
 // 32-35: and the fuse is still lit
 K.pulse(p,'vcsp',32,4,'0... ..0. 0... 0.0.',[.34,.26],{div:4,lo:36});K.heart(p,p.at(32),.44);p.tune(33,'E4:3 F4:1 | -:4 | E4:3 D4:1',[['cl',0,.42]],1);p.pad('vlntr',32,4,[.14,.08],{lo:'A4',hi:'D6',n:2});
}};
