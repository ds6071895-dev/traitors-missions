// The Light-Fingered Guest: a swung pizzicato heist caper. Everybody on tiptoe, the brass can hardly keep a straight face,
// and in the middle the candle goes out: four bars where something is dropped in a glass.
const{t3,stab}=require('./_kit');
module.exports={id:'work-1',kind:'bed',key:'Em',bpm:126,bars:44,loop:[4,44],title:'The Light-Fingered Guest',write(p){
 const A=[['Em',2],['C7',1],['B7',1],['Em',1],['Em/G',1],['F#m7b5',.5],['B7',.5],['Em',1]];
 p.harmony(0,[['Em',4]]);p.harmony(4,A);p.harmony(12,A);
 p.harmony(20,[['Cmaj7',1],['Cm6',1],['G/B',1],['A#dim7',1],['Am7',1],['D7',1],['Gmaj7',1],['B7',1]]);
 p.harmony(28,A);p.harmony(36,[['Em',1],['EmM7',1],['Em7',1],['Em6',1],['C7',1],['B7',1],['F#m7b5',1],['B7',1]]);
 const walk='E2:1 G2:1 A2:1 A#2:1 | B2:1 A2:1 G2:1 E2:1 | C3:1 Bb2:1 G2:1 E2:1 | B2:1 A2:1 F#2:1 D#2:1 | E2:1 B2:1 E2:1 F#2:1 | G2:1 B2:1 D3:1 G2:1 | F#2:1 A2:1 B2:1 A2:1 | E2:1 B2:1 G2:1 D#2:1';
 const tune=t3('-:3 B4:2 E5:1 G5:3 F#5:2 E5:1 | A#4:3 B4:3 -:6 | -:3 C5:2 E5:1 Bb5:3 A5:2 G5:1 | F#5:3 D#5:3 B4:2 C5:1 B4:3 | -:3 B4:2 E5:1 G5:3 F#5:2 E5:1 | B5:3 Bb5:2 A5:1 G5:3 E5:3 | A5:3 F#5:2 E5:1 D#5:3 F#5:3 | E5:3 -:3 E4:3 -:3');
 const wind={atk:.02,rel:.15};
 // 0: two shoes and a wall
 p.tune(0,'E2:1 G2:1 A2:1 A#2:1 | B2:1 A2:1 G2:1 E2:1 | E2:1 G2:1 A2:1 A#2:1 | B2:1 A2:1 F#2:1 D#2:1',[['cbpz',0,.8]],[.7,.9]);
 p.drum('_claves',0,20,'.X.x',.34,{div:1});p.tune(2,t3('-:6 B2:2 C3:1 B2:3 | -:6 A#2:2 B2:1 -:3'),[['bn',0,.45]],.8);
 // A: the hands go in
 p.tune(4,walk,[['cbpz',0,.85],['vcpz',0,.35]],.9);p.tune(4,tune,[['vlnpz',0,1.15]],[.85,1]);
 for(const d of['.0.0','.1.1','.2.2'])p.ost('vlapz',4,8,d,.42,{div:1,lo:52,accent:[1,.9,1,1.1]});
 p.tune(5,t3('-:6 G4:1 F#4:1 E4:1 D#4:3'),[['cl',0,.5]],.9);p.tune(11,t3('-:3 G4:1 B4:1 E5:1 -:6'),[['celesta',1,.3]],.9);
 // A again: clarinet and bassoon in octaves, arm in arm; the fiddles answer behind their hands
 p.tune(12,walk,[['cbpz',0,.9],['vcpz',0,.5]],.95);p.tune(12,tune,[['cl',0,.85,wind],['bn',-2,.7,wind]],[.9,1]);
 for(const d of['.0.0','.1.1','.2.2'])p.ost('vlapz',12,8,d,.5,{div:1,lo:52,accent:[1,.9,1,1.1]});
 p.tune(13,t3('-:6 E5:1 G5:1 A5:1 A#5:3'),[['vlnpz',0,.8]],1);p.tune(15,t3('-:9 A5:1 F#5:1 D#5:1'),[['vlnpz',0,.8]],1);p.tune(19,t3('-:3 B5:3 -:3 D6:1 C#6:1 C6:1'),[['vlnpz',0,.8],['celesta',1,.25]],1);
 p.drum('_tumba',12,8,'x....oX....x',.45,{div:3,m:64});p.drum('_tamb',16,4,'...x.....x.x',.3,{div:3});
 // B: charm itself. The thief dances with the hostess
 p.tune(20,t3('E5:6 D5:3 B4:3 | Eb5:6 D5:3 C5:3 | D5:6 B4:3 D5:3 | E5:6 C#5:3 A#4:3 | C5:6 E5:3 A5:3 | F#5:6 E5:3 C5:3 | B5:6 A5:3 F#5:3 | D#5:6 F#5:3 A5:3'),[['vln',0,.95],['vla',-1,.5]],[.8,1.05]);
 p.bass(20,8,[.35,.5],{lo:35,sub:.5});p.pad('hn',20,8,[.12,.28],{lo:52,hi:67,n:2});p.ost('_harp',20,8,'012 345 432 321',[.22,.32],{div:3,lo:48});
 p.tune(20,'C3:1 -:1 G2:1 -:1 | C3:1 -:1 G2:1 -:1 | B2:1 -:1 D3:1 -:1 | A#2:1 -:1 E2:1 -:1 | A2:1 -:1 E2:1 -:1 | D2:1 -:1 A2:1 -:1 | G2:1 -:1 D3:1 -:1 | B2:1 A2:1 F#2:1 D#2:1',[['cbpz',0,.8]],.9);
 p.drum('_tamb',20,8,'...x.....x.x',.32,{div:3});p.tune(21,t3('-:6 A5:1 G5:1 Eb5:1 C5:3'),[['fl',0,.6]],.9);p.tune(23,t3('-:6 G5:1 E5:1 C#5:1 A#4:3'),[['fl',0,.6]],.9);p.tune(25,t3('-:6 C6:1 A5:1 F#5:1 D5:3'),[['fl',0,.65]],1);
 p.swell(p.at(28),.3,'M');for(let i=0;i<6;i++)p.note('_timp',p.at(27,2)+i*p.q/3,0,i%2?47:42,.2+.06*i);
 // A, and everybody is in on it
 p.boom(p.at(28),.6,{m:40,sub:28});p.crash(p.at(28),.28);
 p.tune(28,walk,[['cbpz',0,1],['vcpz',0,.8]],1);p.tune(28,tune,[['xylo',1,.6],['vlnsp',0,.75],['tptst',0,.8],['cl',0,.6,wind]],[.95,1.1]);
 p.tune(28,t3('G3:12 | E4:12 | Bb3:12 | A3:12 | G3:12 | B3:12 | C4:6 B3:6 | B3:12'),[['vc',0,.85],['hn',0,.55]],[.8,1]);
 const S={Em:[52,55,59],C7:[52,55,58],B7:[51,57,59],'Em/G':[55,59,64],F:[52,57,60],B:[51,57,63]};
 [['Em',28],['Em',29],['C7',30],['B7',31],['Em',32],['Em/G',33]].forEach(([c,b],i)=>{for(const x of b%2?[2/3,2-1/3,3]:[2/3,3-1/3])stab(p,p.at(b,x),.14,[['tbnst',S[c],.52],['hnst',S[c],.6]],i>3?1.1:1)});
 stab(p,p.at(34,2/3),.14,[['tbnst',S.F,.55],['hnst',S.F,.6]]);stab(p,p.at(34,2),.14,[['tbnst',S.B,.55],['hnst',S.B,.6]]);stab(p,p.at(35,2),.18,[['tbnst',[40,52,55],.65],['hnst',[59,64],.8],['tptst',[71,76],.6]]);
 for(const d of['.0.0','.1.1','.2.2'])p.ost('vlapz',28,8,d,.6,{div:1,lo:52,accent:[1,.9,1,1.1]});
 p.drum('_bd',28,8,'X....o..x...',.24,{div:3,m:58});p.drum('_snare',28,8,'...X.o...X.x',.42,{div:3});p.drum('_tumba',28,8,'x.oo.oX.o..x',.5,{div:3,m:64,spread:.6});p.drum('_claves',28,8,'.X.X',.4,{div:1});p.drum('_tamb',28,8,'x.xX.xx.xX.x',.26,{div:3});
 // the candle goes out
 p.note('_cym',p.at(36),0,60,.22);p.pad('vlntr',36,4,[.3,.16],{lo:76,hi:88,n:2});p.tune(36,'E5:4 | D#5:4 | D5:4 | C#5:4',[['vla',-1,.5],['ooh',0,.22]],[.9,.7]);
 [[0,40],[2,47],[4,39],[6,47],[8,38],[10,47],[12,37]].forEach(([b,m],i)=>p.note('cbpz',p.at(36,b),0,m,.75-.03*i));p.note('_bow',p.at(37),0,60,.22);
 p.tune(39,t3('-:3 G6:3 -:3 A#6:3'),[['celesta',0,.4],['_glock',0,.3]],1);p.note('_tri',p.at(39,3),0,60,.4);p.drum('_claves',38,2,'.x..',.25,{div:1});
 // and nobody saw. Back up the stairs
 p.tune(40,'C3:1 Bb2:1 G2:1 E2:1 | B2:1 A2:1 F#2:1 D#2:1 | F#2:1 A2:1 C3:1 A2:1 | B2:1 A2:1 F#2:1 D#2:1',[['cbpz',0,.9],['vcpz',0,.5]],[.8,1]);p.drum('_claves',40,4,'.X.x',.34,{div:1});
 p.tune(40,t3('-:3 C5:2 E5:1 Bb5:3 A5:2 G5:1 | F#5:3 D#5:3 -:6 | -:3 A4:2 C5:1 E5:3 D5:2 C5:1 | B4:2 C5:1 B4:1 A4:1 F#4:1 D#4:3 -:3'),[['bn',-2,.8,wind],['cl',0,.6,wind]],[.8,.95]);
 for(const d of['.0.0','.1.1','.2.2'])p.ost('vlapz',40,4,d,.45,{div:1,lo:52,accent:[1,.9,1,1.1]});p.drum('_tumba',42,2,'x....oX....x',.35,{div:3,m:64});
}};
