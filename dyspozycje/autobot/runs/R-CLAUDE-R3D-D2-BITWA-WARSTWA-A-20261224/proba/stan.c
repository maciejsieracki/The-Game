/* Zastepuje menedzer okien przy minimalizacji: ustawia oknu PROBA-map3d _NET_WM_STATE_HIDDEN (stan 1) albo go zdejmuje (0).
 * Tak GTK dowiaduje sie o minimalizacji. gcc -O2 stan.c -o stan -lX11 */
#include <X11/Xatom.h>
#include <X11/Xlib.h>
#include <string.h>
static Window find(Display *d, Window w, const char *t) {
  char *n = 0; Window r = 0, a, b, *k = 0; unsigned c = 0;
  if (XFetchName(d, w, &n) && n) { if (!strcmp(n, t)) r = w; XFree(n); }
  if (!r && XQueryTree(d, w, &a, &b, &k, &c)) { for (unsigned i = 0; i < c && !r; i++) r = find(d, k[i], t); if (k) XFree(k); }
  return r;
}
int main(int c, char **v) {
  Display *d = XOpenDisplay(0); Window w = d ? find(d, DefaultRootWindow(d), "PROBA-map3d") : 0;
  if (!w || c < 2) return 1;
  Atom hidden = XInternAtom(d, "_NET_WM_STATE_HIDDEN", 0);
  XChangeProperty(d, w, XInternAtom(d, "_NET_WM_STATE", 0), XA_ATOM, 32, PropModeReplace, (unsigned char *)&hidden, v[1][0] == '1');
  XSync(d, 0); return 0;
}
