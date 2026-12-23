// Seven seconds for one slate: strings hammering one note, up a semitone, up a semitone, then stuck.
const {riff,blk}=require('./_kit');
module.exports={id:'slatebuild-1',kind:'build',key:'Am',bpm:132,bars:7,hit:4,title:'Turn It Over (Strings)',scene:'slate',write(p){p.level=.84;
 p.harmony(0,[['Am',.5],['F/A',.5],['D7/A',.5],['Em/A',.5],['E7b9',2],['A5',3]]);
 const top='E4! E4 E4 E4 E4! E4 E4 E4 F4! F4 F4 F4 F4! F4 F4 F4 | F#4! F#4 F#4 F#4 F#4! F#4 F#4 F#4 G4! G4 G4 G4 G4! G4 G4 G4',ed='G#4! G#4 F4 G#4 G#4! G#4 F4 G#4 G#4! G#4 F4 G#4 G#4! F4 G#4 B4';
 riff(p,[['vlasp',0,1],['vlnsp',1,.8]],0,top,[.36,.8],{div:4});riff(p,[['vlasp',0,1],['vlnsp',1,.9]],2,ed,.86,{div:4,times:2});
 riff(p,[['vcsp',0,1],['cbsp',-1,.9]],0,'A2! . . A2 . . A2 . A2! . . A2 . A2 A2 . | A2! . . A2 . . A2 . A2! . A2 A2 . A2 A2 A2',[.5,.85],{div:4});riff(p,[['vcsp',0,1],['cbsp',-1,.9]],2,'E3! . E3 E3 . E3 E3 . E3! . E3 E3 E3 . E3 E3',.92,{div:4,times:2});
 blk(p,0,'C4+E4:2 C4+F4:2 C4+F#4:2 B3+G4:2',[['vlntr',1,.4]],[.3,.9],{atk:.2});blk(p,2,'D5+F5+G#5+B5:8',[['vlntr',0,.5]],[.98,1.04],{atk:.05,rel:.08});blk(p,2,'E3+G#3+D4:8',[['hn',0,.55]],[.96,1.05],{atk:.06,rel:.08});p.bass(0,2,[.4,.65],{lo:33});blk(p,2,'E2:8',[['cb',0,.7],['subs',0,.6]],1,{atk:.05,rel:.08});
 p.drum('_snare',0,2,'x...o.x.x...oox. x..oo.x.x.ooxoxo',[.4,.85]);p.drum('_snare',2,2,'XoxoXoxoXoxoXxxx',.95);p.drum('_claves',0,4,'x.x.x.x.x.x.x.x.',[.3,.5]);p.drum('_bd',0,2,'X.......X...x...',[.36,.5],{m:58});p.drum('_bd',2,2,'X...x...X...x...',.52,{m:58});p.drum('_timp',2,2,'X...x...X...x.x.',.55,{m:40});p.swell(p.at(4)-.02,.4,'M');
 // short and dry: a slate slapped on a table
 p.level=1.08;const h=p.at(4);p.boom(h,1,{m:45,gong:.4});p.note('_snare',h,0,60,1.2);p.note('_anvil',h,0,60,.4);p.note('_crashm',h,0,60,.4);for(const[i,n]of[['tbnst',45],['tbnst',52],['hnst',57],['hnst',64],['tptst',69],['vlasp',69],['vlnsp',81],['vcsp',45],['cbsp',33]])p.note(i,h,.25,n,.95);p.note('subs',h,1.6,33,[.6,.05],{atk:.01,rel:1});
 p.note('vc',h+.1,3.6,45,[.42,.03],{atk:.3,rel:1.5});p.note('cb',h+.1,3.6,33,[.42,.03],{atk:.3,rel:1.5});p.note('vlntr',h+.1,3.6,76,[.24,.02],{atk:.4,rel:1.4});
}};
