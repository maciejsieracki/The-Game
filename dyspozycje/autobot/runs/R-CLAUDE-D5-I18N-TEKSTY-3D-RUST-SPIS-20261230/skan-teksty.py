#!/usr/bin/env python3
"""Skan literałów z polskim tekstem w katalogu Rust (K2, runda 3).

Użycie (z katalogu rust-port/):
  python3 -I skan-teksty.py renderer/src            -> trafienia TEKST (wynik główny)
  python3 -I skan-teksty.py renderer/src --logi      -> trafienia LOG (wykluczone z spisu, do audytu)

Wyjście: TSV  plik<TAB>linia<TAB>literał   (literał po dekodowaniu \\u{...} i escape'ów)

Zmiany rundy 3 (ustalenie 1 Final Control r2):
- escape `\\u{...}` i pozostałe escape'y Rust są dekodowane PRZED klasyfikacją;
- polskie słowa bez diakrytyki są łapane leksykonem `lexicon.txt` (słowa z
  przeglądu kandydatów: literały zawierające spację lub wielką literę, bez
  identyfikatorów); test: każdy token literału (po zdjęciu diakrytyków) należy
  do leksykonu.

Wykluczenia (każde z uzasadnieniem):
- komentarze `//`, `///`, `//!`: nie są wyświetlane graczowi;
- linie atrybutów `#[...]` (runda 3): `#[serde(rename = "...")]` to nazwy pól danych;
  zebrane w SPIS §Wykluczone atrybuty (50 linii w engine/src, 0 w renderer/src i client/src);
- katalogi `tests`/`test` oraz wszystko od `#[cfg(test)]` w pliku: testy, nie runtime;
- linie makr logujących (eprintln!, println!, eprint!, print!, log::, tracing::,
  debug!/info!/warn!/error!/trace!) oraz ich wieloliniowe wywołania: stdout/stderr
  lub log diagnostyczny. Zebrane osobno (--logi).

Ograniczenia metody: łapane są literały z polskimi diakrytykami, słowa z `pl_words`
oraz tokeny z `lexicon.txt`. Polskie słowo spoza leksykonu i bez diakrytyku NIE jest
łapane. Literały wielowierszowe i `concat!` nie są łapane. Wynik to lista kandydatów,
nie dowód braku tekstu.
"""
import re
import os
import sys
import unicodedata

HERE = os.path.dirname(os.path.abspath(__file__))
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
uesc = re.compile(r'\\u\{([0-9a-fA-F]+)\}')
esc = re.compile(r'\\(.)')
LOG_RE = re.compile(r'\b(eprintln!|println!|eprint!|print!|log::|tracing::|debug!|info!|warn!|error!|trace!)')
FOLD = str.maketrans('ąćęłńóśźżĄĆĘŁŃÓŚŹŻ', 'acelnoszzACELNOSZZ')
with open(os.path.join(HERE, 'lexicon.txt'), encoding='utf-8') as fh:
    LEX = set(fh.read().split())
tok = re.compile(r'[a-z]+')


def decode(t):
    t = uesc.sub(lambda m: chr(int(m.group(1), 16)), t)
    return esc.sub(lambda m: {'n': '\n', 't': '\t'}.get(m.group(1), m.group(1)), t)


IDENT = re.compile(r'^[A-Za-z0-9_\-./:#@%&=+,;()\[\]{}<>|!?*\'\\]+$')


def lex_hit(t):
    # identyfikatory i klucze danych (bez spacji, małe litery/_/-) nie są tekstem
    if IDENT.match(t) and not t[:1].isupper():
        return False
    words = tok.findall(unicodedata.normalize('NFC', t).translate(FOLD).lower())
    return any(w in LEX for w in words)


def paren_balance(s):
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
        rel = p
        lines = open(p, encoding='utf-8', errors='replace').read().split('\n')
        test_start = None
        for i, l in enumerate(lines):
            if l.strip() == '#[cfg(test)]':
                test_start = i + 1
                break
        log_depth = 0
        for i, l in enumerate(lines):
            s = l.strip()
            if test_start is not None and i + 1 >= test_start:
                break
            if s.startswith('//'):
                continue
            if s.startswith('#['):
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
                raw = m.group(1)
                t = decode(raw)
                if pl_diac.search(t) or pl_words.search(t) or lex_hit(t):
                    kind = 'LOG' if is_log else 'TEKST'
                    if (kind == 'LOG') == want_logs:
                        out.append((rel, i + 1, raw))

for r in out:
    print('\t'.join([r[0], str(r[1]), r[2]]))
