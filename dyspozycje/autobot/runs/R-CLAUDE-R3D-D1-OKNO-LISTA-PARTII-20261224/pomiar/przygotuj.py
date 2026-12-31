"""Przygotowuje drzewo do pomiaru listy okna (window_list_cost_168x120).

Użycie: python3 przygotuj.py <drzewo PO> <drzewo do pomiaru>
Do drzewa bez pomiaru (kod sprzed tematu) wstawia klatki testowe i pomiar z drzewa PO,
a do każdego dodaje licznik alokacji (tylko w cfg(test)). Uruchamiać na KOPIACH
(git archive), nigdy na worktree. Potem w <drzewo>/src-tauri:
  cargo test --release --locked --features gpu3d --lib --no-run
i binaria PRZED / PO na przemian: <binarka> --ignored --nocapture window_list_cost
Wiersze: LISTA;scenariusz;mediana ms;długość listy, ALOK;scenariusz;bajty, PAMIEC;żywe bajty.
"""
import sys

po, cel = sys.argv[1:]
SCENE, RUNTIME = '/src-tauri/src/gpu3d/scene.rs', '/src-tauri/src/gpu3d/runtime.rs'


def wytnij(plik, od, do):
    s = open(po + plik).read()
    i = s.index(od)
    return s[i:s.index(do, i)]


def wstaw(plik, blok, przed, znak):
    s = open(cel + plik).read()
    if znak not in s:
        assert s.count(przed) == 1
        s = s.replace(przed, blok + przed)
        open(cel + plik, 'w').write(s)


TESTY = '\n#[cfg(test)]\nmod tests {'
wstaw(SCENE, wytnij(SCENE, '\n/// Frames of a crowded 168x120 map', TESTY), TESTY, 'struct DenseFrames')
DALEJ = '\n    /// Draw paths compared by [`perf_large_map_frame_times`].'
wstaw(RUNTIME, wytnij(RUNTIME, '\n    /// Cost of the window draw list on a crowded', DALEJ), DALEJ, 'window_list_cost_168x120')

s = open(cel + RUNTIME).read()
R = 'std::sync::atomic::Ordering::Relaxed'
for a, b in [
    ('            let t = Instant::now();\n            let n = f();\n',
     f'            licznik::SUMA.store(0, {R});\n            let t = Instant::now();\n            let n = f();\n'),
    ('            match rows.iter_mut().find(|r| r.0 == name) {',
     f'            println!("ALOK;{{name}};{{}}", licznik::SUMA.load({R}));\n'
     '            match rows.iter_mut().find(|r| r.0 == name) {'),
    ('        let token = w.dto.units[3].id.to_string();\n',
     f'        let token = w.dto.units[3].id.to_string();\n        println!("PAMIEC;{{}}", licznik::ZYWE.load({R}));\n'),
]:
    assert s.count(a) == 1, a
    s = s.replace(a, b)
s += '''
#[cfg(test)]
mod licznik {
    use std::alloc::{GlobalAlloc, Layout, System};
    use std::sync::atomic::{AtomicI64, Ordering::Relaxed};
    pub static SUMA: AtomicI64 = AtomicI64::new(0);
    pub static ZYWE: AtomicI64 = AtomicI64::new(0);
    struct L;
    fn licz(nowe: usize, stare: usize) {
        SUMA.fetch_add(nowe as i64, Relaxed);
        ZYWE.fetch_add(nowe as i64 - stare as i64, Relaxed);
    }
    unsafe impl GlobalAlloc for L {
        unsafe fn alloc(&self, l: Layout) -> *mut u8 {
            licz(l.size(), 0);
            System.alloc(l)
        }
        unsafe fn dealloc(&self, p: *mut u8, l: Layout) {
            licz(0, l.size());
            System.dealloc(p, l)
        }
        unsafe fn realloc(&self, p: *mut u8, l: Layout, n: usize) -> *mut u8 {
            licz(n, l.size());
            System.realloc(p, l, n)
        }
    }
    #[global_allocator]
    static G: L = L;
}
'''
open(cel + RUNTIME, 'w').write(s)
