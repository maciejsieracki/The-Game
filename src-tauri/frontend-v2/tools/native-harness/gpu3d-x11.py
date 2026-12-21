#!/usr/bin/env python3
"""Pomocnik X11 próby gpu3d (R-CLAUDE-R3D-NATYWNA-PROBA-20261221), python-xlib.
Komendy: state | close <tytuł> | drag <tytuł> | wheel <tytuł> <n> (n<0 = w górę).
state: JSON z oknami top-level (tytuł, map_state, geometria) i fokusem wejścia."""
import json, sys, time
from Xlib import X, display, protocol
from Xlib.ext import xtest

d = display.Display()
root = d.screen().root

def name(w):
    try:
        n = w.get_full_property(d.intern_atom('_NET_WM_NAME'), 0)
        if n: return n.value.decode('utf-8', 'replace')
        return w.get_wm_name() or ''
    except Exception: return ''

def tops():
    out = []
    for w in root.query_tree().children:
        a = w.get_attributes(); g = w.get_geometry()
        out.append({'id': w.id, 'name': name(w), 'mapped': a.map_state == X.IsViewable,
                    'x': g.x, 'y': g.y, 'w': g.width, 'h': g.height})
    return out

def find(title):
    c = [w for w in tops() if w['name'] == title]
    if not c: raise SystemExit('brak okna: ' + title)
    return c[0]

def focus_top():
    f = d.get_input_focus().focus
    try:
        while f and f.id != root.id:
            p = f.query_tree().parent
            if p.id == root.id: return f.id
            f = p
    except Exception: pass
    return getattr(f, 'id', None)

cmd = sys.argv[1]
if cmd == 'state':
    print(json.dumps({'windows': [w for w in tops() if w['name']], 'focus': focus_top()}))
elif cmd == 'close':
    w = find(sys.argv[2]); win = d.create_resource_object('window', w['id'])
    ev = protocol.event.ClientMessage(window=win, client_type=d.intern_atom('WM_PROTOCOLS'),
        data=(32, [d.intern_atom('WM_DELETE_WINDOW'), X.CurrentTime, 0, 0, 0]))
    win.send_event(ev, event_mask=X.NoEventMask); d.flush(); print('close-sent', w['id'])
elif cmd in ('drag', 'wheel'):
    w = find(sys.argv[2]); cx, cy = w['x'] + w['w'] // 2, w['y'] + w['h'] // 2
    xtest.fake_input(d, X.MotionNotify, x=cx, y=cy); d.sync(); time.sleep(0.2)
    if cmd == 'drag':
        xtest.fake_input(d, X.ButtonPress, 1); d.sync(); time.sleep(0.1)
        for i in range(1, 21):
            xtest.fake_input(d, X.MotionNotify, x=cx + i * 8, y=cy + i * 4); d.sync(); time.sleep(0.03)
        xtest.fake_input(d, X.ButtonRelease, 1); d.sync()
    else:
        n = int(sys.argv[3]); b = 4 if n < 0 else 5
        for _ in range(abs(n)):
            xtest.fake_input(d, X.ButtonPress, b); xtest.fake_input(d, X.ButtonRelease, b); d.sync(); time.sleep(0.05)
    print(cmd + '-done', cx, cy)
