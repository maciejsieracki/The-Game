#!/usr/bin/env python3
"""Skan literałów z polskim tekstem w katalogu Rust (K2, runda 2).

Użycie (z katalogu rust-port/):
  python3 -I skan-teksty.py renderer/src            -> trafienia TEKST (wynik główny)
  python3 -I skan-teksty.py renderer/src --logi      -> trafienia LOG (wykluczone z spisu, do audytu)

Wyjście: TSV  plik<TAB>linia<TAB>literał

Wykluczenia (każde z uzasadnieniem):
- komentarze `//`, `///`, `//!`: nie są wyświetlane graczowi;
- linie atrybutów `#[...]` (runda 3): `#[serde(rename = "...")]` to nazwy pól danych, nie tekst gry;
  zebrane w SPIS §Wykluczone atrybuty (50 linii w engine/src, 0 w renderer/src i client/src);
- katalogi `tests`/`test` oraz wszystko od `#[cfg(test)]` w pliku: testy, nie runtime;
- linie makr logujących (eprintln!, println!, eprint!, print!, log::, tracing::,
  debug!/info!/warn!/error!/trace!) oraz linie ich wieloliniowych wywołań: trafiają do
  stdout/stderr lub logu diagnostycznego, nie do ekranu gry. Są zbierane osobno (--logi),
  żeby wykluczenie było sprawdzalne.

Ograniczenia metody: łapane są literały zawierające polskie znaki diakrytyczne LUB słowa
z listy `pl_words`. Polskie słowa bez diakrytyki spoza listy NIE są łapane. Literały
wielowierszowe i `concat!` nie są łapane. Wynik to lista kandydatów, nie dowód braku tekstu.
"""
import re
import os
import sys

args = [a for a in sys.argv[1:] if not a.startswith('--')]
want_logs = '--logi' in sys.argv
root = args[0]

pl_diac = re.compile('[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]')
pl_words = re.compile(
    r'\b(Sektor|Oblezenie|Oblężenie|Wycofaj|Poziom|Miasto|Armia|Jednostka|Wojsko|Gracz|Tura|'
    r'Zwyciestwo|Zwycięstwo|Porazka|Porażka|Wieza|Wieża|Droga|Farma|Ulepszenie|srebro|Posterunek|'
    r'Strazni|Strażnica|Zagroda|Stadnina|Owczarnia|Irygacja|Glinianka|Wycinka|Tartak|Zulusi|'
    r'Rzymianie|Sumerowie|Egipcjanie|Inkowie|Aztekowie|Celtowie|Chinczycy|Chińczycy|Kamieniolom|'
    r'Lodzie|Łodzie|Obóz|Kopalnia|Pole|Bitwa|Zamek|Wybierz|Kliknij|Zakoncz|Zakończ|Niedozwolone|'
    r'Wioska|Dzialanie|Brak|Nie |Mozna|Można|Zbyt|Wrog|Wróg|Zniszczon|Zdobyt|Wzmocnij|Pokoj|Pokój|'
    r'Wojna|Sojusz|Pałac|Dwór|Trybunał|Sąd|Ład|Spokój|Napięcie|Niepokój|Budynki|Wybrzeże|Rzeka)')
lit = re.compile(r'"((?:[^"\\\n]|\\.)*)"')
LOG_RE = re.compile(r'\b(eprintln!|println!|eprint!|print!|log::|tracing::|debug!|info!|warn!|error!|trace!)')


def paren_balance(s):
    # saldo nawiasów okrągłych poza literałami (przybliżenie na potrzeby wykrycia końca makra)
    s = lit.sub('""', s)
    return s.count('(') - s.count(')')


out = []
for dp, dn, fn in os.walk(root):
    if '/tests' in dp or '/test' in dp.replace(root, ''):
        continue
    for f in fn:
        if not f.endswith('.rs'):
            continue
        p = os.path.join(dp, f)
        rel = p  # ścieżka względem bieżącego katalogu (rust-port/), np. renderer/src/...
        lines = open(p, encoding='utf-8', errors='replace').read().split('\n')
        test_start = None
        for i, l in enumerate(lines):
            if l.strip() == '#[cfg(test)]':
                test_start = i + 1
                break
        log_depth = 0  # >0: wewnątrz wieloliniowego wywołania makra logującego
        for i, l in enumerate(lines):
            s = l.strip()
            if test_start is not None and i + 1 >= test_start:
                break
            if s.startswith('//'):
                continue
            if s.startswith('#['):
                # atrybuty (np. #[serde(rename = "...")]): literał to nazwa pola danych
                # (klucz JSON/serde), nie tekst wyświetlany graczowi; zebrane w SPIS §Wykluczone atrybuty
                continue
            is_log = bool(LOG_RE.search(l)) or log_depth > 0
            if LOG_RE.search(l):
                bal = paren_balance(l)
                log_depth = max(bal, 0) if bal > 0 else 0
            elif log_depth > 0:
                log_depth += paren_balance(l)
                if log_depth < 0:
                    log_depth = 0
            for m in lit.finditer(l):
                t = m.group(1)
                if pl_diac.search(t) or pl_words.search(t):
                    kind = 'LOG' if is_log else 'TEKST'
                    if (kind == 'LOG') == want_logs:
                        out.append((rel, i + 1, t))

for r in out:
    print('\t'.join([r[0], str(r[1]), r[2]]))
