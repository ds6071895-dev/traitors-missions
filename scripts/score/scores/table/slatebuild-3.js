// Something heavy being dragged up from the cellar: tubas and trombones a semitone apart, kettledrums in threes, a ratchet.
const {riff,blk}=require('./_kit');
module.exports={id:'slatebuild-3',kind:'build',key:'Cm',bpm:112,meter:3,bars:9,hit:5,title:'Turn It Over (Iron)',scene:'slate',write(p){p.level=.84;
 p.harmony(0,[['Cm',1],['Db/C',1],['Dm7b5/C',1],['G7b9',2],['C5',4]]);
 blk(p,0,'C2:3 C2:3 C2:3',[['tuba',0,.75],['cb',0,.8],['subs',0,.6]],[.45,.9],{atk:.15,rel:.2});blk(p,0,'G2+Eb3:3 Ab2+F3:3 Ab2+D3:3',[['tbn',0,.7]],[.35,.95],{atk:.2,rel:.2});blk(p,1,'Db4+F4:3 D4+Ab4:3',[['hn',0,.55]],[.4,.95],{atk:.25,rel:.2});
 blk(p,3,'G1:6',[['tuba',0,.75],['cb',0,.75],['subs',0,.6]],1,{atk:.05,rel:.08});blk(p,3,'G2+Ab2+D3:6',[['tbn',0,.64]],[.97,1.04],{atk:.05,rel:.08});blk(p,3,'B3+F4+Ab4:6',[['hn',0,.62]],[.97,1.04],{atk:.05,rel:.08});
 riff(p,'vcsp',0,'C2! C2 Eb2 C2 G2 C2 | Db2! C2 F2 C2 Ab2 C2 | D2! C2 F2 C2 Ab2 D3',[.6,.9]);riff(p,[['vcsp',0,1],['vlasp',1,.8]],3,'G2! G2 Ab2 G2 B2 G2 D3! B2 Ab2 G2 F2 G2',.95,{div:4,times:2});
 p.drum('_timp',0,2,'X.x X.x x.x',[.42,.6],{div:3,m:48});p.drum('_timp',2,1,'X.x Xxx Xxx',.66,{div:3,m:48});p.drum('_timp',3,2,'Xxx Xxx Xxx',.68,{div:3,m:43});p.drum('_bd',0,3,'X.....',[.4,.55],{div:2,m:54});p.drum('_bd',3,2,'X.x.x.',.56,{div:2,m:56});p.drum('_anvil',1,2,'....x.',[.2,.4],{div:2});p.drum('_anvil',3,2,'x...x.',.5,{div:2});p.drum('_brake',3,2,'..x...',.45,{div:2});
 p.note('_ratchet',p.at(0,1),0,60,.35);p.note('_ratchet',p.at(2),0,60,.5);p.note('_ratchet',p.at(3,1),0,60,.6);p.note('_ratchet',p.at(4,1),0,60,.6);blk(p,2,'F5+Ab5:3 G5+Ab5:6',[['vlntr',0,.5]],[.4,1.05],{atk:.4,rel:.08});p.swell(p.at(5)-.02,.45,'M');
 p.level=1.08;const h=p.at(5);p.boom(h,1.1,{m:48,gong:.7});p.note('_anvil',h,0,60,.7);p.note('_brake',h,0,60,.6);p.note('_snare',h,0,60,.9);for(const[i,n]of[['tbnst',36],['tbnst',43],['tbnst',48],['hnst',55],['hnst',60],['vcsp',36],['cbsp',36],['tptst',67]])p.note(i,h,.3,n,1);p.note('tuba',h,1.4,36,[.8,.15],{atk:.02,rel:1.8});p.note('subs',h,1.8,36,[.6,.05],{atk:.01,rel:1});
 p.note('cb',h+.1,4,36,[.45,.03],{atk:.3,rel:1.5});p.note('vlntr',h+.1,3.8,79,[.22,.02],{atk:.4,rel:1.4});p.note('_timp',p.at(6),0,48,.3);p.note('_timp',p.at(7),0,48,.16);
}};
