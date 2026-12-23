// Claudia explains the jobs, walking briskly backwards: marimba, plucked strings, a bassoon carrying a ladder. (talk)
const K=require('../fire/_kit');
module.exports={id:'vista-tasks-2',kind:'vista',to:'tasks',key:'Em',bpm:124,bars:11,title:'Many Hands',write(p){K.mix(p,{_bd:.5,marimba:1.3,bn:1.15,_logH:2,_logL:1.4,_tri:3,xylo:1.8,cl:1.3,cbpz:.95});
 p.harmony(0,[['Em',2],['A7/E',1],['Em',1],['C',1],['D',1],['G/B',1],['B7',1],['Em',1],['A/C#',1],['Em',1]]);
 p.ost('marimba',0,10,'0.12 .1.0 2.1. 0.1.',[.36,.46],{div:4,lo:'E3'});K.pulse(p,'cbpz',0,10,'0..5 .0.. 0.5. 8...',.6,{div:4,lo:28,len:0});p.bass(0,11,[.16,.3],{lo:28});K.stabs(p,'vlapz',0,10,'.... x... .... x..x',.48,{lo:'E3',hi:'F#4',n:2});p.drum('_logH',0,10,'..x...x...x..xx.',.16,{spread:.8});p.drum('_logL',2,8,'x.....x.x.......',.22);
 p.tune(1,'-:2 E5:.5 G5:.5 B5:1 | -:4 | -:2 D5:.5 E5:.5 G5:1 | -:4 | -:2.5 F#5:.5 A5:.5 D6:.5',[['xylo',0,.28],['vlnpz',0,.44]],1);
 p.tune(3,'-:3 E3:.5 F#3:.5 | G3:1.5 E3:.5 C3:1 E3:1 | F#3:1.5 E3:.5 D3:2 | G3:1 B3:1 D4:1.5 B3:.5 | D#3:1 F#3:1 A3:1 B3:1 | G3:1.5 F#3:.5 E3:1 G3:1 | E3:1 A3:1 C#4:1 E4:1 | E4:2',[['bn',0,.6],['vc',0,.34],['cl',1,.26]],[.8,1.1]);p.pad('vln',5,6,[.08,.3],{lo:'G5',hi:'E6',n:2});p.pad('hn',7,3,[.16,.36],{lo:'B3',hi:'E4',n:2});p.drum('_bd',7,3,'x...x...x.x.x.xx',[.24,.44],{m:58});p.boom(p.at(10),.5,{m:40,sub:28,gong:0});K.stabs(p,'vlnpz',10,1,'X.......',.8,{lo:'E4',hi:'E5'});K.stabs(p,'marimba',10,1,'X..x..x.',.5,{lo:'E3',hi:'B3',n:2});
}};
