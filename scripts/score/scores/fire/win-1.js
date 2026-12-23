// The Faithful win: the light goes on.
const K=require('./_kit');
module.exports={id:'win-1',kind:'hit',key:'D',bpm:112,bars:6,hit:0,lead:.05,title:'Faithful!',scene:'win',write(p){K.mix(p,{_bd:0.7,_harp:0.9,all:0.86});
 p.harmony(0,[['D',2],['G/D',1],['D/F#',1],['Gadd9',1],['D',1]]);p.boom(p.at(0),1.1,{m:38,sub:26,gong:.6});p.crash(p.at(0),.56);p.crash(p.at(2),.2);
 K.vox(p,0,'D3,A3,D4,F#4,A4:8 D3,B3,D4,G4,B4:4 F#3,A3,D4,F#4,A4:4 G3,B3,D4,A4:4 D3,A3,D4,F#4:4',[['choir',0,.6,{atk:.03}],['hn',0,.5,{atk:.03},[1,2,3]],['tbn',0,.44,{atk:.03},[0,1]]],[1.05,.1]);p.bass(0,6,[.6,.1],{lo:26,inst:['cb','tuba']});
 // the tune's first five notes, trumpets, then the violins let them go
 p.tune(0,'D5:1.5 E5:.5 F#5:2 | A5:4 | B5:1.5 A5:.5 G5:2 | F#5:4 | D5:2 E5:2 | F#5:4',[['tpt',0,.44],['vln',0,.6],['vln',1,.36]],[1.05,.1]);p.ost('vlasp',0,3,'0121 2321',[.56,.1],{div:4,lo:'D4'});K.run(p,'_harp',p.at(0)+1.3,'D3','D6','D E F# A B',1.25,[.4,.6]);
 [[0,'D5'],[1,'A4'],[2,'B4'],[3,'F#4'],[4,'D5']].forEach(([b,n],i)=>p.note('bells',p.at(b),0,n,.4-.06*i));p.drum('_bd',0,2,'....x.x. x...x...',[.6,.24],{m:57});p.drum('_timp',0,2,'....x.x. x.......',[.4,.2],{m:38});p.note('_belltree',p.at(4),0,60,.1);
}};
