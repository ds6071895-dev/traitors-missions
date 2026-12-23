// The Faithful have won: the sun comes up through the same tune, and it was in the major all along.
const K=require('./_kit');
module.exports={id:'winfaithful-1',kind:'bed',key:'D',bpm:120,bars:44,loop:[8,44],title:'First Light',scene:'winfaithful',write(p){K.mix(p,{_bd:0.55,hn:1.2,_harp:0.7,fl:1.2,tbn:0.85,vcsp:1.15,vlasp:1.15});
 p.harmony(0,[['Dm',2],['Bb/D',2],['Gm/D',2],['A7sus4',1],['A7',1]]);
 p.harmony(8,[['D',2],['Bm',2],['D/F#',2],['A7sus4',1],['A',1],['G',2],['D/F#',2],['Em7',2],['A7sus4',1],['A',1]]);
 p.harmony(24,[['Bb',1],['F/A',1],['Gm7',1],['Dm/F',1],['Em7',1],['D/F#',1],['G',1],['A',1]]);
 p.harmony(32,[['D',2],['Bm',2],['D/F#',2],['A/E',1],['Em7',1],['G',1],['A/G',1],['Em7',1],['A7sus4',1]]);
 // 0-7: the last of the night, D minor, thinning
 K.drone(p,'cb',0,8,'D2',[.32,.4]);K.drone(p,'subs',0,8,'D2',[.3,.4]);p.pad('vlntr',0,8,[.06,.42],{lo:'D5',hi:'G6',n:3});p.pad('vla',0,8,[.16,.36],{lo:'D3',hi:'D4',n:2});
 p.tune(0,'-:4 | D4:3 E4:1 | F4:4 | -:4 | G4:3 A4:1 | Bb4:4 | A4:4 | A4:4',[['hn',0,.5,{lp:2000}]],[.6,1.1]);p.tune(3,'-:2 D6:.5 F6:.5 E6:.25 D6:.75 | -:4 | -:1 G5:.5 Bb5:.5 D6:.5 C6:.5 Bb5:1 | -:4 | -:2 E6:.5 C#6:.5 A5:1',[['fl',0,.4]],1);
 p.roll(p.at(6),p.at(8)-.05,45,[.04,.4]);p.swell(p.at(8)-.05,.34,'L');K.run(p,'_harp',p.at(8),'A2','A5','A B C# D E F# G',1.6,[.2,.6]);K.run(p,'vln',p.at(8),'A4','C#6','A B C# D E F# G',p.q*2,[.2,.5]);
 // 8-15: there. horns and celli, the strings shining like wet grass
 p.boom(p.at(8),.75,{m:38,sub:26});p.crash(p.at(8),.3);p.bass(8,16,[.4,.5],{lo:26});
 const t1='D4:3 E4:1 F#4:2 E4:1 D4:1 | F#4:3 G4:1 F#4:2 D4:2 | A4:3 G4:1 F#4:2 A4:2 | G4:3 F#4:1 E4:4',t2='B4:3 A4:1 G4:2 B4:2 | A4:3 G4:1 F#4:4 | G4:2 F#4:2 E4:2 B4:2 | A4:5 G4:1 E4:1 C#4:1';
 p.tune(8,t1,[['hn',0,.66],['vc',0,.46]],[.8,1]);p.ost('_harp',8,16,'0123 4321',[.34,.4],{div:2,lo:'A3'});p.ost('vlasp',8,16,'0121 2321',[.24,.38],{div:4,lo:'D4'});p.pad('vln',8,8,[.18,.3],{lo:'F#5',hi:'E6',n:2});p.pad('vla',8,8,[.16,.26],{lo:'D3',hi:'D4',n:2});
 p.tune(9,'-:2 A5:.5 B5:.5 D6:1 | -:4 | -:2 F#5:.5 A5:.5 B5:1 | -:4 | -:2 A5:.5 D6:.5 F#6:1 | -:4 | -:2 E6:.5 D6:.5 C#6:1',[['fl',0,.34],['_glock',1,.14]],1);K.pulse(p,'vcpz',8,8,'0...5.8.',.42,{lo:'D2'});
 // 16-23: violins take it; a second tune falls through the middle
 p.boom(p.at(16),.6,{m:43,sub:31,gong:0});p.tune(16,t2,[['vln',1,.56],['vln',0,.42],['vla',0,.3]],[.9,1.1]);p.tune(16,'D4:4 | B3:4 | D4:4 | A3:4 | B3:4 | D4:4 | D4:4 | C#4:4',[['hn',0,.42],['tbn',0,.24]],[.8,1.1]);
 p.pad('choir',18,6,[.16,.44],{lo:'D4',hi:'E5',n:3});K.pulse(p,'vcsp',16,8,'0.550.5.',[.4,.54],{lo:'D2'});p.drum('_bd',16,8,'X....... x...x...',[.36,.56],{m:56});p.roll(p.at(22),p.at(24)-.05,45,[.05,.4]);
 // 24-31: B flat: the doors thrown open one after another. trumpets
 p.boom(p.at(24),.8,{m:46,sub:34});p.crash(p.at(24),.34);p.bass(24,8,[.5,.56],{lo:29,inst:['cb','tuba']});K.pulse(p,'vcsp',24,8,'0.55 0.8.',[.52,.6],{lo:'F2'});p.ost('vlasp',24,8,'0121 2321',[.4,.5],{div:4,lo:'D4'});
 p.tune(24,'F4:1.5 Bb4:.5 D5:2 | C5:3 A4:1 | Bb4:1.5 D5:.5 F5:2 | A4:3 D5:1 | G4:1.5 B4:.5 E5:2 | D5:3 A4:1 | B4:1.5 D5:.5 G5:2 | E5:2 C#5:1 E5:1',[['tpt',0,.42],['hn',-1,.5]],[.85,1.1]);p.pad('choir',24,8,[.3,.5],{lo:'D4',hi:'G5',n:4});p.pad('vln',24,8,[.26,.46],{lo:'D5',hi:'D6',n:2});
 p.drum('_bd',24,8,'X..x..x. x.....x.',[.5,.66],{m:57});p.drum('taiko',28,4,'x...x... x.x.xxxx',[.24,.5],{m:43,spread:.5});p.roll(p.at(30),p.at(32)-.06,45,[.06,.55]);p.swell(p.at(32)-.05,.4,'M');
 // 32-41: every bell in the valley
 p.boom(p.at(32),1.05,{m:38,sub:26});p.crash(p.at(32),.46);p.crash(p.at(36),.3);p.crash(p.at(40),.26);p.bass(32,12,[.56,.36],{lo:26,inst:['cb','tuba'],note:{atk:.08}});
 p.tune(32,t1.replace('G4:3 F#4:1 E4:4','A4:3 G4:1 G4:2 E4:2'),[['vln',1,.6],['vln',0,.4],['hn',0,.72],['tpt',0,.28]],[1.05,1]);p.tune(40,'B4:3 D5:1 | C#5:3 A4:1 | G4:3 E4:1 | D4:4',[['vln',0,.5],['hn',0,.56],['vln',1,.3]],[1,.62]);
 p.tune(32,'A3:4 | D4:4 | B3:4 | D4:3 C#4:1 | D4:4 | F#4:4 | E4:4 | D4:4 | D4:4 | E4:4 | D4:4 | D4:4',[['tbn',0,.44],['vc',0,.36]],[1,.55]);
 p.pad('choir',32,12,[.52,.2],{lo:'D4',hi:'F#5',n:4,note:{atk:.15}});p.ost('vlasp',32,11,'0121 2321',[.5,.24],{div:4,lo:'D4'});K.pulse(p,'vcsp',32,11,'0.55 0.8.',[.6,.3],{lo:'D2'});
 [[32,'D5'],[32.5,'A4'],[33,'F#4'],[33.5,'A4'],[34,'B4'],[34.5,'F#4'],[35,'D5'],[36,'A4'],[36.5,'D5'],[37,'F#4'],[38,'E4'],[39,'B4'],[40,'D5'],[41,'E4']].forEach(([b,n],i)=>p.note('bells',p.at(b),0,n,.34-.012*i));
 p.drum('_bd',32,9,'X..x..x. x...x.x.',[.64,.4],{m:56});p.drum('taiko',32,8,'X..xx.x. x.x.x.xx',[.5,.36],{m:43,spread:.5});p.drum('_timp',32,8,'x.......',[.4,.3],{m:45,div:2});K.run(p,'_harp',p.at(44),'A2','A5','A B C# D E F# G',2,[.14,.4]);
}};
