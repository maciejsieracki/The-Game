/* Minimalny kompozytor XComposite/XRender do proby D2-58 (w kontenerze nie ma picom ani xcompmgr).
 * gcc -O2 kompozytor.c -o kompozytor -lX11 -lXcomposite -lXdamage -lXfixes -lXrender -lXext
 * Rysuje wszystkie widoczne okna najwyzszego poziomu od dolu, operatorem OVER z alfa okna ARGB.
 * Uwzglednia obszar SHAPE (bounding). Bierze selekcje _NET_WM_CM_S0 (gtk: is_composited). */
#include <X11/Xlib.h>
#include <X11/Xutil.h>
#include <X11/extensions/Xcomposite.h>
#include <X11/extensions/Xdamage.h>
#include <X11/extensions/Xfixes.h>
#include <X11/extensions/Xrender.h>
#include <X11/extensions/shape.h>
#include <poll.h>
#include <stdio.h>
#include <stdlib.h>
static int err(Display*d,XErrorEvent*e){(void)d;(void)e;return 0;}
int main(void){Display*d=XOpenDisplay(0);if(!d)return 2;XSetErrorHandler(err);Window root=DefaultRootWindow(d);int W=DisplayWidth(d,0),H=DisplayHeight(d,0);
 int a,b,dev,de;if(!XCompositeQueryExtension(d,&a,&b)||!XDamageQueryExtension(d,&dev,&de)||!XRenderQueryExtension(d,&a,&b)){fprintf(stderr,"brak rozszerzen\n");return 1;}
 XCompositeRedirectSubwindows(d,root,CompositeRedirectManual);
 Window ov=XCompositeGetOverlayWindow(d,root);XserverRegion e=XFixesCreateRegion(d,0,0);XFixesSetWindowShapeRegion(d,ov,ShapeInput,0,0,e);
 Window own=XCreateSimpleWindow(d,root,-5,-5,1,1,0,0,0);XSetSelectionOwner(d,XInternAtom(d,"_NET_WM_CM_S0",0),own,CurrentTime);
 XSelectInput(d,root,SubstructureNotifyMask);
 XWindowAttributes oa;XGetWindowAttributes(d,ov,&oa);XRenderPictureAttributes sub={.subwindow_mode=IncludeInferiors};
 Picture out=XRenderCreatePicture(d,ov,XRenderFindVisualFormat(d,oa.visual),CPSubwindowMode,&sub);
 Pixmap bp=XCreatePixmap(d,root,W,H,24);Picture back=XRenderCreatePicture(d,bp,XRenderFindStandardFormat(d,PictStandardRGB24),0,0);
 Window tr,tp,*k;unsigned n;XQueryTree(d,root,&tr,&tp,&k,&n);for(unsigned i=0;i<n;i++)XDamageCreate(d,k[i],XDamageReportNonEmpty);if(k)XFree(k);
 printf("kompozytor gotowy\n");fflush(stdout);int dirty=1;
 for(;;){if(!dirty&&!XPending(d)){struct pollfd p={ConnectionNumber(d),POLLIN,0};poll(&p,1,-1);}
  while(XPending(d)){XEvent v;XNextEvent(d,&v);dirty=1;if(v.type==CreateNotify)XDamageCreate(d,v.xcreatewindow.window,XDamageReportNonEmpty);
   else if(v.type==dev+XDamageNotify)XDamageSubtract(d,((XDamageNotifyEvent*)&v)->damage,None,None);}
  XRenderColor bg={0x4000,0x4000,0x4000,0xffff};XRenderFillRectangle(d,PictOpSrc,back,&bg,0,0,W,H);
  XQueryTree(d,root,&tr,&tp,&k,&n);
  for(unsigned i=0;i<n;i++){XWindowAttributes w;if(k[i]==ov||!XGetWindowAttributes(d,k[i],&w)||w.map_state!=IsViewable||w.class==InputOnly)continue;
   XRenderPictFormat*f=XRenderFindVisualFormat(d,w.visual);if(!f)continue;Picture p=XRenderCreatePicture(d,k[i],f,CPSubwindowMode,&sub);
   XserverRegion r=XFixesCreateRegionFromWindow(d,k[i],ShapeBounding);XFixesSetPictureClipRegion(d,back,w.x,w.y,r);
   XRenderComposite(d,PictOpOver,p,None,back,0,0,0,0,w.x,w.y,w.width,w.height);
   XFixesSetPictureClipRegion(d,back,0,0,None);XFixesDestroyRegion(d,r);XRenderFreePicture(d,p);}
  if(k)XFree(k);XRenderComposite(d,PictOpSrc,back,None,out,0,0,0,0,0,0,W,H);XSync(d,0);dirty=0;}
}
