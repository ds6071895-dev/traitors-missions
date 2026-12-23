// The Field Sets Off: a hunt in 12/8. Natural horns, hoofs, a view halloo in the violins; then eight bars from inside the fox.
const{t3,stab}=require('./_kit');
module.exports={id:'work-4',kind:'bed',key:'Dm',bpm:120,bars:44,loop:[4,44],title:'The Field Sets Off',write(p){
 const A=[['Dm',2],['Bb',1],['F',1],['Gm',1],['Dm/A',1],['Em7b5',.5],['A',.5],['Dm',1]],B=[['Bb',1],['C',1],['Dm',1],['F/A',1],['Gm',1],['Bb/F',1],['Em7b5',1],['A7',1]];
 p.harmony(0,[['Dm',4]]);p.harmony(4,A);p.harmony(12,B);p.harmony(20,[['Dm',1],['Eb/D',1],['Dm',1],['C#dim7',1],['Gm6',1],['G#dim7',1],['A7b9',2]]);p.harmony(28,A);p.harmony(36,[['Bb',1],['C',1],['Dm',1],['F/A',1],['Gm',1],['Bb',1],['A7sus4',1],['A7',1]]);
 const call=t3('D4:2 D4:1 A4:3 A4:2 G4:1 F4:3 | D4:2 F4:1 A4:3 D5:6 | D5:3 C5:2 Bb4:1 D5:3 Bb4:3 | C5:3 A4:2 G4:1 A4:6 | Bb4:2 Bb4:1 D5:3 C5:2 Bb4:1 G4:3 | A4:2 F4:1 A4:3 D5:6 | Bb4:3 G4:3 A4:3 E4:3 | D4:9 -:3');
 const halloo=t3('F5:3 D5:3 Bb5:5 A5:1 | G5:3 E5:3 C5:6 | A5:3 F5:3 D6:5 C6:1 | A5:3 G5:2 A5:1 C6:6 | Bb5:3 A5:2 G5:1 D5:3 G5:3 | F5:3 Bb5:3 D6:6 | Bb5:2 A5:1 G5:3 E5:3 G5:3 | A5:3 G5:3 E5:3 C#5:3');
 const gal='0.0 0.1 0.0 0.2',hoof='X.x x.o X.x x.o',ac=[1.2,.8,.95];const h=(b,n,g)=>{p.drum('_tumba',b,n,hoof,g,{div:3,m:62,spread:.5});p.drum('_logL',b,n,'x.. o.x x.. o.x',Array.isArray(g)?g.map(x=>x*.7):g*.7,{div:3,m:56})};
 // first light: a horn on the far side of the glen, another answers, and hoofs
 p.note('cb',p.at(0),4*p.barLen,38,[.2,.45],{atk:1.5});p.note('vlntr',p.at(0),4*p.barLen,81,[.06,.2],{atk:2});p.tune(0,t3('D4:2 D4:1 A4:6 -:3 | -:12 | F4:2 G4:1 A4:3 D4:6 | -:12'),[['hn',0,.6,{lp:1500,send:1}]],.8);p.tune(1,t3('D4:2 D4:1 A4:3 D5:6 | -:12 | A4:2 A4:1 D5:9'),[['hn',0,.6,{lp:2600,pan:.5,send:1}]],[.7,1]);h(1,3,[.1,.5]);
 // the field sets off
 p.tune(4,call,[['hn',0,.95]],[.8,1]);p.ost('vcsp',4,8,gal,[.5,.62],{div:3,lo:38,accent:ac});p.ost('vlasp',8,4,'021 321 021 321',[.32,.45],{div:3,lo:57,accent:ac});h(4,8,.5);p.bass(4,8,[.34,.46],{lo:33,sub:.5});
 p.tune(5,t3('-:6 A5:1 G5:1 F5:1 E5:1 D5:1 C#5:1'),[['cl',0,.7,{atk:.01,rel:.1}],['fl',0,.5,{atk:.01,rel:.1}]],1);p.tune(7,t3('-:6 A5:1 C6:1 A5:1 F5:1 G5:1 A5:1'),[['cl',0,.7,{atk:.01,rel:.1}],['fl',0,.6,{atk:.01,rel:.1}]],1);p.tune(9,t3('-:6 D5:1 E5:1 F5:1 G5:1 A5:1 B5:1'),[['cl',0,.7,{atk:.01,rel:.1}],['fl',0,.6,{atk:.01,rel:.1}]],1);p.drum('_tamb',8,4,'..x ..x ..x ..x',.3,{div:3});
 // the violins see him first
 p.tune(12,halloo,[['vln',0,1],['vla',-1,.6]],[.85,1.05]);p.ost('vcsp',12,8,gal,.65,{div:3,lo:38,accent:ac});p.ost('vlasp',12,8,'021 321 021 321',.5,{div:3,lo:55,accent:ac});p.bass(12,8,[.45,.55],{lo:33,sub:.6});h(12,8,.55);p.pad('hn',12,8,[.18,.36],{lo:53,hi:69,n:2});
 p.tune(13,t3('-:6 G4:2 G4:1 C5:3 | -:12 | -:6 A4:2 A4:1 C5:3 | -:12 | -:6 D4:2 F4:1 Bb4:3'),[['hnst',0,.8],['tptst',0,.4]],1);p.drum('_tamb',12,8,'x.x x.x x.x x.x',.28,{div:3});p.drum('taiko',16,4,'X.. ..x x.. ..x',[.25,.42],{div:3,m:43});p.swell(p.at(20),.28,'M');
 // inside the fox: small, fast, listening. The hounds are somewhere behind
 p.boom(p.at(20),.5,{m:38,sub:26});
 const fox=t3('D4:1 F4:1 E4:1 F4:1 A4:1 G#4:1 A4:1 D5:1 C#5:1 D5:1 A4:1 F4:1 | Eb4:1 G4:1 F#4:1 G4:1 Bb4:1 A4:1 Bb4:1 Eb5:1 D5:1 Eb5:1 Bb4:1 G4:1 | F4:1 A4:1 G#4:1 A4:1 D5:1 C#5:1 D5:1 F5:1 E5:1 F5:1 D5:1 A4:1 | E4:1 G4:1 F#4:1 G4:1 Bb4:1 A4:1 Bb4:1 C#5:1 E5:1 C#5:1 Bb4:1 G4:1 | G4:1 Bb4:1 A4:1 Bb4:1 D5:1 C#5:1 D5:1 G5:1 E5:1 D5:1 Bb4:1 G4:1 | G#4:1 B4:1 A#4:1 B4:1 D5:1 C#5:1 D5:1 F5:1 G#5:1 F5:1 D5:1 B4:1 | A4:1 C#5:1 B4:1 C#5:1 E5:1 D#5:1 E5:1 G5:1 F5:1 E5:1 C#5:1 A4:1 | Bb4:1 C#5:1 E5:1 G5:1 Bb5:1 G5:1 E5:1 C#5:1 A5:1 G5:1 E5:1 C#5:1');
 p.tune(20,fox,[['cl',0,.85,{atk:.01,rel:.1}],['vlasp',0,.55]],[.7,1]);p.tune(24,fox.split('|').slice(4).join('|'),[['vlnsp',0,.7]],[.6,1.05]);
 p.note('cb',p.at(20),2.9*p.barLen,38,[.35,.4]);p.bass(23,5,[.4,.6],{lo:31,note:{atk:.1}});p.pad('vlntr',20,8,[.12,.46],{lo:69,hi:86,n:2});
 [[20,2],[21,1],[22,0],[22,3],[23,1],[24,0],[24,2],[25,0],[25,2],[26,0],[26,1],[26,2],[26,3],[27,0],[27,1],[27,2],[27,3]].forEach(([b,x],i)=>{p.note('taiko',p.at(b,x),0,i%3?41:38,.3+.018*i);p.note('taiko',p.at(b,x)+p.q/3,0,43,.2+.015*i)});
 p.tune(21,t3('-:6 Bb3:1 Bb3:1 Bb3:4 | -:12 | -:6 Bb3:1 Bb3:1 C#4:4 | -:12 | F4:1 F4:1 F4:4 D4:1 D4:1 D4:4 | A3:1 A3:1 Bb3:4 C#4:1 C#4:1 E4:4 | G4:1 G4:1 G4:4 A4:1 A4:1 A4:4'),[['hn',0,.62,{lp:2200,atk:.02}]],[.6,1.1]);p.roll(p.at(26),p.at(28)-.04,45,[.05,.42]);p.swell(p.at(28),.32,'L');
 // the whole field, at the wall
 p.level=.74; p.boom(p.at(28),.9,{m:38,sub:26});p.crash(p.at(28),.32);p.crash(p.at(32),.2);
 p.tune(28,call,[['hn',0,1],['hn',-1,.6],['tpt',0,.6],['vln',1,.6]],[.95,1.1]);p.tune(28,t3('F5:6 E5:6 | D5:6 F5:6 | F5:6 D5:6 | F5:6 C5:6 | D5:6 Bb4:6 | F5:6 A5:6 | G5:6 E5:6 | F5:12'),[['choir',0,.42],['choir',-1,.3]],[.85,1]);
 p.ost('vcsp',28,8,gal,.78,{div:3,lo:38,accent:ac});p.ost('vlasp',28,8,'021 321 021 321',.65,{div:3,lo:55,accent:ac});p.ost('vlnsp',28,8,'012 321 012 343',.5,{div:3,lo:74,accent:ac});p.bass(28,8,.55,{lo:33,inst:['cb','tuba'],note:{atk:.05}});h(28,12,.6);
 p.drum('taiko',28,8,'X.. x.x X.x x.x',.5,{div:3,m:41,spread:.6});p.drum('_bd',28,8,'X.. ... x.. ..o',.3,{div:3,m:55});p.drum('_snare',32,8,'..x ..x ..x xxx',.42,{div:3});p.drum('_tamb',28,8,'x.x x.x x.x x.x',.32,{div:3});
 // over it, and away; the horns go home over the hill
 p.level=1; p.crash(p.at(36),.26);p.tune(36,halloo.split('|').slice(0,4).join('|'),[['vln',0,1.05],['fl',0,.5],['vla',-1,.6],['tpt',-1,.45]],[1.05,.95]);p.bass(36,8,[.5,.36],{lo:33,sub:.6});p.ost('vcsp',36,8,gal,[.72,.5],{div:3,lo:38,accent:ac});p.ost('vlasp',36,4,'021 321 021 321',[.55,.4],{div:3,lo:55,accent:ac});p.pad('hn',36,4,.34,{lo:53,hi:69,n:2});p.drum('taiko',36,4,'X.. ..x x.. ..x',[.42,.25],{div:3,m:43});h(40,4,[.5,.42]);
 p.tune(40,t3('Bb4:2 Bb4:1 D5:3 G4:6 | F4:2 F4:1 Bb4:3 D5:6 | E4:2 E4:1 A4:3 D5:6 | C#5:3 A4:3 E4:3 A4:3'),[['hn',0,.8,{lp:2600,send:.95}]],[.95,.75]);p.tune(41,t3('-:6 F5:1 D5:1 Bb4:1 F4:3 | -:12 | -:6 E5:1 F5:1 G5:1 E5:1 C#5:1 A4:1'),[['cl',0,.65,{atk:.01,rel:.1}]],1);p.pad('vlntr',40,4,[.1,.22],{lo:69,hi:82,n:2});
}};
