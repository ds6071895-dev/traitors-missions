// Lament for the Castle: the castle's own great tune, as a slow air on the pipes, over strings that harmonise it differently from the way you have heard it all night. Funeral drum.
module.exports={id:'absence-3',kind:'bed',key:'Gm',bpm:69,bars:24,loop:[0,24],title:'Lament for the Castle',tail:4.5,write(p){
 p.harmony(0,[['Gm',5],['Gm/F',1],['Ebmaj7',1],['Cm7',1],['Bb/D',1],['Gm7',1],['F',1],['F/A',1],['Cm',1],['Ab',1],['Gm/D',1],['Eb',1],['Cm7',1],['Am7b5',1],['D7sus4',1],['D7',1],['Gm',1],['Cm/G',1],['G',1],['D7sus4',.5],['D',.5]]);
 // drone, and a drum a long way down the drive
 for(const[a,n,g0,g1]of[[0,4,.06,.4],[4,4,.4,.22],[20,3,.24,.16]])p.note('pipes',p.at(a),n*p.barLen,55,[g0,g1],{atk:1.5,rel:1.5});p.note('pipes',p.at(0),4*p.barLen,50,[.04,.3],{atk:2,rel:1.2});
 for(let b=0;b<24;b++){const g=b<4?.26:b<12?.32:b<16?.38:b<20?.44:.26;p.note('_bd',p.at(b),0,54,g);if(b%2)p.note('_bd',p.at(b,2),0,57,g*.6);if(b%4===3){p.note('_bd',p.at(b,3),0,57,g*.55);p.note('_bd',p.at(b,3.5),0,57,g*.65)}if(b>=8&&b%2===1&&b<20)p.note('_snroll',p.at(b,2.5),0,60,.07+.006*b)}
 // the air. castle theme, in ornamented notes: the little ones are fingers
 const gr=(b,x,m,k)=>p.note('pipes',p.at(b,x)-.085,.05,m,k,{atk:.005,rel:.05});
 const AIR='G4:3 A4:1 | Bb4:2 A4:1 G4:1 | Bb4:3 C5:1 | Bb4:2 G4:2 | D5:3 C5:1 | Bb4:2 D5:2 | C5:3 Bb4:1 | A4:3.75 -:.25 | Eb5:3 D5:1 | C5:2 Eb5:2 | D5:3 C5:1 | Bb4:3.75 -:.25 | C5:2 Bb4:2 | A4:2 Eb5:2 | D5:4 | C5:1 A4:1 F#4:2'.split('|');
 p.tune(4,AIR.slice(0,8).join('|'),[['pipes',0,1.75,{atk:.04,rel:.12,send:.8}]],[.9,1]);p.tune(12,AIR.slice(8).join('|'),[['pipes',0,2.3,{atk:.04,rel:.12,send:.8}]],[1,1.05]);
 for(const[b,x,m]of[[4,0,62],[5,0,72],[6,0,72],[7,0,72],[7,2,69],[8,0,79],[9,2,79],[10,0,74],[11,0,72],[12,0,79],[13,2,79],[14,0,79],[15,0,74],[16,0,74],[17,2,79],[18,0,79],[19,2,69]])gr(b,x,m,1);
 // strings
 p.bass(4,8,[.24,.4],{lo:29});p.pad('vla',4,8,[.14,.34],{lo:50,hi:66,n:3,note:{atk:.8,lp:2400}});p.pad('vln',8,4,[.1,.26],{lo:58,hi:72,n:2,note:{atk:.8,lp:3200}});
 p.tune(4,'-:4 | F3:2 D3:2 | G3:3 F3:1 | Eb3:2 G3:2 | F3:3 G3:1 | G3:2 Bb3:2 | A3:2 G3:1 F3:1 | C3:2 F3:2',[['vc',0,.5,{atk:.25}]],[.7,1]);
 p.bass(12,8,[.5,.62],{lo:29});p.pad('vla',12,8,[.4,.52],{lo:52,hi:67,n:3});p.pad('choir',12,8,[.22,.5],{lo:55,hi:74,n:3,note:{atk:.7}});p.pad('hn',14,6,[.16,.42],{lo:48,hi:63,n:2,note:{lp:1700}});
 p.tune(12,'G5:4 | Ab5:4 | G5:2 Bb5:2 | G5:4 | G5:2 Eb5:2 | G5:2 C6:2 | C6:2 A5:2 | A5:1 C6:1 D6:2',[['vln',0,.85],['vln',-1,.4]],[.6,1]);
 p.tune(12,'C4:2 G3:2 | Ab3:3 C4:1 | D4:2 Bb3:2 | G3:2 Bb3:2 | C4:3 Eb4:1 | Eb4:2 C4:2 | G3:2 A3:2 | F#3:2 A3:2',[['vc',0,.72]],[.8,1.05]);
 p.swell(p.at(12),.16,'M');p.note('_timp',p.at(12),0,48,.4);p.note('_timp',p.at(16),0,48,.42);p.note('_timp',p.at(18),0,50,.46);p.roll(p.at(19),p.at(20)-.05,50,[.04,.24]);
 // G major, for the length of a breath
 p.tune(20,'G4:2 D5:2 | Eb5:3 D5:1 | B4:3.75 -:.25 | A4:2 F#4:1.75 -:.25',[['vln',0,.7,{atk:.25}],['ehorn',0,.36]],[1,.7]);p.pad('vla',20,4,[.42,.14],{lo:50,hi:66,n:3,note:{rel:1.2}});p.pad('choir',20,3,[.36,.16],{lo:55,hi:72,n:3,note:{rel:1.4}});p.bass(20,4,[.5,.2],{lo:29});
}};
