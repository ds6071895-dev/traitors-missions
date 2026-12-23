// Good Morning, My Lords: the castle's tune at double time as a brass fanfare, quite sure of itself, arriving on D major.
// The low strings add a B flat to that, very quietly, and leave it there.
const{run}=require('./_kit');
module.exports={id:'open-2',kind:'hit',key:'Dm',bpm:104,bars:6,hit:0,lead:.05,title:'Good Morning, My Lords',write(p){
 p.harmony(0,[['Dm',1],['Bb',1],['F',1],['C',.5],['A/C#',.5],['D',1],['Bb/D',1]]);
 p.boom(p.at(0),.85,{m:38,sub:26,gong:.6});p.crash(p.at(0),.38);
 const f='D5:1.5 E5:.5 F5:1 E5:.5 D5:.5 | F5:1.5 G5:.5 F5:1 D5:1 | A5:1.5 G5:.5 F5:1 A5:1 | G5:1.5 E5:.5 E5:.5 C#5:.5 A4:1';
 p.tune(0,f,[['tpt',0,.95],['hn',-1,1],['vln',0,.6],['tbn',-2,.5]],[1,1.1]);p.tune(0,'A4:2 A4:2 | Bb4:2 Bb4:2 | C5:2 C5:2 | C5:2 E4:2 | D4:4',[['tpt',0,.4],['hn',-1,.6],['choir',0,.4]],[.9,1]);
 p.tune(0,'D2:2 A2:2 | Bb1:2 F2:2 | F2:2 A2:2 | C2:2 C#2:2',[['cb',0,.6],['tuba',0,.55],['vc',1,.5]],1);p.tune(0,'D2:2 D2:2 | Bb1:2 Bb1:2 | F1:2 F1:2 | C2:2 C#2:2',[['subs',0,.55]],1);
 p.ost('vlasp',0,4,'0121 3121 0121 3123',.75,{div:4,lo:57});p.ost('vlnsp',0,4,'0121 3121',.5,{div:4,lo:74});p.drum('_snare',0,4,'X.xxx.x.X.xxxxxx',[.5,.62],{div:4});p.drum('_timp',0,4,'X.x.',.5,{div:1,m:38});p.drum('_bd',0,4,'X.x.',.28,{div:1,m:56});p.note('_swellM',p.at(4)-p.pk.Median,0,60,.3);
 // D, wide open
 p.boom(p.at(4),.8,{m:38,sub:26,gong:.5});p.crash(p.at(4),.4);for(const[i,m,g]of[['tpt',78,.55],['tpt',74,.5],['hn',62,.7],['hn',66,.6],['tbn',50,.6],['tbn',57,.6],['tuba',38,.55],['vln',86,.5],['vln',78,.45],['vla',66,.5],['choir',62,.4],['choir',69,.4],['choir',78,.34]])p.note(i,p.at(4),1.05*p.barLen,m,[g,g*.35],{atk:.03,rel:1.6});
 p.note('cb',p.at(4),1.9*p.barLen,38,[.6,.1]);p.note('subs',p.at(4),1.9*p.barLen,26,[.55,.05]);run(p,'_harp',p.at(4),.04,[38,45,50,54,57,62,66,69,74,78,81,86],[.3,.46]);p.note('bells',p.at(4),0,62,.6);
 // ...B flat
 p.note('vc',p.at(5)-.3,1.1*p.barLen,46,[.08,.4],{atk:.9,rel:1.8});p.note('vla',p.at(5)-.3,1.1*p.barLen,53,[.05,.26],{atk:.9,rel:1.8});p.tune(5,'-:1 A5:.5 Bb5:.5 A5:2',[['celesta',1,.34]],1);
}};
