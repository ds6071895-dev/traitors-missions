// Claudia on the lawn at the golden hour: G major, with a cloud going over the sun. (talk)
const K=require('./_kit');
module.exports={id:'welcome-1',kind:'bed',key:'G',bpm:84,bars:28,loop:[4,28],title:'Golden Hour on the Lawn',scene:'welcome',write(p){K.mix(p,{hn:1.1,_harp:.62,_bd:.5,pipes:1.6,celesta:1.3,_snare:2.2,tbn:.85});
 p.harmony(0,[['G',1],['G/B',1],['C',1],['D7sus4',1]]);
 p.harmony(4,[['G',1],['D/F#',1],['Em',1],['Em/D',1],['C',1],['G/B',1],['Am7',1],['D7sus4',1]]);
 p.harmony(12,[['G',1],['B7/F#',1],['Em',1],['Cm/Eb',1],['G/D',1],['C#m7b5',1],['Cmaj7',1],['D',1]]);
 p.harmony(20,[['Eb',1],['Bb/D',1],['Cm',1],['G/B',1],['Am7',1],['Cm/Eb',1],['G/D',1],['D7sus4',1]]);
 // 0-3: the sun gets under the cloud. a harp, open fifths, somebody piping beyond the trees
 p.bass(0,4,[.26,.4],{lo:31});p.pad('vln',0,4,[.05,.36],{lo:'D5',hi:'D6',n:3,note:{atk:1}});p.pad('hn',0,4,[.12,.42],{lo:'G3',hi:'D4',n:2});
 K.run(p,'_harp',p.at(0)+1.1,'G2','D6','G A B D E',1.1,[.36,.2]);K.run(p,'_harp',p.at(4),'D3','G5','D E G A C',1.5,[.14,.4]);
 p.tune(1,'D5:3 E5:.5 F#5:.5 | G5:3 E5:1 | D5:4',[['pipes',0,.42,{send:1.1,lp:3800}]],[.8,1]);p.swell(p.at(4)-.05,.2,'L');p.note('_belltree',p.at(3,2),0,60,.12);
 // 4-11: the horns have the castle's tune, but in a good mood
 p.boom(p.at(4),.45,{m:43,sub:31});p.bass(4,16,[.34,.36],{lo:31});p.tune(4,'G3:3 A3:1 | A3:3 D3:1 | B3:3 C4:1 | B3:4 | E4:3 D4:1 | D4:3 B3:1 | C4:2 A3:2 | A3:4',[['hn',0,.6,{lp:2200}],['vc',0,.24]],[.75,.95]);
 p.ost('_harp',4,16,'0.1.2.3. 4.3.2.1.',[.3,.36],{div:4,lo:'D3'});K.pulse(p,'vcpz',4,16,'0...5...',.4,{lo:'G2'});
 p.pad('vln',4,8,[.16,.22],{lo:'G5',hi:'E6',n:2,note:{lp:5000}});p.pad('vla',4,8,[.12,.18],{lo:'D3',hi:'D4',n:2});
 p.tune(5,'-:2 A5:1 D6:1 | -:4 | -:2 G5:1 B5:1 | -:4 | -:2 B5:1 D6:1 | -:4 | -:2 C6:1 A5:1',[['celesta',0,.3]],1);
 // 12-19: she is talking. one long line in the violins slides down behind her, a semitone at a time
 p.tune(12,'D6:4 | D#6:4 | E6:4 | Eb6:4 | D6:4 | C#6:4 | B5:4 | A5:4',[['vln',0,.34],['vlntr',0,.16]],[.8,1]);
 p.pad('vc',12,8,[.22,.3],{lo:'D3',hi:'C4',n:2});p.tune(12,'-:4 | -:4 | G5:1 B5:1 E6:2 | -:4 | -:4 | G5:1 B5:1 E6:2 | -:4 | -:2 F#5:1 A5:1',[['celesta',0,.3],['_glock',1,.12]],1);
 p.note('_timp',p.at(16),0,38,.18);p.note('_timp',p.at(18),0,48,.16);p.roll(p.at(19),p.at(20)-.05,38,[.03,.22]);p.swell(p.at(20)-.05,.16,'M');
 // 20-27: E flat: the shadow of the house reaches the grass. low brass, nobody hurrying
 p.boom(p.at(20),.5,{m:39,sub:27});p.bass(20,8,[.42,.36],{lo:31,inst:['cb','tuba']});
 K.vox(p,20,'G3,Bb3,Eb4:4 F3,Bb3,D4:4 G3,C4,Eb4:4 G3,B3,D4:4 G3,C4,E4:4 G3,C4,Eb4:4 G3,B3,D4:4 G3,A3,C4:4',[['hn',0,.42,{lp:2400}],['choir',0,.22]],[1,.7]);
 p.tune(20,'Eb3:3 F3:1 | F3:3 D3:1 | G3:3 F3:1 | D3:4 | E3:3 G3:1 | G3:2 C3:2 | B2:4 | A2:4',[['tbn',0,.36,{lp:1600}],['vc',0,.34]],[1,.75]);
 p.ost('_harp',20,8,'0123 4321',[.34,.26],{div:2,lo:'G3'});p.ost('vlnpz',20,6,'...2 ..3.',[.3,.22],{div:2,lo:'D5'});
 p.pad('vln',22,6,[.1,.2],{lo:'G5',hi:'E6',n:2});p.drum('_snare',24,3,'x..xx.x. x.xxx.xx',[.05,.03]);[[20,39,.3],[22,36,.26],[24,45,.24],[26,43,.2]].forEach(([b,m,g])=>p.note('_timp',p.at(b),0,m,g));
 K.run(p,'_harp',p.at(28),'D3','D6','D E G A C',1.6,[.12,.3]);
}};
