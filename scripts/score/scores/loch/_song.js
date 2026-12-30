// The boat song: what the loch pieces share. In E minor, in a slow three, eight bars and eight more.
const {tr}=require('../../orch');
const A='B4:2 D5:1 | E5:2 D5:1 | B4:2 A4:1 | G4:3 | A4:2 B4:1 | D5:2 B4:1 | A4:2 G4:1 | F#4:3',B='B4:2 D5:1 | E5:2 F#5:1 | G5:2 F#5:1 | E5:3 | D5:2 B4:1 | A4:2 G4:1 | F#4:2 G4:1 | E4:3';
module.exports={A,B,at:(s,n)=>tr(s,n),CA:[['Em',1],['Cmaj7',1],['G',1],['Em/G',1],['D',1],['G/B',1],['Am7',1],['Bsus4',1]],CB:[['Em',1],['C',1],['G/B',1],['Am',1],['G',1],['Cmaj7',1],['B7',1],['Em',1]]};
