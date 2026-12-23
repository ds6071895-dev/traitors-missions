// The Rules Have Changed: A minor, struck; F minor, struck lower, the choir sliding between them; then the Traitors' box has a
// little laugh about it, and the strings fall off the end of the world.
const{THEMES,tr}=require('../../orch');
module.exports={id:'twist-2',kind:'hit',key:'Am',bpm:96,bars:5,hit:0,lead:.05,title:'The Rules Have Changed',write(p){
 p.harmony(0,[['Am',.75],['Fm/Ab',1.25],['Am',2],['A5',1]]);
 const br=(b,L,ns,g)=>{for(const[i,m,k]of ns)p.note(i,p.at(0,b)-.01,L*p.q,m,[g*k,g*k*.4],{atk:.015,rel:1.3})};
 // strike: a run up into it is behind us already
 p.boom(p.at(0),1.1,{m:45,sub:33});p.crash(p.at(0),.38);br(0,2.6,[['cb',33,.9],['tuba',33,.9],['tbn',45,1],['tbn',52,.9],['tbn',57,.7],['hn',60,.85],['hn',64,.8],['tpt',69,.5],['tpt',72,.4],['choir',69,.55],['choir',76,.4],['vln',81,.6],['vla',64,.6]],1);
 for(let i=0;i<6;i++)p.note('taiko',p.at(0,2+i/6),0,40+i%2,.34+.07*i);
 p.boom(p.at(0,3),1.15,{m:41,sub:29});p.crash(p.at(0,3),.3);p.note('_anvil',p.at(0,3),0,50,.5);br(3,4.2,[['cb',32,.9],['tuba',32,.95],['tbn',44,1],['tbn',48,.9],['tbn',53,.75],['hn',60,.85],['hn',65,.85],['tpt',68,.5],['tpt',72,.4],['choir',68,.55],['choir',77,.4],['vln',80,.6],['vla',65,.6]],1);p.note('subs',p.at(0),2.8*p.q,33,.7);p.note('subs',p.at(0,3),5*p.q,32,[.75,.2]);
 // the fall
 [89,87,85,84,82,80,79,77,75,73,72,70,68].forEach((m,i)=>p.note('vlntr',p.at(0,3.5+i*.25),p.q*.32,m,.56-.034*i,{atk:.02,rel:.15}));
 p.note('_bow',p.at(1,2),0,56,.2);
 // the laugh
 p.tune(2,tr(THEMES.traitors,2),[['mbox',1,.5],['_harp',0,.24]],[1,.7]);p.bass(2,2,[.36,.12],{lo:33,note:{atk:.5}});p.pad('vlntr',2,2,[.18,.04],{lo:76,hi:88,n:2});p.note('cbpz',p.at(4),0,33,.6);p.note('vcpz',p.at(4),0,45,.4);p.note('mbox',p.at(4,2),0,94,.22);
}};
