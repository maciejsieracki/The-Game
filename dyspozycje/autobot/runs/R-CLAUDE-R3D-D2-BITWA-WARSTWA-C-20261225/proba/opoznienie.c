/* Pomiar opoznienia warstwy paneli za obrazem 3D na pikselach ekranu (D2-52C). gcc -O2 opoznienie.c -o opoznienie -lX11
 * opoznienie X3D Y3D XZNACZNIK YZNACZNIK SEKUNDY. Proba zmienia w tej samej klatce kolor 3D (niebieski = pauza) i stan
 * paneli (znacznik pauzy, ciemny). Program pyta w petli o oba piksele i laczy najblizsze zmiany. */
#include <X11/Xlib.h>
#include <X11/Xutil.h>
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <time.h>
static double now(void){struct timespec t;clock_gettime(CLOCK_MONOTONIC,&t);return t.tv_sec*1e3+t.tv_nsec/1e6;}
static int cmp(const void*a,const void*b){double x=*(double*)a-*(double*)b;return x<0?-1:x>0;}
#define N 4000
static double at[2][N],lag[N];static int to[2][N],n[2];
int main(int c,char**v){if(c<6)return 2;Display*d=XOpenDisplay(0);if(!d)return 2;Window r=DefaultRootWindow(d);int was[2]={-1,-1};long asked=0;
 double t0=now(),end=t0+atof(v[5])*1e3,t;
 while((t=now())<end){for(int i=0;i<2;i++){XImage*m=XGetImage(d,r,atoi(v[1+2*i]),atoi(v[2+2*i]),1,1,AllPlanes,ZPixmap);if(!m)return 1;
   unsigned p=XGetPixel(m,0,0),R=p>>16&255,G=p>>8&255,B=p&255;XDestroyImage(m);double s=now();
   int on=i?(R<110&&G<110&&B<110):B>150;if(on!=was[i]&&was[i]>=0&&n[i]<N){at[i][n[i]]=s;to[i][n[i]++]=on;}was[i]=on;}asked++;}
 int k=0;for(int a=0;a<n[0];a++){double best=1e9;for(int b=0;b<n[1];b++)if(to[1][b]==to[0][a]&&fabs(at[1][b]-at[0][a])<fabs(best))best=at[1][b]-at[0][a];if(fabs(best)<250)lag[k++]=best;}
 printf("zmian obrazu 3D %d, znacznika %d, sparowanych %d; odczyt obu pikseli co %.2f ms\n",n[0],n[1],k,(now()-t0)/asked);
 if(k){qsort(lag,k,8,cmp);printf("znacznik za obrazem 3D [ms]: min %.1f mediana %.1f p95 %.1f max %.1f\n",lag[0],lag[k/2],lag[(int)(k*.95)],lag[k-1]);}
 return 0;}
