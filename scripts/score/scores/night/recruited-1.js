// "Yes": a struck match, a hand held out. The violin leans on every wrong note until it is the right one.
module.exports={id:'recruited-1',kind:'hit',key:'Am',bpm:84,bars:4,hit:0,lead:.05,tail:3,title:'Yes',write(p){
 p.harmony(0,[['Am6',1],['Bb7',.5],['E7b9',.5],['F',.5],['Dm6',.5],['A',1]]);const n=(i,x,d,m,g,o)=>p.note(i,p.at(0,x),d*p.q,m,g,o);
 p.boom(p.at(0),.9,{m:45,sub:33});n('_cym',0,0,60,.4);[45,52,57,60,66,69,72,76,81].forEach((m,i)=>{n('_harp',i*.045,0,m,.75-.03*i);if(m>58)n('hpsi',i*.045,0,m,.4)});for(const m of[33,45])n(m<40?'cb':'vc',0,3.9,m,[.7,.35],{atk:.02});for(const m of[57,60,66])n('vlasp',0,0,m,.7);
 // habanera, in the dark
 for(let b=0;b<3;b++)for(const[x,k]of[[0,1],[1.5,.7],[2,.85],[3,.8]]){if(!b&&!x)continue;const c=p.chordAt(b+x/4).c,m=p.bassNote(c,28);n('cbpz',b*4+x,0,m,.75*k);n('vcpz',b*4+x,0,m+12,.5*k);n('_tumba',b*4+x,0,60,.26*k)}
 for(const[b,x]of[[0,1],[0,3],[1,1],[1,3],[2,1],[2,3]])p.tones(p.chordAt(b+x/4).c,57,72).slice(0,4).forEach((m,j)=>n('hpsi',b*4+x+j*.03,0,m,.42));
 p.tune(0,'E5:1.5 F#5:.5 E5:.5 D#5:.5 E5:.75 G5:.25 | F5:1.25 E5:.25 D5:.5 G#4:.75 B4:.25 D5:.5 F5:.5 | A5:1.5 Bb5:.5 A5:.5 G#5:.5 F5:.5 B5:.5 | C#6:3.5',[['solovln',0,1.65]],[.85,1.1]);p.tune(1,'D4:2 F4:1 E4:1 | C4:2 B3:2 | C#4:3.5',[['cl',0,.6],['vc',0,.45]],[.7,1]);
 // the smile: A major, and the F that will not leave it
 p.pad('choir',1.5,1.5,[.06,.62],{lo:57,hi:73,n:3});p.pad('hn',2,1,[.1,.62],{lo:50,hi:66,n:3});p.swell(p.at(3),.32,'M');p.boom(p.at(3),.9,{m:45,sub:33});p.crash(p.at(3),.3);
 for(const[i,m,g]of[['choir',57,.6],['choir',64,.6],['choir',69,.55],['choir',73,.55],['hn',57,.6],['hn',61,.6],['hn',64,.55],['tbn',45,.65],['cb',33,.7],['vln',81,.55],['vla',64,.45]])n(i,12,2.6,m,[g,.03],{atk:.03,rel:1.6});n('ooh',13,1.7,65,[.1,.5],{atk:.5,rel:1.2});n('_belltree',12,0,60,.26);['A5','C#6','E6','F6','E6'].forEach((m,i)=>n('celesta',12.5+i*.5,0,m,.6-.07*i));
}};
