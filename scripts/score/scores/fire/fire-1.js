// The last circle, close: one cello and the embers. (talk)
const K=require('./_kit');
module.exports={id:'fire-1',kind:'bed',key:'Dm',bpm:58,bars:20,loop:[0,20],title:'Embers',scene:'fire',write(p){K.mix(p,{_harp:1.04,_bd:0.6,_glock:1.3,vc:1.12});
 p.harmony(0,[['Dm',2],['Gm/D',1],['Dm',1],['Bb',1],['F/A',1],['Gm7',1],['A7sus4',1],['Dm/F',1],['Gm',1],['Ebmaj7',1],['A7',1],['Bbmaj7',1],['Am7',1],['Gm',1],['F#dim7',1],['Gm/D',1],['A7/D',1],['Dm',2]]);
 p.bass(0,20,[.3,.34],{lo:29});
 // embers: high, few, never twice the same gap
 [[0,1.5,'A5'],[0,3.25,'F6'],[1,2.5,'D6'],[2,1.75,'G5'],[3,.75,'A5'],[3,3.5,'E6'],[5,2.5,'C6'],[6,3.25,'F6'],[7,1.5,'D6'],[9,2.75,'Bb5'],[10,1.5,'D6'],[11,3.25,'G5'],[13,2.5,'E6'],[14,1.75,'D6'],[15,3,'C6'],[16,2.25,'G5'],[17,1.75,'C#6'],[18,.75,'A5'],[18,3.25,'F6'],[19,2,'D6']].forEach(([b,x,n],i)=>{p.note('_glock',p.at(b,x),0,K.NOTE(n)+12,.13+.03*(i%3));p.note('_harp',p.at(b,x)+.03,0,K.NOTE(n)-12,.26+.05*(i%2))});
 // the cello speaks and stops, speaks and stops
 p.tune(0,'-:4 | D3:1.5 E3:.5 F3:2 | Bb3:1.5 A3:.5 G3:2 | F3:1 E3:.5 F3:.5 D3:2 | -:4 | C3:1.5 D3:.5 F3:1 A3:1 | Bb3:2.5 A3:.5 G3:1 | E3:2 D3:2',[['vc',0,.86]],[.7,.95]);
 p.pad('vla',4,4,[.1,.24],{lo:'D3',hi:'Bb3',n:2,note:{lp:1600}});
 // 8-11: it dares the high string
 p.tune(8,'A3:1.5 Bb3:.5 D4:2 | D4:1 C4:.5 Bb3:.5 G3:2 | G3:1 Bb3:1 D4:1.5 Eb4:.5 | C#4:2.5 A3:1.5',[['vc',0,.92]],[.9,1.1]);p.pad('ooh',8,8,[.08,.26],{lo:'D3',hi:'A4',n:2,note:{atk:1.2}});p.pad('vla',8,4,[.22,.3],{lo:'D3',hi:'C4',n:2,note:{lp:1800}});
 p.roll(p.at(11),p.at(12)-.05,45,[.02,.2]);
 // 12-15: a second voice under it, a horn, like somebody agreeing
 p.note('_gong',p.at(12),0,50,.16);p.tune(12,'D3:4 | E3:4 | D3:4 | D#3:4',[['hn',0,.44,{lp:1300}]],1);p.tune(12,'F3:1 G3:1 A3:1.5 G3:.5 | G3:2 C3:2 | Bb2:1 D3:1 G3:1.5 F#3:.5 | F#3:2 A3:2',[['vc',0,.84]],[1,.85]);
 p.pad('vln',12,5,[.05,.16],{lo:'A5',hi:'F6',n:2,note:{atk:1.5}});
 // 16-19: down to the ash
 p.tune(16,'Bb3:2 A3:1 G3:1 | A3:1.5 G3:.5 E3:2 | F3:1 E3:1 D3:2',[['vc',0,.82]],[.9,.65]);p.pad('ooh',16,4,[.2,.06],{lo:'D3',hi:'F4',n:2});p.tune(18,'A3:4 | A3:4',[['hn',0,.3,{lp:1000}]],[.8,.4]);
 // a heart, every other bar, more tired each time
 for(let b=0;b<20;b+=2)K.heart(p,p.at(b),.44+.1*Math.sin(b/20*Math.PI),.34);
}};
