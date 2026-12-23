// a small worked example (not published): a bed of 16 bars
module.exports={id:'_example',kind:'bed',key:'Dm',bpm:132,bars:16,loop:[0,16],title:'Example',write(p){
 p.harmony(0,[['Dm',2],['Bb',2],['Gm',2],['A7',2],['Dm',2],['Bb/D',2],['Em7b5',2],['A',2]]);
 p.bass(0,16,[.3,.5]);p.pad('choir',0,8,[.1,.25],{lo:55,hi:72});p.pad('vla',8,8,.4,{lo:50,hi:69});
 p.ost('vcsp',0,16,'0020 1020',[.35,.6],{div:2,lo:38});p.ost('vlasp',4,12,'0123 2123',[.2,.55],{div:4,lo:60});
 p.tune(0,'A4:3 F4:1 E4:2 D4:2 | D5:3 Bb4:1 A4:4 | G4:3 A4:1 Bb4:2 G4:2 | A4:4 C#5:4',[['fiddle',0,.6],['vc',-1,.4]],.8);
 p.tune(8,'D5:3 E5:1 F5:2 E5:2 | D5:4 Bb4:4 | G4:2 Bb4:2 D5:2 Bb4:2 | A4:6 C#5:2',[['hn',-1,.7],['vln',0,.5]],[.8,1]);
 p.drum('_bd',8,8,'X..x ..x. X..x ..xx',[.4,.7],{m:58});p.drum('taiko',8,8,'X... x... X... x.x.',[.4,.6],{m:40});
 p.swell(p.at(8),.35,'M');p.boom(p.at(8),.8);p.crash(p.at(8),.3);p.roll(p.at(15),p.at(16)-.05,45,[.05,.4]);
}};
