// The Wise One stands, and the vote is worth nothing. Every bell in the glen; brass climbing through A flat and B flat to a C major nobody was expecting.
const {riff,blk}=require('./_kit');
module.exports={id:'overrule-1',kind:'hit',key:'C',bpm:80,bars:4,hit:0,lead:.05,tail:1.8,title:'The Wise One Speaks',scene:'overrule',write(p){p.level=.8;
 p.harmony(0,[['Cm',.75],['Ab',.75],['Bb',.5],['C',2]]);
 const h=p.at(0);p.boom(h,1.4,{m:48});p.crash(h,.7);p.note('_gong',h,0,50,.7);
 // chords like pillars
 blk(p,0,'C2:3 Ab1:3 Bb1:2',[['cb',0,.8],['tuba',0,.75],['subs',0,.65]],[1,1],{atk:.03,rel:.3});blk(p,0,'C3+G3+C4:3 Ab2+Eb3+C4:3 Bb2+F3+D4:2',[['tbn',0,.7]],[1,1.05],{atk:.03,rel:.3});blk(p,0,'G3+C4+Eb4+G4:3 Ab3+C4+Eb4+Ab4:3 Bb3+D4+F4+Bb4:2',[['choir',0,.7],['organ',0,.36]],[1,1.05],{atk:.04,rel:.3});
 // the call: horns and trumpets, a fifth, an octave, and one step past it
 p.tune(0,'C4:1 G4:1.5 F4:.25 G4:.25 | Ab4:1.5 G4:.25 Ab4:.25',[['hn',0,.9]],1,{});p.tune(0,'C4:1 G4:1.5 F4:.25 G4:.25 Ab4:1.5 Bb4:.5 C5:1 D5:1 F5:1',[['tpt',0,.62],['vln',1,.6]],[1,1.1]);p.tune(1,'-:2 D4:1 F4:1',[['hn',0,.9]],1);
 // bells: change-ringing, running down the scale and starting again
 'C5 Bb4 Ab4 G4 F4 Eb4 C5 Bb4 G4 Ab4 F4 Eb4 D5 C5 Bb4 F4'.split(' ').forEach((n,i)=>p.note('bells',p.at(0,i/2),0,n,i%4?.62:.95,{pan:(i%6)/5*1.2-.6}));'E5 D5 C5 B4 G4 E4 C5 G4 E4 C4'.split(' ').forEach((n,i)=>p.note('bells',p.at(2,i*.5+i*i*.02),0,n,.95-.08*i,{pan:(i%6)/5*1.2-.6}));
 p.ost('vlnsp',0,2,'0123 4321',[.5,.8],{div:4,lo:67});p.drum('_timp',0,2,'X.....x.....X.....x...X.x.X.x.xx',.6,{m:48});p.roll(p.at(1.5),p.at(2)-.03,46,[.2,.6]);p.swell(p.at(2)-.02,.5,'M');
 // and the light comes in
 const e=p.at(2);p.boom(e,1.3,{m:48});p.crash(e,.65);p.note('_belltree',e,0,60,.5);for(const[i,n,g,k=.12]of[['cb',36,.8],['tuba',36,.75],['tbn',43,.7],['tbn',48,.7],['hn',60,.8],['hn',64,.75],['hn',67,.7],['tpt',72,.5],['tpt',76,.5],['choir',55,.7],['choir',60,.7],['choir',64,.7],['choir',67,.7],['choir',76,.6],['vln',79,.6],['vln',88,.5],['organ',48,.4],['organ',60,.4],['organ',64,.4],['organ',67,.4]])p.note(i,e,3.2,n,[g,g*k],{atk:.03,rel:2.6});p.note('subs',e,4,36,[.7,.06],{atk:.02,rel:1.6});
}};
