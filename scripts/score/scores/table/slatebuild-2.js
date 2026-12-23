// The count speeding up inside the same beat: ones, twos, threes, fours. Wood and plucked string only, dry as a bone.
const {riff,blk}=require('./_kit');
module.exports={id:'slatebuild-2',kind:'build',key:'Gm',bpm:160,bars:9,hit:5,title:'Turn It Over (Bones)',scene:'slate',write(p){p.level=.84;
 p.harmony(0,[['Gm',1],['Eb',1],['Cm',1],['D7b9',2],['G5',4]]);
 const W=[['marimba',0,1],['xylo',1,.55],['vlapz',0,.8],['vlnpz',1,.7]];
 riff(p,W,0,'D4! G4 Bb4 D4',[.5,.55],{div:1});riff(p,W,1,'Eb4! G4 Bb4 G4 Eb4! G4 Bb4 G4',[.56,.64],{div:2});riff(p,W,2,'Eb4! G4 C5 G4! C5 Eb5 C5! G4 C5 Eb5! C5 G4',[.64,.76],{div:3});
 riff(p,W,3,'F#4! A4 C5 Eb5 C5! A4 C5 Eb5 F#4! A4 C5 Eb5 C5! A4 C5 Eb5',.8,{div:4,times:2});
 riff(p,[['vcpz',0,1],['cbpz',0,.8]],0,'G2! . . . G2 . . . | Eb2! . . . Eb2 . Eb2 . | C2! . C2 . C2 . C2 C2',[.8,1],{div:2});riff(p,[['vcpz',0,1],['cbpz',0,.8],['vcsp',0,.6]],3,'D2! D2 D2 D2 D2! D2 D2 D2',1,{div:2,times:2});
 p.drum('_claves',0,1,'x.......x.......',.6);p.drum('_claves',1,1,'x...x...x...x...',.65);p.drum('_logH',2,1,'x..x..x..x..',.8,{div:3});p.drum('_logH',3,2,'x.xxx.xxx.xxx.xx',.85);p.drum('_logL',0,5,'X.......X.......',[.7,1]);p.drum('_logL',3,2,'..x...x...x...x.',.7);p.drum('_bd',0,3,'X...............',[.4,.5],{m:58});p.drum('_bd',3,2,'X...x...X...x...',.44,{m:60});p.drum('taiko',3,2,'X..x..x.X..x..x.',.55,{m:40});
 p.bass(0,3,[.3,.55],{lo:36});blk(p,3,'D2:8',[['cb',0,.65],['subs',0,.55]],1,{atk:.05,rel:.08});blk(p,2,'G5+Eb6:4 F#5+C6+Eb6:8',[['vlntr',0,.5]],[.4,1.05],{atk:.4,rel:.08});blk(p,3,'F#3+C4+Eb4:8',[['cl',0,.4]],[.95,1.05],{atk:.08,rel:.08});p.swell(p.at(5)-.02,.36,'M');
 p.level=1.08;const h=p.at(5);p.boom(h,1,{m:43,gong:.4});p.note('_claves',h,0,60,1);p.note('_logL',h,0,60,1.2);for(const[i,n]of[['marimba',55],['marimba',67],['xylo',79],['vcpz',43],['cbpz',31],['vlapz',55],['vlnpz',74],['cbsp',31],['vcsp',43],['tbnst',43],['tbnst',50]])p.note(i,h,.25,n,1);p.note('subs',h,1.6,31,[.6,.05],{atk:.01,rel:1});
 p.note('cb',h+.1,3.8,31,[.4,.03],{atk:.3,rel:1.5});p.note('vlntr',h+.1,3.6,74,[.26,.02],{atk:.4,rel:1.4});[[6,0,'D4'],[7,0,'G3'],[8,0,'D3']].forEach(([b,x,n],i)=>p.note('marimba',p.at(b,x),0,n,.45-.12*i));
}};
