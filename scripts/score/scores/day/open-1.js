// The Doors: G major with the bolts drawn. Trumpets, a peal, sun on the flagstones; and one chord of E flat to say whose house it is.
const{run}=require('./_kit');
module.exports={id:'open-1',kind:'hit',key:'G',bpm:100,bars:5,hit:0,lead:.05,title:'The Doors',write(p){
 p.harmony(0,[['G',1],['Eb/G',1],['F/A',.5],['Cm/G',.5],['G',2]]);
 p.boom(p.at(0),.85,{m:43,sub:31,gong:.4});p.crash(p.at(0),.42);p.note('_belltree',p.at(0,.5),0,60,.22);
 const fan='G5:.75 D5:.25 G5:.5 A5:.5 B5:2 | Bb5:.75 G5:.25 Bb5:.5 C6:.5 Bb5:2 | A5:1 C6:1 G5:1 Eb5:1 | D5:4';
 p.tune(0,fan.split('|').slice(0,3).join('|'),[['tpt',0,.9],['vln',0,.8],['hn',-1,.85]],[1.05,.9]);p.tune(0,'B4:2 G4:2 | G4:2 Eb4:2 | F4:2 Eb4:2 | B3:4',[['tbn',-1,.8],['hn',0,.6]],[1,.5]);
 p.bass(0,3,[.62,.5],{lo:31,inst:['cb','tuba'],note:{atk:.04}});p.bass(3,2,[.44,.06],{lo:31,inst:['cb','vc'],note:{atk:.2}});p.pad('choir',0,3,[.44,.3],{lo:59,hi:77,n:4,note:{atk:.08}});p.pad('vla',0,3,.5,{lo:55,hi:69,note:{atk:.05}});p.pad('vla',3,2,[.4,.04],{lo:55,hi:69});p.pad('vln',3,2,[.4,.03],{lo:71,hi:84,n:2});p.pad('hn',3,2,[.3,.02],{lo:55,hi:64,n:2});
 run(p,'_harp',p.at(0),.045,[43,47,50,55,59,62,67,71,74,79,83,86],[.3,.5]);run(p,'_harp',p.at(1),.05,[43,46,51,55,58,63,67,70,75,79],[.26,.42]);
 // the peal
 for(const[b,m,g]of[[0,67,.7],[.5,74,.5],[1,71,.5],[2,62,.5],[3,67,.4],[4,67,.55],[6,63,.5],[8,65,.45],[12,67,.5],[14,62,.32],[16,55,.4]])p.note('bells',p.at(0,b),0,m,g);
 p.note('_timp',p.at(1),0,43,.6);p.note('_bd',p.at(1),0,56,.36);p.note('_timp',p.at(2),0,45,.5);p.note('_timp',p.at(2,2),0,43,.45);p.note('_timp',p.at(3),0,43,.55);p.note('_bd',p.at(3),0,55,.34);p.crash(p.at(1),.18);p.note('_swellS',p.at(3)-1.55,0,60,.2);p.drum('_snare',0,3,'X..xx.x.x..xxxxx',[.4,.26],{div:4});
 // a wink from the stairs
 p.tune(3,'-:2 G6:.5 Ab6:.5 G6:1 | D6:1 B5:3',[['celesta',0,.42],['_glock',0,.24]],1);p.note('cbpz',p.at(4,2),0,43,.5);
}};
