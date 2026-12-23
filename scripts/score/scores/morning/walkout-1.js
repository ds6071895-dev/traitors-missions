// Out Through the Gate: the celli walk somebody to the car. The tune is a step and a fourth, over and over, always reaching one note higher; at the top the whole orchestra stands up; then D major, and the gate closes softly.
module.exports={id:'walkout-1',kind:'bed',key:'Dm',bpm:72,bars:28,loop:[4,28],title:'Out Through the Gate',tail:4.5,write(p){
 p.harmony(0,[['Dm',1],['Bb/D',1],['Gm/D',1],['A7/C#',1],['Dm',1],['Am/C',1],['Bb',1],['F/A',1],['Gm',1],['Dm/F',1],['Em7b5',1],['A7sus4',.5],['A',.5],
  ['Bb',1],['C',1],['Am7',1],['Dm',1],['Gm',1],['C7',1],['F',1],['A/C#',1],['Dm',1],['Bb',1],['F/A',1],['C/G',1],['Gm',1],['A7sus4',.5],['A',.5],['D',1],['Gm/D',.5],['A7',.5]]);
 // footsteps on gravel: piano, two and two
 const steps=(b,n,g)=>{for(let i=0;i<n;i++){const c=p.chordAt(b+i).c,t=p.tones(c,55,74),r=p.bassNote(c,36);p.note('piano',p.at(b+i),0,r,g*1.25);p.note('piano',p.at(b+i,2),0,r+12,g*.7);[[.5,0],[1,1],[1.5,2],[2.5,1],[3,2],[3.5,1]].forEach(([x,k],j)=>{if(i%4===3&&j>4)return;const cc=p.chordAt(b+i+x/4).c,tt=p.tones(cc,55,74);p.note('piano',p.at(b+i,x),0,tt[Math.min(k,tt.length-1)],g*(j%2?.62:.5))})}};
 steps(0,4,.5);steps(4,8,.54);steps(12,8,.62);steps(26,2,.44);
 p.note('vlntr',p.at(0,2),3.4*p.barLen,81,[.03,.12],{atk:3,rel:1.5,lp:4200});p.bass(0,4,[.06,.2],{lo:33});
 const A='A3:2 D4:2 | E4:1.5 D4:.5 C4:2 | D4:2 F4:2 | C4:3 A3:1 | Bb3:2 D4:1 G4:1 | F4:1.5 E4:.5 D4:2 | E4:1 D4:1 Bb3:1 G3:1 | A3:2 C#4:2';
 p.tune(4,A,[['vc',0,1.1,{atk:.12}]],[.75,1]);p.bass(4,8,[.24,.36],{lo:33});p.pad('vla',4,8,[.1,.3],{lo:55,hi:69,n:2,note:{atk:.8,lp:2200}});
 p.tune(8,'-:2 D5:2 | A4:4 | G4:2 Bb4:2 | D5:2 E5:2',[['cl',0,.42],['ehorn',0,.26]],[.7,1]);
 // violins and horns take it further from the house
 const B='D5:3 F5:1 | E5:3 G5:1 | E5:1 A5:2 G5:1 | F5:2 A5:2 | Bb5:3 A5:1 | G5:2 E5:1 Bb5:1 | A5:3 C6:1 | C#6:2 E6:2';
 p.tune(12,B,[['vln',0,.9]],[.75,1.05]);p.tune(12,B.split('|').slice(0,7).join('|'),[['hn',-1,.48,{lp:2000}]],[.7,1]);p.tune(19,'A4:2 C#5:2',[['hn',0,.55]],1);
 p.tune(12,'Bb3:2 F4:2 | C4:2 G4:2 | C4:2 A3:2 | D4:1 C4:1 A3:2 | G3:2 Bb3:1 D4:1 | E4:2 C4:2 | F4:2 C4:2 | E4:2 C#4:1 A3:1',[['vc',0,.7]],[.75,1.05]);
 p.pad('vla',12,8,[.3,.5],{lo:52,hi:67,n:2});p.bass(12,8,[.36,.6],{lo:29});p.pad('choir',14,6,[.1,.42],{lo:57,hi:74,n:3});
 for(let i=0;i<8;i++){const t=p.tones(p.chordAt(12+i).c,45,79);[0,2,4,5,6,5,4,2].forEach((k,x)=>p.note('_harp',p.at(12+i,x/2),0,t[Math.min(k,t.length-1)],(x?.3:.42)*(1+i*.05)))}
 for(const[b,m,g]of[[16,43,.3],[17,48,.34],[18,41,.4]])p.note('_timp',p.at(b),0,m,g);p.roll(p.at(18.5),p.at(20)-.05,45,[.04,.5]);p.swell(p.at(20),.4,'L');
 // the wave
 p.level=.86;
 p.boom(p.at(20),.85,{m:50,sub:38});p.crash(p.at(20),.34);
 const C='A5:2 D6:2 | F6:1.5 E6:.5 D6:2 | C6:2 F6:2 | E6:1.5 D6:.5 C6:2 | Bb5:2 D6:1 G6:1 | E6:2 C#6:2';
 p.tune(20,C,[['vln',0,1.05],['vln',-1,.7]],[1,1.1]);
 p.tune(20,'A3:2 D4:2 | F4:1.5 E4:.5 D4:2 | C4:2 F4:2 | E4:1.5 D4:.5 C4:2 | Bb3:2 D4:1 G4:1 | E4:2 C#4:2',[['hn',0,1.05],['vc',0,.6],['tbn',0,.4]],[1,1.08]);
 p.pad('choir',20,6,[.62,.7],{lo:57,hi:77,n:4,note:{atk:.12}});p.pad('vla',20,6,.5,{lo:53,hi:69,n:3,note:{atk:.12}});p.pad('tbn',20,6,[.4,.46],{lo:45,hi:60,n:2,note:{atk:.08}});p.bass(20,6,[.74,.78],{lo:29,note:{atk:.08}});for(const s of p.spans(20,6)){let m=p.bassNote(s.c,28);p.note('tuba',p.at(s.bar),s.bars*p.barLen-.06,m,.42,{atk:.06})}
 p.drum('_bd',20,6,'X... ..o. x... ..oo',.36,{m:55});p.drum('taiko',20,6,'x.o. x.x. o.x. x.xx',[.3,.44],{m:40,spread:.7});for(const[b,m]of[[21,46],[22,45],[23,43],[24,43]])p.note('_timp',p.at(b),0,m,.55);p.note('_timp',p.at(25),0,45,.6);p.note('_timp',p.at(25,2),0,45,.6);p.crash(p.at(24),.2);p.swell(p.at(24),.24,'M');
 for(let i=0;i<6;i++){const f=x=>p.tones(p.chordAt(20+i+x/4).c,62,86);for(let x=0;x<8;x++){const t=f(x/2);p.note('_harp',p.at(20+i,x/2),0,t[Math.min([0,2,4,6,7,6,4,2][x],t.length-1)],.5)}}
 // let go: D major
 p.level=1;
 p.note('_bd',p.at(26),0,52,.4);p.note('_sub',p.at(26),0,38,.6);p.pad('choir',26,2,[.5,.08],{lo:54,hi:74,n:4,note:{atk:.2,rel:1.3}});p.pad('vla',26,2,[.44,.12],{lo:50,hi:66,n:3,note:{atk:.15,rel:1}});p.bass(26,2,[.6,.2],{lo:33});
 p.tune(26,'D6:3 A5:1 | G5:1 Bb5:1 A5:1.5 -:.5',[['vln',0,.95,{rel:.8}],['fl',0,.4]],[1,.55]);p.tune(26,'F#4:4 | D4:2 E4:2',[['hn',0,.6]],[1,.5]);p.note('_glock',p.at(26),0,90,.16);
}};
