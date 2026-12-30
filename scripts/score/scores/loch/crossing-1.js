// "Just Us": the middle of the loch, where nobody can hear. Two people and the sound of the oars, so there is almost nothing: a stroke, a harp
// a long way down, and the boat song in pieces, on a music box that has no business being out here.
const S=require('./_song');
module.exports={id:'crossing-1',kind:'bed',talk:true,key:'Am',bpm:75,meter:3,bars:32,loop:[0,32],title:'Just Us',write(p){
 p.harmony(0,[['Am',2],['Fmaj7/A',2],['Am',2],['Dm/A',1],['E7sus4',1],['Am',1],['Fmaj7',1],['C/G',1],['Am',1],['G',1],['C/E',1],['Dm7',1],['Esus4',1],['Am',2],['Bb/A',2],['Dm/A',2],['E7',2],['Am',1],['Fmaj7',1],['C/G',1],['Dm',1],['Bm7b5',2],['E7',2]]);
 // one stroke to a bar and a bit of rope
 for(let i=0;i<32;i++){const g=.34+.1*Math.sin(i/32*Math.PI)*1.4,r=p.bassNote(p.chordAt(i).c,31);p.note('cb',p.at(i),p.q*2,r,[g*.25,g*.9],{atk:.5,rel:.8});p.note('_bd',p.at(i,1.5),0,52,g*.7);p.note('subs',p.at(i,1.5),1,r,g*.7,{atk:.05,rel:.7});if(i%4===2)p.note('_logL',p.at(i,2.25),0,48,.16)}
 p.ost('_harp',0,8,'0.. 2..',.36,{div:2,lo:45});p.pad('vlntr',0,16,[.04,.12],{lo:76,hi:89,n:2});p.tune(2,'E6:2 G6:1 | A6:3',[['mbox',0,.4]],.8);p.tune(6,'A6:2 G6:1 | E6:3',[['mbox',0,.38]],.8);
 p.ost('_harp',8,8,'0121 32',[.34,.42],{div:2,lo:45});p.pad('vc',8,8,[.12,.26],{lo:45,hi:57,n:2,note:{lp:900}});p.tune(8,S.at(S.A,-7),[['solovln',0,.42]],[.7,.85]);
 // the half-tone that ought not to be there
 p.ost('_harp',16,8,'0.. 2..',.36,{div:2,lo:45});p.note('_bow',p.at(18),0,58,.26);p.pad('choir',16,8,[.06,.26],{lo:45,hi:58,n:2,note:{lp:1000}});p.pad('vlntr',16,16,[.12,.05],{lo:76,hi:90,n:2});p.tune(17,'E6:2 A6:1 | Bb6:3 | F6:3',[['mbox',0,.4]],.85);p.tune(21,'D6:2 F6:1 | G#5:3 | B5:3',[['mbox',0,.4]],.85);p.tune(20,'D3:2 F3:1 | A3:3 | G#3:3 | E3:3',[['vc',0,.4,{lp:1500}]],[.7,.85]);
 p.ost('_harp',24,8,'0121 32',[.4,.32],{div:2,lo:45});p.pad('vla',24,8,[.2,.08],{lo:50,hi:62,n:2,note:{lp:1000}});p.tune(24,S.at('B4:2 D5:1 | E5:2 F#5:1 | G5:2 F#5:1 | E5:3 | C5:2 A4:1 | F#4:3 | D#5:2 C5:1 | B4:3',-7),[['solovln',0,.44]],[.85,.7]);
}};
