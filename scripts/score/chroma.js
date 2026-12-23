// chroma + bar energy of a region of a f32 stereo 48k file
const fs=require('fs');const [,,f,a,b]=process.argv;const SR=48000,B=fs.readFileSync(f);const X=new Float32Array(B.buffer,B.byteOffset,B.length/4);
const i0=Math.floor(a*SR),i1=Math.floor(b*SR);const D=8,N=(i1-i0)/D|0;const m=new Float32Array(N);for(let i=0;i<N;i++){let s=0;for(let k=0;k<D;k++)s+=X[2*(i0+i*D+k)]+X[2*(i0+i*D+k)+1];m[i]=s/(2*D)}
const sr=SR/D,W=4096,ch=new Float64Array(12),bass=new Float64Array(12);
for(let n=33;n<=84;n++){const fr=440*2**((n-69)/12);const c=2*Math.cos(2*Math.PI*fr/sr);for(let o=0;o+W<N;o+=W){let p=0,q=0;for(let i=0;i<W;i++){const w=.5-.5*Math.cos(2*Math.PI*i/W);const r=m[o+i]*w+c*p-q;q=p;p=r}const e=Math.sqrt(Math.max(0,p*p+q*q-c*p*q));ch[n%12]+=e;if(n<50)bass[n%12]+=e}}
const nm='C C# D Eb E F F# G G# A Bb B'.split(' ');const mx=Math.max(...ch),mb=Math.max(...bass);
console.log(a,b,'all ',nm.map((x,i)=>x+':'+(ch[i]/mx).toFixed(2)).join(' '));console.log('   bass',nm.map((x,i)=>x+':'+(bass[i]/mb).toFixed(2)).join(' '));
