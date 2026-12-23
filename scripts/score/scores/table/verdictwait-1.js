// They stand. Nobody breathes. One violin holds an A, a piano puts down single notes as if they were made of glass, and for two bars there is nothing at all but the A.
const {riff,blk}=require('./_kit');
module.exports={id:'verdictwait-1',kind:'bed',key:'Dm',bpm:60,bars:16,loop:[0,16],title:'On Your Feet',scene:'verdict',write(p){
 p.harmony(0,[['Dm',4],['Bb/D',2],['Gm/D',2],['Dm',2],['Ebmaj7/D',2],['A7sus4',2],['A',2]]);
 // the A: it does not stop. it only changes hands
 p.note('solovln',p.at(0)-.03,p.barLen*8,81,[.42,.58],{atk:2.5,rel:3});p.note('vln',p.at(7,2),p.barLen*8.4,81,[.16,.34],{atk:3,rel:2.5});p.note('vlntr',p.at(0),p.barLen*4,81,[.14,.05],{atk:.6,rel:2});p.note('vlntr',p.at(12),p.barLen*4-.1,81,[.05,.2],{atk:3,rel:1.5});p.note('solovln',p.at(12),p.barLen*4,93,[.05,.3],{atk:3,rel:2});
 // the floor
 p.note('subs',p.at(0),p.barLen*8.5,38,[.24,.2],{atk:1.5,rel:2});p.note('cb',p.at(0),p.barLen*8.5,38,[.3,.18],{atk:2,rel:2.5});p.note('subs',p.at(10,2),p.barLen*1.4,38,[.1,.4],{atk:1,rel:.8});p.note('subs',p.at(12),p.barLen*4-.1,33,[.28,.32],{atk:.8,rel:.6});p.note('cb',p.at(12),p.barLen*4-.1,33,[.26,.44],{atk:1,rel:1});
 // the piano
 [[0,2,'F4'],[1,1,'D4'],[2,2,'A4'],[3,1.5,'F4'],[3,3,'E4'],[4,2,'Bb4'],[5,1,'F4'],[6,2,'G4'],[7,1,'D4'],[7,2.5,'Bb3'],[8,0,'A3'],[10,2,'G4'],[11,.5,'D5'],[11,2.5,'Bb4'],[12,2,'D5'],[13,1,'E4'],[13,3,'G4'],[14,2,'C#5'],[15,1,'E4']].forEach(([b,x,n],i)=>{p.note('piano',p.at(b,x),0,n,.86-(i%3)*.1,{lp:2400,send:.9});if(i%3===0)p.note('celesta',p.at(b,x),0,n.replace(/\d/,d=>+d+1),.46)});
 [[0,'D2'],[2,'D2'],[4,'D2'],[6,'D2'],[12,'A1'],[14,'A1']].forEach(([b,n])=>p.note('piano',p.at(b),0,n,.6,{lp:1400}));
 // the chest
 [0,1,2,3,4,5,6,7,8,11,12,13,14,14.5,15,15.5].forEach((b,i)=>{const g=b<9?.24:.27+.018*(b-11);p.note('_bd',p.at(b),0,50,g);p.note('_bd',p.at(b)+.3,0,54,g*.55)});
 // breath
 blk(p,4,'F3+Bb3:8 G3+Bb3:8',[['ooh',0,.42,{lp:900}],['vla',0,.26,{lp:900}]],[.4,.7],{atk:2.2,rel:2.5});blk(p,10,'G3+Bb3+Eb4:8 G3+D4+E4:8 E3+A3+C#4:8',[['ooh',0,.42,{lp:1200}],['vla',0,.34,{lp:1100}]],[.3,.8],{atk:2,rel:1.6});
 p.tune(8,'-:1 A2:2 Bb2:1 | A2:4',[['vc',0,.4,{lp:900}]],1);
 p.note('_bow',p.at(3),0,60,.5);p.note('_bow',p.at(9),0,60,.4);p.note('_scrape',p.at(11),0,60,.4);p.note('_bdrub',p.at(13),0,60,.7);p.swell(p.at(16)-.05,.08,'L');
}};
