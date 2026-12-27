#define main main0
#include "t.c"
#undef main
/* one-sided bear-off: chance to finish in n rolls, all checkers on points 0..6 */
#define BN 54264
#define BR 24
static float BD[BN][BR];static float BE[BN];static int C_[24][8];
static int bix(const signed char*a){int s=0,r=0;for(int p=6;p>=1;p--){s+=a[p];r+=C_[s+6-p][7-p];}return r;} // rank by partial sums (combinatorial number system)
static void binit(W*w){for(int n=0;n<24;n++)for(int k=0;k<8;k++)C_[n][k]=k==0?1:n==0?0:C_[n-1][k-1]+C_[n-1][k];
  // order by pips
  static signed char st[BN][7];static int ord[BN],pc[BN];int n=0;signed char a[25]={0};
  for(a[1]=0;a[1]<=15;a[1]++)for(a[2]=0;a[1]+a[2]<=15;a[2]++)for(a[3]=0;a[1]+a[2]+a[3]<=15;a[3]++)for(a[4]=0;a[1]+a[2]+a[3]+a[4]<=15;a[4]++)for(a[5]=0;a[1]+a[2]+a[3]+a[4]+a[5]<=15;a[5]++)for(a[6]=0;a[1]+a[2]+a[3]+a[4]+a[5]+a[6]<=15;a[6]++){int x=bix(a);if(x<0||x>=BN){printf("bad %d\n",x);exit(1);}memcpy(st[x],a,7);n++;pc[x]=0;for(int p=1;p<7;p++)pc[x]+=p*a[p];}
  int m=0;for(int s=0;s<=90;s++)for(int i=0;i<BN;i++)if(pc[i]==s)ord[m++]=i;
  if(n!=BN||m!=BN){printf("bad count %d %d\n",n,m);exit(1);}
  P q;memset(&q,0,sizeof q);q.b[0]=15;
  for(int i=0;i<BN;i++){int x=ord[i];if(pc[x]==0){BD[x][0]=1;continue;}memset(q.a,0,25);int t=0;for(int p=1;p<7;p++)t+=q.a[p]=st[x][p];q.a[0]=15-t;double e=1;
    for(int d1=1;d1<=6;d1++)for(int d2=d1;d2<=6;d2++){L*l;gen(&q,d1,d2,w,&l);int b=0;float bv=99;for(int j=0;j<l->n;j++){int y=bix(l->m[j].a);if(BE[y]<bv){bv=BE[y];b=y;}}float z=(d1==d2?1:2)/36.f;e+=z*bv;for(int k=1;k<BR;k++)BD[x][k]+=z*BD[b][k-1];}BE[x]=e;}
  printf("bearoff 15 on 6: %.3f rolls, 1 on 6: %.4f (exact 1+9/36=1.25)\n",0.+BE[bix((signed char[25]){0,0,0,0,0,0,15})],BE[bix((signed char[25]){14,0,0,0,0,0,1})]);}
static int home(const signed char*a){return farthest(a)<=6;}
static float bo(const signed char*a,const signed char*b){ // equity for side a that just moved; b on roll
  const float*x=BD[bix(a)],*y=BD[bix(b)];float w=0,c=0;for(int k=1;k<BR;k++){c+=y[k];w+=x[k]*(1-c);} /* a finishes on its k-th roll; b has had k rolls */ if(a[0]==15)w=1;return 2*w-1;}
static float ev(const signed char*a,const signed char*b){float o[3];if(a[0]!=15&&home(a)&&home(b)&&a[0]&&b[0])return bo(a,b);return evalAfter(&N,a,b,o);}
static float dn(const signed char*a,const signed char*b,int ply,W*w){if(a[0]==15)return 1+(b[0]==0);if(home(a)&&home(b)&&a[0]&&b[0])return bo(a,b);float s=0;P q;swapP(&q,a,b);
  for(int i=1;i<=6;i++)for(int j=i;j<=6;j++){L*l;gen(&q,i,j,w,&l);float bv=-9;int bi=0;for(int k=0;k<l->n;k++){float v=ev(l->m[k].a,q.b);if(v>bv){bv=v;bi=k;}}if(ply>1){A m=l->m[bi];bv=dn(m.a,q.b,ply-1,w+1);}s-=(i==j?1:2)/36.f*bv;}return s;}
static int NC=5;static float MG=.08f;static long n3,nm;
static A pick(const P*s,int d1,int d2,int lvl,W*w){L*l;gen(s,d1,d2,w,&l);int m=l->n;if(m==1)return l->m[0];C2*t=malloc(m*sizeof*t);for(int i=0;i<m;i++){t[i].m=l->m[i];float o[3];t[i].f=lvl==2?ev(l->m[i].a,s->b):evalAfter(&N,l->m[i].a,s->b,o);}
  qsort(t,m,sizeof(C2),cc);int k=m<(lvl==2?8:4)?m:(lvl==2?8:4);for(int i=0;i<k;i++){t[i].f=lvl==2?dn(t[i].m.a,s->b,1,w):deep(&N,t[i].m.a,s->b,w);}qsort(t,k,sizeof(C2),cc);
  if(lvl==2){nm++;if(!(home(s->a)&&home(s->b)&&s->a[0]&&s->b[0])){float b=t[0].f;int c=0;for(int i=0;i<k&&i<NC;i++)if(t[i].f>b-MG)c++;if(c>1){for(int i=0;i<c;i++){n3++;t[i].f=dn(t[i].m.a,s->b,2,w);}qsort(t,c,sizeof(C2),cc);}}}
  A r=t[0].m;free(t);return r;}
int main(int c,char**v){FILE*f=fopen("net.bin","rb");if(fread(&N,sizeof N,1,f)!=1)return 1;W*w=malloc(4*sizeof(W));double z=now();binit(w);printf("table s %.1f\n",now()-z);
  R r={atoi(v[1])*7919ull+77};for(int i=0;i<30;i++)rn(&r);double e=now()+atof(v[2]);int g=0,win=0;double tot=0,sq=0;
  while(now()<e){R seed={((uint64_t)rn(&r)<<32)|rn(&r)|1};double pr=0;for(int h=0;h<2;h++){R q=seed;P s;start(&s);int me=h;for(;;){int d1=die(&q),d2=die(&q);A m=pick(&s,d1,d2,me?1:2,w);if(m.a[0]==15){int p=1+(s.b[0]==0);pr+=me?-p:p;win+=!me;break;}P x;swapP(&x,m.a,s.b);s=x;me^=1;}}pr/=2;tot+=pr;sq+=pr*pr;g++;}
  printf("PAIRS %d win %d tot %f sq %f n3/move %.2f\n",g,win,tot,sq,(double)n3/nm);}
