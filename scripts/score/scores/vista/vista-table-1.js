// Down the length of the great hall: a French overture for a hanging. Dotted rhythms, drums, brass in black.
const K=require('../fire/_kit');
module.exports={id:'vista-table-1',kind:'vista',to:'table',key:'Cm',bpm:96,bars:8,title:'The Hall Is Waiting',write(p){K.mix(p,{_bd:.52,_snare:2,tbn:.85,hn:1.1,tpt:1.1,vln:1.1});
 p.harmony(0,[['Cm',1],['G/B',1],['Bbm',1],['F7/A',1],['Fm/Ab',1],['Cm/G',1],['D7/F#',.5],['G',.5],['Cm',1]]);
 p.boom(p.at(0),1,{m:36,sub:36});p.crash(p.at(0),.3);p.bass(0,8,[.5,.52],{lo:31,inst:['cb','tuba'],note:{atk:.05}});
 K.vox(p,0,'C3,G3,Eb4:4 D3,G3,D4:4 Db3,F3,Db4:4 C3,F3,Eb4:4 C3,F3,C4:4 C3,G3,C4:4 C3,F#3,D4:2 B2,G3,D4:2 C3,G3,Eb4:4',[['tbn',0,.46,{},[0,1]],['hn',0,.5,{},[1,2]]],[.9,1.05]);
 const top='G5:1.75 G5:.25 Ab5:1.75 G5:.25 | D5:3.75 G5:.25 | F5:1.75 F5:.25 Gb5:1.75 F5:.25 | C5:2.75 Eb5:.25 F5:.75 G5:.25 | Ab5:1.75 G5:.25 F5:1.75 C6:.25 | Eb5:1.75 F5:.25 G5:1.75 C6:.25 | C6:1.75 A5:.25 B5:1.75 G5:.25 | C6:3.5';
 p.tune(0,top,[['vln',0,.62],['vla',-1,.36],['tpt',0,.3]],[.9,1.1]);p.ost('vlasp',2,5,'0121 2321',[.2,.48],{div:4,lo:'C4'});
 p.drum('_bd',0,7,'X.....xx.X......X'.slice(0,16),[.52,.62],{m:52});p.drum('_snare',0,7,'x..xx..xx..xxxxx',[.12,.26]);p.drum('_timp',0,1,'x.....xx x.......',.36,{m:36,div:4});p.pad('choir',3,5,[.16,.5],{lo:'G3',hi:'Eb5',n:4});
 p.roll(p.at(6),p.at(7)-.05,43,[.1,.5]);p.crash(p.at(7),.4);p.boom(p.at(7),1.05,{m:36,sub:36});p.note('bells',p.at(7),0,'C4',.34);p.note('organ',p.at(7),p.barLen,'C3',.4);p.note('organ',p.at(7),p.barLen,'G3',.34);
}};
