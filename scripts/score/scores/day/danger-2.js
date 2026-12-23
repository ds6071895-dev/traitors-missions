// The Other Footsteps: yours are on the left, plucked, one to a beat. His are on the right, in wood, a little after. When you
// stop he takes one more step than you did.
module.exports={id:'danger-2',kind:'bed',key:'Em',bpm:100,bars:32,loop:[0,32],title:'The Other Footsteps',write(p){
 p.harmony(0,[['Em',4],['C/E',2],['F#m7b5/E',2],['Em',4],['Gm/D',2],['C#dim7',2],['Cmaj7',2],['Am/C',2],['F#m7b5',2],['Bb7',2],['Em',2],['C/E',2],['F#m7b5',2],['B7b9',2]]);
 const you=(b,s,g)=>[...s.replace(/\s/g,'')].forEach((c,i)=>{if(c==='.')return;const m={0:40,1:43,2:47,3:46,4:42,5:38,6:39,7:37,8:36}[c];p.note('cbpz',p.at(b,i),0,m,g,{pan:-.45});p.note('vcpz',p.at(b,i),0,m+(m<40?12:0),g*.5,{pan:-.5})});
 const him=(b,s,g,near=.75)=>[...s.replace(/\s/g,'')].forEach((c,i)=>{if(c!=='x')return;p.note('_logL',p.at(b,i/2)+.06,0,51+i%2,g,{pan:near});p.note('_tumba',p.at(b,i/2)+.06,0,47,g*.8,{pan:near})});
 p.level=1.12;
 // walking; an echo, surely
 you(0,'0121 0123 0121 0...',.75);him(2,'.x.x.x.x .x.x....',.3,.8);
 you(4,'0121 0133 4242 4...',.8);him(4,'.x.x.x.x .x.x.x.x .x.x.x.x .x.x....',.36,.75);p.tune(4,'G4:3 E4:1 | -:4 | A4:3 F#4:1 | C5:3 -:1',[['cl',0,.6]],[.7,.95]);
 // it is not an echo
 you(8,'0121 012. .... 0123',.85);him(8,'.x.x.x.x .x.x.x.x ..x.....',.46,.65);p.note('_bow',p.at(10,2),0,60,.26);p.note('vlnsp',p.at(10,1),.12,83,.55);p.note('vlnsp',p.at(10,1),.12,84,.5);
 p.pad('vlntr',0,8,[.08,.2],{lo:76,hi:88,n:2,note:{atk:1.5}});p.pad('vlntr',8,8,[.16,.34],{lo:76,hi:88,n:2,note:{atk:1}});p.bass(4,12,[.2,.4],{lo:34,sub:.45,note:{lp:1000}});
 // faster, not running; one does not run
 p.ost('vcpz',12,4,'01.2 01.3',[.5,.75],{div:2,lo:38,note:{pan:-.4}});you(12,'5555 5555 7777 7777',.7);him(12,'xxxx xxxx xxxx xxxx x.xx x.xx xxxx xxxx',.42,.5);p.tune(12,'D4:1.5 Eb4:.5 D4:2 | Bb3:4 | E4:1.5 F4:.5 E4:2 | C#4:2 G4:2',[['vla',0,.7],['ehorn',0,.6]],[.8,1.1]);
 p.swell(p.at(16),.18,'M');
 // the long corridor; a tune for someone who will not turn round
 p.note('_timp',p.at(16),0,36,.34);p.tune(16,'B4:3 C5:1 | B4:2 G4:2 | A4:3 B4:1 | C5:2 E5:2 | C5:3 A4:1 | F#4:2 A4:2 | Ab4:3 F4:1 | D4:4',[['solovln',0,1.5,{atk:.03}],['vla',0,.4]],[.75,1.1]);you(16,'8.8. 8.8. 8.8. 8.8. 4.4. 4.4. 3.3. 3...',.8);him(16,'.x...x.. .x...x.. .x...x.. .x...x.. .x...x.. .x.x.x.. .x.x.x.x .x.x.x..',.44,.35);
 p.pad('vc',16,8,[.16,.42],{lo:45,hi:60,n:2,note:{lp:1500}});p.bass(16,8,[.34,.46],{lo:30,sub:.45,note:{lp:1000}});p.pad('ooh',18,6,[.06,.24],{lo:58,hi:71,n:2});p.pad('vlntr',20,4,[.12,.4],{lo:78,hi:90,n:2});for(let i=0;i<8;i++){p.note('_bd',p.at(22,i),0,51,.2+.025*i);p.note('_bd',p.at(22,i)+.18,0,53,.13+.015*i)}
 // round the corner. Stand still. Then on again, as though it were nothing
 p.note('vlnsp',p.at(24),.12,79,.6);p.note('vlnsp',p.at(24),.12,87,.55);p.note('piano',p.at(24),0,28,.6);p.pad('vlntr',24,8,[.26,.1],{lo:76,hi:88,n:2,note:{atk:.4}});p.bass(24,8,[.3,.22],{lo:34,sub:.45,note:{lp:1000}});him(24,'.... .... ..x. .... ....x... ',.42,.2);you(27,'.... ...',1);
 you(28,'4...4... 6...6.61',.7);him(29,'...x.... .......x .x...x.x',.34,.8);p.tune(28,'-:1 A4:1.5 F#4:1.5 | -:4 | -:1 C5:1.5 A4:1.5 | F#4:4',[['cl',0,.55]],[.9,.7]);p.note('celesta',p.at(27,2),0,95,.24);
}};
