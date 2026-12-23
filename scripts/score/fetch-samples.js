// node fetch-samples.js   the orchestra: about 290 MB from jsDelivr into ./samples (not kept in git). Needs curl and ffmpeg.
const fs=require('fs'),{spawnSync}=require('child_process');const D=__dirname+'/samples';fs.mkdirSync(D,{recursive:true});
const BASE={vsco:'https://cdn.jsdelivr.net/gh/sgossner/VSCO-2-CE@master/',fluid:'https://cdn.jsdelivr.net/gh/gleitz/midi-js-soundfonts@gh-pages/FluidR3_GM/'};const FF=process.env.FFMPEG||(fs.existsSync(__dirname+'/ff')?__dirname+'/ff':'ffmpeg');
const rows=fs.readFileSync(__dirname+'/samples.tsv','utf8').trim().split('\n').map(l=>l.split('\t'));const need=rows.filter(([f,n])=>!fs.existsSync(`${D}/${f}`)||(+n&&fs.statSync(`${D}/${f}`).size!==+n));console.log(rows.length-need.length,'here,',need.length,'to fetch');if(!need.length)process.exit(0);
const cfg=need.map(([f,n,lib,p])=>`url = "${BASE[lib]}${p.split('/').map(encodeURIComponent).join('/')}"\n${+n?`range = "0-${n-1}"\n`:''}output = "${D}/${lib==='fluid'?f.replace('.wav','.mp3'):f}"\n`).join('next\n');
const r=spawnSync('curl',['-sfL','--retry','4','--parallel','--parallel-max','6','-K','-'],{input:cfg,stdio:['pipe','inherit','inherit']});
for(const[f,,lib]of need)if(lib==='fluid'){const m=`${D}/${f.replace('.wav','.mp3')}`;if(fs.existsSync(m))spawnSync(FF,['-v','error','-y','-i',m,`${D}/${f}`],{stdio:'inherit'})}
console.log('left:',rows.filter(([f])=>!fs.existsSync(`${D}/${f}`)).length)
