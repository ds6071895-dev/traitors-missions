// "Not Enough Seats": everybody on the quay is counting, and so is the band. A pull of low strings like an oar, a plucked figure that
// never sits down (three against four), and a fiddle that asks the same question of one person after another.
module.exports={id:'boats-1',kind:'bed',talk:true,key:'Am',bpm:104,bars:36,loop:[4,36],title:'Not Enough Seats',write(p){
 p.harmony(0,[['Am',4],['Am',2],['F/A',2],['Dm/A',2],['E7',2],['Am',2],['Fmaj7',2],['C/G',2],['E7sus4',1],['E7',1],['Dm',2],['Am/C',2],['Bm7b5',2],['E7',2],['Am',2],['Bb/A',2],['Dm/A',2],['E7',2]]);
 // the oar: a long pull and a creak
 const oar=(b,n,g0,g1=g0)=>{for(let i=0;i<n;i++){const g=g0+(g1-g0)*i/n,r=p.bassNote(p.chordAt(b+i).c,28);p.note('cb',p.at(b+i),p.q*1.6,r,[g*.35,g],{atk:.35,rel:.3});p.note('vc',p.at(b+i),p.q*1.6,r+12,[g*.25,g*.8],{atk:.35,rel:.3,lp:1500});p.note('_bd',p.at(b+i,1.5),0,53,g*.9);p.note('subs',p.at(b+i,1.5),.5,r,g*.8,{atk:.02,rel:.5});if(i%2)p.note('_logL',p.at(b+i,3),0,50,g*.45)}};
 // the count: threes over the four
 const count=(b,n,g)=>{p.ost('vcpz',b,n,'0..2 ..1. .2.. 1..2',g,{div:4,lo:45,accent:[1.1,.8,.9,.8]})};
 // 0-3 the water, before anybody has moved
 p.boom(p.at(0),.45,{m:45,sub:33});p.pad('vlntr',0,4,[.04,.16],{lo:76,hi:89,n:2});p.note('_bow',p.at(1),0,57,.22);oar(0,4,.34,.46);p.tune(1,'-:2 E5:1 A5:1 | G5:3 E5:1 | D5:4',[['fiddle',0,.42]],.8);
 // 4-11 asking
 oar(4,8,.48,.54);count(4,8,[.34,.46]);p.pad('vla',6,6,[.05,.18],{lo:50,hi:62,n:2,note:{lp:1100}});p.tune(5,'-:2 E5:1 A5:1 | G5:3 F5:1 | C5:4',[['fiddle',0,.4]],.8);p.tune(9,'-:2 F5:1 A5:1 | G#5:3 E5:1 | B4:4',[['fiddle',0,.42]],.85);p.ost('_harp',8,4,'2... 3...',.3,{div:4,lo:69});
 // 12-19 somebody has said yes, and somebody has seen it
 oar(12,8,.56,.62);count(12,8,[.46,.56]);p.ost('vlasp',12,8,'..1. 2... 1.2. ..1.',[.22,.34],{div:4,lo:57});p.pad('choir',12,8,[.08,.24],{lo:45,hi:57,n:2,note:{lp:1100}});p.tune(12,'A3:3 C4:1 | E4:4 | E4:3 D4:1 | C4:4 | E4:3 D4:1 | C4:2 G3:2 | A3:3 B3:1 | G#3:4',[['vc',0,.55,{lp:1900}],['ehorn',0,.24]],[.75,.95]);p.tune(14,'-:3 E6:1 | A6:4',[['_glock',0,.2]],.8);p.tune(18,'-:3 E6:1 | B5:4',[['_glock',0,.2]],.8);
 p.drum('taiko',16,4,'X.....x...x.....',[.22,.34],{div:4,m:40});p.roll(p.at(19),p.at(20)-.05,45,[.03,.26]);p.swell(p.at(20),.2,'M');
 // 20-27 the sums do not come out. bass on the move, brass in the dark
 p.boom(p.at(20),.55,{m:45,sub:26});oar(20,8,.66,.72);count(20,8,[.56,.66]);p.ost('vlasp',20,8,'0.12 .0.1 2.01 .2.1',[.36,.5],{div:4,lo:57});p.ost('vlnsp',24,4,'0..1 ..2. 0..1 ..3.',[.14,.3],{div:4,lo:76});p.pad('choir',20,8,[.2,.38],{lo:45,hi:59,n:3,note:{lp:1300}});p.pad('hn',22,6,[.1,.36],{lo:45,hi:60,n:2,note:{lp:1000}});
 p.tune(20,'D5:3 F5:1 | A5:4 | G5:3 E5:1 | C5:4 | B4:3 D5:1 | F5:2 A5:2 | G#5:3 F5:1 | E5:4',[['fiddle',0,.5],['vln',0,.2]],[.8,1.05]);p.drum('taiko',20,8,'X.....x...x..xx.',[.36,.5],{div:4,m:40,spread:.4});p.drum('_bd',24,4,'X..x..x.',[.2,.32],{div:2,m:55});p.roll(p.at(26),p.at(28)-.05,45,[.04,.36]);p.swell(p.at(28),.26,'M');
 // 28-35 and everybody looks at the one still standing there
 p.boom(p.at(28),.6,{m:45,sub:33});p.note('_gong',p.at(28),0,50,.22);oar(28,8,.58,.46);count(28,4,.5);count(32,4,[.44,.32]);p.pad('vlntr',28,8,[.26,.14],{lo:76,hi:89,n:2});p.tune(29,'-:2 E5:1 A5:1 | F5:3 D5:1 | Bb4:4',[['fiddle',0,.44]],.85);p.tune(33,'-:2 F5:1 D5:1 | G#4:3 B4:1 | E5:4',[['fiddle',0,.4]],.8);p.pad('vla',28,8,[.24,.08],{lo:50,hi:62,n:2,note:{lp:1000}});
}};
