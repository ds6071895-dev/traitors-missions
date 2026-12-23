// Good Morning, Good Morning: tiptoe pizzicato and a clarinet with its eyebrows up. The bass walks down a staircase it knows is bugged.
module.exports={id:'breakfast-1',kind:'bed',key:'Am',bpm:104,bars:36,loop:[4,36],title:'Good Morning, Good Morning',write(p){
 const A=[['Am',1],['E/G#',1],['C/G',1],['D/F#',1],['Fmaj7',1],['Am/E',1],['Bm7b5',1],['E7',1]];
 p.harmony(0,[['Am',2],['Bb',1],['E7',1],...A,...A,['Dm',1],['G7',1],['Cmaj7',1],['Fmaj7',1],['Bb',1],['E7/B',1],['Am',1],['E7b9',1],...A.slice(0,6),['Bb/D',1],['E7',1]]);
 const at=(b,x)=>p.at(b,x);
 // the tiptoe: bass on one and three (with a stumble), violas behind it
 const tip=(b,n,g)=>{for(let i=0;i<n;i++){const c=p.chordAt(b+i).c,lo=p.bassNote(c,31),f=p.tones(c,lo+5,lo+9)[0]??lo+7;p.note('cbpz',at(b+i,0),0,lo,.95*g);p.note('vcpz',at(b+i,0),0,lo+12,.5*g);
   p.note('cbpz',at(b+i,2),0,Math.min(f,55),.7*g);if(i%4===3){p.note('cbpz',at(b+i,3),0,lo,.6*g);p.note('cbpz',at(b+i,3.5),0,lo+ (i%8===7?1:2),.55*g)}
   const v=p.tones(c,55,69);[[1,.8],[3,.7],...(i%2?[[3.5,.5]]:[[1.5,.45]])].forEach(([x,k])=>{p.note('vlapz',at(b+i,x),0,v[0],.62*g*k);p.note('vlapz',at(b+i,x),0,v[Math.min(2,v.length-1)],.55*g*k)})}};
 tip(0,4,.75);tip(4,16,.95);tip(20,8,.6);tip(28,8,1.05);
 // cutlery
 for(const[b,x,g]of[[1,3.5,.35],[3,1,.3],[7,3,.3],[11,2.5,.35],[15,3.5,.3],[19,1,.3],[27,2,.34],[31,3.5,.3]])p.note('_tri',at(b,x),0,60,g*1.6);
 for(const b of[0,2,5,9,13,17,29,33])p.note('_claves',at(b,2),0,60,.5);
 p.pad('vlntr',2,2,[.02,.1],{lo:76,hi:90,n:1});
 // clarinet, low, amused
 const T='-:1 A3:.5 B3:.5 C4:1 E4:1 | D4:.5 B3:.5 G#3:1 -:2 | -:1 G3:.5 A3:.5 C4:1 E4:1 | D4:.5 C4:.5 A3:1 F#3:1 -:1 | -:1 A3:.5 C4:.5 E4:1 G4:1 | E4:.5 C4:.5 A3:1 -:2 | -:1 B3:.5 D4:.5 F4:1 A4:1 | G#4:.5 F4:.5 E4:1 D4:.5 B3:.5 G#3:1';
 p.tune(4,T,[['cl',0,.62,{atk:.03,rel:.2}]],[.85,1]);
 // bassoon takes it, and the celesta passes remarks high above
 p.tune(12,T,[['bn',-1,.6,{atk:.03,rel:.2}]],[.9,1]);
 p.tune(12,'-:2 E6:.5 C6:.5 A5:1 | -:4 | -:2 G6:.5 E6:.5 C6:1 | -:3 F#6:1 | -:2 C6:.5 E6:.5 A5:1 | -:4 | -:2 D6:.5 F6:.5 B5:1 | -:1 G#6:.5 E6:.5 D6:.5 B5:.5 -:1',[['celesta',0,.62],['_glock',0,.12]],1);
 p.bass(12,8,[.14,.22],{lo:28,inst:[],sub:1});
 // the smile drops: bowed strings, stopped horns, B flat where nobody ordered it
 p.tune(20,'F3:3 E3:1 | D3:2 B2:1 D3:1 | E3:3 D3:1 | C3:2 A2:1 C3:1 | D3:3 C3:1 | B2:2 G#2:1 B2:1 | C3:2 E3:1 A3:1 | G#3:2 F3:1 E3:1',[['vc',0,.78]],[.8,1]);
 p.pad('vla',20,8,[.2,.32],{lo:55,hi:69,n:2,note:{lp:1700}});p.pad('vlntr',20,8,[.06,.2],{lo:76,hi:90,n:2,note:{lp:5500}});p.bass(20,8,[.24,.36],{lo:28});
 p.tune(22,'-:2 B5:.5 G5:.5 E5:1 | -:8 | -:2 G#5:.5 B5:.5 D6:1 | -:4 | -:4',[['celesta',0,.5]],1);
 p.pad('hn',24,4,[.08,.28],{lo:46,hi:60,n:2,note:{lp:900}});p.swell(at(28),.12,'M');
 // everybody talking at once, politely
 p.tune(28,T.split('|').slice(0,6).join('|')+'| -:1 Bb3:.5 D4:.5 F4:1 A4:1 | G#4:.5 F4:.5 E4:1 D4:.5 B3:.5 G#3:1',[['cl',0,.55,{atk:.03,rel:.2}],['vlapz',0,.4]],[.9,1.05]);
 p.tune(28,'E6:.5 -:1.5 A6:.5 -:1.5 | G#6:.5 -:3.5 | G6:.5 -:1.5 E6:.5 -:1.5 | F#6:.5 D6:.5 A5:.5 -:2.5 | C6:.5 -:1.5 E6:.5 -:1.5 | A6:.5 -:3.5 | F6:.5 D6:.5 Bb5:.5 -:2.5 | -:4',[['vlnpz',0,.7],['celesta',0,.4]],1);
 p.bass(28,8,[.3,.2],{lo:28,inst:[],sub:1});p.pad('vla',28,8,[.14,.12],{lo:52,hi:65,n:2,note:{lp:1300}});
}};
