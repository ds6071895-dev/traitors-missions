// render.cpp — a small offline orchestra. Reads a score (text) on stdin, writes f32 stereo 48k.
//   S set midi cents path            a sample of an instrument (midi = sounding pitch, cents = how sharp it was recorded)
//   N t dur set midi g0 g1 pan send atk rel lp   a note; gain moves g0 -> g1 over its length
//   T path t0 off  tFade fadeLen gain            an existing recording, let go film-style (closes, sinks into the hall)
//   L secs ; O path
#include <cstdio>
#include <cstdlib>
#include <cmath>
#include <vector>
#include <string>
#include <map>
#include <complex>
#include <fstream>
#include <sstream>
#include <iostream>
#include <thread>
#include <cstring>
#include <cstdint>
#include <algorithm>
using namespace std; typedef vector<float> V; const double SR=48000, PI=M_PI;
struct Smp{V l,r;double sr=48000;double midi=60,cents=0;double rms=0.1;};
static uint32_t rd(const unsigned char*p,int n){uint32_t v=0;for(int i=0;i<n;i++)v|=(uint32_t)p[i]<<(8*i);return v;}
bool loadWav(const string&p,Smp&s){ifstream f(p,ios::binary);if(!f)return false;vector<unsigned char>b((istreambuf_iterator<char>(f)),{});if(b.size()<44)return false;
 size_t i=12;int ch=2,bits=16,fmt=1;while(i+8<=b.size()){string id((char*)&b[i],4);size_t n=rd(&b[i+4],4);unsigned char*d=&b[i]+8;
  if(id=="fmt "){fmt=rd(d,2);ch=rd(d+2,2);s.sr=rd(d+4,4);bits=rd(d+14,2);if(fmt==0xFFFE)fmt=rd(d+24,2);}
  if(id=="data"){n=min(n,b.size()-i-8);int B=bits/8;size_t fr=n/(B*ch);s.l.resize(fr);s.r.resize(fr);
   for(size_t k=0;k<fr;k++)for(int c=0;c<2;c++){unsigned char*q=d+(k*ch+min(c,ch-1))*B;float x=0;if(fmt==3&&B==4)memcpy(&x,q,4);else if(B==2)x=(int16_t)rd(q,2)/32768.f;else if(B==3)x=((int32_t)(rd(q,3)<<8)>>8)/8388608.f;else x=(int32_t)rd(q,4)/2147483648.f;(c?s.r:s.l)[k]=x;}
   break;}
  i+=8+n+(n&1);}
 return s.l.size()>100;}
void prep(Smp&s,bool keepLead){ // trim the lead-in, fade the tail, level to a common loudness
 size_t n=s.l.size();float pk=0;for(size_t i=0;i<n;i++)pk=max(pk,max(fabsf(s.l[i]),fabsf(s.r[i])));if(pk<=0)return;
 size_t a=0;if(!keepLead){while(a<n&&max(fabsf(s.l[a]),fabsf(s.r[a]))<pk*0.04f)a++;size_t back=(size_t)(s.sr*0.004);a=a>back?a-back:0;}
 s.l.erase(s.l.begin(),s.l.begin()+a);s.r.erase(s.r.begin(),s.r.begin()+a);n=s.l.size();
 size_t e=min(n,(size_t)(s.sr*0.25));for(size_t i=0;i<e;i++){float g=(float)i/e;s.l[n-1-i]*=g;s.r[n-1-i]*=g;}
 // loudest 0.3 s
 size_t w=(size_t)(s.sr*0.15);double best=0;for(size_t o=0;o+w<n;o+=w){double q=0;for(size_t i=o;i<o+w;i++)q+=s.l[i]*s.l[i]+s.r[i]*s.r[i];best=max(best,q/(2*w));}
 if(best<=0)best=pk*pk*0.1;s.rms=sqrt(best);float g=0.12/s.rms;for(auto&x:s.l)x*=g;for(auto&x:s.r)x*=g;}
void fft(vector<complex<float>>&a,bool inv){size_t n=a.size();for(size_t i=1,j=0;i<n;i++){size_t b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j)swap(a[i],a[j]);}
 for(size_t len=2;len<=n;len<<=1){double an=2*PI/len*(inv?1:-1);size_t h=len/2;vector<complex<float>>w(h);for(size_t k=0;k<h;k++)w[k]=complex<float>(cos(an*k),sin(an*k));
  for(size_t i=0;i<n;i+=len)for(size_t k=0;k<h;k++){auto u=a[i+k],v=a[i+k+h]*w[k];a[i+k]=u+v;a[i+k+h]=u-v;}}
 if(inv)for(auto&x:a)x/=(float)n;}
struct Note{double t,d;string set;double m,g0,g1,pan,send,atk,rel,lp;};
struct Tr{string p;double t0,off,tf,len,g;};
int main(){map<string,vector<Smp>>I;vector<Note>N;vector<Tr>TR;double L=60;string out="out.f32",line;int miss=0;
 while(getline(cin,line)){stringstream s(line);char k;if(!(s>>k))continue;
  if(k=='S'){string set,p;Smp x;s>>set>>x.midi>>x.cents;s>>p;if(!loadWav(p,x)){cerr<<"no sample "<<p<<"\n";miss++;continue;}prep(x,set.find("swell")!=string::npos||set.find("roll")!=string::npos);I[set].push_back(move(x));}
  if(k=='N'){Note n;s>>n.t>>n.d>>n.set>>n.m>>n.g0>>n.g1>>n.pan>>n.send>>n.atk>>n.rel>>n.lp;N.push_back(n);}
  if(k=='T'){Tr t;s>>t.p>>t.t0>>t.off>>t.tf>>t.len>>t.g;TR.push_back(t);}
  if(k=='L')s>>L; if(k=='O')s>>out;}
 { // made, not recorded: a falling boom, and a warm sine to sit under the basses
  Smp b;b.midi=31;size_t n=SR*2.6;b.l.resize(n);double ph=0;for(size_t i=0;i<n;i++){double t=i/SR,f=49*(1+0.9*exp(-t*22));ph+=2*PI*f/SR;b.l[i]=0.17*tanh(1.6*sin(ph))*exp(-t*1.9)*min(1.,t*500)*min(1.,(2.6-t)*4);}b.r=b.l;I["_sub"].push_back(b);
  Smp u;u.midi=33;n=SR*8;u.l.resize(n);for(size_t i=0;i<n;i++){double p=2*PI*55*i/SR;u.l[i]=0.17*(sin(p)+0.28*sin(2*p)+0.1*sin(3*p))/1.1;}u.r=u.l;I["subs"].push_back(u);}
 if(miss)return 1; size_t M=(size_t)(L*SR);int TH=4;vector<V>D(TH*4,V(M,0.f));
 map<string,int>rr;vector<int>pick(N.size());
 for(size_t i=0;i<N.size();i++){auto&v=I[N[i].set];if(v.empty()){cerr<<"no set "<<N[i].set<<"\n";return 1;}double b=1e9;for(auto&x:v)b=min(b,fabs(x.midi-N[i].m));vector<int>c;for(size_t q=0;q<v.size();q++)if(fabs(v[q].midi-N[i].m)<b+0.01)c.push_back(q);pick[i]=c[rr[N[i].set]++%c.size()];}
 vector<thread>th;for(int w=0;w<TH;w++)th.emplace_back([&,w]{V&dl=D[w*4],&dr=D[w*4+1],&sl=D[w*4+2],&sr_=D[w*4+3];
  for(size_t i=w;i<N.size();i+=TH){Note&n=N[i];Smp&x=I[n.set][pick[i]];double rate=x.sr/SR*pow(2,(n.m-x.midi-x.cents/100)/12);
   double len=x.l.size()-2,ls=min(len*0.35,x.sr*1.2),le=len-x.sr*0.35,xf=min((le-ls)*0.4,x.sr*0.5);bool loop=n.d>0&&n.d*SR*rate>le&&n.set[0]!='_';
   double pos=0;size_t s0=(size_t)max(0.,n.t*SR);double total=(n.d>0?n.d+n.rel*1.6:len/rate/SR);size_t cnt=(size_t)(total*SR);
   double a=n.lp>0?1-exp(-2*PI*n.lp/SR):1;double zl=0,zr=0,yl=0,yr=0;double pl=cos((n.pan+1)*PI/4)*1.2,pr=sin((n.pan+1)*PI/4)*1.2;
   auto rdS=[&](const V&b,double p)->double{size_t k=(size_t)p;if(k+1>=b.size())return 0;double f=p-k;return b[k]*(1-f)+b[k+1]*f;};
   for(size_t k=0;k<cnt&&s0+k<M;k++){double tt=k/SR;double l,r;
    if(loop&&pos>=le)pos-=(le-ls);
    if(!loop&&pos>=len)break; l=rdS(x.l,pos);r=rdS(x.r,pos);
    if(loop&&pos>le-xf){double f=(pos-(le-xf))/xf,q=pos-(le-ls);double c0=cos(f*PI/2),c1=sin(f*PI/2);if(q>=0){l=l*c0+rdS(x.l,q)*c1;r=r*c0+rdS(x.r,q)*c1;}}
    pos+=rate;double g=n.d>0?n.g0+(n.g1-n.g0)*min(1.,tt/n.d):n.g0;if(tt<n.atk){double e=tt/n.atk;g*=e*e*(3-2*e);}if(n.d>0&&tt>n.d)g*=exp(-(tt-n.d)/(n.rel*0.33));
    if(n.lp>0){zl+=a*(l-zl);yl+=a*(zl-yl);zr+=a*(r-zr);yr+=a*(zr-yr);l=yl;r=yr;}
    l*=g*pl;r*=g*pr;dl[s0+k]+=l;dr[s0+k]+=r;sl[s0+k]+=l*n.send;sr_[s0+k]+=r*n.send;}}});
 for(auto&t:th)t.join();for(int w=1;w<TH;w++)for(int c=0;c<4;c++){V&a=D[c],&b=D[w*4+c];for(size_t i=0;i<M;i++)a[i]+=b[i];V().swap(b);}
 V stem(M,0.f);
 for(auto&t:TR){ifstream f(t.p,ios::binary);f.seekg((streamoff)(t.off*SR)*8);vector<float>b((size_t)((t.tf+t.len-t.t0)*SR)*2+2);f.read((char*)b.data(),b.size()*4);size_t s0=t.t0*SR;double zl[3]={0},zr[3]={0};
  for(size_t k=0;k*2+1<b.size()&&s0+k<M;k++){double at=t.t0+k/SR,p=(at-t.tf)/t.len;p=max(0.,min(1.,p));double hz=19000*pow(240./19000,pow(p,0.8));double a=1-exp(-2*PI*hz/SR);double g=t.g*cos(p*PI/2)*min(1.,(at-t.t0)/1.5);double l=b[2*k],r=b[2*k+1];
   if(p>0)for(int q=0;q<3;q++){zl[q]+=a*(l-zl[q]);l=zl[q];zr[q]+=a*(r-zr[q]);r=zr[q];}else for(int q=0;q<3;q++){zl[q]=l;zr[q]=r;}
   double snd=0.75*sin(min(1.,p*2.2)*PI/2);D[0][s0+k]+=l*g*(1-0.35*p);D[1][s0+k]+=r*g*(1-0.35*p);D[2][s0+k]+=l*g*snd;D[3][s0+k]+=r*g*snd;}}
 // the hall: 3.4 s of decaying noise that darkens as it dies, different in each ear
 size_t H=(size_t)(3.6*SR),F=1;while(F<M+H)F<<=1;auto conv=[&](V&in,V&o,int seed,double shift){vector<complex<float>>a(F),h(F);uint32_t s=seed;double z=0,z2=0;double e=0;
  for(size_t i=0;i<H;i++){s=s*1664525u+1013904223u;double x=(int32_t)s/2147483648.0;double t=i/SR;double hz=7500*exp(-t*1.1)+700;double k=1-exp(-2*PI*hz/SR);z+=k*(x-z);z2+=0.012*(z-z2);double env=t<0.022?0:exp(-(t-0.022)*2.35)*(1-exp(-(t-0.022)*60));double v=(z-z2)*env*sqrt(7500/hz);h[i]=v;e+=v*v;}
  // a few early reflections
  double er[6][2]={{.013,.5},{.021,.42},{.029,.36},{.041,.3},{.053,.24},{.067,.2}};float n=1/sqrt(e);for(size_t i=0;i<H;i++)h[i]*=n;for(auto&q:er)h[(size_t)((q[0]+shift)*SR)]+=q[1]*0.35;
  // rumble out of the send
  double hp=0;for(size_t i=0;i<M;i++){hp+=0.012*(in[i]-hp);a[i]=in[i]-hp*0.8;}
  fft(a,false);fft(h,false);for(size_t i=0;i<F;i++)a[i]*=h[i];fft(a,true);o.resize(M);for(size_t i=0;i<M;i++)o[i]=a[i].real();};
 V wl,wr;thread A([&]{conv(D[2],wl,12345,0);}),B([&]{conv(D[3],wr,987654,.0031);});A.join();B.join();
 // bus: glue compression, then a soft ceiling
 double env=0;vector<float>o(M*2);double pk=0;for(size_t i=0;i<M;i++){double l=D[0][i]+wl[i],r=D[1][i]+wr[i];double p=max(fabs(l),fabs(r));env+=(p>env?0.0007:0.00006)*(p-env);double g=env>0.42?pow(env/0.42,-0.45):1;l*=g*.82;r*=g*.82;auto sat=[](double x){double a=fabs(x);return a<0.6?x:copysign(0.6+0.38*tanh((a-0.6)/0.38),x);};pk=max(pk,max(fabs(l),fabs(r)));o[2*i]=sat(l);o[2*i+1]=sat(r);}
 ofstream(out,ios::binary).write((char*)o.data(),o.size()*4);cerr<<"notes "<<N.size()<<" peak before ceiling "<<pk<<"\n";}
