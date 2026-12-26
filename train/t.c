// Self-play TD(lambda) trainer for long nardy
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <pthread.h>
#include <stdint.h>
#include <time.h>
typedef unsigned __int128 K;
typedef struct {signed char a[25],b[25];} P; // a = on roll; index = distance to go, 0 = off
#define OP(p) ((p)>12?(p)-12:(p)+12)
#define NI 190
#define NH 80
typedef struct {float w[NI][NH],bh[NH],v[3][NH],bo[3];} Net;
static Net N, Best;
typedef struct{uint64_t s;} R;
static inline uint32_t rn(R*r){r->s^=r->s<<13;r->s^=r->s>>7;r->s^=r->s<<17;return r->s>>32;}
static inline int die(R*r){return 1+(uint64_t)rn(r)*6/4294967296ull;}
static K key(const signed char*a){K k=0;for(int i=0;i<25;i++)k=(k<<4)|a[i];return k;}
// may side a keep this position? (no 6-block with nobody of b ahead of it)
static int okblock(const signed char*a,const signed char*b){
  int run=0,ahead=b[0];
  int cum[26];cum[0]=0;for(int i=0;i<25;i++)cum[i+1]=cum[i]+b[i];(void)ahead;
  for(int q=1;q<=24;q++){ if(a[OP(q)]){if(++run>=6&&cum[q-5]==0)return 0;}else run=0;}
  return 1;}
static int can(const signed char*a,const signed char*b,int p,int d,int far){
  if(!a[p])return 0; int t=p-d; if(t>=1)return !b[OP(t)];
  if(far>6)return 0; return t==0||far==p;}
static int farthest(const signed char*a){int p=24;while(p>0&&!a[p])p--;return p;}
#define MX 6000
typedef struct{signed char a[25];}A;
typedef struct{A m[MX];K k[MX];int n;int32_t h[16384];}L;
static void lclear(L*l){ l->n=0;memset(l->h,-1,sizeof l->h);}
static void add(L*l,const signed char*a){K k=key(a);uint32_t h=(uint32_t)(((uint64_t)k*0x9E3779B97F4A7C15ull^(uint64_t)(k>>64)*0xC2B2AE3D27D4EB4Full)>>50);
  while(l->h[h]>=0){if(l->k[l->h[h]]==k)return;h=(h+1)&16383;} if(l->n>=MX)return; l->h[h]=l->n;l->k[l->n]=k;memcpy(l->m[l->n++].a,a,25);}
static void step(const signed char*a,const signed char*b,int d,int h0,int lim,L*o){
  int far=farthest(a);
  for(int p=far;p>=1;p--)if(can(a,b,p,d,far)){ if(p==24&&h0-a[24]>=lim)continue;
    signed char c[25];memcpy(c,a,25);c[p]--;c[p-d>0?p-d:0]++;add(o,c);}}
static int filt(L*l,const signed char*b){int j=0;for(int i=0;i<l->n;i++)if(okblock(l->m[i].a,b)){if(i!=j)l->m[j]=l->m[i];j++;}l->n=j;return j;}
typedef struct{L l[5];}W;
static int gen1(const P*s,int d1,int d2,int lim,W*w,L**out){
  int h0=s->a[24];
  if(d1==d2){ int lv=0; lclear(&w->l[0]);add(&w->l[0],s->a);
    for(int k=1;k<=4;k++){lclear(&w->l[k]);for(int i=0;i<w->l[k-1].n;i++)step(w->l[k-1].m[i].a,s->b,d1,h0,lim,&w->l[k]);if(!w->l[k].n)break;lv=k;}
    for(;lv>0;lv--)if(filt(&w->l[lv],s->b)){*out=&w->l[lv];return lv;}
    *out=&w->l[0];return 0;}
  int hi=d1>d2?d1:d2,lo=d1+d2-hi; L*x=&w->l[1],*y=&w->l[2],*z=&w->l[3];
  lclear(x);lclear(y);lclear(z);step(s->a,s->b,hi,h0,lim,x);step(s->a,s->b,lo,h0,lim,y);
  for(int i=0;i<x->n;i++)step(x->m[i].a,s->b,lo,h0,lim,z);
  for(int i=0;i<y->n;i++)step(y->m[i].a,s->b,hi,h0,lim,z);
  if(filt(z,s->b)){*out=z;return 2;} if(filt(x,s->b)){*out=x;return 1;} if(filt(y,s->b)){*out=y;return 1;}
  lclear(&w->l[0]);add(&w->l[0],s->a);*out=&w->l[0];return 0;}
static int gen(const P*s,int d1,int d2,W*w,L**out){
  int n=gen1(s,d1,d2,1,w,out); if(s->a[24]==15&&n<(d1==d2?4:2)) n=gen1(s,d1,d2,2,w,out); return n;}
static void side(const signed char*a,const signed char*b,float*f){
  int i=0,pip=0,home=0;
  for(int p=1;p<=24;p++){int n=a[p];f[i++]=n>=1;f[i++]=n>=2;f[i++]=n>2?(n-2)/4.f:0;pip+=n*p;if(p<=6)home+=n;}
  f[i++]=a[0]/15.f;f[i++]=pip/180.f;f[i++]=(home+a[0])/15.f;f[i++]=home+a[0]==15;
  // longest run of a's points that still has b checkers behind it
  int run=0,best=0,far=farthest(b);for(int q=1;q<far;q++){if(a[OP(q)]){if(++run>best)best=run;}else run=0;}
  for(int k=2;k<=6;k++)f[i++]=best>=k; f[i++]=b[24]/15.f*best/6.f; f[i++]=far/24.f;
  int fa=farthest(a);
  for(int d=1;d<=6;d++){int c=0;for(int p=fa<23?fa:23;p>=1&&!c;p--)c=can(a,b,p,d,fa);f[i++]=c;}
  for(int d=1;d<=6;d++)f[i++]=can(a,b,24,d,fa);
}
#define NS 95
static void feat(const P*s,float*f){side(s->a,s->b,f);side(s->b,s->a,f+NS);}
static void fwd(const Net*n,const float*f,float*h,float*o){
  memcpy(h,n->bh,sizeof(float)*NH);
  for(int i=0;i<NI;i++)if(f[i]!=0){float x=f[i];const float*w=n->w[i];for(int j=0;j<NH;j++)h[j]+=x*w[j];}
  for(int j=0;j<NH;j++)h[j]=h[j]>0?h[j]:0.01f*h[j];
  for(int k=0;k<3;k++){float s=n->bo[k];for(int j=0;j<NH;j++)s+=h[j]*n->v[k][j];o[k]=1/(1+expf(-s));}}
static float eq(const float*o){return 2*o[0]-1+o[1]-o[2];}
static void swapP(P*r,const signed char*a,const signed char*b){memcpy(r->a,b,25);memcpy(r->b,a,25);}
static float evalAfter(const Net*n,const signed char*a,const signed char*b,float*o){ // equity for the player who moved
  if(a[0]==15){int g=b[0]==0;o[0]=0;o[1]=0;o[2]=g;return 1+g;}
  P r;swapP(&r,a,b);float f[NI],h[NH];feat(&r,f);fwd(n,f,h,o);return -eq(o);}
static void start(P*s){memset(s,0,sizeof*s);s->a[24]=s->b[24]=15;}
static void upd(Net*n,const float*f,const float*t,float lr){
  float h[NH],o[3],g[NH]={0};fwd(n,f,h,o);
  for(int k=0;k<3;k++){float e=(t[k]-o[k])*lr;for(int j=0;j<NH;j++){g[j]+=e*n->v[k][j];n->v[k][j]+=e*h[j];}n->bo[k]+=e;}
  for(int j=0;j<NH;j++){g[j]*=h[j]>0?1:0.01f;n->bh[j]+=g[j];}
  for(int i=0;i<NI;i++)if(f[i]!=0)for(int j=0;j<NH;j++)n->w[i][j]+=f[i]*g[j];}
static volatile long games;static long total;static int stop_;static double T0,Tmax;
static double now(){struct timespec t;clock_gettime(CLOCK_MONOTONIC,&t);return t.tv_sec+t.tv_nsec*1e-9;}
static void*worker(void*ar){R r={0x1234567ull*(1+(long)ar)+time(0)};for(int i=0;i<20;i++)rn(&r);W*w=malloc(sizeof(W));
  static __thread float F[400][NI];static __thread float O[400][3];
  while(!stop_){double fr=(now()-T0)/Tmax;if(fr>=1)break;float lr=0.02f*powf(0.02f,fr);float lam=fr<.1?.9f:fr<.4?.7f:.5f;
    P s;start(&s);int n=0;float t[3];
    for(;;){feat(&s,F[n]);float h[NH];fwd(&N,F[n],h,O[n]);n++;
      L*l;gen(&s,die(&r),die(&r),w,&l);float bv=-9,o[3];int bi=0;
      if(l->n>1)for(int i=0;i<l->n;i++){float v=evalAfter(&N,l->m[i].a,s.b,o);if(v>bv){bv=v;bi=i;}}
      A m=l->m[bi];
      if(m.a[0]==15){t[0]=1;t[1]=s.b[0]==0;t[2]=0;break;}
      P q;swapP(&q,m.a,s.b);s=q;if(n>=400)break;}
    if(n>=400)continue;
    for(int i=n-1;i>=0;i--){upd(&N,F[i],t,lr);
      float u[3];for(int k=0;k<3;k++)u[k]=lam*t[k]+(1-lam)*O[i][k];t[0]=1-u[0];t[1]=u[2];t[2]=u[1];}
    __sync_fetch_and_add(&games,1);}
  free(w);return 0;}
// opponents for benchmarking: net pointer or NULL = greedy heuristic
static float heur(const signed char*a,const signed char*b){float s=0;for(int p=1;p<=24;p++){s-=a[p]*p*0.02f;if(a[p]&&p<24&&p>6)s+=.3f;if(a[p]>2&&p<24)s-=.05f*(a[p]-2);}s-=a[24]*.2f;return s+a[0];}
static double match(const Net*x,const Net*y,int g){R r={777};W*w=malloc(sizeof(W));double tot=0;int wins=0,mars=0;long turns=0;
  for(int i=0;i<g;i++){P s;start(&s);int me=i&1;for(;;){turns++;L*l;gen(&s,die(&r),die(&r),w,&l);const Net*n=me?y:x;float bv=-1e9,o[3];int bi=0;
     for(int j=0;j<l->n;j++){float v=n?evalAfter(n,l->m[j].a,s.b,o):heur(l->m[j].a,s.b);if(v>bv){bv=v;bi=j;}}
     A m=l->m[bi];if(m.a[0]==15){int p=1+(s.b[0]==0);mars+=p==2;tot+=me?-p:p;wins+=!me;break;}P q;swapP(&q,m.a,s.b);s=q;me^=1;}}
  printf("  win %.1f%% eq %+.3f mars %.1f%% turns %.1f\n",100.*wins/g,tot/g,100.*mars/g,(double)turns/g);fflush(stdout);free(w);return tot/g;}
static float deep(const Net*n,const signed char*a,const signed char*b,W*w){float o[3];if(a[0]==15)return evalAfter(n,a,b,o);float s=0;P q;swapP(&q,a,b);
  for(int i=1;i<=6;i++)for(int j=i;j<=6;j++){L*l;gen(&q,i,j,w,&l);float bv=-9;for(int k=0;k<l->n;k++){float v=evalAfter(n,l->m[k].a,q.b,o);if(v>bv)bv=v;}s-=(i==j?1:2)/36.f*bv;}return s;}
typedef struct{A m;float f,d;}C2;static int cc(const void*x,const void*y){float d=((C2*)y)->f-((C2*)x)->f;return d>0?1:d<0?-1:0;}
static int top(const Net*n,const P*s,int d1,int d2,W*w,W*w2,C2*c,int keep){L*l;gen(s,d1,d2,w,&l);float o[3];static __thread C2 t[MX];int m=l->n;for(int i=0;i<m;i++){t[i].m=l->m[i];t[i].f=evalAfter(n,l->m[i].a,s->b,o);}qsort(t,m,sizeof(C2),cc);if(m>keep)m=keep;for(int i=0;i<m;i++){c[i]=t[i];c[i].d=m>1?deep(n,c[i].m.a,s->b,w2):0;}return m;}
static float roll(const Net*n,A a,const signed char*b,R*r,W*w){P s;swapP(&s,a.a,b);if(a.a[0]==15)return 1+(b[0]==0);int me=0;for(;;){L*l;gen(&s,die(r),die(r),w,&l);float bv=-9,o[3];int bi=0;if(l->n>1)for(int j=0;j<l->n;j++){float v=evalAfter(n,l->m[j].a,s.b,o);if(v>bv){bv=v;bi=j;}}A m=l->m[bi];if(m.a[0]==15){float p=1+(s.b[0]==0);return me?p:-p;}P q;swapP(&q,m.a,s.b);s=q;me^=1;}}
int main(int c,char**v){
  if(!strcmp(v[1],"train")){Tmax=atof(v[2]);int th=atoi(v[3]);srand(5);
    if(c>5){FILE*f=fopen(v[5],"rb");if(fread(&N,sizeof N,1,f)!=1)return 1;fclose(f);}else{
    for(int i=0;i<NI;i++)for(int j=0;j<NH;j++)N.w[i][j]=(rand()/(float)RAND_MAX-.5f)*.3f;
    for(int k=0;k<3;k++)for(int j=0;j<NH;j++)N.v[k][j]=(rand()/(float)RAND_MAX-.5f)*.2f;}
    T0=now();pthread_t t[64];for(long i=0;i<th;i++)pthread_create(&t[i],0,worker,(void*)i);
    double nx=Tmax/12;Net prev=N;while(now()-T0<Tmax){struct timespec z={1,0};nanosleep(&z,0);if(now()-T0>nx){nx+=Tmax/12;Net s=N;printf("t=%.0f games=%ld\n vs heur",now()-T0,games);match(&s,0,1000);printf(" vs prev");match(&s,&prev,4000);prev=s;}}
    for(int i=0;i<th;i++)pthread_join(t[i],0);FILE*f=fopen(v[4],"wb");fwrite(&N,sizeof N,1,f);fclose(f);printf("final games=%ld",games);match(&N,0,2000);}
  else if(!strcmp(v[1],"vs")){static Net A1,B1;FILE*f=fopen(v[2],"rb");fread(&A1,sizeof N,1,f);fclose(f);f=fopen(v[3],"rb");fread(&B1,sizeof N,1,f);fclose(f);match(&A1,&B1,atoi(v[4]));match(&A1,0,2000);}
  else if(!strcmp(v[1],"deep")){FILE*f=fopen(v[2],"rb");fread(&N,sizeof N,1,f);fclose(f);R r={atoi(v[3])*7919+13};for(int i=0;i<9;i++)rn(&r);W*w=malloc(sizeof(W)),*w2=malloc(sizeof(W));C2 c[8];double e=now()+25;int g=0,win=0;double tot=0,sq=0;
    while(now()<e){P s;start(&s);int me=g&1;for(;;){int k=top(&N,&s,die(&r),die(&r),w,w2,c,me?1:4),b=0;for(int i=1;i<k;i++)if(c[i].d>c[b].d)b=i;A m=c[b].m;if(m.a[0]==15){int p=1+(s.b[0]==0);p=me?-p:p;tot+=p;sq+=p*p;win+=!me;break;}P q;swapP(&q,m.a,s.b);s=q;me^=1;}g++;}
    printf("G %d %d %f %f\n",g,win,tot,sq);
    // flagged mistakes: does playing the position out agree with the coach?
    e=now()+30;while(now()<e){P s;start(&s);for(;;){int k=top(&N,&s,die(&r),die(&r),w,w2,c,6),b=0;for(int i=1;i<k;i++)if(c[i].d>c[b].d)b=i;int x=rn(&r)%k;float loss=c[b].d-c[x].d;
      if(loss>=.05&&rn(&r)%6==0&&now()<e){double z=0;for(int i=0;i<300;i++)z+=roll(&N,c[b].m,s.b,&r,w)-roll(&N,c[x].m,s.b,&r,w);printf("M %f %f\n",loss,z/300);}
      A m=c[rn(&r)%4?b:x].m;if(m.a[0]==15)break;P q;swapP(&q,m.a,s.b);s=q;}}}
  else if(!strcmp(v[1],"dump")){ // reference cases for JS parity
    FILE*f=fopen(v[2],"rb");if(fread(&N,sizeof N,1,f)!=1)return 1;R r={99};W*w=malloc(sizeof(W));
    for(int g=0;g<40;g++){P s;start(&s);for(;;){int d1=die(&r),d2=die(&r);L*l;int n=gen(&s,d1,d2,w,&l);
      unsigned sum=0;for(int i=0;i<l->n;i++){unsigned h=7;for(int j=0;j<25;j++)h=h*31+l->m[i].a[j];sum+=h;}
      float o[3],F[NI],h[NH];feat(&s,F);fwd(&N,F,h,o);
      printf("{\"a\":[");for(int j=0;j<25;j++)printf("%d%s",s.a[j],j<24?",":"");printf("],\"b\":[");for(int j=0;j<25;j++)printf("%d%s",s.b[j],j<24?",":"");
      printf("],\"d\":[%d,%d],\"used\":%d,\"n\":%d,\"sum\":%u,\"o\":[%f,%f,%f]}\n",d1,d2,n,l->n,sum,o[0],o[1],o[2]);
      A m=l->m[rn(&r)%l->n];if(g%2==0){float bv=-9,q[3];for(int i=0;i<l->n;i++){float e=evalAfter(&N,l->m[i].a,s.b,q);if(e>bv){bv=e;m=l->m[i];}}}
      if(m.a[0]==15)break;P q;swapP(&q,m.a,s.b);s=q;}}}
}
