/* Narzedzie X11 proby D2-58. gcc -O2 xt.c -o xt -lX11 -lXext -lXtst
 * xt grab PLIK.ppm | px X Y | click X Y | key KEYSYM | focus TYTUL | getfocus
 * xt move TYTUL X Y | resize TYTUL W H | raise TYTUL | geom TYTUL | cover X Y W H SEK
 * xt pull X Y X2 Y2 | wheel X Y | drag KROKI DX | rdrag KROKI DX | jumps N | rjumps N : pomiar rozjazdu na pikselach ekranu */
#include <X11/Xlib.h>
#include <X11/Xutil.h>
#include <X11/Xatom.h>
#include <X11/extensions/XShm.h>
#include <X11/extensions/XTest.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/ipc.h>
#include <sys/shm.h>
#include <time.h>
#include <unistd.h>
static Display *d; static Window root; static int SW, SH;
static double now(void){struct timespec t;clock_gettime(CLOCK_MONOTONIC,&t);return t.tv_sec*1e3+t.tv_nsec/1e6;}
static Window find(Window w,const char*t){char*n=0;Window r=0;if(XFetchName(d,w,&n)&&n){if(!strcmp(n,t))r=w;XFree(n);}
 if(r)return r;Window a,b,*k=0;unsigned c=0;if(XQueryTree(d,w,&a,&b,&k,&c)){for(unsigned i=0;i<c&&!r;i++)r=find(k[i],t);if(k)XFree(k);}return r;}
static Window need(const char*t){Window w=find(root,t);if(!w){fprintf(stderr,"brak okna %s\n",t);exit(1);}return w;}
static int err(Display*x,XErrorEvent*e){(void)x;(void)e;return 0;}
static XShmSegmentInfo si; static XImage*row;
static void row_init(void){row=XShmCreateImage(d,DefaultVisual(d,0),DefaultDepth(d,0),ZPixmap,0,&si,SW,1);
 si.shmid=shmget(IPC_PRIVATE,row->bytes_per_line,IPC_CREAT|0600);si.shmaddr=row->data=shmat(si.shmid,0,0);si.readOnly=False;
 XShmAttach(d,&si);XSync(d,False);shmctl(si.shmid,IPC_RMID,0);}
/* Lewa krawedz zolta (3D), lewa cyjan (panel), prawa magenta (panel), prawa zolta (3D). -1 = nie widac. */
static void scan(int y,int*yl,int*cy,int*mg,int*yr){XShmGetImage(d,root,row,0,y,AllPlanes);unsigned*p=(unsigned*)row->data;*yl=*cy=*mg=*yr=-1;
 for(int x=0;x<SW;x++){unsigned c=p[x]&0xffffff;if(c==0xffff00){if(*yl<0)*yl=x;*yr=x;}else if(c==0x00ffff){if(*cy<0)*cy=x;}else if(c==0xff00ff)*mg=x;}
 /* widac tylko jedna zolta krawedz (klatka w trakcie rysowania): odczyt bez znacznika, a nie rozjazd */
 if(*yr-*yl<100)*yl=*yr=-1;}
static int cmp(const void*a,const void*b){double x=*(double*)a-*(double*)b;return x<0?-1:x>0;}
static void stat(const char*n,double*v,int c){if(!c){printf("%s: brak probek\n",n);return;}qsort(v,c,8,cmp);
 printf("%s: n=%d mediana=%.1f p95=%.1f max=%.1f\n",n,c,v[c/2],v[(int)(c*.95)],v[c-1]);}
int main(int c,char**v){d=XOpenDisplay(0);if(!d)return 2;XSetErrorHandler(err);root=DefaultRootWindow(d);SW=DisplayWidth(d,0);SH=DisplayHeight(d,0);
 const char*o=c>1?v[1]:"";
 if(!strcmp(o,"grab")){XImage*i=XGetImage(d,root,0,0,SW,SH,AllPlanes,ZPixmap);FILE*f=fopen(v[2],"wb");fprintf(f,"P6 %d %d 255\n",SW,SH);
  for(int y=0;y<SH;y++)for(int x=0;x<SW;x++){unsigned p=((unsigned*)(i->data+y*i->bytes_per_line))[x];fputc(p>>16&255,f);fputc(p>>8&255,f);fputc(p&255,f);}fclose(f);}
 else if(!strcmp(o,"px")){XImage*i=XGetImage(d,root,atoi(v[2]),atoi(v[3]),1,1,AllPlanes,ZPixmap);printf("%06lx\n",XGetPixel(i,0,0)&0xffffff);}
 else if(!strcmp(o,"click")){XTestFakeMotionEvent(d,-1,atoi(v[2]),atoi(v[3]),0);XSync(d,0);usleep(60000);XTestFakeButtonEvent(d,1,1,0);XSync(d,0);usleep(40000);XTestFakeButtonEvent(d,1,0,0);XSync(d,0);}
 else if(!strcmp(o,"pull")){ /* nacisnij w (X,Y), przeciagnij do (X2,Y2), pusc */
  int x=atoi(v[2]),y=atoi(v[3]),X=atoi(v[4]),Y=atoi(v[5]);XTestFakeMotionEvent(d,-1,x,y,0);XSync(d,0);usleep(60000);XTestFakeButtonEvent(d,1,1,0);XSync(d,0);
  for(int i=1;i<=20;i++){XTestFakeMotionEvent(d,-1,x+(X-x)*i/20,y+(Y-y)*i/20,0);XSync(d,0);usleep(8000);}XTestFakeButtonEvent(d,1,0,0);XSync(d,0);}
 else if(!strcmp(o,"wheel")){XTestFakeMotionEvent(d,-1,atoi(v[2]),atoi(v[3]),0);XSync(d,0);usleep(60000);XTestFakeButtonEvent(d,5,1,0);XTestFakeButtonEvent(d,5,0,0);XSync(d,0);}
 else if(!strcmp(o,"key")){KeyCode k=XKeysymToKeycode(d,XStringToKeysym(v[2]));XTestFakeKeyEvent(d,k,1,0);XTestFakeKeyEvent(d,k,0,0);XSync(d,0);}
 else if(!strcmp(o,"focus")){XSetInputFocus(d,need(v[2]),RevertToPointerRoot,CurrentTime);XSync(d,0);}
 else if(!strcmp(o,"getfocus")){Window w;int r;XGetInputFocus(d,&w,&r);char*n=0;Window t=w;while(t>1&&t!=root&&!(XFetchName(d,t,&n)&&n)){Window a,p,*k;unsigned q;if(!XQueryTree(d,t,&a,&p,&k,&q))break;t=p;}printf("fokus=%s\n",n?n:(w<=1?"PointerRoot/None":"?"));}
 else if(!strcmp(o,"move")){XMoveWindow(d,need(v[2]),atoi(v[3]),atoi(v[4]));XSync(d,0);}
 else if(!strcmp(o,"resize")){XResizeWindow(d,need(v[2]),atoi(v[3]),atoi(v[4]));XSync(d,0);}
 else if(!strcmp(o,"raise")){XRaiseWindow(d,need(v[2]));XSync(d,0);}
 else if(!strcmp(o,"geom")){Window w=need(v[2]),q;XWindowAttributes a;int x,y;XGetWindowAttributes(d,w,&a);XTranslateCoordinates(d,w,root,0,0,&x,&y,&q);
  Window tr=0;XGetTransientForHint(d,w,&tr);XWMHints*h=XGetWMHints(d,w);int nb=0,no=0;
  printf("%s x=%d y=%d w=%d h=%d depth=%d map=%d transient_for=%s wmhints.input=%s\n",v[2],x,y,a.width,a.height,a.depth,a.map_state,tr?(tr==find(root,"PROBA-map3d")?"map3d":"inne"):"brak",h&&(h->flags&InputHint)?(h->input?"1":"0"):"?");(void)nb;(void)no;}
 else if(!strcmp(o,"cover")){Window w=XCreateSimpleWindow(d,root,atoi(v[2]),atoi(v[3]),atoi(v[4]),atoi(v[5]),0,0,0x00aa00);XStoreName(d,w,"PROBA-obce");XMapRaised(d,w);XSync(d,0);printf("obce\n");fflush(stdout);sleep(atoi(v[6]));}
 else if(!strcmp(o,"drag")){ /* okno 3D jedzie co 16,7 ms o DX px; ekran czytany bez przerwy */
  int n=atoi(v[2]),dx=atoi(v[3]),y=80+132+80,X=20;Window w=need("PROBA-map3d");row_init();XMoveWindow(d,w,X,80);XResizeWindow(d,w,500,600);XSync(d,0);usleep(900000);
  int a,b,m,r;scan(y,&a,&b,&m,&r);int g0=b-a;double*gap=malloc(8*4000000);int k=0,lost=0,bad=0,all=0;double t0=now(),tn=t0;int s=0;
  while(s<n||now()-tn<0){if(now()>=tn&&s<n){X+=dx;XMoveWindow(d,w,X,80);XFlush(d);s++;tn+=1000.0/60;}scan(y,&a,&b,&m,&r);all++;if(a<0||b<0){lost++;continue;}double e=abs((b-a)-g0);if(e>0)bad++;gap[k++]=e;}
  double te=now();do{scan(y,&a,&b,&m,&r);}while((a<0||b-a!=g0)&&now()-te<3000);
  printf("przesuwanie %d krokow po %d px, %.0f ms, odczytow %d, bez znacznika %d, z rozjazdem %.0f%%\n",n,dx,te-t0,all,lost,100.0*bad/(k?k:1));stat("  rozjazd [px]",gap,k);printf("  dojscie po ostatnim kroku [ms]: %.1f\n",now()-te);XResizeWindow(d,w,900,600);XSync(d,0);usleep(600000);}
 else if(!strcmp(o,"rdrag")){ /* szerokosc okna 3D rosnie co 16,7 ms o DX px; rozjazd prawego panelu wzgledem prawej krawedzi obrazu 3D i okna */
  int n=atoi(v[2]),dx=atoi(v[3]),y=80+132+80,X=40,Wd=700;Window w=need("PROBA-map3d");row_init();XMoveWindow(d,w,X,80);XResizeWindow(d,w,Wd,600);XSync(d,0);usleep(900000);
  int a,b,m,r;scan(y,&a,&b,&m,&r);int g0=r-m,R0=r-Wd;double*gi=malloc(8*4000000),*gw=malloc(8*4000000);int k=0,all=0,bad=0,s=0;double t0=now(),tn=t0;
  while(s<n||now()<tn){if(now()>=tn&&s<n){Wd+=dx;XResizeWindow(d,w,Wd,600);XFlush(d);s++;tn+=1000.0/60;}scan(y,&a,&b,&m,&r);all++;if(m<0||r<0)continue;double e=abs(r-m-g0);if(e>0)bad++;gw[k]=abs(R0+Wd-g0-m);gi[k++]=e;}
  double te=now();do scan(y,&a,&b,&m,&r);while(!(r==R0+Wd&&r-m==g0)&&now()-te<3000);
  printf("zmiana rozmiaru %d krokow po %d px, %.0f ms, odczytow %d, z oboma znacznikami %d, z rozjazdem panel-obraz %.0f%%\n",n,dx,te-t0,all,k,100.0*bad/(k?k:1));
  stat("  panel wzgledem krawedzi obrazu 3D [px]",gi,k);stat("  panel wzgledem krawedzi okna X11 [px]",gw,k);printf("  dojscie po ostatnim kroku [ms]: %.1f\n",now()-te);}
 else if(!strcmp(o,"jumps")){int n=atoi(v[2]),y=80+132+80;Window w=need("PROBA-map3d");row_init();XMoveWindow(d,w,40,80);XSync(d,0);usleep(600000);int a,b,m,r;scan(y,&a,&b,&m,&r);int g0=b-a;
  /* krawedz obrazu 3D zaslania panel stojacy jeszcze w starym miejscu, dlatego mierzony jest tylko panel */
  double*t2=calloc(n,8);int k=0,to=0;for(int i=0;i<n;i++){int X=i%2?40:240;double t=now();XMoveWindow(d,w,X,80);XSync(d,0);double tp=-1;
   while(now()-t<2000){scan(y,&a,&b,&m,&r);if(a==X&&b-a==g0){tp=now()-t;break;}}if(tp<0)to++;else t2[k++]=tp;usleep(120000+(i*7919)%16000);}
  printf("skok okna o 200 px, prob %d, bez dojscia %d\n",n,to);stat("  panel na miejscu [ms]",t2,k);}
 else if(!strcmp(o,"rjumps")){int n=atoi(v[2]),y=80+132+80;Window w=need("PROBA-map3d");row_init();XMoveWindow(d,w,40,80);XResizeWindow(d,w,900,600);XSync(d,0);usleep(900000);int a,b,m,r;scan(y,&a,&b,&m,&r);int g0=r-m,scale=1;(void)scale;
  double*t1=calloc(n,8),*t2=calloc(n,8);int k=0,to=0;int R0=r;for(int i=0;i<n;i++){int W=i%2?900:1060;int R=i%2?R0:R0+160;double t=now();XResizeWindow(d,w,W,600);XSync(d,0);double ty=-1,tp=-1;
   while(now()-t<3000&&(ty<0||tp<0)){scan(y,&a,&b,&m,&r);if(ty<0&&r==R)ty=now()-t;if(tp<0&&m==R-g0)tp=now()-t;}if(tp<0||ty<0)to++;else{t1[k]=ty;t2[k++]=tp;}usleep(250000+(i*7919)%16000);}
  printf("zmiana szerokosci o 160 px, prob %d, bez dojscia %d (odstep %d)\n",n,to,g0);stat("  prawa krawedz obrazu 3D [ms]",t1,k);stat("  prawy panel HTML [ms]",t2,k);}
 else{fprintf(stderr,"?\n");return 2;}
 XSync(d,0);return 0;}
