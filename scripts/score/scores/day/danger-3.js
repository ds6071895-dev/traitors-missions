// What the Music Box Knows: a room with one candle. The walls breathe in and out, the clock is very interested, and the
// Traitors' little tune is being picked out by something that has only heard it through a door.
module.exports={id:'danger-3',kind:'bed',key:'Am',bpm:120,bars:36,loop:[0,36],title:'What the Music Box Knows',write(p){
 p.harmony(0,[['Am',4],['Fmaj7/A',4],['Am',2],['Bb/A',2],['Dm/A',2],['G#dim7/A',2],['Fm/Ab',4],['Em/G',2],['Gbmaj7',2],['F6',2],['E7b9',2],['Am',2],['Bb/A',2],['Bm7b5',2],['E7',2]]);
 p.level=1.35;
 // in, out
 const br=(b,ns,g)=>{for(const m of ns){p.note('ooh',p.at(b),1.05*p.barLen,m,[.01,.24*g],{atk:1.4,rel:.6});p.note('ooh',p.at(b+1,1),.6*p.barLen,m-(m===ns[0]?1:0),[.16*g,.01],{atk:.4,rel:.8})}p.note('choir',p.at(b),1.05*p.barLen,ns[0]-12,[.01,.2*g],{atk:1.4,rel:.6})};
 br(0,[60,64],.8);br(2,[60,64],.85);br(4,[60,65],.9);br(6,[60,64],.95);br(8,[60,64],1);br(10,[58,65],1.05);br(12,[62,65],1.1);br(14,[59,65],1.15);br(28,[60,64],.9);br(30,[58,62],.9);br(32,[59,65],.85);br(34,[59,64],.8);
 p.drum('_claves',0,16,'x...x...',.26,{div:2});p.drum('_logH',0,16,'..x...x.',.17,{div:2,m:66});p.drum('_claves',28,8,'x...x...',.26,{div:2});p.drum('_logH',28,8,'..x...x.',.17,{div:2,m:66});
 p.note('cb',p.at(0),8*p.barLen,33,[.24,.3],{atk:1,lp:900});p.note('subs',p.at(0),8*p.barLen,33,[.12,.16],{atk:.8});p.bass(8,28,[.32,.24],{lo:28,sub:.45,note:{lp:1000}});
 // through a door: right notes, wrong gaps, one bent
 p.tune(2,'A5:1 E5:.5 F5:.5 -:1 C5:1 | -:4 | -:4 | A5:1 E5:.5 F5:.5 Eb5:1 C5:1 | D5:1 -:1 C5:1 A4:1',[['mbox',1,.42]],[.8,1]);p.tune(8,'A5:1 E5:.5 F5:.5 E5:1 C5:1 | D5:1 B4:1 C5:1 A4:1 | Bb5:1 F5:.5 Gb5:.5 F5:1 D5:1 | -:1 C5:1 D5:1 Bb4:1',[['mbox',1,.42],['_harp',0,.2]],[.9,1]);p.tune(13,'-:2 F5:.5 E5:.5 F5:1 | G#5:1 F5:1 D5:1 B4:1 | -:4',[['celesta',1,.36]],1);
 p.level=1.08;
 // the candle leans
 p.pad('vlntr',8,8,[.1,.4],{lo:74,hi:88,n:2,note:{atk:1}});for(let i=0;i<14;i++){const b=9+i*.5;p.note('_bd',p.at(b),0,50,.14+.016*i);p.note('_bd',p.at(b)+.19,0,52,.09+.01*i)}p.note('_scrape',p.at(12),0,56,.2);p.note('_bow',p.at(6),0,58,.2);p.tune(12,'A3:3 Bb3:1 | A3:2 F3:2 | G#3:3 A3:1 | B3:2 D4:2',[['vc',0,.6,{lp:1800}]],[.7,1.1]);
 // it is not a draught
 p.note('_timp',p.at(16),0,44,.44);p.note('_gong',p.at(16),0,52,.14);p.note('piano',p.at(16),0,32,.7);p.note('piano',p.at(16),0,33,.35);p.note('_swellS',p.at(16)-1.55,0,60,.22);
 p.tune(16,'C4:2 Db4:1 C4:1 | Ab3:4 | C4:2 F4:1 E4:1 | C4:4 | B3:2 C4:1 B3:1 | G3:2 E4:2 | F4:2 Gb4:1 F4:1 | Db4:4 | D4:2 C4:1 A3:1 | F4:2 D4:2 | G#4:2 F4:1 E4:1 | D4:2 B3:2',[['vla',0,.8],['vc',0,.4]],[.75,1.15]);
 p.pad('vlntr',16,12,[.16,.5],{lo:75,hi:91,n:3});p.ost('vcsp',16,12,'0.....0. ..0.....',[.4,.7],{div:2,lo:38});p.ost('vlasp',20,8,'.1.2..1.',[.24,.55],{div:4,lo:62});p.drum('_claves',16,12,'x.x.x.x.',[.24,.4],{div:2});for(let i=0;i<24;i++){const b=16+i*.5;p.note('_bd',p.at(b),0,50,.24+.007*i);p.note('_bd',p.at(b)+.17,0,52,.15+.004*i)}
 const st=(b,x,ns,g)=>{for(const n of ns){p.note('vlnsp',p.at(b,x),.12,n,g);p.note('xylo',p.at(b,x),0,n,g*.5);p.note('piano',p.at(b,x),0,n-36,g*.6)}};st(17,2.5,[80,84],.5);st(19,3,[80,89],.55);st(21,1.5,[79,88],.6);st(23,.5,[82,85],.6);st(23,1.5,[82,85],.7);st(25,2,[81,86],.7);st(26,3,[80,89],.75);st(27,1,[83,89],.8);st(27,1.5,[83,89],.6);
 p.note('_bow',p.at(22),0,60,.28);p.note('_scrape',p.at(26),0,60,.22);
 p.level=1.6;
 // it was a draught
 p.note('_timp',p.at(28),0,45,.18);p.pad('vlntr',28,6,[.3,.08],{lo:76,hi:88,n:2,note:{atk:.1}});p.tune(29,'A5:1 E5:.5 F5:.5 E5:1 C5:1 | -:4 | -:2 D5:1 Bb4:1 | -:4 | B4:1 -:3 | -:4 | -:1 E5:1 -:2',[['mbox',1,.38]],[.95,.75]);
}};
