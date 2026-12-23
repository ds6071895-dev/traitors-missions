// "The Whisper Count": five beats to the bar, so nobody can quite count along. Pizzicato, a ticking stick, and one glint that keeps asking the same question.
module.exports={id:'conclave-1',kind:'bed',talk:true,key:'Dm',bpm:100,meter:5,bars:28,loop:[0,28],title:'The Whisper Count',write(p){
 p.harmony(0,[['Dm',4],['Bb',2],['Gm6',1],['A7',1],['Dm',2],['F#m/C#',2],['Gm/D',2],['A7sus4b9',2],['Bbmaj7',2],['Gm/Bb',2],['Em7b5',2],['A7',2],['Dm',2],['Bb',1],['A7',1]]);
 // 3+3+2+2, in the cellos' fingers
 const count=(b,n,g0,g1)=>{p.ost('vcpz',b,n,'0..2..3.1.',[g0,g1],{div:2,lo:38,accent:[1.1,.95,1,.9]});p.ost('cbpz',b,n,'0.....0...',[g0*.9,g1*.9],{div:2,lo:28})};
 count(0,28,.74,.86);p.drum('_claves',0,28,'x..x..x.x.|o..x..x.xo',.2,{div:2});p.bass(0,24,[.24,.36],{lo:28});p.bass(24,4,[.3,.24],{lo:28});
 // the question: a neighbour note and a fall
 const ask=(b,x,s,g=.5)=>{p.tune(b,s,[['celesta',0,g]],1,{beat:x});if(!/[A-G][b#]?5/.test(s)||/^[AB]b?5/.test(s)&&!/[DEFG]b?5/.test(s))p.tune(b,s,[['_glock',0,g*.35]],1,{beat:x})};
 ask(1,1.5,'A5:.5 Bb5:.5 A5:.5 F5:1');ask(3,1.5,'A5:.5 Bb5:.5 A5:.5 D6:1');ask(5,1.5,'F6:.5 G6:.5 F6:.5 D6:1');ask(7,1.5,'E6:.5 F6:.5 E6:.5 C#6:1',.55);
 p.note('_bow',p.at(0),0,60,.2);p.pad('ooh',4,4,[.06,.28],{lo:50,hi:62,n:2});
 // 8-15 the answer, low: clarinet and cello speaking under their breath
 p.tune(8,'D3:3 F3:2 | E3:2 D3:3 | C#3:3 A3:2 | G#3:2 F#3:3 | G3:3 Bb3:2 | A3:2 G3:3 | A3:3 Bb3:2 | G3:2 E3:3',[['vc',0,.78,{lp:1500}],['bn',0,.42]],[.75,1]);p.tune(8,'D3:3 F3:2 | E3:2 D3:3',[['cl',0,.55]],.9);p.tune(12,'G3:3 Bb3:2 | A3:2 G3:3 | A3:3 Bb3:2 | G3:2 E3:3',[['cl',0,.6]],1);
 ask(9,3,'D6:.5 E6:.5 D6:.5 A5:.5',.42);ask(11,1.5,'C#6:.5 D6:.5 C#6:.5 A5:1',.5);ask(13,1.5,'D6:.5 Eb6:.5 D6:.5 Bb5:1',.5);ask(15,1.5,'Bb5:.5 C6:.5 Bb5:.5 E5:1',.55);
 p.pad('vlntr',10,6,[.03,.14],{lo:74,hi:88,n:2});p.ost('_harp',12,4,'0.1.2.3.4.',[.26,.38],{div:2,lo:50});
 // 16-23 it is becoming a plan: a second pulse, drums under the boards
 p.ost('vlasp',16,8,'01.01.01.1',[.24,.5],{div:2,lo:50});p.drum('taiko',16,8,'X.....x...|X..x..x.x.',[.26,.5],{div:2,m:38});p.pad('vlntr',16,8,[.12,.34],{lo:74,hi:89,n:3});p.pad('ooh',16,8,[.2,.42],{lo:50,hi:64,n:3});
 p.tune(16,'D3:3 A3:2 | F3:5 | G3:3 D3:2 | Bb2:5 | E3:3 G3:2 | Bb3:5 | C#4:3 A3:2 | G3:2 E3:3',[['hn',0,.55,{lp:1300}],['vc',0,.75,{lp:1800}]],[.8,1.15]);
 for(const[b,s]of[[17,'D6:.5 E6:.5 D6:.5 A5:1'],[19,'Bb5:.5 C6:.5 Bb5:.5 G5:1'],[21,'E6:.5 F6:.5 E6:.5 Bb5:1'],[22,'G6:.5 A6:.5 G6:.5 E6:1'],[23,'A6:.5 Bb6:.5 A6:.5 E6:1']])ask(b,1.5,s,.58);
 p.drum('_bd',22,2,'X..x..x.x.|X..x..xxxx',[.3,.5],{div:2,m:57});p.swell(p.at(24),.2,'M');p.note('_gong',p.at(24),0,50,.2);p.note('_bd',p.at(24),0,54,.5);
 // 24-27 silence, except for the fingers. the question once more, upside down
 ask(25,1.5,'F5:.5 E5:.5 F5:.5 A5:1',.5);ask(27,1.5,'E5:.5 D5:.5 E5:.5 C#5:1',.45);p.pad('vc',24,4,[.3,.14],{lo:45,hi:57,n:2,note:{lp:1000}});
}};
