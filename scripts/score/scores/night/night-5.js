// "Owl Light": wind, a drum a long way off, one breath of bamboo. Nothing you could hum, until the moon comes out.
module.exports={id:'night-5',kind:'bed',key:'Dm',bpm:66,bars:24,loop:[0,24],title:'Owl Light',write(p){
 p.harmony(0,[['D5',4],['Bb/D',2],['Gm/D',1],['D5',1],['Ebmaj7/D',2],['D5',1],['A7sus4',1],['Bb',1],['F/A',1],['Gm',1],['Dm/F',1],['Eb',1],['Cm',1],['A7sus4b9',1],['A7b9',1],['D5',4]]);
 const at=(b,x=0)=>p.at(b,x),q=p.q;
 // shakuhachi: every phrase starts below its note and leans up into it, then the breath gives out
 const sh=(b,x,m,d,g,from=1)=>{g*=2.1;p.note('shaku',at(b,x)-.16,.2,m-from,g*.7,{atk:.03,rel:.1,tight:1});p.note('shaku',at(b,x),d*q,m,[g,g*.55],{atk:.09,rel:.9})};
 const owl=(t,g,pan)=>{g*=1.7;p.note('panfl',t,.95,69,[g*.6,g],{atk:.18,rel:.35,pan,send:1.1,lp:1100});for(const[x,d]of[[1.75,.13],[2.02,.13]])p.note('panfl',t+x,d,69,g*.7,{atk:.04,rel:.12,pan,send:1.1,lp:1100});p.note('panfl',t+2.32,1.3,70,[g,g*.3],{atk:.08,rel:.6,pan,send:1.1,lp:1100})};
 const kewick=(t,g,pan)=>{g*=1.5;p.note('panfl',t,.1,82,g*.6,{atk:.03,rel:.1,pan,send:1.2,lp:2600});p.note('panfl',t+.17,.32,87,[g,g*.3],{atk:.03,rel:.2,pan,send:1.2,lp:2600})};
 // the ground: a drone, wind in metal, a far drum (heart, not march)
 const heart=(b,n,g,o='x')=>{for(let i=0;i<n;i++){p.note('taiko',at(b+i),0,38,g);p.note('taiko',at(b+i,.42),0,36,g*.6);if(i%2&&o==='x')p.note('taiko',at(b+i,2.75),0,43,g*.45)}};
 p.bass(0,12,[.38,.56],{lo:26,note:{atk:.8,rel:1}});p.pad('vc',0,8,[.2,.3],{lo:45,hi:58,n:2,note:{lp:1300,atk:1.4,rel:1.4}});
 p.note('_bow',at(0),0,60,.3);p.note('_bow',at(6,2),0,60,.24);p.note('_scrape',at(3),0,60,.2);p.note('_bdrub',at(1,2),0,60,.4);p.note('_bdrub',at(5,2),0,60,.45);p.note('_gong',at(4),0,52,.12);
 heart(0,8,.42);
 p.note('vln',at(1),3*p.barLen-.4,86,[.03,.12],{atk:2.5,rel:2});p.note('vln',at(4),3.8*p.barLen,86,[.1,.16],{atk:2,rel:2});p.note('vln',at(4),1.95*p.barLen,82,[.04,.1],{atk:2,rel:1.5});p.note('vln',at(6),.95*p.barLen,79,[.08,.1],{atk:1,rel:1});
 owl(at(0,1.5),.42,-.7);kewick(at(1,.6),.2,.75);
 sh(1,2,74,2.6,.75);sh(2,1,75,.7,.6,2);sh(2,1.8,74,.8,.55);sh(2,2.8,69,3.1,.8);
 owl(at(4,.2),.32,.7);
 sh(4,3,70,.7,.62,2);sh(4,3.8,69,.6,.55);sh(5,.6,67,.6,.6);sh(5,1.3,62,3.6,.8);sh(6,2,67,.8,.6);sh(6,2.9,70,1.7,.75,2);sh(7,1,69,2.6,.7);
 // 8-11: something moves in the trees. E flat slides in over the D and does not explain itself
 p.pad('vlntr',8,4,[.06,.4],{lo:62,hi:79,n:3,note:{atk:1.5}});p.pad('ooh',8,4,[.1,.42],{lo:55,hi:70,n:3,note:{atk:1.5}});p.pad('vc',8,4,[.36,.6],{lo:53,hi:60,n:2});
 heart(8,2,.5);p.drum('taiko',10,2,'X..o..x...x.o...|X..x..x.x.xxxxxx',[.45,.72],{m:38});p.drum('_bd',10,2,'X.......x.......|X...x...x.x.xxxx',[.28,.6],{m:56});
 sh(8,1,75,2.6,.85,2);sh(9,.5,74,.6,.7);sh(9,1.2,70,.6,.65);sh(9,1.9,67,1.9,.8);sh(10,1,69,.9,.8,2);sh(10,2,74,1.9,.9);sh(11,.5,76,.9,.9,2);sh(11,1.5,79,1,.95,2);sh(11,2.6,81,1.3,1,2);
 p.note('_belltree',at(11,2),0,60,.24);p.swell(at(12),.42,'L');p.roll(at(11,.5),at(12)-.06,45,[.04,.5]);
 p.level=.78;
 // 12-19: the moon. the one tune, and everybody has it
 p.boom(at(12),.9,{m:46,sub:34});p.crash(at(12),.34);p.boom(at(16),.7,{m:51,gong:0,sub:27});p.crash(at(16),.24);
 const M='D5:3 F5:1 | C5:2 F5:1 A5:1 | Bb5:3 A5:1 | A5:2 F5:1 D5:1 | G5:3 Bb5:1 | Eb6:2 D6:1 C6:1 | Bb5:3 A5:1 | A5:1 G5:1 E5:1 C#5:1';
 p.tune(12,M,[['vln',0,1.0,{atk:.16}],['vln',-1,.7,{atk:.16}],['vla',-1,.62,{atk:.16}],['shaku',0,.34]],[.95,1.05]);
 p.tune(12,'F3:2 Bb3:2 | A3:2 C4:2 | D4:2 Bb3:1 D4:1 | F4:3 A3:1 | Bb3:2 Eb4:2 | G4:2 Eb4:2 | D4:2 G4:2 | C#4:2 Bb3:2',[['hn',0,.95]],[.8,1.05]);
 p.bass(12,8,[.62,.6],{lo:27,inst:['cb','tuba'],note:{atk:.2}});p.pad('choir',12,8,[.44,.52],{lo:55,hi:74,n:4});p.pad('vla',12,8,[.4,.45],{lo:50,hi:65,n:3});
 p.ost('_harp',12,8,'0123 4567 6543 4321',[.42,.4],{div:4,lo:46});
 p.drum('taiko',12,6,'X.....x...x.....|X.....x...x.x.o.',.62,{m:38});p.drum('_bd',12,6,'X.......x.......',.5,{m:56});p.swell(at(16),.24,'M');
 // the cloud comes back over it
 p.drum('taiko',18,2,'X.......x.......',[.5,.34],{m:38});
 p.level=1;
 // 20-23: only the drone was ever really there
 p.bass(20,4,[.5,.38],{lo:26,note:{atk:.5}});p.pad('vc',20,4,[.4,.2],{lo:45,hi:58,n:2,note:{lp:1300,atk:.8,rel:1.4}});p.pad('choir',20,2,[.36,.04],{lo:50,hi:62,n:2,note:{rel:1.6}});p.boom(at(20),.5,{m:50,sub:38});
 heart(20,4,.44);p.note('_bow',at(21),0,60,.26);p.note('_bdrub',at(22,1),0,60,.4);p.note('vln',at(20),3.4*p.barLen,86,[.2,.03],{atk:.8,rel:2});
 sh(20,1.5,75,.9,.75,2);sh(20,2.5,74,2.4,.75);sh(21,2,69,2.8,.7);owl(at(22,.5),.34,-.6);sh(23,.5,63,.7,.6);sh(23,1.3,62,1.9,.65);kewick(at(22,3.6),.16,.7);
}};
