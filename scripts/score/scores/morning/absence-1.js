// The Empty Chair: one violin, saying it slowly. A long lament with a real middle, where C major arrives and is followed by F minor.
const solo=require('./_solo');
module.exports={id:'absence-1',kind:'bed',key:'Am',bpm:60,bars:20,loop:[0,20],title:'The Empty Chair',tail:4.5,write(p){
 p.harmony(0,[['Am',1],['Am/G',1],['Fmaj7',1],['E7sus4',.5],['E',.5],['Am/C',1],['Dm',1],['Bm7b5',1],['E',1],['F',1],['C/E',1],['Dm7',1],['G7sus4',.5],['G',.5],
  ['C',1],['C7/Bb',1],['F/A',1],['Fm/Ab',1],['C/G',1],['D7/F#',1],['Fmaj7',1],['E7sus4',.5],['E7',.5]]);
 const L='E5:3 D5:.5 C5:.5 | B4:1 C5:1 A4:2 | -:1 A4:.5 C5:.5 F5:1.5 E5:.5 | E5:1 D5:1 B4:2 | C5:1 E5:1 A5:2 | A5:1 G5:.5 F5:.5 D5:2 | B4:.5 D5:.5 F5:1 A5:2 | G#5:3 -:1 | A5:2 C6:2 | C6:1 B5:.5 A5:.5 G5:2 | F5:1 A5:1 D6:1.5 C6:.5 | C6:2 B5:2 | E6:3 D6:.5 C6:.5 | Bb5:1 C6:1 G5:2 | A5:1 F5:1 C5:1 F5:1 | Ab5:3 G5:.5 F5:.5 | E5:3 G5:1 | F#5:1 E5:.5 D5:.5 A4:2 | C5:1 E5:1 A4:2 | A4:1 B4:1 G#4:1 D5:1',S=L.split('|');
 solo(p,0,S.slice(0,8).join('|'),1.35,[.8,1],{atk:.2,send:.75});solo(p,8,S.slice(8,16).join('|'),1.6,[.85,1.05],{atk:.16,send:.7});solo(p,16,S.slice(16).join('|'),1.3,[.95,.72],{atk:.2,send:.75});
 // the room: a piano that plays one note a bar, and rings
 const pn=[[0,0,45],[0,2,64],[1,0,43],[2,0,41],[2,2.5,60],[3,0,40],[3,2,56],[4,0,48],[4,2,57],[5,0,50],[6,0,47],[6,2,62],[7,0,40],[7,2,59],[7,3,64]];for(const[b,x,m]of pn)p.note('piano',p.at(b,x),0,m,m<52?.5:.32);
 p.bass(1,7,[.12,.26],{lo:28});p.pad('vla',2,6,[.08,.24],{lo:52,hi:65,n:2,note:{atk:1.2,rel:1.2,lp:1900}});
 // second strain: the celli rise to meet it
 p.tune(8,'A3:2 F3:2 | G3:2 C4:2 | A3:1 D4:1 F4:2 | F4:1 E4:1 D4:2 | C4:1 G4:1 E4:2 | E4:2 C4:1 Bb3:1 | C4:3 A3:1 | C4:2 Ab3:2',[['vc',0,.72,{atk:.25}]],[.7,1.05]);
 p.pad('vla',8,8,[.26,.42],{lo:52,hi:67,n:2,note:{atk:.6}});p.pad('vln',10,6,[.1,.3],{lo:57,hi:70,n:2,note:{atk:.8,lp:3000}});p.bass(8,8,[.3,.5],{lo:28});
 p.pad('ooh',11,5,[.1,.34],{lo:60,hi:74,n:3,note:{atk:.9}});p.pad('hn',12,4,[.16,.34],{lo:48,hi:62,n:2,note:{lp:1500}});
 for(let i=0;i<4;i++){const c=p.chordAt(12+i).c,t=p.tones(c,43,79);[0,2,3,5,6,5,3,2].forEach((k,x)=>p.note('_harp',p.at(12+i,x/2),0,t[Math.min(k,t.length-1)],(x?.36:.52)))}
 p.swell(p.at(12),.12,'M');p.note('_timp',p.at(12),0,48,.22);
 // and leaves it alone again
 p.pad('vla',16,4,[.34,.08],{lo:52,hi:65,n:2,note:{atk:.6,rel:1.2,lp:2000}});p.bass(16,4,[.4,.12],{lo:28});p.tune(16,'C4:4 | C4:4 | A3:4 | B3:2 G#3:1.5 -:.5',[['vc',0,.42,{atk:.4,lp:2000}]],[1,.5]);
 for(const[b,x,m]of[[16,0,43],[16,2,64],[17,0,42],[18,0,41],[18,2,57],[19,0,40],[19,2,56]])p.note('piano',p.at(b,x),0,m,m<52?.46:.28);
}};
