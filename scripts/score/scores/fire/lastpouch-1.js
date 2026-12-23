// The last pouch: everything stops. One stroke, one low note, the ear leaning into the dark.
const K=require('./_kit');
module.exports={id:'lastpouch-1',kind:'hit',key:'Cm',bpm:60,bars:3,hit:0,lead:.05,title:'The Last Pouch',scene:'pouch',write(p){K.mix(p,{_bd:0.8,_bow:1.8,_scrape:1.6,all:0.94});
 p.harmony(0,[['Cm',1],['Db/C',1],['C5',1]]);p.boom(p.at(0),1.2,{m:36,sub:36});p.note('bells',p.at(0),0,'C4',.4);p.note('piano',p.at(0),0,'C2',.6);K.vox(p,0,'C2,C3,G3:12',[['tbn',0,.5,{atk:.02,lp:2200},[0,1,2]],['tuba',0,.4,{atk:.02},[0]]],[1,.04]);p.bass(0,3,[.6,.06],{lo:36});
 K.vox(p,0,'G4,C5,Eb5:4 Ab4,Db5,F5:4 G4,C5:4',[['choir',0,.44,{atk:.8}],['vlntr',0,.3,{atk:.8}]],[.9,.06]);p.note('_bow',p.at(0,1),0,60,.18);p.tune(1,'G5:1 F#5:.5 G5:2.5',[['solovln',0,1.4]],[.7,.2]);K.heart(p,p.at(1),.4,.3);K.heart(p,p.at(2),.24,.36);
}};
