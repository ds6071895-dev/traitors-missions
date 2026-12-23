// "...a FAITHFUL." The castle's great tune, tried by one hand on a piano. It gets as far as the third line and cannot go on.
const {riff,blk}=require('./_kit');
module.exports={id:'reveal-faithful-2',kind:'hit',key:'Am',bpm:80,bars:4,hit:0,lead:.05,tail:1.8,title:'A Faithful (Broken Castle)',scene:'reveal',write(p){p.level=.88;
 p.harmony(0,[['Bb/A',.75],['Am',1],['F',.75],['Dm',.5],['E7sus4',.5],['Am',.5]]);
 const h=p.at(0);p.boom(h,1.5,{m:45});p.crash(h,.65);p.note('piano',h,0,33,1.2);p.note('piano',h,0,34,1);
 // B flat over A: a door closing on fingers
 for(const[i,n,g]of[['tuba',33,.8],['cb',33,.8],['tbn',46,.8],['tbn',53,.8],['hn',58,.8],['hn',62,.8],['hn',65,.7],['tpt',70,.5],['tpt',77,.45],['choir',57,.6],['choir',58,.6],['choir',65,.7],['choir',70,.6],['vlntr',81,.6],['vlntr',82,.6]])p.note(i,h,.75,n,[g,g*.45],{atk:.012,rel:1.5});p.drum('_timp',0,.75,'.xxx xx. x..',[.6,.2],{div:3,m:45});
 // castle, in A minor: A B C B A / C D C A / E ... and it stops, tries the E again, gives up
 [[2.6,'A4',.8],[4.1,'B4',.55],[4.6,'C5',.74],[5.6,'B4',.5],[6.1,'A4',.6],[7.2,'C5',.78],[8.7,'D5',.5],[9.2,'C5',.62],[10.3,'A4',.5],[11.6,'E5',.62],[13.4,'E5',.34]].forEach(([x,n,g])=>p.note('piano',p.at(0,x),0,n,g*1.4,{lp:3600,send:.8}));
 [[2.6,'A2'],[4.6,'E3'],[7.2,'F2'],[9.2,'C3'],[10.3,'D3'],[11.6,'E2']].forEach(([x,n])=>p.note('piano',p.at(0,x),0,n,.52,{lp:1500}));
 blk(p,0,'-:3 A3+E4:4 A3+C4:3 A3+D4:2 A3+B3:2 A3+C4:1',[['vla',0,.42],['ooh',0,.45]],[.5,.5],{atk:.7,rel:1.4});p.tune(0,'-:3 A1:4 F2:3 D2:2 E2:2 A1:1',[['cb',0,.6],['subs',0,.45]],[.7,.5]);
 // the horn remembers how it should have gone, far away
 p.tune(0,'-:11.8 E5:1.8 D5:.6 C5:1.6',[['hn',-1,.42,{lp:900,atk:.3,rel:1.4,send:1}]],1);p.note('vlntr',p.at(2,2),4.6,88,[.05,.16],{atk:1.4,rel:1.6});p.note('_bow',p.at(0,2.4),0,60,.4);
}};
