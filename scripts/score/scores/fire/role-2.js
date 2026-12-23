// The card, the other way: something glitters, a corridor of tremolo, then the floor opens on a chord that could be either.
const K=require('./_kit');
module.exports={id:'role-2',kind:'build',key:'Em',bpm:132,bars:11,hit:7,meter:4,title:'What You Are',scene:'role',write(p){K.mix(p,{_bd:.6,_harp:.7,_bow:1.6,_belltree:1.6});
 p.harmony(0,[['Em',2],['C/E',2],['Am6/E',1],['B7/E',2],['Cmaj7/E',2],['Em',2]]);
 K.drone(p,'cb',0,7,'E2',[.26,.56]);K.drone(p,'subs',0,7,'E1',[.3,.56]);p.note('_bow',p.at(0),0,60,.16);
 // fourteen seconds of one line, upwards, in every string at once
 p.tune(0,'B4:4 | B4:4 | C5:4 | E5:4 | F#5:4 | F#5:4 | F#5:4',[['vlntr',0,.5]],[.2,1]);p.tune(2,'G5:4 | G5:4 | A5:4 | A5:4 | A5:4',[['vlntr',0,.5],['vln',0,.3]],[.35,1]);p.pad('vlntr',5,2,.5,{lo:'B5',hi:'D#6',n:2});
 p.ost('_harp',0,5,'0246 7531',[.24,.5],{div:4,lo:'B2'});p.ost('_harp',5,2,'0246 7531',.5,{div:4,lo:'B2'});p.ost('celesta',2,5,'1.3. 2.4.',[.2,.4],{div:4,lo:'B4'});
 p.tune(1,'-:2 E3:1 F#3:1 | G3:4 | -:2 G3:1 A3:1 | C4:4',[['hn',0,.56],['vc',0,.4]],[.7,1.1]);K.vox(p,5,'E3,B3,D#4,A4:4 E3,B3,D#4,A4:4',[['hn',0,.5,{},[1,2,3]],['choir',0,.5],['tbn',0,.4,{},[0,1]]],1);p.pad('choir',2,3,[.08,.42],{lo:'E4',hi:'C5',n:3});
 K.pulse(p,'vcsp',3,2,'0.0.0.0.',[.3,.54],{div:4,lo:40});K.pulse(p,'vcsp',5,2,'0000 0000',.6,{div:4,lo:40});p.drum('_bd',5,2,'X...x...',.62,{m:54});p.drum('taiko',5,2,'x.x.X.xx',.4,{m:40,spread:.5});K.heart(p,p.at(0),.4);K.heart(p,p.at(2),.46);K.heart(p,p.at(4),.54);p.roll(p.at(4),p.at(5),40,[.05,.4]);p.roll(p.at(5),p.at(7)-.03,40,[.4,.42]);p.swell(p.at(7)-.03,.36,'M');
 p.boom(p.at(7),1.1,{m:40,sub:28});p.crash(p.at(7),.4);p.note('_belltree',p.at(7)+.05,0,60,.2);K.vox(p,7,'E3,B3,C4,G4:8 E3,B3,E4,G4:8',[['choir',0,.6],['organ',0,.3,{lp:2500}],['hn',0,.5,{},[0,1,3]]],[1,.1]);p.tune(7,'E6:8 | B5:8',[['vln',0,.4]],[1,.1]);p.bass(7,4,[.6,.1],{lo:28,inst:['cb','tuba']});K.run(p,'_harp',p.at(8,2),'C6','E3','E G B C',1.9,[.5,.2]);p.tune(9,'B5:1 G5:1 E5:2',[['celesta',0,.3]],[.9,.5]);
}};
