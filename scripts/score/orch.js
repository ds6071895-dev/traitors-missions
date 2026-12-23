/* orch.js — the band every score is written for. See SCORES.md. */
const fs=require('fs'),path=require('path');const DIR=__dirname;
const T=()=>JSON.parse(fs.readFileSync(DIR+'/tuning.json'));const PK=()=>JSON.parse(fs.readFileSync(DIR+'/peaks.json'));
const PC={C:0,'C#':1,Db:1,D:2,'D#':3,Eb:3,E:4,F:5,'F#':6,Gb:6,G:7,'G#':8,Ab:8,A:9,'A#':10,Bb:10,B:11};
/* name: [file pattern, how pitch is read, trim, pan, reverb send, [lowest, highest] sounding midi, how long notes behave] */
const I={
 vln:[/Violin_Section__susVib/,12,1.15,-.45,.5,[55,96],'sus'], vlnsp:[/Violin_Section__Spic/,12,1.25,-.5,.4,[55,96],'short'], vlntr:[/Violin_Section__Trem/,12,1.3,-.45,.55,[58,96],'sus'], vlnpz:[/Violin_Section__Pizz/,12,.9,-.45,.42,[55,93],'pluck'],
 vla:[/Viola_Section__susvib/,12,1.15,.15,.5,[48,84],'sus'], vlasp:[/Viola_Section__spic/,12,1.05,.2,.38,[48,86],'short'], vlapz:[/Viola_Section__pizz/,12,.9,.2,.4,[48,84],'pluck'],
 vc:[/Cello_Section__susvib/,12,.95,.4,.42,[36,72],'sus'], vcsp:[/Cello_Section__spic/,12,1.1,.35,.32,[36,72],'short'], vcpz:[/Cello_Section__pizz/,12,1,.35,.36,[36,70],'pluck'],
 cb:[/Contrabass__SusVib/,12,1.35,.5,.3,[26,55],'sus'], cbsp:[/Contrabass__Spic/,12,1.45,.45,.25,[26,55],'short'], cbpz:[/Contrabass__Pizz/,12,1.2,.45,.28,[26,55],'pluck'],
 solovln:[/Solo_Violin__Arco/,'lab',.85,-.2,.6,[55,96],'sus'],
 hn:[/Horn__sus/,12,.92,-.25,.7,[38,74],'sus'], hnst:[/Horn__stac/,12,.95,-.25,.6,[38,74],'pluck'], tbn:[/Trombone__sus/,12,.95,.3,.6,[36,68],'sus'], tbnst:[/Trombone__stac/,12,.95,.3,.5,[36,68],'pluck'], tuba:[/Tuba__sus/,12,1.35,.2,.45,[26,56],'sus'],
 tpt:[/Trumpet__sus/,'auto',.8,.05,.6,[54,86],'sus'], tptst:[/Trumpet__stac/,'auto',.85,.05,.5,[54,86],'pluck'],
 fl:[/Flute__susvib/,'auto',.8,-.12,.65,[59,96],'sus'], ob:[/Oboe__Vib/,'auto',.75,.1,.6,[58,88],'sus'], cl:[/Clarinet__sus/,'auto',.8,-.1,.6,[50,88],'sus'], bn:[/Bassoon__vib/,12,.85,.18,.5,[34,70],'sus'],
 choir:['choir_',0,.62,0,.95,[38,86],'sus'], ooh:['fl_voice_oohs_',0,.62,.05,.95,[46,86],'sus'], pipes:['fl_bagpipe_',0,.42,-.1,.7,[46,86],'sus'], fiddle:['fl_fiddle_',0,.7,-.25,.6,[52,98],'sus'], ehorn:['fl_english_horn_',0,.7,.12,.65,[50,84],'sus'], shaku:['fl_shakuhachi_',0,.7,-.15,.8,[55,88],'sus'], panfl:['fl_pan_flute_',0,.7,.1,.8,[58,88],'sus'],
 organ:['fl_church_organ_',0,.6,0,.7,[34,86],'sus'], celesta:['fl_celesta_',0,1,.3,.75,[58,98],'pluck'], mbox:['fl_music_box_',0,1,.25,.75,[58,98],'pluck'], bells:['fl_tubular_bells_',0,.95,.2,.8,[46,86],'pluck'], dulc:['fl_dulcimer_',0,.8,-.3,.5,[46,86],'pluck'], hpsi:['fl_harpsichord_',0,.62,-.2,.5,[46,86],'pluck'], taiko:['fl_taiko_drum_',0,1.7,0,.35,[30,52],'pluck'],
 _glock:[/glock/,'raw',1.15,.3,.8,[79,104],'pluck'], _harp:[/KSHarp/,0,1.3,-.35,.6,[30,86],'pluck'], marimba:[/Marimba/,'auto',1,.25,.45,[40,90],'pluck'], xylo:[/Xylo/,'auto',.7,-.25,.5,[60,103],'pluck'], piano:[/Upright/,'auto',.85,-.1,.5,[26,96],'pluck'],
 _timp:[/Timpani[234]_Hit/,'raw',1.9,.1,.4,[36,62],'pluck'], _roll:[/Timpani\d_Roll/,'raw',1.5,.1,.45,[36,60],'roll'],
 _bd:[/BDrum/,'perc',4.2,0,.3], _snare:[/Snare2-HitSN/,'perc',.7,-.1,.4], _snroll:[/Snare2-rollSN/,'perc',.8,-.1,.45], _tamb:[/Tamb1/,'perc',.6,.35,.4], _anvil:[/Anvil/,'perc',.8,-.3,.6], _brake:[/BrakeDrum/,'perc',.8,.3,.5], _claves:[/Claves/,'perc',.6,.4,.5], _tri:[/Triangle/,'perc',.5,.4,.6], _belltree:[/BellTree/,'perc',.7,.3,.7], _logL:[/LogDrumLo/,'perc',1.1,-.3,.4], _logH:[/LogDrumHi/,'perc',.9,.3,.4], _tumba:[/Tumba/,'perc',1.3,.25,.35], _ratchet:[/Ratchet/,'perc',.5,-.3,.4], _bdrub:[/bassdrum_rub/,'perc',1,0,.7], _bow:[/susCymb1-bow/,'perc',.7,.2,.8], _scrape:[/gongscrape/,'perc',.7,-.2,.8],
 _crash:[/crash1_ff/,'perc',1.9,-.2,.5], _crashm:[/crash1_mf/,'perc',1.2,-.2,.5], _cym:[/susCymb1-hit_mp/,'perc',.8,.2,.5], _gong:[/gongHit/,'perc',1.3,.15,.6], _swellL:[/cresc-Long/,'perc',1.05,.2,.5], _swellM:[/cresc-Median/,'perc',1.6,-.1,.5], _swellS:[/cresc-Short/,'perc',1.4,0,.5],
 _sub:[null,31,1,0,.04], subs:[null,33,1,0,0,[24,45],'sus'],
};
const QUAL={'':[0,4,7],m:[0,3,7],'7':[0,4,7,10],m7:[0,3,7,10],maj7:[0,4,7,11],mM7:[0,3,7,11],sus4:[0,5,7],sus2:[0,2,7],'7sus4':[0,5,7,10],dim:[0,3,6],dim7:[0,3,6,9],m7b5:[0,3,6,10],'7b9':[0,4,7,10,13],'7sus4b9':[0,5,7,10,13],add9:[0,4,7,14],madd9:[0,3,7,14],'6':[0,4,7,9],m6:[0,3,7,9],aug:[0,4,8],'5':[0,7]};
function chord(n){const m=/^([A-G][b#]?)([^/]*)(?:\/([A-G][b#]?))?$/.exec(n);if(!m||!QUAL[m[2]])throw Error('chord? '+n);const r=PC[m[1]];return{name:n,root:r,bass:m[3]!=null?PC[m[3]]:r,pcs:QUAL[m[2]].map(x=>(x+r)%12)}}
const NOTE=s=>{if(typeof s==='number')return s;const m=/^([A-G][b#]?)(-?\d)$/.exec(s);if(!m)throw Error('note? '+s);return 12*(+m[2]+1)+PC[m[1]]};
class Piece{
 constructor(spec){Object.assign(this,{meter:4},spec);this.q=60/spec.bpm;this.barLen=this.meter*this.q;this.lead=spec.lead??(spec.kind==='bed'?.25:0);this.ev=[];this.used=new Set();this.warn=new Set();this.harm=[];this.pk=PK();let s=7;for(const c of spec.id)s=(s*31+c.charCodeAt(0))%2147483646+1;this._s=s;this.level=1;this.end=0}
 rnd(){this._s=(this._s*16807)%2147483647;return this._s/2147483647-.5}
 at(bar,beat=0){return this.lead+(bar*this.meter+beat)*this.q}
 /* one note: instrument, time in seconds, length in seconds (0 = let it ring), pitch, loudness 0..1 (or [from,to]) */
 note(inst,t,d,m,g=.5,o={}){const X=I[inst];if(!X)throw Error('no instrument '+inst);m=m==null?60:NOTE(m);const perc=X[1]==='perc'||inst==='_sub';if(X[5]&&(m<X[5][0]||m>X[5][1]))this.warn.add(`${inst} ${m} is outside ${X[5]}`);
  let[g0,g1]=Array.isArray(g)?g:[g,g];const kind=X[6]||'pluck';if(perc&&inst!=='_sub'&&o.dur==null)d=0;if(kind==='pluck'&&o.damp==null)d=0;
  const atk=o.atk??(kind==='sus'?Math.min(.12,d*.3):.002),rel=o.rel??(kind==='sus'?.5:.35);const tight=o.tight??(kind!=='sus');t=Math.max(0,t+this.rnd()*(tight?.004:.018));if(!isFinite(t)||!isFinite(d)||!isFinite(m)||!isFinite(g0)||!isFinite(g1))throw Error(`${this.id}: bad note ${inst} t=${t} d=${d} m=${m} g=${g0},${g1}`);const k=X[2]*this.level*(o.k??1);
  this.used.add(inst);this.ev.push(`N ${t.toFixed(4)} ${Math.max(0,d).toFixed(4)} ${inst} ${m} ${(g0*k).toFixed(4)} ${(g1*k).toFixed(4)} ${((o.pan??X[3])+this.rnd()*.08).toFixed(3)} ${o.send??X[4]} ${atk} ${rel} ${o.lp??0}`);this.end=Math.max(this.end,t+d+(kind==='sus'?rel:1));return this}
 /* say what the harmony is: pads, basses and ostinatos read it, and check.js holds the sound to it */
 harmony(bar,list){let b=bar;for(const[n,len]of list){this.harm.push({bar:b,bars:len,c:chord(n)});b+=len}return this}
 chordAt(bar){let r=null;for(const h of this.harm)if(bar>=h.bar-1e-6&&bar<h.bar+h.bars-1e-6)r=h;if(!r)throw Error(this.id+': no harmony at bar '+bar);return r}
 spans(from,bars){const o=[];for(const h of this.harm){const a=Math.max(from,h.bar),b=Math.min(from+bars,h.bar+h.bars);if(b-a>1e-6)o.push({bar:a,bars:b-a,c:h.c})}return o.sort((x,y)=>x.bar-y.bar)}
 /* chord tones between two pitches */
 tones(c,lo,hi){lo=NOTE(lo);hi=NOTE(hi);const o=[];for(let m=lo;m<=hi;m++)if(c.pcs.includes(m%12))o.push(m);return o}
 bassNote(c,lo=28){let m=NOTE(lo);while(m%12!==c.bass)m++;return m}
 /* sustained harmony, voice-led, over a stretch of bars. g=[from,to] across the whole stretch */
 pad(inst,bar,bars,g,o={}){const S=this.spans(bar,bars);let prev=null;const lo=NOTE(o.lo??55),hi=NOTE(o.hi??74),n=o.n??3;const G=Array.isArray(g)?g:[g,g];for(const s of S){const all=this.tones(s.c,lo,hi);let v;if(!prev){const mid=(lo+hi)/2;v=all.slice().sort((a,b)=>Math.abs(a-mid)-Math.abs(b-mid)).slice(0,n)}else{v=[];for(const p of prev){const x=all.filter(m=>!v.includes(m)).sort((a,b)=>Math.abs(a-p)-Math.abs(b-p))[0];if(x!=null)v.push(x)}}prev=v;const f=x=>G[0]+(G[1]-G[0])*(x-bar)/bars;for(const m of v)this.note(inst,this.at(s.bar)-.03,s.bars*this.barLen-.05,m,[f(s.bar),f(s.bar+s.bars)],{atk:.4,rel:.8,...o.note})}return this}
 /* long bass notes on the harmony (plus a warm sine beneath unless sub:0) */
 bass(bar,bars,g,o={}){const G=Array.isArray(g)?g:[g,g];const f=x=>G[0]+(G[1]-G[0])*(x-bar)/bars;for(const s of this.spans(bar,bars)){const m=this.bassNote(s.c,o.lo??28),d=s.bars*this.barLen-.06,gg=[f(s.bar),f(s.bar+s.bars)];for(const i of o.inst?[].concat(o.inst):['cb'])this.note(i,this.at(s.bar)-.03,d,m+(i==='vc'?12:0),gg,{atk:.3,rel:.7,...o.note});if(o.sub!==0)this.note('subs',this.at(s.bar),d-.04,m>45?m-12:m,gg.map(x=>x*(o.sub??.9)),{atk:.25,rel:.4})}return this}
 /* a repeating figure. steps: string of chord-tone numbers over the harmony, '.' rests, 'a'..'f' = the tones 10..15; div = steps a beat; e.g. '0121 3121' */
 ost(inst,bar,bars,steps,g,o={}){const st=steps.replace(/\s/g,''),div=o.div??2,G=Array.isArray(g)?g:[g,g],N=Math.round(bars*this.meter*div),lo=o.lo??I[inst][5][0]+7;const acc=o.accent??[1.2,.8,.95,.8];for(let i=0;i<N;i++){const ch=st[i%st.length];if(ch==='.')continue;const c=this.chordAt(bar+i/(this.meter*div)).c;const ts=this.tones(c,lo,o.hi??127);const m=ts[Math.min(ts.length-1,parseInt(ch,16))];const x=G[0]+(G[1]-G[0])*i/N;const k=i%(this.meter*div)===0?1.12:1;this.note(inst,this.at(bar)+i*this.q/div+(o.swing&&i%2?o.swing*this.q/div:0),o.len??Math.min(.2,this.q/div*.9),m+(o.oct??0)*12,x*k*acc[Math.floor(i*4/div)%4%acc.length]/1,o.note||{})}return this}
 /* a drum line: 'X' accent, 'x' hit, 'o' soft, '.' rest */
 drum(inst,bar,bars,pat,g,o={}){const st=pat.replace(/[\s|]/g,''),div=o.div??4,G=Array.isArray(g)?g:[g,g],N=Math.round(bars*this.meter*div);for(let i=0;i<N;i++){const ch=st[i%st.length];const k={X:1.15,x:.8,o:.45}[ch];if(!k)continue;this.note(inst,this.at(bar)+i*this.q/div,0,o.m??60,(G[0]+(G[1]-G[0])*i/N)*k,{pan:o.spread?((i*7%5)/4-.5)*o.spread:undefined,...o.note})}return this}
 /* a tune: 'G4:3 A4:1 -:2 Bb4:2' (pitch:beats). insts: [[inst, octave shift, loudness, opts], ...] */
 tune(bar,str,insts,g=.8,o={}){let x=o.beat??0;const L=str.trim().split(/\s+/).filter(s=>s!=='|').map(s=>{const[n,d]=s.split(':');return[n==='-'?null:NOTE(n),+d]});const tot=L.reduce((a,n)=>a+n[1],0);const G=Array.isArray(g)?g:[g,g];let y=0;for(const[m,d]of L){if(m!=null)for(const[inst,oc,k,op]of insts){const u=G[0]+(G[1]-G[0])*y/tot;this.note(inst,this.at(bar,x)-(I[inst][6]==='sus'?.03:0),d*this.q-.02,m+12*oc,[u*k*.9,u*k],{atk:.08,rel:.4,...op})}x+=d;y+=d}return this}
 /* the big gestures. t in seconds: use p.at(bar) */
 boom(t,g=1,o={}){this.note('_bd',t,0,52,.95*g);this.note('_timp',t,0,o.m??43,.75*g);if(o.gong!==0)this.note('_gong',t,0,55,.32*g*(o.gong??1));this.note('_sub',t,0,o.sub??31,1.5*g);return this}
 crash(t,g=.5){return this.note('_crash',t,0,60,g)}
 /* a cymbal swell whose loudest moment lands at t. size: 'L' (7 s), 'M' (4 s), 'S' */
 swell(t,g=.35,size='L'){const k={L:'Long',M:'Median',S:'Short'}[size];return this.note('_swell'+size,t-this.pk[k],0,60,g)}
 /* a timpani roll growing from a to b */
 roll(a,b,m,g=[.05,.5]){return this.note('_roll',a,b-a,m,g,{atk:.4,rel:.15})}
 text(L){const t=T();const out=[];for(const s of this.used){const X=I[s];if(!X[0])continue;const files=typeof X[0]==='string'?fs.readdirSync(DIR+'/samples').filter(f=>f.startsWith(X[0])&&f.endsWith('.wav')):Object.keys(t).filter(f=>X[0].test(f));if(!files.length)throw Error('no samples for '+s);
   let off=X[1];if(off==='auto'||off==='lab'){const c={};for(const f of files)if(t[f].off!=null)c[t[f].off]=(c[t[f].off]||0)+1;off=off==='lab'?0:+Object.keys(c).sort((a,b)=>a-b).find(k=>c[k]>=files.length*.3)}
   for(const f of files){let m,c=0;if(typeof X[0]==='string'){const q=/_([A-G]b?)(\d)\.wav$/.exec(f);m=12*(+q[2]+1)+PC[q[1]]}else if(X[1]==='perc')m=60;else{const z=t[f];m=X[1]==='raw'?z.midi:z.midi-z.off+off;c=z.cents}out.push(`S ${s} ${m} ${c} ${DIR}/samples/${f}`)}}
  return out.concat(this.ev,`L ${L.toFixed(3)}`,`O ${process.env.OUT||'/dev/null'}`).join('\n')+'\n'}
}
module.exports={Piece,I,PC,QUAL,chord,NOTE,DIR};
/* shared tunes, so the whole night sounds like one film. In G minor; tr() moves them. */
const tr=(str,semis)=>str.trim().split(/\s+/).map(s=>{if(s==='|')return s;const[n,d]=s.split(':');if(n==='-')return s;const m=NOTE(n)+semis;return ['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B'][m%12]+(Math.floor(m/12)-1)+':'+d}).join(' ');
const THEMES={
 castle:'G4:3 A4:1 Bb4:2 A4:1 G4:1 | Bb4:3 C5:1 Bb4:2 G4:2 | D5:3 C5:1 Bb4:2 D5:2 | C5:3 Bb4:1 A4:4 | Eb5:3 D5:1 C5:2 Eb5:2 | D5:3 C5:1 Bb4:4 | C5:2 Bb4:2 A4:2 Eb5:2 | D5:5 C5:1 A4:1 F#4:1', // over Gm Eb Bb F Cm Gm Am7b5 D, 2 bars each
 traitors:'G5:1 D5:.5 Eb5:.5 D5:1 Bb4:1 C5:1 A4:1 Bb4:1 G4:1',          // the music box: 2 bars, circling
 plot:'G4:3 A4:1 Bb4:4 | C5:3 Bb4:1 G4:4 | A4:3 Bb4:1 A4:2 G4:2 | F#4:5 D4:3', // over Eb Cm D7sus4 D
};
Object.assign(module.exports,{tr,THEMES});
