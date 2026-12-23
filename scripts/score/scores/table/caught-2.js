// The whole glen comes out to see. A jig in twelve-eight, fiddle first, then the pipes, then a big slow horn tune striding across the top of it.
const {riff,blk}=require('./_kit');
module.exports={id:'caught-2',kind:'bed',key:'Am',bpm:132,bars:44,loop:[4,44],title:'Run Them Down',scene:'caught',write(p){p.level=.78;
 const A1=[['Am',1],['G',1],['Am',1],['Em',.5],['Am',.5]],A2=[['Am',1],['G',1],['F',1],['G',.5],['Am',.5]],B1=[['Am',1],['G',1],['F',1],['Em',.5],['G',.5]],B2=[['Am',1],['G',1],['F',1],['Em',.5],['Am',.5]];
 p.harmony(0,[['Am',4],...A1,...A2,...B1,...B2,['F',2],['C/E',2],['G/D',2],['Am',1],['E',1],...A1,...A2,['F',1],['G',1],['Am',1],['C',1],['Dm',1],['F',1],['E7sus4',1],['E7',1]]);
 const a='A4! B4 C5 A4 - E4 A4! B4 C5 D5 C5 B4 | G4! A4 B4 G4 - D4 G4! A4 B4 C5 B4 A4 |',a1=a+' A4! B4 C5 E5 - C5 D5! C5 B4 A4 B4 C5 | B4! G4 E4 G4 A4 B4 A4! - E4 A4 - -',a2=a+' A4! B4 C5 F5 - C5 A5! G5 F5 E5 D5 C5 | B4! D5 G5 F5 D5 B4 A4! - E4 A4 - -';
 const b='A5! - E5 C5 D5 E5 A5! - E5 C5 D5 E5 | G5! - D5 B4 C5 D5 G5! - D5 B4 C5 D5 | A5! - F5 C5 D5 F5 A5! G5 F5 E5 D5 C5 |',b1=b+' B4! D5 E5 G5 F#5 E5 D5! B4 G4 B4 C5 D5',b2=b+' B4! D5 E5 G5 F#5 E5 C5! B4 A4 A4 - -';
 const D={div:3};
 riff(p,'fiddle',4,a1+' | '+a2,1.4,D);riff(p,'fiddle',12,b1+' | '+b2,1.1,D);riff(p,'vlnsp',12,(b1+' | '+b2).replace(/ -/g,' .'),.45,D);
 riff(p,'pipes',28,a1+' | '+a2,.6,D);riff(p,[['fiddle',0,.8],['vlnsp',1,.4],['fl',1,.3]],28,(a1+' | '+a2),.95,D);
 // the drones: pipes breathing under it from the first bar
 for(const[x,n,g]of[[0,4,.5],[28,8,.44]]){p.note('pipes',p.at(x),n*p.barLen-.1,57,g,{atk:.5});p.note('pipes',p.at(x),n*p.barLen-.1,64,g*.6,{atk:.5})}
 riff(p,'pipes',2,'E5! - A4 C5 B4 A4 E5! - A4 C5 B4 A4 | E5! - D5 C5 B4 A4 B4! - - G4 A4 B4',.5,D);
 // the big tune
 p.tune(20,'A4:3 C5:1 | F5:3 E5:1 | G5:3 E5:1 | C5:4 | D5:3 B4:1 | G4:2 B4:2 | C5:2 E5:2 | E5:2 G#5:2',[['hn',-1,.95],['vln',0,.6],['vln',1,.4],['vla',-1,.4]],[.9,1.1]);
 riff(p,'vlnsp',20,'F5 C5 A4 C5 A4 F4 A4 C5 F5 A5 F5 C5 | A5 F5 C5 A4 C5 F5 A5 F5 C5 F5 C5 A4 | G5 E5 C5 E5 C5 G4 C5 E5 G5 C6 G5 E5 | C6 G5 E5 C5 E5 G5 C6 G5 E5 G5 E5 C5 | G5 D5 B4 D5 B4 G4 B4 D5 G5 B5 G5 D5 | B5 G5 D5 B4 D5 G5 B5 G5 D5 G5 D5 B4 | A5 E5 C5 E5 C5 A4 C5 E5 A5 C6 A5 E5 | B5 G#5 E5 B4 E5 G#5 B5 G#5 E5 B5 G#5 E5',.42,D);
 p.tune(36,'A4:2 C5:2 | B4:2 D5:2 | C5:2 E5:2 | E5:2 G5:2 | F5:2 A5:2 | A5:2 C6:2 | A5:3 B5:1 | G#5:4',[['tpt',0,.55]],[.9,1.1]);p.tune(36,'A4:2 C5:2 | B4:2 D5:2 | C5:2 E5:2 | E5:2 G5:2 | F5:2 A5:2 | A5:2 F5:2 | A5:3 B5:1 | G#5:4',[['hn',-1,.95],['vln',0,.62],['vln',1,.42]],[.9,1.1]);
 riff(p,[['fiddle',0,.8],['vlnsp',0,.6]],36,'C5 F5 C5 A4 F4 A4 C5 F5 C5 A5 F5 C5 | D5 G5 D5 B4 G4 B4 D5 G5 D5 B5 G5 D5 | E5 A5 E5 C5 A4 C5 E5 A5 E5 C6 A5 E5 | E5 G5 E5 C5 G4 C5 E5 G5 E5 C6 G5 E5 | F5 A5 F5 D5 A4 D5 F5 A5 F5 D6 A5 F5 | F5 A5 F5 C5 A4 C5 F5 A5 F5 C6 A5 F5 | E5 A5 E5 B4 A4 B4 E5 A5 E5 B5 A5 E5 | E5 G#5 E5 D5 B4 D5 E5 G#5 E5 D5 B4 G#4',[.7,.85],D);
 // engine room: strings chugging in threes, low brass on the turns
 p.ost('vcsp',0,12,'0.0 1.0 0.0 1.0',[.54,.6],{div:3,lo:45});p.ost('vcsp',12,32,'0.0 1.0 0.0 1.0',.66,{div:3,lo:45});p.ost('cbsp',0,12,'0.. ..0 0.. ...',.48,{div:3,lo:28,hi:44});p.ost('cbsp',12,32,'0.. ..0 0.. ...',.78,{div:3,lo:28,hi:44});p.ost('vlasp',4,40,'.12 .12 .12 .12',[.38,.5],{div:3,lo:57});
 p.bass(4,40,[.36,.5],{lo:28,sub:.8,note:{atk:.08}});
 for(const[x,n]of[[12,8],[28,8],[36,8]]){p.bass(x,n,.62,{lo:28,inst:'tuba',sub:0,note:{atk:.05}});for(const h of p.spans(x,n)){const t=p.tones(h.c,45,57).slice(0,2);t.forEach(m=>{p.note('tbnst',p.at(h.bar),0,m,.6);p.note('tbnst',p.at(h.bar)+p.q*.667,0,m,.42);if(h.bars>=1)p.note('tbnst',p.at(h.bar,2),0,m,.52)})}}
 blk(p,20,'F3+C4:8 E3+C4:8 D3+B3:8 E3+C4:4 E3+B3:4',[['tbn',0,.5]],[.85,1],{atk:.08});
 blk(p,20,'A3+C4+F4:8 G3+C4+E4:8 G3+B3+D4:8 A3+C4+E4:4 G#3+B3+E4:4',[['choir',0,.58]],[.8,1.05],{atk:.15});
 blk(p,36,'A3+C4+F4:4 B3+D4+G4:4 C4+E4+A4:4 C4+E4+G4:4 D4+F4+A4:4 C4+F4+A4:4 D4+E4+A4:4 D4+E4+G#4:4',[['choir',0,.6]],[.95,.9],{atk:.12});
 // drums
 for(let k=0;k<44;k++){const big=k>=12,q=k>=4&&k<12;p.drum('taiko',k,1,k%4===3?'X.x X.x X.x Xxx':'X.. x.x X.. x.x',big?.56:.46,{div:3,m:40});p.drum('_bd',k,1,'X.. x.. X.x x..',big?.34:.18,{div:3,m:58,spread:.6});p.drum('_tamb',k,1,'x.x X.x x.x X.x',big?.4:.24,{div:3});if(big)p.drum('_snare',k,1,k%4===3?'..x X.x xxx Xxx':'..x X.. ..x X.x',.3,{div:3})}
 [[4,45],[12,45],[20,41],[22,48],[24,43],[26,45],[27,40],[28,45],[36,41],[37,43],[38,45],[39,48],[40,50],[41,53],[42,52],[43,52]].forEach(([k,m])=>{p.note('_timp',p.at(k),0,m,.6);p.note('_timp',p.at(k,2),0,m,.4)});
 p.boom(p.at(0),.6,{m:45});p.crash(p.at(0),.3);p.boom(p.at(12),.8,{m:45});p.crash(p.at(12),.36);p.boom(p.at(20),1,{m:41});p.crash(p.at(20),.44);p.boom(p.at(28),.8,{m:45});p.crash(p.at(28),.34);p.crash(p.at(36),.36);p.swell(p.at(20)-.04,.36,'M');p.swell(p.at(36)-.04,.3,'M');p.roll(p.at(43),p.at(44)-.05,52,[.15,.5]);p.crash(p.at(4),.34);p.boom(p.at(4),.5,{m:45});
}};
