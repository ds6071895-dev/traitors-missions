// The last circle, close: a cradle song for people who will not be sleeping. 3/4. (talk)
const K=require('./_kit');
module.exports={id:'fire-2',kind:'bed',key:'Gm',bpm:69,meter:3,bars:32,loop:[0,32],title:'Lullaby for a Liar',scene:'fire',write(p){K.mix(p,{dulc:1.215,ehorn:1.35,_tri:2.5,ooh:1.1,mbox:1.4,vc:1.15});
 p.harmony(0,[['Gm',1],['Dm/F',1],['Eb',1],['Bb/D',1],['Cm',1],['Gm/Bb',1],['Am7b5',1],['D7',1]]);
 p.harmony(8,[['Gm',1],['F/A',1],['Bb',1],['Eb',1],['Ab',1],['Eb/G',1],['Cm6',1],['D',1]]);
 p.harmony(16,[['Ebmaj7',1],['F',1],['Dm',1],['Gm',1],['Cm7',1],['F7',1],['Bb',1],['D7/A',1]]);
 p.harmony(24,[['Gm',1],['Dm/F',1],['Eb',1],['Bb/D',1],['Cm',1],['Ab',1],['Gm/D',1],['D7sus4',1]]);
 p.bass(0,32,[.26,.34],{lo:28,inst:['cb']});
 // the cradle: two strings of a dulcimer, rocking
 p.ost('dulc',0,16,'0.21.2',[.3,.4],{div:2,lo:'Bb2',accent:[1.1,.7,.85,.75]});p.ost('dulc',24,8,'0.21.2',[.38,.26],{div:2,lo:'Bb2',accent:[1.1,.7,.85,.75]});
 // 0-7: hummed, low
 p.tune(0,'D4:2 C4:1 | A3:3 | Bb3:2 G3:1 | F3:3 | G3:1 A3:1 Bb3:1 | D4:2 Bb3:1 | C4:1.5 Bb3:.5 A3:1 | F#3:3',[['ooh',0,.5]],[.8,1]);
 p.tune(1,'-:3 | -:1 Bb5:1 G5:1 | -:3 | -:3 | -:1 G5:1 D5:1 | -:3 | -:1 A5:1 C6:1',[['mbox',0,.24]],1);
 // 8-15: an english horn knows the second verse
 p.tune(8,'D4:2 G3:1 | A3:2 C4:1 | D4:1.5 C4:.5 Bb3:1 | G3:3 | C4:2 Eb4:1 | Bb3:2 G3:1 | A3:1 G3:1 A3:1 | D3:3',[['ehorn',0,.5]],[.85,1.05]);
 p.pad('vla',8,8,[.12,.26],{lo:'D3',hi:'C4',n:2,note:{lp:1500}});p.pad('vln',8,8,[.05,.16],{lo:'G5',hi:'Eb6',n:2,note:{atk:1}});K.heart(p,p.at(12),.26,.3);
 // 16-23: the cradle stops. celli in thirds, warm, as if it might be all right
 p.note('_gong',p.at(16),0,52,.14);p.tune(16,'G3:2 Bb3:1 | A3:2 C4:1 | F3:2 A3:1 | Bb3:3 | Eb4:2 D4:1 | C4:1.5 Bb3:.5 A3:1 | D4:3 | C4:2 A3:1',[['vc',0,.72]],[.85,1.1]);p.tune(16,'Eb3:2 G3:1 | F3:2 A3:1 | D3:2 F3:1 | G3:3 | C4:2 Bb3:1 | Eb3:2 F3:1 | Bb3:3 | F#3:2 D3:1',[['vla',1,0],['bn',0,.36]],[.85,1.1]);
 p.ost('_harp',16,8,'0.2.3.',[.24,.3],{div:2,lo:'G3'});p.pad('hn',20,4,[.12,.3],{lo:'F3',hi:'D4',n:2,note:{lp:1400}});p.pad('vln',18,6,[.08,.22],{lo:'A5',hi:'F6',n:2});p.roll(p.at(23),p.at(24)-.05,45,[.02,.16]);
 // 24-31: the first verse again, and the music box finds it too
 K.heart(p,p.at(24),.32,.3);K.heart(p,p.at(28),.26,.3);p.tune(24,'D4:2 C4:1 | A3:3 | Bb3:2 G3:1 | F3:3 | G3:1 A3:1 Bb3:1 | C4:2 Ab3:1 | Bb3:2 G3:1 | G3:3',[['ooh',0,.5],['vc',0,.3]],[1,.7]);
 p.tune(24,'D6:2 C6:1 | A5:3 | Bb5:2 G5:1 | F5:3 | G5:1 A5:1 Bb5:1 | C6:2 Ab5:1 | Bb5:2 G5:1 | -:3',[['mbox',0,.22]],[.9,.6]);p.pad('vla',24,8,[.24,.1],{lo:'D3',hi:'C4',n:2,note:{lp:1500}});
}};
