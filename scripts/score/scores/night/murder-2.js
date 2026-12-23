// "Run Down": two blows like a door, and the music box on the bedside table, which nobody has told.
module.exports={id:'murder-2',kind:'hit',key:'Em',bpm:72,meter:3,bars:4,hit:0,lead:.05,tail:3.4,title:'Run Down',write(p){
 p.harmony(0,[['Em',2],['C/E',1],['Em',1]]);const t0=p.at(0),n=(i,t,d,m,g,o)=>p.note(i,t0+t,d,m,g,o);
 for(const[t,k]of[[0,1],[.36,.8]]){p.boom(t0+t,1.15*k,{m:40,sub:28,gong:t?0:1});for(const[i,m]of[['tbnst',40],['tbnst',47],['tbnst',46],['hnst',52],['hnst',55],['hnst',58],['cbsp',28],['vcsp',40],['vcsp',46],['vlasp',58],['vlnsp',70],['vlnsp',76],['tptst',64],['tptst',70]])n(i,t,0,m,.85*k)}
 p.crash(t0+.36,.5);n('_snroll',.36,0,60,.2);
 // under the bed: tritone, tremolo, going out like a tide
 for(const[m,g]of[[70,.5],[76,.5],[82,.34],[88,.24]])n('vlntr',.4,3.2,m,[g,.02],{atk:.02,rel:1});for(const m of[52,58,64])n('choir',.4,2.6,m,[.6,.03],{atk:.04,rel:1.4});
 n('subs',.5,7.5,28,[.8,.1],{atk:.3,rel:1.6});n('cb',.5,8,28,[.5,.06],{atk:.3,rel:2});n('_bow',1.4,0,60,.3);
 // the box, slowing; one tooth missing; it stops before the last note
 const g=[[0,76],[1,71],[1.5,72],[2,71],[3,67],[4,69],[5,66],[6,67]];let t=2.1,st=.42;g.forEach(([b,m],i)=>{if(i)t+=(b-g[i-1][0])*(st*=1.115);n('mbox',t,0,m+12,.95-.05*i);n('celesta',t+.01,0,m,.34-.03*i)});
 n('ooh',4.4,3.2,59,[.04,.4],{atk:1.4,rel:1.8});n('ooh',4.4,3.2,55,[.04,.32],{atk:1.4,rel:1.8});n('vc',7.6,2,40,[.4,.05],{atk:.5,rel:1.8});n('_bd',8.1,0,54,.45);
}};
