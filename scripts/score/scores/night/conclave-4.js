// "Candle Noir": a twelve-bar blues in a turret. Walking pizzicato, fingers clicking, a low clarinet that has already made up its mind.
module.exports={id:'conclave-4',kind:'bed',talk:true,key:'Gm',bpm:88,bars:28,loop:[0,28],title:'Candle Noir',write(p){
 const Bl=[['Gm6',2],['Gm7',2],['Cm6',2],['Gm7',2],['Eb7',1],['D7b9',1],['Gm6',1],['D7',1]];p.harmony(0,[['Gm6',4],...Bl,...Bl]);
 const W0='G2 Bb2 D3 E3 | G2 F2 E2 D2 | G2 Bb2 D3 E3 | G3 F3 D3 D2',W='G2 Bb2 D3 E3 | D3 C3 Bb2 A2 | G2 D2 F2 D2 | G2 A2 Bb2 B2 | C3 D3 Eb3 G3 | A2 C3 Eb3 F#2 | G2 Bb2 D3 F3 | F3 D3 Bb2 E2 | Eb2 G2 Bb2 Db3 | D3 C3 A2 F#2 | G2 Bb2 D3 E3 | D3 Eb3 D3 D2';
 const walk=(b,s,g)=>s.split('|').forEach((bar,i)=>bar.trim().split(' ').forEach((n,j)=>{const G=g*(j%2?1:.88)*(j===3?.95:1);p.note('cbpz',p.at(b+i,j),0,n,G);p.note('vcpz',p.at(b+i,j),0,n,G*.55);if((i*4+j)%7===5)p.note('cbpz',p.at(b+i,j+.667),0,n,G*.5)}));
 walk(0,W0,.8);walk(4,W,.86);walk(16,W,.95);
 // fingers on two and four; a brush of sticks in swing
 p.drum('_logH',0,28,'...x.....x..',.24,{div:3});p.drum('_claves',0,28,'...o.....o..',.24,{div:3});p.drum('_snare',4,24,'x..x.ox..x.o',[.07,.12],{div:3});p.drum('_bd',4,24,'o.....o....o',.3,{div:3,m:60});
 const L=.6667,S=.3333,u=s=>s.replace(/L/g,L).replace(/S/g,S),R=[['cl',0,.95],['bn',0,.5]];
 const lick=(b,s,k=1)=>p.tune(b,u(s),R.map(([i,o,g])=>[i,o,g*k,{atk:.04,rel:.2}]),[.9,1]);
 // the lick is the music box, slouching
 lick(4,'G3:L D3:S Eb3:L D3:S F3:L D3:S E3:1 | -:4');lick(6,'G3:L D3:S Eb3:L D3:S Bb3:L G3:S F3:1 | -:4');lick(8,'C4:L G3:S Ab3:L G3:S Eb4:L C4:S A3:1 | -:4');lick(10,'G3:L D3:S Eb3:L D3:S F3:L D3:S Bb3:1 | -:4');lick(12,'Bb3:L G3:S Db4:1 Bb3:L G3:S Eb3:1 | C4:L A3:S Eb4:1 D4:L C4:S F#3:1 | G3:3 -:1');
 const chip=(b,s,g)=>p.tune(b,u(s),[['celesta',0,g],['vlnpz',0,g*.7]],1);
 chip(5,'-:L D6:S Bb5:L E5:S -:2',.42);chip(7,'-:L F6:S D6:L Bb5:S -:2',.42);chip(9,'-:L Eb6:S C6:L A5:S -:2',.44);chip(11,'-:L F6:S D6:L A#5:S -:2',.44);chip(15,'-:L C6:S A5:L F#5:S -:2',.46);
 p.pad('vla',8,8,[.08,.2],{lo:52,hi:64,n:3,note:{lp:1000}});p.note('_bow',p.at(2),0,60,.18);p.pad('vlntr',12,4,[.03,.12],{lo:77,hi:90,n:2});
 // second chorus: company. muted brass breathing on the off beats, the cello says it, the lights go green
 const breath=(b,n,g)=>{for(let i=0;i<n;i++)for(const x of i%2?[1.667]:[.667,2.667]){const t=p.tones(p.chordAt(b+i+x/4).c,50,62).slice(-3);t.forEach((m,j)=>{p.note('tbn',p.at(b+i,x),.34,m,g,{atk:.03,rel:.15,lp:900});if(j)p.note('hn',p.at(b+i,x),.34,m,g*.7,{atk:.03,rel:.15,lp:1000})})}};
 breath(16,10,.42);p.bass(16,12,[.26,.36],{lo:28});p.pad('ooh',20,6,[.12,.4],{lo:50,hi:64,n:3});p.pad('vlntr',16,10,[.08,.22],{lo:77,hi:91,n:3});p.ost('marimba',16,10,'..0..1..2..1',.34,{div:3,lo:62});
 lick(16,'G3:L D3:S Eb3:L D3:S F3:L D3:S E3:1 | D3:1 G3:1 -:2',1.05);lick(18,'G3:L D3:S Eb3:L D3:S Bb3:L G3:S F3:1 | D4:1 Bb3:1 -:2',1.05);
 p.tune(20,u('C3:L G3:S Ab3:L G3:S Eb4:L C4:S A3:1 | G3:2 Eb3:2 | D3:L G3:S Bb3:1 D4:2 | F3:3 -:1 | G3:L Bb3:S Db4:1 G3:2 | F#3:L A3:S C4:1 Eb4:L C4:S F#3:1 | G3:3 -:1'),[['vc',0,1.1,{lp:2400}],['bn',0,.6],['hn',0,.3,{lp:1200}]],[.95,1.1]);
 chip(17,'-:L D6:S Bb5:L E5:S -:2',.46);chip(19,'-:L F6:S D6:L Bb5:S -:2',.48);chip(21,'-:L Eb6:S C6:L A5:S -:2',.5);chip(23,'-:L F6:S D6:L Bb5:S -:2',.5);p.drum('taiko',24,2,'X.....x..x.x|X..x..x.xxxx',[.34,.5],{div:3,m:40});p.swell(p.at(26),.16,'M');
 // 26-27 the door
 p.note('_gong',p.at(26),0,50,.18);p.note('_bd',p.at(26),0,54,.5);p.pad('vla',26,2,[.2,.05],{lo:52,hi:64,n:3,note:{lp:1000}});chip(27,'-:L C6:S A5:L F#5:S -:2',.42);
}};
