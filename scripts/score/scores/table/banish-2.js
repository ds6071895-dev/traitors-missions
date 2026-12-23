// "I am..." for strings and voices. The top line climbs a step at a time while the bass climbs down, until the space between them is unbearable.
const {riff,blk}=require('./_kit');
module.exports={id:'banish-2',kind:'build',key:'Cm',bpm:96,bars:8,hit:5,title:'I Am... (Voices)',scene:'banish',write(p){p.level=.84;
 p.harmony(0,[['Cm',.5],['Bb7',.5],['Am7b5',.5],['Abdim7',.5],['Cm/G',.5],['D7/F#',.5],['G7b9',2],['C5',3]]);
 // the wedge, written out
 p.tune(0,'G4:2 Ab4:2 A4:2 B4:2 C5:2 D5:2',[['vln',0,.9],['solovln',0,.4]],[.3,.95]);p.tune(1,'A5:2 B5:2 C6:2 D6:2',[['vln',0,.62]],[.25,.95]);
 p.tune(0,'C3:2 Bb2:2 A2:2 Ab2:2 G2:2 F#2:2',[['vc',0,.8],['cb',-1,.8],['subs',-1,.6]],[.4,.95]);
 blk(p,0,'G3+C4+Eb4:2 F3+D4+F4:2 G3+C4+Eb4:2 F3+D4+F4:2 G3+Eb4+G4:2 A3+C4+F#4:2',[['vla',0,.6],['choir',0,.55]],[.25,1],{atk:.25,rel:.4});
 riff(p,'vlasp',1,'Eb4 C4 Eb4 G3 Eb4 C4 Eb4 G3 D4 F4 D4 B3 D4 F4 D4 B3 | Eb4 G4 Eb4 C4 Eb4 G4 Eb4 C4 F#4 A4 F#4 D4 F#4 A4 F#4 D4',[.3,.85],{div:4});
 // two bars on the edge of it: nothing moves but the bows
 riff(p,'vlasp',3,'F4! D4 F4 B3 F4! D4 F4 B3 F4! D4 F4 B3 F4! D4 F4 B3',.9,{div:4,times:2});riff(p,'vlnsp',3,'Ab5! F5 Ab5 D5 Ab5! F5 Ab5 D5 Ab5! F5 Ab5 D5 Ab5! F5 Ab5 D5',.85,{div:4,times:2});riff(p,'vcsp',3,'G2! . G2 G2 G2! . G2 G2 G2! . G2 G2 G2! . G2 G2',.95,{div:4,times:2});
 blk(p,3,'F5+Ab5+D6:8',[['vlntr',0,.62]],[.98,1.05],{atk:.08,rel:.1});blk(p,3,'G3+B3+D4+F4+Ab4:8',[['choir',0,.7]],[.96,1.06],{atk:.1,rel:.12});blk(p,3,'G4+D5:8',[['choir',0,.6]],[.96,1.06],{atk:.1,rel:.12});blk(p,3,'G2:8',[['vc',0,.8],['cb',0,.7],['subs',-1,.7]],1,{atk:.06,rel:.1});blk(p,3,'B3+F4:8',[['vla',0,.66]],1,{atk:.06,rel:.1});
 p.roll(p.at(2),p.at(5)-.03,43,[.08,.62]);p.note('_bd',p.at(0),0,54,.3);p.drum('_bd',3,2,'X...x...x...x...',.42,{m:58});p.swell(p.at(5)-.03,.55,'L');
 // C, bare: no third, so nobody knows yet
 p.level=1.08;const h=p.at(5);p.boom(h,1.2,{m:48});p.crash(h,.5);for(const[i,n,g,d]of[['cb',36,.8,2.4],['vc',36,.8,2.4],['vc',43,.6,2.4],['vla',55,.6,2.2],['choir',48,.75,2.6],['choir',55,.7,2.6],['choir',60,.6,2.6],['vln',67,.5,2],['tuba',36,.6,2]])p.note(i,h,d,n,[g,g*.2],{atk:.02,rel:3});p.note('subs',h,3.4,36,[.6,.05],{atk:.02,rel:1.5});
 p.note('choir',p.at(6),p.barLen*1.6,72,[.18,.02],{atk:1,rel:1.5});p.note('solovln',p.at(6),p.barLen*1.6,84,[.26,.03],{atk:1,rel:1.5});
}};
