// node look.js name   the recording, scene by scene: loudness, dead air, jumps
const fs=require('fs');const n=process.argv[2];const b=fs.readFileSync(__dirname+'/out/'+n+'.s16');const x=new Int16Array(b.buffer,b.byteOffset,b.length>>1);const ev=JSON.parse(fs.readFileSync(__dirname+'/out/'+n+'.json'));const SR=44100;const T=x.length/2/SR;
const db=(a,c)=>{let e=0,k=0;for(let i=Math.max(0,Math.floor(a*SR))*2;i<Math.min(x.length,Math.floor(c*SR)*2);i++){e+=(x[i]/32768)**2;k++}return 10*Math.log10(e/Math.max(1,k)+1e-10)};
const H=[];for(let t=0;t<T;t+=.5)H.push(db(t,t+.5));let q=0;const quiet=[];for(let i=0;i<=H.length;i++){if(i<H.length&&H[i]<-50)q++;else{if(q>=5)quiet.push([(i-q)/2,q/2]);q=0}}
console.log('length',(T/60).toFixed(1),'min; quiet over 2.5s:',quiet.map(([a,d])=>`${a}s for ${d}s`).join(', ')||'none');
const ph=ev.filter(e=>/^PHASE$|^front|^play p/.test(e[1]));ph.forEach((p,i)=>{const e=(ph[i+1]||[T])[0];console.log(String(p[0]).padStart(7),p.slice(1).join(' ').padEnd(22),'to',e.toFixed(0),'level',db(p[0],e).toFixed(1))});
let pk=0,cl=0;for(const v of x){const a=Math.abs(v);if(a>pk)pk=a;if(a>=32766)cl++}console.log('peak',(20*Math.log10(pk/32768)).toFixed(1),'samples at full scale',cl);
let j=[];for(let i=1;i<H.length;i++)if(H[i-1]-H[i]>26&&H[i]<-45)j.push(i/2);console.log('sudden drops at',j.join(' ')||'none');
