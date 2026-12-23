// A waltz going round in chords that share two notes and disagree about the third: Em, C, Cm, Ab, G#m, E. The room is turning, and the next slate is yours.
const {riff,blk}=require('./_kit');
module.exports={id:'slate-3',kind:'bed',key:'Em',bpm:150,meter:3,bars:64,loop:[0,64],title:'The Fourth Name',scene:'slate',write(p){p.level=.88;
 const Y=['Em','C','Cm','Ab','G#m','E'];p.harmony(0,[...Y,...Y,'Am','F','B7','B7b9'].map(c=>[c,4]));
 const lv=b=>b<24?.62+.008*b:b<48?.84+.009*(b-24):b<60?1.08:.8-.06*(b-60);
 const bs={Em:[40,47],C:[36,43],Cm:[36,43],Ab:[44,39],'G#m':[44,39],E:[40,47],Am:[45,40],F:[41,48],B7:[47,42],B7b9:[47,42]};
 for(let b=0;b<64;b++){const c=p.chordAt(b).c,g=lv(b),r=bs[c.name][b%2];
  p.note('vcpz',p.at(b),0,r,.8*g);p.note('cbpz',p.at(b),0,r>43?r-12:r,.75*g);if(b>=24)p.note('cbsp',p.at(b),.25,r>41?r-12:r,.7*g);
  const t=p.tones(c,57,72);[1,2].forEach(x=>{p.note('vlapz',p.at(b,x),0,t[0],.42*g);p.note('vlapz',p.at(b,x),0,t[1],.42*g);if(b>=24)p.note('vlasp',p.at(b,x),.2,t[2]??t[1],.42*g)});
  if(b>=24&&b<60)p.note('_snare',p.at(b,2),0,60,.6*g,{lp:3600});if(b%4===0||b>=48&&b%2===0){p.note('_bd',p.at(b),0,55,(b<24?.34:.46)*g);p.note('_timp',p.at(b),0,{4:40,0:48,8:44,9:45,5:41,11:47}[c.root],(b<24?.3:.52)*g)}
  if(b>=40&&b<60)p.drum('taiko',b,1,b%4===3?'X.x.xx':'X...x.',.34*g,{div:2,m:40})}
 p.bass(0,64,[.26,.42],{lo:28,sub:.9});
 // the wheel: six quavers a bar, always the same shape
 p.ost('celesta',0,24,'012321',[.38,.5],{div:2,lo:76,accent:[1.1,.7,.8,.7]});p.ost('_harp',8,16,'012321',[.3,.42],{div:2,lo:64,accent:[1.1,.7,.8,.7]});
 p.ost('vlnsp',24,36,'012321 234321',[.4,.68],{div:2,lo:67});p.ost('_glock',24,24,'0..... 2.....',[.3,.4],{div:2,lo:79});p.ost('celesta',60,4,'012321',[.5,.4],{div:2,lo:76});p.ost('vlnsp',60,4,'012321',[.4,.16],{div:2,lo:67});
 // the tune: a held note that slips a semitone each time the floor moves
 const T1='B4:3 | B4:2 C5:1 | B4:3 | G4:3 | C5:3 | C5:2 D5:1 | C5:3 | G4:3 | C5:3 | C5:2 D5:1 | Eb5:3 | C5:3 | Eb5:3 | Eb5:2 F5:1 | Eb5:3 | C5:3 | D#5:3 | D#5:2 E5:1 | D#5:3 | B4:3 | E5:3 | E5:2 F#5:1 | G#5:3 | E5:3';
 p.tune(0,T1.split(' | ').slice(0,12).join(' | '),[['cl',0,.62],['solovln',0,.8]],[.7,.85]);p.tune(12,T1.split(' | ').slice(12).join(' | '),[['vla',0,.7],['vln',0,.44]],[.75,.95]);
 p.tune(24,T1,[['hn',-1,.8],['vla',0,.4],['vln',1,.34]],[.85,1.05]);
 p.tune(24,'G5:3 F#5:3 E5:3 D5:3 | E5:3 D5:3 E5:3 G5:3 | G5:3 F5:3 G5:3 Eb5:3 | Ab5:3 G5:3 Ab5:3 Eb5:3 | G#5:3 F#5:3 G#5:3 B5:3 | B5:3 G#5:3 B5:3 E5:3',[['vln',0,.5]],[.7,1.05]);
 p.tune(48,'E5:3 | E5:2 F5:1 | E5:3 | C5:3 | F5:3 | F5:2 G5:1 | A5:3 | F5:3 | F#5:3 | F#5:2 G5:1 | A5:3 | D#5:3',[['vln',0,.72],['vln',1,.4],['hn',-1,.85],['tpt',0,.4]],[1,1.1]);
 p.tune(60,'C5:3 | B4:3 | A4:3 | F#4:3',[['cl',0,.6],['vla',0,.5]],[.95,.6]);
 // an organ, then brass, knocking as each chord turns over
 blk(p,12,'C4+Eb4+Ab4:12 B3+D#4+G#4:12 B3+E4+G#4:12',[['organ',0,.3,{lp:1800}]],[.5,.8]);
 blk(p,24,'G3+B3+E4:12 G3+C4+E4:12 G3+C4+Eb4:12 Ab3+C4+Eb4:12 G#3+B3+D#4:12 G#3+B3+E4:12 A3+C4+E4:12 A3+C4+F4:12 A3+B3+D#4+F#4:12 A3+C4+D#4+F#4:12',[['organ',0,.34,{lp:3200}],['choir',0,.44]],[.55,1.1],{atk:.2});
 [24,28,32,36,40,44,48,52,56].forEach((b,i)=>{const c=p.chordAt(b).c,t=p.tones(c,48,64);[0,2,3].forEach(x=>t.slice(0,3).forEach(m=>p.note(x?'hnst':'tbnst',p.at(b,x),0,m,(x?.4:.62)*(.75+.05*i))))});
 blk(p,48,'A2+E3:12 F2+C3:12 B2+F#3:12',[['tbn',0,.5]],[.95,1.05],{atk:.08});p.tune(48,'A1:12 F1:12 B1:12',[['tuba',0,.55]],[.95,1.05]);
 p.boom(p.at(0),.45,{m:40});p.boom(p.at(24),.6,{m:40});p.boom(p.at(48),.85,{m:45});p.crash(p.at(48),.28);p.swell(p.at(24),.2,'M');p.swell(p.at(48),.42,'L');p.roll(p.at(46),p.at(48)-.05,40,[.1,.5]);
}};
