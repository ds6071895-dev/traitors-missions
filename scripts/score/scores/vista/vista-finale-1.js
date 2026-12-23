// The castle at the end of the last day, from very high up: the great tune at its slowest and widest, choir and brass and stone.
const K=require('../fire/_kit');
module.exports={id:'vista-finale-1',kind:'vista',to:'finale',key:'Gm',bpm:80,bars:7,title:'The Last Evening',write(p){K.mix(p,{_bd:0.6,tbn:0.72,hn:1.25,_harp:0.7,vln:1.1,all:0.902});
 p.harmony(0,[['Gm',1],['Eb',1],['Bb',1],['F/A',1],['Cm',.5],['Eb',.5],['Am7b5',.5],['D',.5],['Gm',1]]);
 p.boom(p.at(0),.8,{m:43,sub:31});p.crash(p.at(0),.26);p.boom(p.at(2),.8,{m:46,sub:34});p.crash(p.at(4),.34);p.bass(0,7,[.4,.62],{lo:31,inst:['cb','tuba']});const t='G4:1.5 A4:.5 Bb4:1 A4:.5 G4:.5 | Bb4:1.5 C5:.5 Bb4:1 G4:1 | D5:1.5 C5:.5 Bb4:1 D5:1 | C5:1.5 Bb4:.5 A4:2 | Eb5:1.5 D5:.5 G5:1 Eb5:1 | Eb5:1 C5:1 D5:1 F#4:1 | G4:4';
 p.tune(0,t,[['hn',-1,.86],['tpt',0,.34],['tbn',-1,.34],['vln',1,.52],['vln',0,.4]],[.68,1.16]);K.vox(p,0,'D4,G4,Bb4,D5:4 Eb4,G4,Bb4,Eb5:4 D4,F4,Bb4,F5:4 C4,F4,A4,F5:4 Eb4,G4,C5,G5:2 Eb4,G4,Bb4,G5:2 Eb4,G4,A4,G5:2 D4,F#4,A4,F#5:2 D4,G4,Bb4,G5:4',[['choir',0,.56]],[.5,1.18]);
 p.tune(0,'Bb3:2 D4:2 | G3:2 Eb4:2 | F4:2 D4:2 | F4:2 C4:2 | G4:2 Bb3:2 | A3:2 A3:2 | Bb3:4',[['tbn',0,.44],['vc',0,.4]],[.9,1.1]);p.ost('_harp',0,6,'0123 4567 6543 2101',[.42,.5],{div:4,lo:'D3'});p.ost('vlasp',2,4,'0121 0121',[.24,.5],{div:4,lo:'D4'});
 p.drum('taiko',0,6,'X.....x.X...x.xx',[.24,.62],{m:38,spread:.5});p.drum('_bd',0,6,'X.......x.......',[.4,.68],{m:50});p.note('bells',p.at(0),0,'G3',.34);p.note('bells',p.at(4),0,'C4',.32);p.roll(p.at(5),p.at(6)-.05,38,[.1,.6]);p.boom(p.at(6),1.15,{m:43,sub:31});p.crash(p.at(6),.46);
}};
