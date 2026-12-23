// "Black Vespers": a fugue begins by itself in the empty chapel; the choir answers; then the whole organ.
// The subject comes back at the end twice as slow, in the brass.
module.exports={id:'night-3',kind:'bed',key:'Cm',bpm:72,bars:24,loop:[0,24],title:'Black Vespers',write(p){
 p.harmony(0,[['Cm',1],['G7/D',.5],['Cm/Eb',.5],['Gm',1],['D7',.5],['Gm',.5],['Cm',1],['G7/D',.5],['Cm',.5],['Fm/Ab',.5],['Bb7',.5],['Db/F',.5],['G7',.5]]);
 p.harmony(8,[['Cm',1],['Ab',1],['Db',1],['Db/F',1],['Fm',1],['Ebm/Gb',1],['B',1],['G7',1]]);
 p.harmony(16,[['Cm',1],['Ab',1],['Dm7b5',1],['Cm/Eb',1],['Db/F',1],['G7b9',1],['Cm',1],['G7',1]]);
 const org=(b,s,g,o=0)=>p.tune(b,s,[['organ',o,1.35]],g,{});const N=(i,b,bt,d,m,g,o)=>p.note(i,p.at(b,bt),d*p.q-.02,m,g,o);
 // 0-7: the fugue
 org(0,'C4:1 G4:1 Ab4:.5 G4:.5 F4:.5 Eb4:.5 | D4:.5 Eb4:.5 F4:.5 D4:.5 Eb4:1 C4:1',[.62,.68]);
 org(2,'G4:1 D5:1 Eb5:.5 D5:.5 C5:.5 Bb4:.5 | A4:.5 Bb4:.5 C5:.5 A4:.5 Bb4:1 G4:1',[.66,.7]);
 org(2,'Bb3:2 G3:1 A3:.5 G3:.5 | F#3:1 A3:.5 F#3:.5 G3:1 Bb3:.5 B3:.5',.5);
 org(4,'C3:1 G3:1 Ab3:.5 G3:.5 F3:.5 Eb3:.5 | D3:.5 Eb3:.5 F3:.5 D3:.5 Eb3:1 C3:1',[.66,.72]);p.tune(4,'C3:1 G3:1 Ab3:.5 G3:.5 F3:.5 Eb3:.5 | D3:.5 Eb3:.5 F3:.5 D3:.5 Eb3:1 C3:1',[['vc',0,.4],['cb',-1,.55]],[.6,.9]);
 org(4,'G4:1 Eb5:1 C5:1 Ab4:.5 G4:.5 | F4:1 G4:1 G4:.5 Ab4:.5 C5:1',.56);org(4,'Eb4:2 C4:1 D4:.5 C4:.5 | B3:2 C4:2',.42);
 org(6,'F5:1 C5:1 D5:1 Ab4:1 | Db5:1 F5:1 D5:1 B4:1',[.6,.72]);org(6,'C4:1 F4:1 F4:1 D4:1 | F4:1 Ab4:1 G4:1 F4:1',.44);org(6,'Ab2:2 Bb2:2 | F2:2 G2:2',.55);
 p.bass(6,2,[.3,.5],{lo:31});p.pad('choir',6,2,[.04,.34],{lo:55,hi:74,n:3});p.pad('vlntr',7,1,[.05,.2],{lo:67,hi:80,n:2});
 p.note('_bow',p.at(0),0,60,.14);p.note('subs',p.at(0),2*p.barLen,36,[.12,.3],{atk:2,rel:1});p.note('_bdrub',p.at(3),0,60,.2);p.roll(p.at(7,1),p.at(8)-.05,43,[.04,.32]);
 // 8-15: the choir's chorale. it walks round a ring of far keys: E flat minor, B, G
 const sop='G4:2 C5:2 | C5:3 Eb5:1 | Db5:2 Ab4:2 | F4:2 Ab4:2 | C5:3 Ab4:1 | Bb4:2 Eb5:2 | D#5:3 F#5:1 | F5:2 D5:2';
 p.tune(8,sop,[['choir',0,.85,{atk:.25,rel:.8}],['vln',0,.34,{atk:.2}]],[.7,1.05]);
 p.pad('choir',8,8,[.26,.46],{lo:48,hi:62,n:3});p.pad('vla',8,8,[.2,.36],{lo:51,hi:65,n:2});p.pad('organ',8,8,[.10,.2],{lo:48,hi:65,n:3,note:{lp:900}});
 p.bass(8,8,[.42,.55],{lo:29,inst:['cb','vc']});
 p.ost('_harp',8,8,'0123 4321 0123 4543',[.22,.32],{div:2,lo:55});p.ost('celesta',12,4,'..2. ..3. ..4. ..3.',[.2,.3],{div:2,lo:72});
 for(const[b,m,g]of[[8,48,.6],[10,49,.4],[12,53,.45],[14,59,.5]])p.note('bells',p.at(b),0,m,g);p.boom(p.at(8),.45,{m:48,sub:36});p.note('_timp',p.at(12),0,53,.35);p.note('_timp',p.at(14),0,47,.4);
 p.tune(12,'F3:2 Ab3:2 | Gb3:2 Bb3:2 | F#3:2 B3:2 | B3:2 D4:2',[['hn',0,.62,{lp:2400}]],[.5,1]);
 p.swell(p.at(16),.36,'L');p.roll(p.at(15),p.at(16)-.05,43,[.06,.5]);p.drum('_bd',15,1,'x...x...x.x.xxxx',[.25,.55],{m:58});
 p.level=.82;
 // 16-21: the great organ. subject at half speed underneath, sixteenths above
 p.boom(p.at(16),1.05,{m:48,sub:36});p.crash(p.at(16),.42);p.boom(p.at(20),.7,{m:53,gong:0,sub:29});p.crash(p.at(20),.22);
 p.ost('organ',16,6,'3 2 1 2 3 4 3 2 1 2 3 4 5 4 3 4',[.46,.5],{div:4,lo:55,len:.24,note:{rel:.15}});p.pad('organ',16,6,[.36,.42],{lo:43,hi:60,n:3});
 const sub='C4:2 G4:2 | Ab4:1 G4:1 F4:1 Eb4:1 | D4:1 Eb4:1 F4:1 D4:1 | Eb4:2 C4:2 | F4:2 Ab4:2 | G4:2 B3:2';
 p.tune(16,sub,[['tbn',-1,.8],['hn',0,.72],['hn',-1,.5],['vla',0,.4]],[.95,1.05]);
 p.tune(16,'Eb5:3 D5:1 | C5:2 Eb5:2 | Ab5:2 F5:2 | G5:4 | F5:2 Db6:2 | B5:3 D6:1 | C6:4',[['vln',0,.9],['vln',-1,.5],['choir',0,.7]],[.9,1.05]);
 p.bass(16,6,[.6,.62],{lo:29,inst:['cb','tuba'],note:{atk:.08}});p.pad('choir',16,6,[.4,.46],{lo:52,hi:70,n:3});
 p.ost('vcsp',16,6,'00.0 1.00 2.00 1.00',.5,{div:4,lo:36});p.drum('_timp',16,4,'X.....x.X...x.xx',.55,{m:48});p.drum('_timp',20,2,'X.....x.X...x.xx',.55,{m:43});p.drum('_bd',16,6,'X.....x.x..x..x.',.55,{m:57});
 p.level=1;
 // 22-23: the wind goes out of the pipes; one voice is left on the leading note
 p.boom(p.at(22),.8,{m:48,sub:36});p.bass(22,2,[.5,.12],{lo:31});p.pad('organ',22,2,[.34,.12],{lo:48,hi:65,n:3,note:{lp:1400}});p.pad('choir',22,2,[.4,.05],{lo:52,hi:67,n:3});
 org(22,'-:1 G4:1 Ab4:.5 G4:.5 F4:.5 Eb4:.5 | D4:1.5 Eb4:.5 F4:.5 D4:.5 B3:1',[.5,.42]);p.note('bells',p.at(22),0,48,.55);
}};
