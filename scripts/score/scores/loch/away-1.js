// "The Ones on the Shore": the ropes are off. A slow three, the length of a pull on the oars, and the boat song: first one fiddle, a long way
// out; then the horns; then everybody there is, with the pipes over the top; and then one fiddle again, and the water.
const S=require('./_song');
module.exports={id:'away-1',kind:'bed',key:'Em',bpm:84,meter:3,bars:40,loop:[4,40],title:'The Ones on the Shore',write(p){
 p.harmony(0,[['Em',4]]);p.harmony(4,S.CA);p.harmony(12,S.CB);p.harmony(20,S.CA);p.harmony(28,S.CB);p.harmony(36,[['Em',1],['Cmaj7',1],['Am6',1],['Bsus4',1]]);
 const oar=(b,n,g0,g1=g0)=>{for(let i=0;i<n;i++){const g=g0+(g1-g0)*i/n;p.note('_bd',p.at(b+i),0,52,g);p.note('_timp',p.at(b+i,2),0,40,g*.3)}};
 // 0-3 the rope hits the water
 p.boom(p.at(0),.7,{m:40,sub:28,gong:.4});p.note('bells',p.at(0),0,64,.42);p.pad('vlntr',0,4,[.08,.2],{lo:76,hi:88,n:2});p.bass(0,4,[.34,.42],{lo:28,sub:.6});oar(1,3,.4);p.ost('_harp',2,2,'0121 32',.34,{div:2,lo:52});
 // 4-11 one fiddle
 p.tune(4,S.A,[['fiddle',0,.72]],[.8,.95]);p.bass(4,8,[.4,.46],{lo:28,sub:.5});p.ost('_harp',4,8,'0121 32',.4,{div:2,lo:52});p.pad('vla',4,8,[.16,.3],{lo:50,hi:66,n:2});p.pad('vlntr',4,8,[.12,.2],{lo:76,hi:90,n:2});oar(4,8,.36,.46);
 // 12-19 the horns take it, and the strings lean in
 p.tune(12,S.B,[['hn',-1,.72],['vc',-1,.5],['fiddle',0,.5]],[.85,1.05]);p.bass(12,8,[.5,.6],{lo:28,sub:.5});p.ost('_harp',12,8,'0121 32',.42,{div:2,lo:52});p.ost('vlasp',12,8,'012 321',[.22,.42],{div:2,lo:57});p.pad('vla',12,8,[.3,.46],{lo:50,hi:67,n:3});p.pad('choir',14,6,[.1,.4],{lo:52,hi:71,n:3});oar(12,8,.5,.62);p.tune(12,'G5:3 | G5:3 | D5:3 | C5:3 | B4:3 | E5:3 | D#5:3 | E5:3',[['vln',0,.36]],[.7,1]);p.roll(p.at(18),p.at(20)-.05,40,[.06,.55]);p.swell(p.at(20),.42,'L');
 // 20-27 everybody
 p.level=.86;p.boom(p.at(20),1.05,{m:40,sub:28});p.crash(p.at(20),.42);p.tune(20,S.A,[['vln',1,.74],['vln',0,.66],['hn',-1,.95],['pipes',0,.36],['vla',0,.4]],[1,1.05]);p.tune(20,'E3:3 | G3:3 | D3:2 F#3:1 | B3:3 | F#3:3 | G3:2 B3:1 | C4:2 E4:1 | F#3:3',[['tbn',0,.6],['vc',0,.7]],[.9,1]);p.bass(20,16,[.62,.66],{lo:28,sub:.6,inst:['cb','tuba']});p.pad('choir',20,16,[.5,.6],{lo:55,hi:76,n:4});p.ost('vlasp',20,16,'0123 21',.5,{div:2,lo:57});p.ost('_harp',20,16,'0123 43',.46,{div:2,lo:52});p.drum('taiko',20,16,'X....xx.x.xx',.42,{div:4,m:40,spread:.5});p.drum('_bd',20,16,'X.x',.42,{div:1,m:53});
 // 28-35 and nobody turns round
 p.boom(p.at(28),1,{m:40,sub:28});p.crash(p.at(28),.4);p.tune(28,S.B,[['vln',1,.8],['vln',0,.7],['hn',-1,1],['tpt',0,.4],['pipes',0,.4]],[1.05,1.1]);p.tune(28,'G4:3 | G4:2 A4:1 | B4:3 | C5:3 | B4:3 | E4:3 | D#4:3 | B3:3',[['hn',0,.5],['vla',0,.5]],1);p.swell(p.at(32),.3,'M');p.crash(p.at(32),.24);p.level=1;
 // 36-39 one fiddle
 p.boom(p.at(36),.5,{m:40,sub:28});p.tune(36,'B4:2 D5:1 | E5:2 D5:1 | F#5:3 | F#4:3',[['fiddle',0,.66]],[.85,.65]);p.ost('_harp',36,4,'0121 32',[.38,.28],{div:2,lo:52});p.bass(36,4,[.44,.34],{lo:28,sub:.5});p.pad('vla',36,4,[.34,.12],{lo:50,hi:66,n:2});p.pad('choir',36,3,[.3,.08],{lo:52,hi:67,n:2});oar(36,4,.44,.34);
}};
