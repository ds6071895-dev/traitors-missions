// The rules are about to change. Harps going round the wrong way, chords sliding by tritones as though the room had been tilted.
const {riff,blk}=require('./_kit');
module.exports={id:'twistbuild-1',kind:'build',key:'Gm',bpm:104,bars:8,hit:5,title:'Something Has Changed',scene:'twist',write(p){p.level=.76;
 p.harmony(0,[['Gm',1],['Dbm',1],['Eb',.5],['A',.5],['D7b9',2],['G5',.5],['Eb/G',1],['G5',1.5]]);
 riff(p,[['_harp',0,1],['celesta',1,.6]],0,'G3 Bb3 D4 G4 Bb4 D5 G5 D5 Bb4 G4 D4 Bb3 G3 D4 G4 Bb4 | Ab3 Db4 E4 Ab4 Db5 E5 Ab5 E5 Db5 Ab4 E4 Db4 Ab3 E4 Ab4 Db5 | G3 Bb3 Eb4 G4 Bb4 Eb5 G5 Eb5 E5 C#5 A4 E4 C#4 E4 A4 C#5',[.3,.6],{div:4});
 riff(p,[['_harp',0,1],['celesta',1,.6],['vlnsp',1,.5]],3,'F#4! A4 C5 Eb5 F#5 Eb5 C5 A4 F#4! A4 C5 Eb5 F#5 Eb5 C5 A4',.68,{div:4,times:2});
 blk(p,0,'Bb3+D4+G4:4 Ab3+Db4+E4:4 Bb3+Eb4+G4:2 A3+C#4+E4:2',[['ooh',0,.62],['vla',0,.5],['hn',0,.3]],[.25,.95],{atk:.5,rel:.4});blk(p,3,'A3+C4+F#4+Eb5:8',[['choir',0,.68]],[.95,1.05],{atk:.08,rel:.1});blk(p,3,'F#3+C4+Eb4:8',[['hn',0,.6]],[.95,1.05],{atk:.08,rel:.1});
 p.tune(0,'G4:3 D5:1 | E5:3 Ab5:1 | G5:2 A5:2',[['vlntr',0,.5],['fl',0,.55]],[.4,1.1]);blk(p,3,'F#5+A5+Eb6:8',[['vlntr',0,.56]],[.97,1.05],{atk:.06,rel:.1});
 p.tune(0,'G2:4 Ab2:4 G2:2 A2:2',[['vc',0,.75],['cb',-1,.75],['subs',-1,.6]],[.35,.85]);blk(p,3,'D2:8',[['cb',0,.75],['subs',0,.6],['tuba',0,.5],['vc',0,.6]],1,{atk:.05,rel:.1});riff(p,'vcsp',2,'Eb2! . Eb2 . Eb2 . Eb2 Eb2 A2! . A2 . A2 A2 A2 A2',[.5,.85],{div:4});riff(p,'vcsp',3,'D2! . D2 D2 . D2 D2 . D2! . D2 D2 . D2 D2 D2',.9,{div:4,times:2});
 p.note('_belltree',p.at(2,2),0,60,.4);p.note('_scrape',p.at(0),0,60,.6);p.note('_bow',p.at(1),0,60,.5);p.drum('_bd',0,3,'X.......x.......',[.3,.46],{m:54});p.drum('_bd',3,2,'X..x..x.X..x..x.',.44,{m:58});p.drum('taiko',3,2,'X..x..x.X..x..x.',.5,{m:38});p.roll(p.at(2),p.at(5)-.03,50,[.05,.5]);p.swell(p.at(5)-.03,.5,'L');
 p.level=.98;const h=p.at(5);p.boom(h,1.1,{m:43});p.crash(h,.42);for(const[i,n,g]of[['cb',31,.8],['tuba',31,.6],['vc',43,.7],['vc',50,.55],['tbn',43,.6],['tbn',50,.55],['hn',55,.6],['hn',62,.55]])p.note(i,h,1.6,n,[g,g*.2],{atk:.02,rel:2.4});p.note('subs',h,3,31,[.6,.05],{atk:.01,rel:1.4});
 // what is left is almost pretty, and tilted
 ['G6','D6','Bb5','Eb6','Bb5','G5','D6','G5'].forEach((n,i)=>{p.note('celesta',p.at(5,1+i),0,n,.6-.06*i);p.note('_harp',p.at(5,1+i),0,n.replace(/\d/,d=>d-1),.3-.03*i)});blk(p,5,'-:2 Bb3+Eb4+G4:4 Bb3+D4+G4:4',[['ooh',0,.42]],[.8,.1],{atk:.6,rel:1.4});
}};
