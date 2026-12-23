// "Tango of Knives": three people who trust one another completely, dancing. Solo violin, harpsichord, pizzicato habanera.
const{tr,THEMES}=require('../../orch');
module.exports={id:'night-4',kind:'bed',key:'Am',bpm:116,bars:40,loop:[0,40],title:'Tango of Knives',write(p){
 const A=[['Am',2],['E7b9/G#',2],['E7',2],['Am',1],['A7/C#',1]],B=[['Dm',2],['Am/C',2],['Bb',2],['E7',2]];
 p.harmony(0,[...A,...B,['F',2],['Dm',2],['E7sus4',2],['E',2],...A,['Dm',1],['Bb/D',1],['E7',2],['Am',2],['Bb',1],['E7',1]]);
 // habanera: one - and - three - four; the fourth beat leans
 const hab=(b,n,g0,g1,full)=>{for(let i=0;i<n;i++){const c=p.chordAt(b+i).c,g=g0+(g1-g0)*i/n,r=p.bassNote(c,28),f=c.pcs.includes((c.root+7)%12)?c.root+7:c.pcs[2];let v=r+1;while(v%12!==f%12||v===r)v++;
  for(const[x,m,k]of[[0,r,1.15],[1.5,v,.75],[2,r+12>55?r:r+12,.95],[3,v,.85]]){p.note('cbpz',p.at(b+i,x),0,m,g*k);if(full)p.note('cbsp',p.at(b+i,x),.2,m,g*k*.8);p.note('vcpz',p.at(b+i,x),0,m+12,g*k*.6)}}};
 const hp=(b,n,g)=>{for(let i=0;i<n;i++){const t=p.tones(p.chordAt(b+i).c,57,71).slice(0,4);for(const[x,k]of i%2?[[1,.8],[2.5,.9],[3,.7],[3.5,1]]:[[1,.8],[3,1]])t.forEach((m,j)=>p.note('hpsi',p.at(b+i,x)+j*.018,0,m,g*k))}};
 const T1='E5:1.5 F5:.5 E5:.5 D#5:.5 E5:1 | C5:2 B4:.5 C5:.5 A4:1 | B4:1.5 C5:.5 B4:.5 A#4:.5 B4:1 | G#4:2.5 -:1.5 | D5:1.5 E5:.5 D5:.5 C#5:.5 D5:1 | B4:1 G#4:1 F4:1 E4:1 | A4:2.5 B4:.5 C5:.5 E5:.5 | A5:2 G5:1 C#5:1';
 const T2='F5:1.5 G5:.5 F5:.5 E5:.5 F5:1 | D5:2 E5:.5 F5:.5 A5:1 | E5:3 C5:1 | A4:2 C5:1 E5:1 | D5:1.5 F5:.5 Bb5:2 | A5:.5 G5:.5 F5:1 D5:2 | E5:1 G#5:1 B5:1 D6:1 | B5:1.5 G#5:.5 E5:1.5 -:.5';
 // 0-7: the violin crosses an empty floor
 hab(0,8,.6,.68);p.tune(0,T1,[['solovln',0,1.6],['fiddle',0,.3]],[.8,.95]);hp(4,4,.36);p.drum('_claves',0,8,'x.....x.|x...x...',.2,{div:2});
 p.pad('vla',4,4,[.08,.2],{lo:55,hi:69,n:2,note:{lp:1500}});
 // 8-15: a partner. clarinet underneath in long notes, moving when she does not
 hab(8,8,.66,.72);hp(8,8,.46);p.tune(8,T2,[['solovln',0,1.65],['fiddle',0,.35]],[.9,1.05]);
 p.tune(8,'A3:3 D4:1 | F4:2 D4:2 | C4:3 E4:1 | F4:.5 E4:.5 D4:1 C4:2 | Bb3:3 D4:1 | F4:3 Bb3:1 | B3:2 D4:2 | G#3:1 B3:1 D4:1 E4:1',[['cl',0,.6],['vc',0,.34]],[.8,1]);
 p.pad('vla',8,8,[.16,.26],{lo:57,hi:71,n:2,note:{lp:2000}});p.drum('_tamb',8,8,'....x...|....x.x.',.22,{div:2});p.drum('_bd',12,4,'X..xx.x.',.32,{div:2,m:60});p.bass(8,8,[.16,.24],{lo:28});
 // 16-23: they stop dancing and talk. the plot, in the cellos; plucked glances above
 p.tune(16,tr(THEMES.plot,2),[['vc',-1,.95],['bn',-1,.46],['hn',-1,.36,{lp:1500}]],[.85,1.05]);
 hab(16,8,.46,.56);p.bass(16,8,[.3,.4],{lo:28});p.ost('vlnpz',16,8,'...2 ..3. ...2 .4.3',[.4,.55],{div:2,lo:69});p.ost('hpsi',18,6,'0.1.2.1.',[.3,.42],{div:2,lo:64});
 p.pad('ooh',16,8,[.16,.4],{lo:57,hi:72,n:3});p.pad('vlntr',20,4,[.06,.3],{lo:67,hi:81,n:2});p.drum('_logL',16,8,'x..xx.x.',.26,{div:2});p.note('_bow',p.at(20),0,60,.16);
 p.roll(p.at(22),p.at(24)-.06,40,[.04,.45]);p.swell(p.at(24),.3,'M');p.tune(23,'-:2 E5:.5 F5:.5 G#5:.5 B5:.5',[['solovln',0,.95],['vln',0,.4]],[.8,1.1]);
 p.level=.9;
 // 24-35: everybody dances
 p.boom(p.at(24),.85,{m:45,sub:33});p.crash(p.at(24),.32);p.boom(p.at(32),.6,{m:50,gong:0,sub:38});p.crash(p.at(32),.22);
 hab(24,12,.8,.85,1);hp(24,12,.55);p.bass(24,12,[.4,.46],{lo:28,inst:['cb']});
 p.tune(24,T1,[['vln',0,1],['vln',1,.5],['solovln',0,1],['vla',-1,.62]],[.95,1.05]);
 p.tune(24,'C4:3 A3:1 | E4:4 | D4:3 B3:1 | F4:2 E4:1 D4:1 | G#3:3 B3:1 | D4:4 | C4:2 E4:2 | G4:2 E4:2 ',[['hn',0,.85],['tbn',-1,.45]],[.8,1]);
 p.tune(32,'F5:1.5 G5:.5 F5:.5 E5:.5 F5:1 | D5:1 F5:1 Bb5:2 | G#5:1 B5:1 D6:1 F6:1 | E6:1.5 D6:.5 B5:1 G#5:1',[['vln',0,1.05],['vln',-1,.6],['solovln',0,.6],['tpt',-1,.34]],1.05);
 p.tune(32,'A4:2 D4:2 | F4:2 D4:2 | E4:2 G#4:2 | B4:2 E4:2',[['hn',0,.85],['hn',-1,.6],['choir',0,.6]],1.05);
 p.pad('choir',24,12,[.2,.42],{lo:55,hi:72,n:3});p.pad('vla',24,8,[.24,.3],{lo:52,hi:66,n:2});p.ost('vlasp',24,12,'.1.2 .1.3',[.4,.5],{div:2,lo:57});p.ost('vcsp',24,12,'0..12.1.',[.55,.6],{div:2,lo:40});
 p.drum('_bd',24,12,'X..xX.x.',.42,{div:2,m:56});p.drum('_snare',24,12,'....x.....x.x...|....x.....x.xxxx',.3);p.drum('_tamb',24,12,'..x...x.',.3,{div:2});p.drum('_timp',24,12,'X..x..x.',.42,{div:2,m:45});
 p.level=1;
 // 36-39: the lamps go out one at a time; the harpsichord is still counting
 p.boom(p.at(36),.6,{m:45,sub:33});hab(36,4,.5,.4);hp(36,4,.4);p.pad('vla',36,3,[.26,.06],{lo:55,hi:69,n:2});p.bass(36,4,[.3,.14],{lo:28});
 p.tune(36,'A5:2 E5:1 F5:.5 E5:.5 | C5:2 -:2 | D5:1.5 F5:.5 D5:1 Bb4:1 | G#4:2 -:2',[['solovln',0,1.5]],[.9,.65]);p.drum('_claves',36,4,'x.....x.|x...x...',.2,{div:2});
}};
