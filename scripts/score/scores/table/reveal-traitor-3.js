// "...a TRAITOR." A black mass: full organ, bells and voices, the Traitors' tune sung as if it were scripture, over a bass that goes down where it should go up.
const {riff,blk}=require('./_kit');const {tr,THEMES}=require('../../orch');
module.exports={id:'reveal-traitor-3',kind:'hit',key:'Em',bpm:96,bars:5,hit:0,lead:.05,tail:1.9,title:'A Traitor (Black Mass)',scene:'reveal',write(p){p.level=.82;
 p.harmony(0,[['Em',1],['C',.25],['Am6',.25],['B7',.25],['C',.25],['F#m7b5',.5],['Em',2.5]]);
 const h=p.at(0);p.boom(h,1.4,{m:40});p.crash(h,.7);p.note('_gong',h,0,52,.6);
 blk(p,0,'E2+B2+E3+G3+B3+E4+G4+B4:4',[['organ',0,.5]],[1,.9],{atk:.02,rel:.25});blk(p,0,'E3+B3+E4+G4:4',[['choir',0,.72]],[1,.85],{atk:.02,rel:.3});blk(p,0,'E2+B2:4',[['tbn',0,.8]],1,{atk:.02,rel:.3});
 // the tune in E minor: E B C B G A F# G E, in voices, trumpets, organ
 p.tune(0,'-:1 '+tr(THEMES.traitors,-3),[['choir',0,.85],['tpt',0,.5],['organ',0,.45],['hn',-1,.8]],[1,1.05],{});
 blk(p,1,'G3+C4+E4:1 A3+C4+F#4:1 A3+B3+D#4:1 G3+C4+E4:1 A3+C4+E4:2',[['organ',0,.45],['choir',0,.5],['vla',0,.4]],[.9,1],{atk:.04,rel:.25});
 p.tune(0,'E2:4 C2:1 A1:1 B1:1 C2:1 F#1:2',[['cb',0,.8],['tuba',0,.6],['subs',0,.7]],1);p.tune(0,'E2:4',[['vc',0,.6]],1);
 [[0,'E4'],[1,'B4'],[4,'G4'],[5,'A4'],[6,'F#4'],[8,'C5'],[10,'E4'],[14,'E4']].forEach(([x,n])=>p.note('bells',p.at(0,x),0,n,x===0||x===10?1.2:x===14?.24:.8));
 p.drum('_timp',0,2.5,'X...X.X.X...X.X.X.X.',.55,{div:2,m:40});p.drum('_anvil',0,2.5,'..X...X...X...X...X.',.34,{div:2});p.drum('_bd',0,2.5,'X...X...X...X...X.X.',.5,{div:2,m:55});p.roll(p.at(2),p.at(2.5)-.03,47,[.2,.6]);p.swell(p.at(2.5)-.02,.4,'M');
 const e=p.at(2.5);p.boom(e,1.2,{m:40});p.crash(e,.5);blk(p,2.5,'E2+B2+E3+G3+B3+E4+B4:3.4',[['organ',0,.5]],[1,.5],{atk:.02,rel:2.4});blk(p,2.5,'E3+B3+E4+G4+B4:3.4',[['choir',0,.7]],[1,.2],{atk:.02,rel:2.8});blk(p,2.5,'E2+B2+E3:2.6',[['tbn',0,.7]],[1,.2],{atk:.02,rel:2});for(const i of['tuba','cb'])p.note(i,e,2.2,28,[.8,.1],{atk:.02,rel:2.5});p.note('subs',e,3,28,[.7,.05],{atk:.02,rel:1.5});
}};
