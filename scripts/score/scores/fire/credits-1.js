// End credits I: the whole night, one tune after another, at a run. castle, plotters, music box, then all of them at once.
const K=require('./_kit');
module.exports={id:'credits-1',kind:'bed',key:'Cm',bpm:132,bars:44,loop:[0,44],title:'The Night in One Breath',scene:'credits',write(p){K.mix(p,{all:.95,_bd:.52,tbn:.85,hn:1.15,_harp:.65,hpsi:1.3,cl:1.3,mbox:1.4,bn:1.1});
 p.harmony(0,[['Cm',2],['Ab',2],['Eb',2],['Bb',2],['Ab',2],['Fm',2],['G7sus4',2],['G',2],['Cm',2],['Cm/B',2],['Cm/Bb',2],['Am7b5',1],['G7',1]]);p.harmony(24,[['Ab',2],['Fm',2],['G7sus4',2],['G',1],['G7/F',1],['Fm',2],['Cm/Eb',2],['Dm7b5',2],['G',2],['Ab',1],['Bb',1],['Cm/Eb',1],['G7/D',1]]);
 const C=K.tr(K.THEMES.castle,-7).split(' | '),P=K.tr(K.THEMES.plot,5).split(' | ');
 // 0-7: the castle, seen from a fast horse
 p.boom(p.at(0),.9,{m:36,sub:36});p.crash(p.at(0),.3);p.bass(0,8,[.44,.44],{lo:29});K.pulse(p,'vcsp',0,8,'0.00 0.0. 0.00 5.8.',[.54,.5],{div:4,lo:36});p.ost('vlasp',0,8,'0.12 0.12 0.12 3.2.',[.4,.42],{div:4,lo:'Eb3'});p.ost('vlnsp',4,4,'3210 2321',[.24,.34],{div:4,lo:'Bb4'});
 p.tune(0,C.slice(0,4).join(' | '),[['hn',0,.74],['vla',0,.4],['tbn',0,.26]],[.95,1]);p.pad('choir',2,6,[.16,.34],{lo:'G3',hi:'Eb5',n:3});p.drum('taiko',0,8,'X..x..x. x..x..x.',[.44,.4],{m:41,spread:.5});p.drum('_bd',0,8,'X....... x.......',.5,{m:55});
 // 8-15: a smoking room. harpsichord, bassoon, somebody plotting on tiptoe
 p.boom(p.at(8),.45,{m:44,sub:32,gong:0});p.bass(8,8,.28,{lo:29});K.pulse(p,'cbpz',8,8,'0..0 ..5. 0..0 ..8.',.56,{div:4,lo:29,len:0});K.stabs(p,'vlapz',8,8,'.... x... .... x.x.',.5,{lo:'Eb3',hi:'F4'});
 p.tune(8,P.join(' | '),[['bn',-1,.56],['cl',0,.4]],[.85,1.05]);p.ost('hpsi',8,8,'0121 3121',[.26,.34],{div:4,lo:'C4'});p.drum('_claves',8,8,'...x..x. ...x..xx',.4);p.pad('vlntr',12,4,[.05,.24],{lo:'G5',hi:'D6',n:2});
 // 16-23: the box. celli under it going down the cellar stairs
 p.bass(16,8,.3,{lo:33});const t=K.tr(K.THEMES.traitors,5);[0,2,4].forEach(b=>p.tune(16+b,t,[['mbox',0,.36],['_harp',-1,.36],['celesta',0,.16]],1));p.tune(22,'C6:1 G5:.5 Ab5:.5 G5:1 Eb5:1 | F5:1 D5:1 B4:1 G4:1',[['mbox',0,.36],['_harp',-1,.36]],1);K.pulse(p,'vcsp',16,8,'0.5.8.5.',[.28,.46],{lo:36});p.pad('ooh',16,8,[.12,.3],{lo:'G3',hi:'G4',n:2});
 p.tune(17,'-:2 G4:1.5 F#4:.5 | G4:4 | -:2 G4:1.5 Ab4:.5 | G4:4 | -:2 Eb4:1.5 D4:.5 | C4:2 Eb4:2 | D4:2 B3:2',[['ehorn',0,.44],['vla',0,.24]],[.8,1.1]);p.drum('_bd',20,4,'x...x... x.x.x.xx',[.24,.6],{m:58});p.roll(p.at(22),p.at(24)-.05,43,[.05,.45]);p.swell(p.at(24)-.05,.32,'M');
 // 24-31: the plotters' tune in the horns, and the box goes round on top of it like a moth
 p.boom(p.at(24),.8,{m:44,sub:32});p.crash(p.at(24),.3);p.bass(24,8,[.48,.54],{lo:29,inst:['cb','tuba']});K.pulse(p,'vcsp',24,8,'0.00 0.0. 0.00 5.8.',[.5,.62],{div:4,lo:36});p.ost('vlasp',24,8,'0121 2321',[.34,.48],{div:4,lo:'Eb4'});
 p.tune(24,P.join(' | '),[['hn',-1,.76],['vc',-1,.4],['tbn',-1,.34]],[.95,1.1]);p.tune(24,'C6:1 G5:.5 Ab5:.5 G5:1 Eb5:1 | F5:1 Eb5:1 C5:1 Ab4:1 | C6:1 G5:.5 Ab5:.5 F5:1 C5:1 | Ab5:1 F5:1 C5:1 Ab4:1 | D6:1 G5:.5 A5:.5 G5:1 C5:1 | F5:1 D5:1 C5:1 G4:1 | B5:1 G5:.5 A5:.5 G5:1 D5:1 | F5:1 D5:1 B4:1 G4:1',[['vlnsp',0,.7],['_glock',1,.22],['fl',0,.3],['xylo',0,.24]],[1,1.1]);p.pad('choir',26,6,[.2,.5],{lo:'F4',hi:'G5',n:3});
 p.drum('_bd',24,8,'X..x..x. X..x.x..',[.5,.64],{m:57});p.drum('taiko',28,4,'x.x.X.x. x.x.Xxxx',[.3,.52],{m:43,spread:.6});p.roll(p.at(30),p.at(32)-.06,43,[.06,.6]);p.swell(p.at(32)-.05,.4,'M');
 // 32-39: the rest of the castle's tune, the part it had been keeping back
 p.boom(p.at(32),1.1,{m:41,sub:29});p.crash(p.at(32),.46);p.bass(32,12,[.56,.46],{lo:29,inst:['cb','tuba'],note:{atk:.06}});p.tune(32,C.slice(4).join(' | '),[['vln',1,.62],['hn',0,.76],['tpt',0,.28],['tbn',-1,.4]],[1.05,1.1]);
 p.tune(32,'C4:4 | Ab3:4 | G3:4 | Eb4:4 | D4:4 | F4:4 | D4:4 | B3:2 G3:2',[['tbn',0,.36],['vc',0,.4]],[1,1.05]);p.pad('choir',32,12,[.54,.34],{lo:'F4',hi:'G5',n:4,note:{atk:.12}});K.pulse(p,'vcsp',32,12,'0.00 0.0. 0.00 5.8.',[.64,.52],{div:4,lo:36});p.ost('vlasp',32,12,'0121 2321',[.5,.4],{div:4,lo:'Eb4'});
 p.drum('_bd',32,12,'X..x..x. X..xx.x.',[.66,.5],{m:56});p.drum('taiko',32,12,'X.xx..x. X.xx.xxx',[.5,.42],{m:41,spread:.6});
 // 40-43: and round the drive again
 p.crash(p.at(40),.26);p.tune(40,'C5:3 Eb5:1 | D5:3 F5:1 | Eb5:3 G5:1 | F5:2 D5:1 B4:1',[['vln',0,.5],['hn',-1,.6],['tpt',0,.22]],[1,.9]);
}};
