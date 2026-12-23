// It could go either way, so it does: D minor in the left hand, A flat in the right, as far apart as two chords can be, changing places faster and faster.
const {riff,blk}=require('./_kit');const {NOTE}=require('../../orch');
module.exports={id:'count-1',kind:'build',key:'Dm',bpm:138,bars:10,hit:6,title:'Either Way',scene:'count',write(p){p.level=.84;
 const alt=(n,l)=>Array.from({length:n},(_,i)=>[i%2?'Ab':'Dm',l]);p.harmony(0,[...alt(2,1),...alt(4,.5),...alt(8,.25),['D5',4]]);
 // left: strings on D minor. right: brass on A flat. each entry is a little harder than the one before
 const L=(b,x,d,g)=>{['D3','F3','A3','D4'].forEach(n=>p.note(n<'E'&&n[1]==='3'?'vc':'vla',p.at(b,x),d*p.q-.03,NOTE(n),g*.55,{atk:.03,rel:.15,pan:-.75}));['F4','A4','D5'].forEach(n=>p.note('vln',p.at(b,x),d*p.q-.03,NOTE(n),g*.55,{atk:.03,rel:.15,pan:-.8}));for(let i=0;i<d*4;i++)p.note('vlasp',p.at(b,x+i/4),.1,[62,65,69,65][i%4],g*(i%4?.6:.95),{pan:-.7});p.note('taiko',p.at(b,x),0,36,g*.62,{pan:-.6});p.note('_logL',p.at(b,x),0,60,g*.8,{pan:-.8})};
 const R=(b,x,d,g)=>{['Ab2','Eb3','C4'].forEach(n=>p.note(n==='C4'?'hn':'tbn',p.at(b,x),d*p.q-.03,NOTE(n),g*.62,{atk:.03,rel:.15,pan:.75}));['Eb4','Ab4'].forEach(n=>p.note('hn',p.at(b,x),d*p.q-.03,NOTE(n),g*.55,{atk:.03,rel:.15,pan:.7}));for(let i=0;i<d*4;i++)p.note('vcsp',p.at(b,x+i/4),.1,[56,60,63,60][i%4],g*(i%4?.6:.95),{pan:.75});p.note('taiko',p.at(b,x),0,42,g*.62,{pan:.6});p.note('_logH',p.at(b,x),0,60,g*.8,{pan:.8})};
 L(0,0,4,.42);R(1,0,4,.48);L(2,0,2,.56);R(2,2,2,.6);L(3,0,2,.66);R(3,2,2,.72);for(const b of[4,5]){L(b,0,1,.9);R(b,1,1,.9);L(b,2,1,.9);R(b,3,1,.9)}
 // in the middle the thing they are fighting over: one clock, one note
 p.drum('_claves',0,6,'x...x...x...x...',[.4,.7]);p.note('vlntr',p.at(0),p.barLen*4,81,[.08,.5],{atk:.8,rel:.1,pan:0});p.note('vlntr',p.at(4),p.barLen*2-.04,81,.55,{atk:.05,rel:.08,pan:0});p.note('vlntr',p.at(4),p.barLen*2-.04,80,.42,{atk:.05,rel:.08,pan:0});
 p.note('subs',p.at(0),p.barLen*4,38,[.26,.5],{atk:.4,rel:.1});p.note('cb',p.at(0),p.barLen*4,38,[.3,.6],{atk:.4,rel:.1});blk(p,4,'D2:8',[['cb',0,.66],['subs',0,.55],['tuba',0,.4]],1,{atk:.04,rel:.08});
 p.drum('_snare',3,1,'o.o.o.o.oooooxxx',[.3,.7]);p.drum('_snare',4,2,'XoooXoooXoooXoox',.8);p.drum('_bd',0,4,'X...............',[.36,.5],{m:55});p.drum('_bd',4,2,'X.......X.......',.5,{m:55});p.roll(p.at(4),p.at(6)-.03,38,[.4,.46]);p.swell(p.at(6)-.03,.5,'L');
 p.level=1.08;const h=p.at(6);p.boom(h,1.2,{m:38});p.crash(h,.5);for(const[i,n,g]of[['cb',38,.8],['vc',38,.7],['vc',45,.6],['tbn',50,.65],['tbn',45,.6],['hn',57,.65],['hn',62,.6],['vla',62,.5],['vln',69,.5],['choir',50,.5],['choir',57,.5],['tuba',38,.6]])p.note(i,h,1.9,n,[g,g*.2],{atk:.02,rel:2.8});p.note('subs',h,3,38,[.6,.05],{atk:.01,rel:1.4});
 p.drum('_claves',7,3,'x...x...x...x...',[.34,.08]);p.note('vlntr',p.at(6),p.barLen*3.4,81,[.3,.02],{atk:.4,rel:1,pan:0});
}};
