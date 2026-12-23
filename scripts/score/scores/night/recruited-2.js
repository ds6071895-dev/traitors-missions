// "One of Us": a coronation held in a cellar. The music box tune, on trumpets, in the major, with every candle lit.
module.exports={id:'recruited-2',kind:'hit',key:'Dm',bpm:92,bars:4,hit:0,lead:.05,tail:3.4,title:'One of Us',write(p){
 p.harmony(0,[['Dm',.5],['Bb',.5],['Gm',.5],['A7',.5],['Dm/F',.25],['Bbm/F',.25],['Eb/G',.25],['A7sus4',.25],['D',1]]);const n=(i,x,d,m,g,o)=>p.note(i,p.at(0,x),d*p.q,m,g,o);
 p.level=.7;p.boom(p.at(0),1.1,{m:50,sub:38});p.crash(p.at(0),.46);n('bells',0,0,62,.7);p.level=.62;
 p.bass(0,3,[.8,.75],{lo:26,inst:['cb','tuba'],note:{atk:.03}});p.pad('choir',0,3,[.6,.75],{lo:55,hi:74,n:4,note:{atk:.05}});p.pad('tbn',0,3,[.55,.7],{lo:45,hi:60,n:2,note:{atk:.03}});p.pad('vla',0,3,[.4,.5],{lo:52,hi:67,n:2,note:{atk:.05}});
 // the theme: D  A Bb A F | G E F D, then up, where it never went before
 p.tune(0,'D5:1 A4:.5 Bb4:.5 A4:.5 F4:.5 Bb4:1 | Bb4:1 G4:.5 A4:.5 C#5:1 E5:1 | F5:1 F5:.5 Gb5:.5 G5:1 A5:1 | F#5:3',[['tpt',0,.95],['hn',-1,1.0],['vln',0,.8],['vln',1,.45]],[.95,1.15]);
 p.ost('vcsp',0,3,'0.00 1.11 2.22 1.11',.6,{div:4,lo:38});p.ost('vlnsp',0,3,'3210 1232',.42,{div:4,lo:69});p.drum('taiko',0,3,'X..x..x.X.x.x.xx',.75,{m:40});p.drum('_bd',0,3,'X.......X...x...',.6,{m:55});p.drum('_snare',1,2,'x..x..x.x.x.xxxx',.34);p.drum('_timp',0,3,'X.......X.....x.',.5,{m:45});p.swell(p.at(3),.4,'M');p.roll(p.at(2),p.at(3)-.05,45,[.1,.6]);
 p.boom(p.at(3),1.15,{m:50,sub:38});p.crash(p.at(3),.5);n('bells',12,0,62,.8);
 for(const[i,m,g]of[['choir',62,.8],['choir',66,.75],['choir',69,.75],['choir',74,.7],['choir',50,.7],['hn',57,.8],['hn',62,.8],['tbn',50,.8],['tbn',45,.7],['tuba',38,.8],['cb',38,.8],['vln',86,.6],['vla',66,.6],['organ',50,.5],['organ',62,.45],['organ',66,.4],['organ',69,.4]])n(i,12,3.4,m,[g,.05],{atk:.02,rel:1.5});
 // and the wrong note, when the light has gone: B flat, low, in the horns, smiling
 n('hn',14,2.6,58,[.15,.6],{atk:.8,rel:1.4});n('vc',14,2.6,46,[.12,.5],{atk:.8,rel:1.4});p.tune(3,'D6:.6 A5:.4 Bb5:.4 A5:1',[['mbox',0,.8]],[1,.7],{beat:2});
}};
