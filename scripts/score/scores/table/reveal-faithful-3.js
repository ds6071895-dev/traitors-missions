// "...a FAITHFUL." After the blow, a lullaby for the wrong person: women's voices, a harp, a line that sinks by one step for every person in the room.
const {riff,blk}=require('./_kit');
module.exports={id:'reveal-faithful-3',kind:'hit',key:'Em',bpm:72,meter:3,bars:5,hit:0,lead:.05,tail:1.9,title:'A Faithful (Lament)',scene:'reveal',write(p){p.level=.88;
 p.harmony(0,[['F#dim7',.667],['Em',.667],['B/D#',.667],['Em/D',.667],['C#m7b5',.667],['Cmaj7',.833],['Em',.833]]);
 const h=p.at(0);p.boom(h,1.5,{m:40});p.crash(h,.65);p.note('_gong',h,0,50,.6);p.note('bells',h,0,52,.8);
 for(const[i,n,g]of[['organ',42,.5],['organ',54,.5],['organ',60,.5],['organ',63,.5],['organ',69,.5],['organ',75,.4],['tuba',30,.8],['cb',30,.8],['tbn',42,.8],['tbn',48,.8],['tbn',51,.7],['hn',57,.8],['hn',60,.7],['hn',63,.8],['choir',57,.7],['choir',60,.7],['choir',63,.7],['choir',66,.7],['choir',72,.6],['vln',78,.6],['vln',81,.6],['vln',87,.5]])p.note(i,h,.8,n,[g,g*.4],{atk:.012,rel:.9});p.note('_timp',h+.42,0,40,.6);p.note('_timp',h+.84,0,40,.34);p.note('_bd',h+.84,0,52,.4);
 // two beats a chord: B down to E
 p.tune(0,'-:2 B5:1.5 G5:.5 | F#5:1.5 B5:.5 G5:1.5 E5:.5 | E5:1.3 G5:.7 E5:1.5 D5:.5 B4:.5 G4:1.6',[['ooh',0,.74],['fl',0,.22]],[.9,.6]);
 blk(p,0,'-:2 G4+E5:2 F#4+D#5:2 G4+B4:2 G4+B4:2 E4+C5:2.5 B3+E4:1.6',[['ooh',0,.34]],[.8,.45],{atk:.2,rel:.9});
 p.tune(0,'-:2 E3:2 D#3:2 D3:2 C#3:2 C3:2.5 E2:2.2',[['vc',0,.5]],[.8,.5]);p.tune(0,'-:2 E2:2 D#2:2 D2:2 C#2:2 C2:2.5 E2:2.2',[['cb',0,.42],['subs',0,.32]],[.8,.45]);
 riff(p,'_harp',0,'. . . . E3 B3 E4 G4 D#3 B3 D#4 F#4 D3 B3 E4 G4 C#3 B3 E4 G4 C3 G3 B3 E4',.4);[['E3',12.5],['B3',12.9],['E4',13.4],['B5',14.1]].forEach(([n,x],i)=>p.note('_harp',p.at(0,x),0,n,.34-.06*i));p.note('celesta',p.at(0,14.1),0,95,.3);
 blk(p,0,'-:2 G3+B3:2 F#3+B3:2 G3+B3:2 G3+B3:2 G3+B3:2.5 G3+B3:1.8',[['vla',0,.3]],[.8,.4],{atk:.4,rel:1});
}};
