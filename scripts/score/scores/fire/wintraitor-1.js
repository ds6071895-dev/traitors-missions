// A Traitor got away with it: the music box puts on evening dress and dances till the candles gutter.
const K=require('./_kit');
module.exports={id:'wintraitor-1',kind:'bed',key:'Gm',bpm:178,meter:3,bars:84,loop:[0,84],title:'The Traitor\'s Waltz',scene:'wintraitor',write(p){K.mix(p,{_bd:0.5,xylo:2,cl:1.2,bn:1.1,_tri:5,hn:1.15,tbn:0.9,_harp:0.7,vln:1.15,_snare:1.6,mbox:0.9});
 const H=[['Gm',4],['Cm',2],['Eb',1],['D7',1],['Gm/Bb',2],['Ab',2],['D7',1],['Cm',1],['D7',1],['Gm',1]];
 p.harmony(0,[['Gm',4]]);p.harmony(4,H);p.harmony(20,H);p.harmony(36,[['G',2],['B7/F#',2],['Em',2],['Em/D',2],['C',2],['Cm',2],['G/D',2],['D7',2]]);p.harmony(52,H);p.harmony(68,[['Gm',2],['Ab/G',2],['Gm',2],['Ab/G',2],['A7/G',2],['Cm6',2],['D7',2],['D7',2]]);
 const W='G5:2 D5:.5 Eb5:.5 | D5:2 Bb4:1 | C5:2 A4:1 | Bb4:1 G4:2 | Eb5:2 C5:.5 D5:.5 | C5:2 G4:1 | Bb4:2 G4:1 | A4:1 F#4:2 | G5:2 D5:.5 Eb5:.5 | D5:2 Bb4:1 | C5:2 Ab4:1 | Eb5:1 C5:2 | D5:2 C#5:.5 D5:.5 | Eb5:2 C5:1 | A4:1 C5:1 F#4:1 | G4:3';
 const oom=(b,n,g,arco)=>{K.pulse(p,arco?'cbsp':'cbpz',b,n,'0..5..',g,{div:1,lo:arco?31:31,len:arco?.25:0});K.stabs(p,arco?'vlasp':'vlapz',b,n,'.xo',g*.85,{div:1,lo:'D3',hi:'F#4',n:3})};
 // 0-3: midnight, struck on a xylophone
 oom(0,4,.6);p.tune(0,'G5:1 G5:1 G5:1 | G5:1 G5:1 G5:1 | G5:1 D5:1 Bb4:1 | F#4:1 A4:1 D5:1',[['xylo',0,.3],['vlnpz',0,.6]],1);p.note('bells',p.at(0),0,'G3',.26);p.bass(0,20,[.2,.3],{lo:31});
 // 4-19: a solo violin asks the clarinet to dance
 oom(4,16,.6);p.tune(4,W,[['solovln',0,1.5,{atk:.03,rel:.2}]],[.85,1]);p.tune(4,'-:6 | -:3 | D5:.5 C5:.5 Bb4:1 G4:1 | -:3 | -:3 | G5:.5 F5:.5 Eb5:1 Bb4:1 | -:3 | -:6 | -:3 | C5:.5 Eb5:.5 Ab5:2 | -:9 | -:1 D5:1 G5:1',[['cl',0,.44,{rel:.15}]],1);p.drum('_tri',4,16,'x.....',.12,{div:1});
 // 20-35: the fat uncles cut in. brass has it, down where the coal is kept
 p.boom(p.at(20),.7,{m:43,sub:31});oom(20,16,.66,1);p.tune(20,W,[['tbn',-1,.56],['bn',-1,.44],['tuba',-2,.34]],[.95,1.1]);p.bass(20,16,.32,{lo:31});
 p.tune(20,'-:3 | -:1 Bb5:.5 D6:.5 G6:1 | -:3 | -:1 G5:.5 Bb5:.5 D6:1 | -:3 | -:1 C6:.5 Eb6:.5 G6:1 | -:3 | -:1 A5:.5 C6:.5 D6:1 | -:3 | -:1 Bb5:.5 D6:.5 G6:1 | -:3 | -:1 Ab5:.5 C6:.5 Eb6:1 | -:3 | -:1 G5:.5 C6:.5 Eb6:1 | F#6:.5 Eb6:.5 D6:.5 C6:.5 A5:.5 F#5:.5 | G5:1',[['xylo',0,.3],['vlnsp',0,.5]],1);
 K.stabs(p,'choir',20,16,'x.. .xo',.4,{div:1,lo:'D4',hi:'Bb4',len:.16,note:{atk:.02,rel:.2}});p.drum('_bd',20,16,'X.. x..',[.5,.6],{div:1,m:57});p.drum('_snare',20,16,'.oo .xo',.16,{div:1});p.roll(p.at(34),p.at(36)-.05,38,[.05,.3]);
 // 36-51: G major. it is not sorry at all
 p.swell(p.at(36)-.05,.24,'M');K.pulse(p,'cbpz',36,16,'0..5..',.56,{div:1,lo:28,len:0});p.bass(36,16,[.34,.42],{lo:28});p.ost('_harp',36,16,'012345',.4,{div:2,lo:'G3'});
 p.tune(36,'B4:3 | D5:2 E5:1 | D#5:3 | B4:3 | G5:3 | F#5:2 E5:1 | B4:3 | E5:3 | E5:3 | G5:2 E5:1 | Eb5:3 | C5:2 Eb5:1 | D5:3 | B5:2 G5:1 | F#5:3 | A5:2 C6:1',[['vln',0,.5]],[.85,1.1]);p.tune(36,'G3:3 | B3:3 | A3:3 | F#3:3 | B3:3 | G3:3 | G3:3 | B3:3 | C4:3 | C4:3 | C4:3 | G3:3 | B3:3 | D4:3 | C4:3 | A3:3',[['hn',0,.44],['vc',0,.4]],[.8,1.1]);
 p.tune(37,'-:1 G5:1 B5:1 | -:3 | -:1 F#5:1 B5:1 | -:3 | -:1 G5:1 B5:1 | -:3 | -:1 E5:1 G5:1 | -:3 | -:1 G5:1 C6:1 | -:3 | -:1 G5:1 C6:1 | -:3 | -:1 D6:1 G6:1',[['celesta',0,.4],['_glock',1,.12]],1);
 K.run(p,'vlnsp',p.at(52),'D4','F#6','D Eb F# G A Bb C',p.q*5,[.3,.9]);p.roll(p.at(50),p.at(52)-.05,38,[.06,.5]);
 // 52-67: the whole ballroom, candles, teeth and all
 p.boom(p.at(52),1.05,{m:43,sub:31});p.crash(p.at(52),.42);p.crash(p.at(60),.3);oom(52,16,.76,1);p.bass(52,16,.46,{lo:31,inst:['cb','tuba'],note:{atk:.05}});
 p.tune(52,W,[['vln',1,.56],['vln',0,.44],['hn',-1,.62],['tpt',0,.26,{rel:.15}],['xylo',1,.18]],[1,1.1]);p.tune(52,'Bb3:3 | G3:3 | A3:3 | Bb3:3 | C4:3 | Eb4:3 | Eb4:3 | D4:3 | D4:3 | G3:3 | Ab3:3 | C4:3 | C4:3 | C4:3 | C4:3 | Bb3:3',[['tbn',0,.46],['vc',0,.4]],[.95,1.1]);
 p.pad('choir',52,16,[.4,.46],{lo:'G4',hi:'G5',n:3,note:{atk:.08}});K.stabs(p,'hnst',52,16,'.xx',.5,{div:1,lo:'D4',hi:'C5',n:2});p.drum('_bd',52,16,'X.x x.. X.x xxx',[.6,.64],{div:1,m:57});p.drum('_snare',52,16,'.xx .xx',.22,{div:1});p.drum('_tamb',52,16,'x.x',.2,{div:1});p.drum('_timp',52,1,'x..',.4,{div:1,m:43});
 // 68-83: the guests leave. it goes on dancing by itself, looking at you over its shoulder
 p.boom(p.at(68),.6,{m:43,sub:31});oom(68,16,.58);p.bass(68,16,[.34,.2],{lo:31});p.tune(68,'G5:2 D5:.5 Eb5:.5 | D5:2 Bb4:1 | C5:2 Ab4:1 | Eb5:1 C5:2 | G5:2 D5:.5 Eb5:.5 | D5:2 Bb4:1 | C5:2 Ab4:1 | Eb5:1 C5:2',[['mbox',0,.4],['celesta',1,.14]],1);p.tune(70,'-:3 | Ab4:1.5 G4:.5 Eb4:1 | -:3 | -:3 | -:3 | Ab4:1.5 G4:.5 Eb4:1',[['cl',0,.4]],1);
 p.tune(76,'E5:2 C#5:1 | A4:1 G4:2 | Eb5:2 C5:1 | A4:1 G4:2 | F#4:1 A4:1 C5:1 | Eb5:1.5 D5:.5 C5:1 | D5:1 A4:1 F#4:1 | D4:1 -:1 D5:1',[['solovln',0,1.4,{atk:.03,rel:.2}]],[.9,1]);p.pad('vlntr',76,7,[.06,.24],{lo:'C5',hi:'A5',n:2});p.tune(83,'-:1 D4:1 F#4:1',[['vlnpz',1,.7],['xylo',1,.3]],1);
}};
