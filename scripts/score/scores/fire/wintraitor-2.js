// A Traitor got away with it: a coronation. Organ, black brass, the music box on a velvet cushion.
const K=require('./_kit');
module.exports={id:'wintraitor-2',kind:'bed',key:'Cm',bpm:96,bars:32,loop:[0,32],title:'Long Live the Liar',scene:'wintraitor',write(p){K.mix(p,{_bd:0.52,tbn:0.85,_anvil:2,_snare:1.8,organ:1.1,mbox:1.28,hn:1.1,xylo:1.6,vcsp:1.15,all:0.874});
 const H=[['Cm',1],['Ab/C',1],['Fm/C',1],['G7/B',1],['Cm/Bb',1],['Am7b5',1],['Abmaj7',1],['G',1]];
 p.harmony(0,H);p.harmony(8,[['Cm',1],['Ab',1],['Eb/G',1],['Bb',1],['Fm',1],['Cm/Eb',1],['Db',1],['G7',1]]);p.harmony(16,[['Cm',2],['Ab/C',1],['G7/C',1],['Cm',1],['Ebm/Bb',1],['Ab',1],['G7sus4',1]]);p.harmony(24,[['Cm',1],['Ab',1],['Eb/G',1],['Bb',1],['Fm',1],['Db/F',1],['G7sus4',1],['G7',1]]);
 // the step: a slow procession with one bad leg
 const step=(b,n,g)=>{p.drum('_bd',b,n,'X.....x.X..x....',g,{m:52});p.drum('_snare',b,n,'....x.......x.xx',g.map(x=>x*.4));p.drum('_anvil',b,n,'....x...........',g.map(x=>x*.3))};
 // 0-7: the organ, alone with the drum; the castle's tune with its nose in the air
 p.boom(p.at(0),.6,{m:36,sub:36});p.bass(0,16,[.4,.5],{lo:31,inst:['cb']});step(0,8,[.3,.44]);
 K.vox(p,0,'G3,C4,Eb4:4 Ab3,C4,Eb4:4 Ab3,C4,F4:4 G3,B3,F4:4 G3,C4,Eb4:4 A3,C4,Eb4:4 Ab3,C4,G4:4 G3,B3,D4:4',[['organ',0,.34,{lp:3000}]],[.8,1]);K.pulse(p,'organ',0,8,'0...0.0.',.3,{lo:36,len:.3,note:{lp:420}});
 p.tune(0,'C5:3 D5:1 | Eb5:2 D5:1 C5:1 | F5:3 Eb5:1 | D5:2 B4:2 | G5:3 F5:1 | Eb5:2 C5:2 | G5:1.5 F5:.5 Eb5:1 C5:1 | B4:2 D5:1 G4:1',[['organ',0,.36,{atk:.02}]],[.85,1]);K.pulse(p,'vcsp',4,4,'0.0000.0',[.3,.5],{div:4,lo:36});
 p.tune(1,'-:3 G5:.25 Ab5:.25 G5:.25 F#5:.25 | -:4 | -:3 F5:.25 G5:.25 F5:.25 D5:.25 | -:4 | -:3 Eb5:.25 F#5:.25 A5:.25 C6:.25 | -:4 | -:3 B5:.25 D6:.25 F6:.25 G6:.25',[['vlnsp',0,.6],['xylo',0,.24]],1);p.swell(p.at(8)-.05,.3,'M');
 // 8-15: brass. kneel
 p.boom(p.at(8),1,{m:36,sub:36});p.crash(p.at(8),.36);step(8,8,[.52,.6]);const T=K.scale(K.tr(K.THEMES.castle,-7),1).split(' | ');
 p.tune(8,'C4:3 D4:1 | Eb4:2 D4:1 C4:1 | G4:3 F4:1 | D4:4 | Ab4:3 G4:1 | G4:3 Eb4:1 | F4:3 Ab4:1 | G4:2 F4:1 B3:1',[['tbn',0,.62],['hn',0,.7],['hn',-1,.4]],[1,1.1]);p.tune(8,'Eb5:2 G5:2 | Ab5:4 | Bb5:2 G5:2 | F5:4 | C6:2 Ab5:2 | G5:4 | Ab5:2 F5:2 | D5:2 B5:2',[['choir',0,.44],['vln',0,.4],['tpt',0,.2]],[.9,1.1]);
 K.pulse(p,'vcsp',8,8,'0.0000.0 0.000505',[.56,.62],{div:4,lo:36});p.ost('vlasp',8,8,'0121 0123',[.4,.46],{div:4,lo:'Eb4'});p.bass(8,8,.44,{lo:31,inst:['tuba'],sub:0,note:{atk:.05}});p.pad('organ',8,8,[.13,.17],{lo:'C3',hi:'Eb4',n:3,note:{lp:1100}});p.pad('choir',8,8,[.26,.32],{lo:'C4',hi:'C5',n:3});
 p.drum('taiko',8,8,'X..xx.x.X.xxx.xx',[.36,.44],{m:40,spread:.6});
 // 16-23: hush. the box, on its cushion, and everybody pretending to have known
 p.boom(p.at(16),.7,{m:36,sub:36});p.bass(16,8,[.36,.4],{lo:34});const box=K.tr(K.THEMES.traitors,5);p.tune(16,box+' | '+box,[['mbox',0,.42],['_harp',-1,.34]],1);p.tune(20,'C6:1 G5:.5 Ab5:.5 G5:1 Eb5:1 | Eb6:1 Bb5:.5 Cb6:.5 Bb5:1 Gb5:1 | C6:1 Ab5:.5 Bb5:.5 Ab5:1 Eb5:1 | F5:1 D5:1 C5:1 G4:1'.replace('Cb6','B5'),[['mbox',0,.42],['_harp',-1,.34]],1);
 K.pulse(p,'cbpz',16,8,'0...5...',.56,{lo:34,len:0});p.pad('ooh',16,8,[.14,.3],{lo:'G3',hi:'G4',n:2});p.tune(17,'-:2 Eb3:.5 D3:.5 C3:1 | -:4 | -:4 | -:2 G3:.5 F3:.5 Eb3:1 | Gb3:2 F3:.5 Eb3:1.5 | C3:2 Eb3:2 | F3:2 D3:1 B2:1',[['bn',0,.56],['cl',1,.2]],[.9,1.1]);p.drum('_bd',20,3,'x.......x.......',[.3,.4],{m:52});K.pulse(p,'vcsp',22,2,'0.0000.0',[.3,.56],{div:4,lo:36});
 p.roll(p.at(22),p.at(24)-.06,43,[.05,.6]);p.swell(p.at(24)-.05,.44,'L');K.run(p,'vlnsp',p.at(24),'G4','G6','G Ab B C D Eb F',p.q*2,[.3,.9]);
 // 24-31: the crown goes on: the castle's tune below, the music box above, in full brass
 p.boom(p.at(24),1.15,{m:36,sub:36});p.crash(p.at(24),.5);step(24,7,[.62,.5]);p.bass(24,8,[.54,.4],{lo:31,inst:['cb','tuba'],note:{atk:.05}});
 p.tune(24,'C4:3 D4:1 | Eb4:3 C4:1 | G4:3 F4:1 | F4:3 D4:1 | Ab4:3 G4:1 | Ab4:3 F4:1 | G4:3 F4:1 | F4:2 D4:1 B3:1',[['hn',0,.76],['tbn',0,.56],['tbn',-1,.36],['choir',0,.3]],[1.05,.85]);
 p.tune(24,'C6:1 G5:.5 Ab5:.5 G5:1 Eb5:1 | C6:1 Ab5:.5 Bb5:.5 Ab5:1 Eb5:1 | Bb5:1 G5:.5 Ab5:.5 G5:1 Eb5:1 | D6:1 Bb5:.5 C6:.5 Bb5:1 F5:1 | C6:1 Ab5:.5 Bb5:.5 Ab5:1 F5:1 | Db6:1 Ab5:.5 Bb5:.5 Ab5:1 F5:1 | D6:1 C6:.5 D6:.5 C6:1 G5:1 | B5:1 G5:1 F5:1 D5:1',[['vln',0,.6],['vlnsp',0,.5],['_glock',1,.2],['tpt',0,.2]],[1.05,.85]);
 K.pulse(p,'vcsp',24,8,'0.0000.0 0.000505',[.64,.4],{div:4,lo:36});p.ost('vlasp',24,7,'0121 0123',[.46,.34],{div:4,lo:'Eb4'});p.pad('choir',24,8,[.42,.26],{lo:'Eb4',hi:'F5',n:4,note:{atk:.1}});p.pad('organ',24,8,[.17,.14],{lo:'C3',hi:'Eb4',n:3,note:{lp:1100}});p.drum('taiko',24,7,'X..xx.x.X.xxx.xx',[.46,.36],{m:40,spread:.6});p.roll(p.at(31),p.at(32)-.05,43,[.22,.06]);
}};
