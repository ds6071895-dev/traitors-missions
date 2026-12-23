// Mist on the Loch: a flute that cannot see the far shore. D dorian/minor; the sun gets through for two bars, in D major, and is taken back.
module.exports={id:'dawn-1',kind:'bed',key:'Dm',bpm:66,bars:24,loop:[4,24],title:'Mist on the Loch',tail:4.5,write(p){
 p.harmony(0,[['Dsus2',2],['Bbmaj7/D',2],['Dm',1],['Am/C',1],['Bbmaj7',1],['F/A',1],['Gm7',1],['Dm/F',1],['Em7b5',1],['A7sus4',.5],['A',.5],
  ['Bb',1],['C7/Bb',1],['Am7',1],['Dm',1],['Gm',1],['C',1],['Fmaj7',1],['A/C#',1],['D',1],['Gm7/D',1],['Bbmaj7/D',1],['A7sus4',1]]);
 // mist: bowed metal, a far reed flute, drops of harp
 p.note('_bow',p.at(0),0,60,.34);p.note('_scrape',p.at(2),0,60,.12);
 for(const[m,g]of[[38,.3],[45,.26]])p.note(m===38?'cb':'vc',p.at(0),4*p.barLen,m,[.06,g],{atk:2.5,rel:1.5});
 p.note('subs',p.at(0),4*p.barLen,38,[.05,.26],{atk:2,rel:1});
 p.note('vlntr',p.at(0,2),3.4*p.barLen,81,[.03,.13],{atk:3,rel:2.5,lp:4200});p.note('vlntr',p.at(2),2*p.barLen,76,[.03,.10],{atk:2.5,rel:2,lp:4200});
 p.tune(0,'-:2 A4:1 D5:5 | -:1 C5:.5 D5:.5 A4:6',[['shaku',0,.62]],[.7,.9]);
 p.pad('ooh',2,2,[.05,.24],{lo:57,hi:70,n:3,note:{atk:1.6,rel:1.5}});
 // harp: water, never quite even
 const water=(b,n,g)=>{for(let i=0;i<n;i++){const c=p.chordAt(b+i).c,t=p.tones(c,41,86);const w=[[0,0],[.5,2],[1,4],[1.5,5],[2,7],[2.5,5],[3,6],[3.5,3]];for(const[x,k]of w){if((i%2===1&&x===3.5)||(i%4===2&&x===1.5))continue;const tt=p.tones(p.chordAt(b+i+x/4).c,41,86);p.note('_harp',p.at(b+i,x),0,tt[Math.min(k,tt.length-1)],g*(x===0?1.15:x===2?1:.72))}}};
 water(3,1,.3);water(4,8,.42);water(12,8,.55);water(20,4,.44);
 // the flute's question (rising fourth of the mist, a long suspension over every bar)
 const A='D5:1.5 E5:.5 A5:2 | G5:1 E5:3 | F5:1.5 E5:.5 D5:1 A4:1 | C5:3.5 -:.5 | Bb4:1.5 C5:.5 D5:1 F5:1 | E5:1 D5:1 A4:2 | G4:1 Bb4:1 E5:1.5 D5:.5 | D5:2 C#5:2';
 p.tune(4,A,[['fl',0,.95,{atk:.12,rel:.5}]],[.75,.95]);
 p.bass(4,8,[.24,.3],{lo:33,sub:.8});p.pad('ooh',4,8,[.2,.26],{lo:55,hi:70,n:3,note:{atk:.8,rel:1}});p.pad('vla',8,4,[.1,.24],{lo:50,hi:65,n:2,note:{atk:1}});
 // horns answer from the far shore
 p.tune(5,'-:2 D4:.5 A4:1.5 | -:4 | -:1 F4:1 A4:2 | -:4 | -:2 D4:.5 A4:1.5',[['hn',0,.34,{lp:1500,send:.95,atk:.15}]],1);
 // celli take the boat out
 const B='F4:2 D4:1 F4:1 | G4:2 E4:1 C4:1 | E4:1.5 D4:.5 C4:2 | A3:1 D4:1 F4:1 A4:1 | Bb4:2 A4:1 G4:1 | G4:1.5 F4:.5 E4:2 | A4:2 G4:1 F4:1 | E4:3 G4:1';
 p.tune(12,B,[['vc',0,.95],['ehorn',0,.42]],[.75,1]);
 p.tune(16,B.split('|').slice(4).join('|'),[['vln',1,.78]],[.7,1.05]);
 p.tune(12,'-:2 A5:2 | -:1 E5:1 G5:2 | -:2 E5:1 G5:1 | F5:4',[['fl',0,.5]],.8);
 p.pad('vln',12,4,[.16,.3],{lo:60,hi:74,n:2});p.pad('vla',12,8,[.3,.5],{lo:52,hi:67,n:2});p.pad('hn',16,4,[.16,.5],{lo:52,hi:67,n:3,note:{lp:1900}});
 p.bass(12,8,[.36,.6],{lo:33,inst:['cb']});p.pad('choir',16,4,[.1,.42],{lo:57,hi:74,n:3});
 p.roll(p.at(18),p.at(20)-.05,45,[.03,.34]);p.swell(p.at(20),.3,'L');
 // the sun: F natural becomes F sharp
 p.boom(p.at(20),.45,{m:50,gong:.6,sub:38});p.crash(p.at(20),.13);
 p.tune(20,'F#5:4 | G5:1.5 F5:.5 D5:1 Bb4:1',[['vln',0,.95],['vln',1,.5],['hn',-1,.6],['fl',1,.42]],[1.05,.62]);
 p.pad('choir',20,2,[.52,.28],{lo:54,hi:74,n:4,note:{atk:.15}});p.pad('vla',20,2,[.52,.3],{lo:50,hi:66,n:3,note:{atk:.12}});p.pad('hn',20,2,[.4,.16],{lo:50,hi:62,n:2,note:{atk:.1}});
 p.bass(20,4,[.6,.24],{lo:33,note:{atk:.12}});p.note('_glock',p.at(20),0,90,.2);p.note('_glock',p.at(20,1.5),0,86,.14);p.note('_belltree',p.at(20)-.4,0,60,.14);
 // mist again
 p.tune(22,'A4:1.5 Bb4:.5 D5:2 | D5:2 E5:1.5 -:.5',[['fl',0,.8]],[.85,.75]);p.pad('ooh',22,2,[.26,.22],{lo:55,hi:70,n:3});p.pad('vla',22,2,[.24,.14],{lo:50,hi:65,n:2});
 p.note('_bow',p.at(22),0,60,.2);
}};
