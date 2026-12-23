// The Long Drive: in three, a piano turning like wheels, cor anglais looking back through the rear window. Violins see the whole glen; an A flat minor cloud; then it is only a car on a road.
module.exports={id:'walkout-2',kind:'bed',key:'Cm',bpm:88,meter:3,bars:44,loop:[4,44],title:'The Long Drive',tail:4,write(p){
 p.harmony(0,[['Cm',2],['Ab/C',1],['G/B',1],['Cm',1],['Cm/Bb',1],['Ab',2],['Fm',1],['Bb',1],['Eb',1],['G/B',1],['Cm',1],['Cm/Bb',1],['Am7b5',1],['Abmaj7',1],['Eb/G',1],['Fm',1],['G7sus4',1],['G',1],
  ['Ab',1],['Bb/Ab',1],['Gm7',1],['Cm',1],['Fm7',1],['Bb7',1],['Eb',1],['Eb7/Db',1],['Ab',1],['Abm',1],['Eb/Bb',1],['C7/E',1],['Fm',1],['Dm7b5',1],['G7sus4',1],['G7',1],['Cm',2],['Abmaj7',2],['Fm',2],['G7sus4',1],['G7',1]]);
 // wheels
 const wheel=(b,n,g0,g1,big)=>{for(let i=0;i<n;i++){const c=p.chordAt(b+i).c,g=g0+(g1-g0)*i/n,r=p.bassNote(c,33),t=p.tones(c,Math.max(48,r+7),big?84:76);const f=big?[0,2,4,5,4,2]:[0,2,3,4,3,2];p.note('piano',p.at(b+i),0,r,g*1.2);if(big)p.note('piano',p.at(b+i),0,r+12,g*.8);for(let x=1;x<6;x++){if(!big&&i%4===1&&x===5)continue;p.note('piano',p.at(b+i,x/2),0,t[Math.min(f[x]-1+(i%2&&x===3?1:0),t.length-1)],g*(x%2?.6:.72))}}};
 wheel(0,20,.5,.62);wheel(20,16,.8,.95,true);wheel(36,7,.6,.42);p.note('piano',p.at(43),0,43,.42);p.note('piano',p.at(43,1),0,59,.3);p.note('piano',p.at(43,2),0,65,.26);
 // looking back
 p.tune(4,'G4:2 C5:1 | Eb5:2 D5:1 | C5:3 | Ab4:1 C5:1 Eb5:1 | F5:2 Eb5:1 | D5:2 Bb4:1 | Eb5:2 G4:1 | D5:2 B4:.75 -:.25 | G4:2 C5:1 | Eb5:2 G5:1 | A5:2 G5:1 | G5:1 Eb5:1 C5:1 | Bb5:2 G5:1 | Ab5:2 F5:1 | C5:1 D5:1 F5:1 | D5:1 B4:1.75 -:.25',[['ehorn',0,1.15,{atk:.1}]],[.75,1]);
 p.bass(4,16,[.18,.4],{lo:31});p.pad('vla',8,12,[.1,.3],{lo:52,hi:66,n:2,note:{atk:.8,lp:2300}});
 p.tune(12,'G4:3 | Eb4:2 Bb3:1 | C4:3 | G3:2 C4:1 | Eb4:2 Bb3:1 | C4:2 Ab3:1 | G3:3 | D3:2 G3:1',[['vc',0,.62]],[.7,1]);p.tune(16,'G5:3 | F5:3 | G5:3 | G5:2 F5:1',[['fl',0,.3]],[.7,1]);
 p.roll(p.at(18.5),p.at(20)-.05,43,[.03,.34]);p.swell(p.at(20),.3,'L');
 // the glen
 p.boom(p.at(20),.55,{m:44,sub:32,gong:.6});p.crash(p.at(20),.2);
 p.tune(20,'Eb5:1 Ab5:1 C6:1 | D6:2 Bb5:1 | D6:1 Bb5:1 G5:1 | Eb6:3 | C6:1 Eb6:1 F6:1 | D6:2 Ab5:1 | G5:1 Bb5:1 Eb6:1 | Db6:2 Bb5:1 | C6:2 Eb6:1 | B5:2 Ab5:1 | G5:2 Bb5:1 | C6:1 Bb5:1 G5:1 | Ab5:2 C6:1 | F5:1 Ab5:1 D6:1 | C6:2 D6:1 | B5:3',[['vln',0,1.05],['vln',-1,.55]],[.9,1.1]);
 p.tune(20,'C4:3 | F4:2 D4:1 | F4:3 | G4:2 Eb4:1 | Ab4:2 C5:1 | F4:3 | G4:3 | G4:2 Eb4:1 | Eb4:2 Ab4:1 | Ab4:2 Eb4:1 | Eb4:3 | E4:2 G4:1 | C5:2 Ab4:1 | Ab4:2 F4:1 | G4:3 | G4:2 F4:1',[['hn',0,.8],['vla',0,.4]],[.8,1.05]);
 p.tune(20,'Ab3:1 Eb4:1 C4:1 | Bb3:1 F4:1 D4:1 | Bb3:1 G3:1 D4:1 | C4:1 G3:1 Eb4:1 | Ab3:1 C4:1 Eb4:1 | D4:1 Bb3:1 F3:1 | G3:1 Bb3:1 Eb4:1 | Db4:1 Bb3:1 G3:1 | Ab3:1 C4:1 Eb4:1 | B3:1 Eb4:1 Ab3:1 | Bb3:1 Eb4:1 G4:1 | E4:1 C4:1 G3:1 | F3:1 Ab3:1 C4:1 | D4:1 Ab3:1 F3:1 | G3:1 C4:1 F4:1 | D4:1 B3:1 G3:1',[['vc',0,.72]],[.85,1.05]);
 p.pad('choir',20,16,[.36,.62],{lo:57,hi:76,n:3,note:{atk:.35}});p.pad('tbn',28,8,[.2,.46],{lo:45,hi:60,n:3});p.bass(20,16,[.56,.72],{lo:28,note:{atk:.12}});
 for(const[b,m,g]of[[22,43,.3],[24,41,.34],[26,51,.36],[28,44,.46],[30,46,.44],[32,41,.5],[34,43,.55]])p.note('_timp',p.at(b),0,m,g);p.note('_bd',p.at(28),0,54,.4);p.crash(p.at(28),.2);p.swell(p.at(28),.24,'M');p.note('_bd',p.at(32),0,54,.36);p.roll(p.at(34),p.at(36)-.1,43,[.2,.04]);
 // only a car on a road
 p.tune(36,'Eb5:2 D5:1 | C5:3 | Eb5:1 D5:1 C5:1 | G4:3 | Ab4:1 C5:1 F5:1 | Eb5:1 D5:1 C5:1 | D5:3 | B4:2 -:1',[['ehorn',0,.9,{atk:.12}],['ooh',0,.4]],[1,.75]);p.pad('vla',36,8,[.36,.12],{lo:52,hi:66,n:2,note:{rel:1}});p.bass(36,8,[.5,.2],{lo:28});p.pad('choir',36,4,[.3,.05],{lo:57,hi:72,n:2,note:{rel:1.4}});
}};
