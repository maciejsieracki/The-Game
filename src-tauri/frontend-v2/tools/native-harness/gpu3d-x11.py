#!/usr/bin/env python3
"""Pomocnik X11 próby gpu3d (R-CLAUDE-R3D-NATYWNA-PROBA-20261221; WM: R-CLAUDE-R3D-HARNESS-PROBA4-20261222), python-xlib.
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

def info(w):
    a = w.get_attributes(); g = w.get_geometry()
    t = w.translate_coords(root, 0, 0)  # pozycja bezwzględna (pod WM okno klienta siedzi w ramce)
    return {'id': w.id, 'name': name(w), 'mapped': a.map_state == X.IsViewable,
            'x': -t.x, 'y': -t.y, 'w': g.width, 'h': g.height}

def tops():
    """Okna top-level; pod menedżerem okien (ramki bez nazwy) schodzi do nazwanego klienta w ramce."""
    out = []
    for w in root.query_tree().children:
        if name(w): out.append(info(w)); continue
        stack = [(c, 1) for c in w.query_tree().children]
        while stack:
            c, depth = stack.pop()
            if name(c): out.append(info(c)); break
            if depth < 3: stack.extend((cc, depth + 1) for cc in c.query_tree().children)
        else:
            out.append(info(w))
    return out

def find(title):
    c = [w for w in tops() if w['name'] == title]
    if not c: raise SystemExit('brak okna: ' + title)
    return c[0]

def focus_top():
    """Id okna z tops() zawierającego fokus wejścia (z WM fokus dostaje klient, bez WM okno top-level)."""
    ids = {w['id'] for w in tops()}
    f = d.get_input_focus().focus
    try:
        while f and getattr(f, 'id', None) not in ids and f.id != root.id:
            f = f.query_tree().parent
    except Exception: pass
    fid = getattr(f, 'id', None)
    return fid if fid in ids else None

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
