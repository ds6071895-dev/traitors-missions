// The Key Turned Twice: you are shut in with somebody and both of you are being polite. A heart, a held breath in the violins,
// three notes that try the handle (G, A flat, F sharp), and a bass that never once leaves the door.
module.exports={id:'danger-1',kind:'bed',key:'Cm',bpm:90,bars:28,loop:[0,28],title:'The Key Turned Twice',write(p){
 p.harmony(0,[['Cm',4],['Abmaj7/C',4],['F#dim7/C',4],['Cm',4],['Abm/B',4],['Gm/Bb',2],['Am7b5',2],['Ab7',2],['G7b9',2]]);
 // lub-dub; it quickens when the steps stop
 const heart=(b,n,g,fast)=>{const N=n*(fast?4:2),st=fast?1:2;for(let i=0;i<N;i++){const k=g[0]+(g[1]-g[0])*i/N;p.note('_bd',p.at(b,i*st),0,50,k*.72);p.note('_bd',p.at(b,i*st)+.21,0,52,k*.46);p.note('_sub',p.at(b,i*st),0,27,k*.8)}};
 heart(0,8,[.26,.34]);heart(8,4,[.34,.46]);heart(12,4,[.24,.34]);heart(16,6,[.34,.5],true);heart(24,4,[.4,.26]);
 p.level=1.3;
 // breath
 for(const[b,m,n,g]of[[0,86,87,.3],[4,84,87,.3],[8,84,90,.38],[16,83,87,.36],[20,82,86,.42]]){for(let i=0;i<2;i++){p.note('vlntr',p.at(b+2*i),1.7*p.barLen,m,[.04,g],{atk:1,rel:1.2});p.note('vlntr',p.at(b+2*i,2),1.2*p.barLen,n,[.03,g*.8],{atk:1,rel:1.2})}}
 for(const[b,n]of[[0,[60,63]],[4,[60,67]],[12,[60,63]],[16,[59,63]],[20,[58,62]]]){for(const m of n){p.note('ooh',p.at(b,1),p.barLen*1.1,m,[.02,.22],{atk:1.3,rel:.8});p.note('ooh',p.at(b+2,1),p.barLen*1.1,m,[.02,.2],{atk:1.3,rel:.8})}}
 p.bass(0,28,[.4,.48],{lo:34,sub:.4,note:{lp:900}});p.pad('vc',8,16,[.1,.36],{lo:43,hi:58,n:2,note:{lp:1400}});
 // the handle
 p.tune(1,'-:1 G4:1 Ab4:.5 F#4:1.5 | -:4 | -:1 G4:1 Ab4:.5 F#4:1.5',[['shaku',0,.6]],.8);p.tune(5,'-:1 G4:1 Ab4:.5 G4:1.5 | -:4 | -:1 C5:1 Eb5:.5 B4:1.5',[['cl',0,.55]],[.8,1]);p.tune(9,'-:1 A4:1 Bb4:.5 A4:1.5 | -:4 | -:1 C5:1 Eb5:.5 F#4:1.5',[['shaku',0,.65],['cl',0,.4]],[.9,1.1]);
 // little knives
 const st=(b,x,ns,g)=>{for(const n of ns){p.note('vlnsp',p.at(b,x),.12,n,g);p.note('piano',p.at(b,x),0,n-24,g*.6)}};
 st(3,2.5,[79,80],.5);st(7,3,[79,87],.55);st(11,1.5,[78,84],.6);st(11,2.75,[81,87],.7);st(17,3.5,[83,87],.6);st(19,1,[80,83],.65);st(19,1.5,[80,83],.45);st(22,2.5,[81,84],.7);st(23,.5,[79,87],.75);
 p.note('_bow',p.at(2),0,60,.22);p.note('_bow',p.at(10),0,56,.26);p.note('_scrape',p.at(14,2),0,60,.2);p.note('_bow',p.at(21),0,62,.26);
 // somebody else's shoes, across the room, twice
 p.drum('_logL',13,3,'..x. .x.. .... .... ..x. .x..',[.24,.34],{div:1,m:50});p.tune(12,'C2:4 | -:2 G1:2 | C2:4 | -:1 Eb2:1 D2:1 Db2:1',[['cbpz',0,.75]],.9);
 // face to face
 p.tune(16,'Eb4:3 D4:1 | B3:4 | Eb4:2 Ab4:2 | G4:1 Eb4:3 | D4:3 C4:1 | Bb3:2 D4:2 | Eb4:3 C4:1 | A3:4',[['vla',0,.62],['bn',0,.36]],[.7,1.15]);p.ost('vlapz',18,6,'0.....1.',[.3,.55],{div:2,lo:62});p.note('_swellS',p.at(24)-1.55,0,60,.2);
 p.note('_timp',p.at(24),0,44,.4);p.pad('vlntr',24,4,[.44,.12],{lo:75,hi:88,n:2,note:{atk:.05}});p.tune(25,'-:1 G4:1 Ab4:.5 F#4:1.5 | -:4 | -:1 B4:1 Ab4:.5 G4:1.5',[['shaku',0,.6]],[1,.75]);st(26,2.5,[79,80],.45);
}};
