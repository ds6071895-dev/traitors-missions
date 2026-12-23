// A Traitor: brass bares its teeth, and in the silence afterwards the music box runs down.
const K=require('./_kit');
module.exports={id:'traitorwin-1',kind:'hit',key:'Gm',bpm:104,bars:6,hit:0,lead:.05,title:'Traitor!',scene:'win',write(p){K.mix(p,{_bd:0.75,mbox:1.3,_anvil:2,all:0.82});
 p.harmony(0,[['Gm',1],['C#dim7/G',1],['Gm',4]]);p.boom(p.at(0),1.25,{m:43,sub:31});p.crash(p.at(0),.5);p.note('_anvil',p.at(0),0,60,.2);p.note('_scrape',p.at(0,2),0,60,.16);
 K.vox(p,0,'G2,D3,G3,Bb3:4 G2,C#3,G3,Bb3:4',[['tbn',0,.62,{atk:.02}],['hn',0,.56,{atk:.02},[1,2,3]],['choir',1,.5,{atk:.05},[0,1,2,3]]],[1.1,.5]);p.tune(0,'G4:.5 F#4:.5 G4:1 Bb4:2 | C#5:4',[['tpt',0,.4],['hnst',0,.4]],[1.1,.5]);p.bass(0,6,[.62,.06],{lo:31,inst:['cb','tuba']});
 p.drum('_bd',0,2,'....X.x. X.......',[.66,.5],{m:55});p.note('_timp',p.at(1),0,43,.5);p.pad('vlntr',0,3,[.6,.04],{lo:'D5',hi:'Bb5',n:2});
 // the box, slowing, a note short of home, and then home
 let t=p.at(1,3);const L=[[79,1],[74,.5],[75,.5],[74,1],[70,1],[72,1],[69,1],[70,1.3],[67,0]];L.forEach(([m,d],i)=>{p.note('mbox',t,0,m,.4-.018*i);p.note('_glock',t,0,m+12,.13-.008*i);t+=d*p.q*(1+.09*i)});p.pad('ooh',2,3,[.26,.04],{lo:'G3',hi:'D4',n:2});
}};
