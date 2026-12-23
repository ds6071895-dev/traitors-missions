// The walk down the long corridor, five beats to the stride: one foot always arrives late. English horn, log drum footsteps, an organ behind a door.
const {riff,blk}=require('./_kit');
module.exports={id:'gather-3',kind:'bed',key:'Am',bpm:100,meter:5,bars:28,loop:[2,28],title:'The Long Corridor',scene:'table',write(p){
 p.harmony(0,[['Am',4],['F/A',2],['Dm',2],['E7sus4',1],['E',1],['Am',2],['C/G',2],['F#m7b5',2],['F',1],['E',1],
  ['Am',1],['G/B',1],['C',1],['Dm',1],['Em',1],['F',1],['Bb/D',1],['E',1],['Am/E',1],['E7b9',1]]);
 // the stride: 3 + 2
 const W={Am:'A2! . E3 . A3 E3 | C3! . B2 .',FA:'A2! . F3 . A3 F3 | C3! . F3 .',Dm:'D2! . A2 . D3 A2 | F3! . E3 .',Es:'E2! . B2 . E3 A2 | A3! . B2 .',E:'E2! . B2 . E3 B2 | G#3! . B2 .',CG:'G2! . E3 . G3 E3 | C3! . D3 .',Fs:'F#2! . C3 . E3 C3 | A2! . C3 .',F:'F2! . C3 . F3 C3 | A2! . C3 .',GB:'B2! . D3 . G3 D3 | B2! . D3 .',C:'C3! . E3 . G3 E3 | C3! . E3 .',D2:'D3! . F3 . A3 F3 | D3! . F3 .',Em:'E3! . G3 . B3 G3 | E3! . G3 .',F2:'F3! . A3 . F3 A3 | F3! . A3 .',Bb:'D3! . F3 . Bb3 F3 | D3! . F3 .',AE:'E2! . A2 . C3 A2 | E3! . C3 .',E9:'E2! . B2 . F3 B2 | D3! . G#2 .'};
 const plan=['Am','Am','Am','Am','FA','FA','Dm','Dm','Es','E','Am','Am','CG','CG','Fs','Fs','F','E','Am','GB','C','D2','Em','F2','Bb','E','AE','E9'];
 plan.forEach((k,b)=>{const g=b<2?.45:b<10?.5:b<18?.56:b<26?.62+.02*(b-18):.5;riff(p,[['vcpz',0,1],['cbpz',-1,.6]],b,W[k],g);
  const f=b>=18&&b<26;[[0,1],[1.5,.5],[3,.8],[4,.45]].forEach(([x,v])=>p.note(x===1.5||x===4?'_logH':'_logL',p.at(b,x),0,60,(f?.7:.6)*v));p.note('_bd',p.at(b),0,54,f?.7:.3);p.note('_bd',p.at(b,3),0,60,f?.5:.18)});
 p.bass(0,18,[.3,.42],{lo:28,sub:.8});p.tune(18,'A1:5 B1:5 C2:5 D2:5 E2:5 F2:5 D2:5 E2:5',[['cb',0,.62],['subs',0,.5],['tuba',0,.36]],[.7,1]);
 p.tune(26,'E2:5 E2:5',[['cb',0,.6],['subs',0,.45]],[.8,.6]);
 p.tune(2,'E4:3 F4:1 E4:1 | C4:3 B3:1 A3:1 | C4:3 D4:1 C4:1 | A3:4 -:1 | D4:3 E4:1 F4:1 | A4:3 G4:1 F4:1 | E4:3 A4:2 | G#4:4 -:1',[['ehorn',0,1]],[.75,.95]);
 p.tune(10,'E5:3 D5:1 C5:1 | A4:3 B4:1 C5:1 | G5:3 E5:1 D5:1 | C5:4 -:1 | A4:3 C5:1 E5:1 | F#5:3 E5:1 C5:1 | F5:3 C5:2 | B4:3 G#4:2',[['shaku',0,.75],['vla',-1,.6]],[.8,.95]);
 p.tune(10,'A3:5 | -:3 A3:1 G3:1 | E3:5 | -:3 E3:1 G3:1 | F#3:5 | A3:3 C4:2 | A3:3 F3:2 | G#3:5',[['vc',0,.5]],[.7,.9]);
 p.tune(18,'A4:3 C5:2 | B4:3 D5:2 | C5:3 E5:2 | D5:3 F5:2 | E5:3 G5:2 | F5:3 A5:2 | F5:3 D5:2 | E5:3 G#4:2',[['hn',-1,.8],['vln',0,.6],['vla',0,.34]],[.8,1.1]);
 p.tune(26,'A4:3 E4:2 | F4:3 D4:2',[['ehorn',0,.85]],[.8,.6]);
 blk(p,0,'A3+E4:10',[['vlntr',1,.6],['vla',0,.4]],[.1,.5],{atk:2});
 blk(p,4,'A3+C4+F4:10 A3+D4+F4:10 A3+B3+E4:5 G#3+B3+E4:5',[['organ',0,.45,{lp:1300}]],[.5,.9]);
 blk(p,10,'A3+C4+E4:10 G3+C4+E4:10 A3+C4+E4:10 A3+C4+F4:5 G#3+B3+E4:5',[['organ',0,.32,{lp:1400}],['choir',0,.26]],[.6,1]);
 blk(p,18,'A3+C4+E4:5 G3+B3+D4:5 G3+C4+E4:5 A3+D4+F4:5 G3+B3+E4:5 A3+C4+F4:5 Bb3+D4+F4:5 G#3+B3+E4:5',[['choir',0,.56],['organ',0,.34,{lp:2600}],['tbn',-1,.22]],[.7,1.05],{atk:.15});blk(p,26,'A3+C4+E4:5 G#3+B3+D4+F4:5',[['organ',0,.42,{lp:1400}],['choir',0,.3]],[.9,.55]);
 riff(p,'vlasp',18,'E4 . E4 E4 . E4 E4 . E4 . | D4 . D4 D4 . D4 D4 . D4 . | E4 . E4 E4 . E4 E4 . E4 . | F4 . F4 F4 . F4 F4 . F4 . | G4 . G4 G4 . G4 G4 . G4 . | A4 . A4 A4 . A4 A4 . A4 . | Bb4 . Bb4 Bb4 . Bb4 Bb4 . Bb4 . | B4 . B4 B4 . B4 B4 . B4 .',[.3,.5]);
 for(let b=18;b<26;b++)p.note('_timp',p.at(b),0,{18:45,19:47,20:48,21:50,22:52,23:53,24:50,25:52}[b],.4+.03*(b-18));p.roll(p.at(25,2),p.at(26)-.05,52,[.1,.4]);
 p.boom(p.at(0),.5,{m:45});p.swell(p.at(18),.24,'M');p.boom(p.at(18),.6,{m:45});p.boom(p.at(26),.5,{m:40});p.note('_scrape',p.at(9),0,60,.5);p.note('_glock',p.at(9,1),0,88,.34);p.note('_glock',p.at(17,1),0,95,.3);
}};
