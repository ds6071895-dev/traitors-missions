// "...a TRAITOR." The Traitors' own music-box tune, dropped three octaves into trombones and horns, and marched over them.
const {riff,blk}=require('./_kit');const {tr,THEMES}=require('../../orch');
module.exports={id:'reveal-traitor-1',kind:'hit',key:'Cm',bpm:76,bars:4,hit:0,lead:.05,tail:1.8,title:'A Traitor (Brass)',scene:'reveal',write(p){
 p.harmony(0,[['Cm',1.25],['Ab',.25],['Fm',.25],['G7',.25],['Ab',.25],['Cm',1.75]]);p.level=.84;
 const h=p.at(0);p.boom(h,1.4,{m:48});p.crash(h,.75);p.note('_anvil',h,0,60,.6);p.note('bells',h,0,60,.9);
 // one enormous C minor, then it steps back half a pace to let the tune through
 for(const[i,n,g]of[['tuba',36,.9],['cb',36,.8],['tbn',43,.8],['tbn',48,.8],['tbn',51,.6],['hn',60,.8],['hn',63,.7],['tpt',67,.5],['tpt',72,.5],['choir',48,.6],['choir',55,.6],['choir',60,.6],['choir',63,.6],['vc',36,.7]])p.note(i,h,2*p.q-.1,n,[g,g*.62],{atk:.015,rel:.5});
 const T=tr(THEMES.traitors,-19); // C4 G3 Ab3 G3 Eb3 F3 D3 Eb3 C3
 p.tune(0,'-:2 '+T,[['hn',0,.95],['tbn',0,.8]],[1,1.05]);p.tune(0,'-:2 '+T,[['vc',0,.7],['choir',0,.55]],[1,1]);
 blk(p,0,'-:2 G3+C4+Eb4:3 Ab3+C4+Eb4:1 Ab3+C4+F4:1 G3+B3+F4:1 Ab3+C4+Eb4:1',[['choir',0,.6],['vla',0,.5]],[.8,.9],{atk:.08,rel:.3});p.tune(0,'-:2 C2:3 Ab1:1 F2:1 G1:1 Ab1:1',[['cb',0,.8],['tuba',0,.6],['subs',0,.7]],1,{});
 p.drum('_bd',0,2,'........X..xX.x.X...X...X...X...',.6,{m:55});p.drum('taiko',0,2,'........X..xX.x.X.x.X.x.X.x.X.xx',.6,{m:38});p.drum('_timp',0,2,'........X...X...X.......X.......',.5,{m:43});
 riff(p,[['vlasp',0,.8],['vlnsp',1,.7]],.5,'C5 G4 Ab4 G4 Eb4 G4 C5 G4 C5 G4 Ab4 G4 C5 Ab4 Eb4 C4 F4 Ab4 C5 Ab4 B4 G4 F4 D4 C5 Ab4 Eb4 Ab4',.7,{div:4});
 // the last note of it is the grave
 const e=p.at(2,1);p.boom(e,1.1,{m:48});p.crash(e,.45);for(const[i,n,g]of[['tuba',36,.85],['cb',36,.8],['tbn',43,.75],['tbn',48,.75],['hn',55,.7],['hn',60,.65],['choir',48,.6],['choir',55,.55],['choir',60,.5],['vc',36,.7]])p.note(i,e,1.9,n,[g,g*.15],{atk:.02,rel:3});p.note('subs',e,3,36,[.7,.04],{atk:.02,rel:1.5});
 // and somewhere, tiny, the box plays on
 ['C7','G6','Ab6','G6','Eb6'].forEach((n,i)=>p.note('mbox',p.at(3,[0,1,1.5,2,3][i]),0,n,.5-.07*i));
}};
