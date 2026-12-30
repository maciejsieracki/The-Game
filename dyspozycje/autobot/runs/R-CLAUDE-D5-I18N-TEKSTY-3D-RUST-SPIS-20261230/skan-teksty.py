#!/usr/bin/env python3
"""Skan literałów z polskim tekstem w katalogu Rust (K2, runda 3, obrona r3).

Użycie (z katalogu rust-port/):
  python3 -I skan-teksty.py renderer/src            -> kandydaci TEKST i KLUCZ (wynik główny)
  python3 -I skan-teksty.py renderer/src --logi      -> trafienia LOG (wykluczone z spisu, do audytu)

Wyjście: TSV  plik<TAB>linia<TAB>literał<TAB>klasa
  klasa = KLUCZ  literał jest argumentem wywołania `.get("...")`, `.get_mut("...")`,
                 `.contains_key("...")`, `.remove("...")` lub `.entry("...")`, czyli
                 kluczem danych, nie tekstem wyświetlanym (NIE TEKST GRY, reguła 2);
  klasa = TEKST  pozostałe trafienia (kandydaci tekstu gry).
Literał po dekodowaniu \\u{...} i escape'ów; w kolumnie literału surowa forma z pliku.

Zmiany rundy 3 (ustalenie 1 Final Control r2):
- escape `\\u{...}` i pozostałe escape'y Rust są dekodowane PRZED klasyfikacją;
- polskie słowa bez diakrytyki są łapane leksykonem `lexicon.txt` (słowa z
  przeglądu kandydatów: literały zawierające spację lub wielką literę, bez
  identyfikatorów); test: każdy token literału (po zdjęciu diakrytyków) należy
  do leksykonu.

Zmiany obrony r3 (zarzut 1 Evaluatora r3, K2):
- reguła słów funkcyjnych FW: literał zawierający token polskiego słowa funkcyjnego
  bez diakrytyków (nie, jest, sa, wymaga, zbyt, brak, juz, istnieje, moze, ...) jest
  kandydatem, nawet gdy nie ma go w leksykonie. Lista FW jest w tym pliku (ponizej).
- reguła KLUCZ (zarzut 2 Evaluatora r3): argumenty wywołań kluczy danych nie są tekstem.

Wykluczenia (każde z uzasadnieniem):
- komentarze `//`, `///`, `//!`: nie są wyświetlane graczowi;
- linie atrybutów `#[...]`: `#[serde(rename = "...")]` to nazwy pól danych;
  zebrane w SPIS §Wykluczone atrybuty (50 linii w engine/src, 0 w renderer/src i client/src);
- katalogi `tests`/`test` oraz wszystko od `#[cfg(test)]` w pliku: testy, nie runtime;
- linie makr logujących (eprintln!, println!, eprint!, print!, log::, tracing::,
  debug!/info!/warn!/error!/trace!) oraz ich wieloliniowe wywołania: stdout/stderr
  lub log diagnostyczny. Zebrane osobno (--logi).

Ograniczenia metody: łapane są literały z polskimi diakrytykami, słowa z `pl_words`,
tokeny z `lexicon.txt` oraz tokeny z FW oraz tokeny ze słownika PL projektu (locales/pl, bez słów angielskich
z en_US). Polskie słowo spoza tych zbiorów, bez
diakrytyku, NIE jest łapane. Literały wielowierszowe i `concat!` nie są łapane.
Wynik to lista kandydatów, nie dowód braku tekstu.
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
KEY_CALL = re.compile(r'\.(get|get_mut|contains_key|remove|entry)\(\s*$')
FOLD = str.maketrans('ąćęłńóśźżĄĆĘŁŃÓŚŹŻ', 'acelnoszzACELNOSZZ')
with open(os.path.join(HERE, 'lexicon.txt'), encoding='utf-8') as fh:
    LEX = set(fh.read().split())
# Słowa funkcyjne polskie (bez diakrytyków) — obrona r3, zarzut 1 Evaluatora r3.
FW = set('''nie jest sa wymaga wymagana wymagany wymagane wymagani zbyt brak brakuje juz istnieje
moze moga lub oraz dla przez bez sie ktory ktora ktore jako gdy czy ze masz oferujesz odrzucone
zablokowana zablokowany zablokowane niska niskie wysoka wysokie dozwolony dozwolona dozwolone
nieznany nieznana tylko jeszcze przed nad pod miedzy'''.split())
tok = re.compile(r'[a-z]+')
# Słownik słów polskich z samego projektu (locales/pl, obrona r3, zarzut 1 Evaluatora r3):
# tokeny ze źródła tłumaczeń PL, które nie są w słowniku angielskim (en_US, jeśli zainstalowany).
EN = set()
if os.path.exists('/usr/share/hunspell/en_US.dic'):
    with open('/usr/share/hunspell/en_US.dic', encoding='latin-1') as fh:
        EN = {l.split('/')[0].strip().lower() for l in fh if l.strip()}
def _ftl_tokens(d):
    out = set()
    if os.path.isdir(d):
        for _f in os.listdir(d):
            if _f.endswith('.ftl'):
                with open(os.path.join(d, _f), encoding='utf-8') as fh:
                    for _l in fh:
                        out.update(tok.findall(unicodedata.normalize('NFC', _l).translate(FOLD).lower()))
    return out


# VOC = tokeny z locales/pl, które nie są w en_US ani w locales/en (słowa polskie specyficzne dla projektu)
_ROOT_LOC = os.path.join(HERE, '..', '..', '..', '..', 'locales')
_EN_LOC = _ftl_tokens(os.path.join(_ROOT_LOC, 'en'))
VOC = {w for w in _ftl_tokens(os.path.join(_ROOT_LOC, 'pl'))
       if len(w) >= 3 and w not in EN and w not in _EN_LOC}


def decode(t):
    t = uesc.sub(lambda m: chr(int(m.group(1), 16)), t)
    return esc.sub(lambda m: {'n': '\n', 't': '\t'}.get(m.group(1), m.group(1)), t)


IDENT = re.compile(r'^[A-Za-z0-9_\-./:#@%&=+,;()\[\]{}<>|!?*\'\\]+$')


def words_of(t):
    return tok.findall(unicodedata.normalize('NFC', t).translate(FOLD).lower())


def lex_hit(t):
    # identyfikatory i klucze danych (bez spacji, małe litery/_/-) nie są tekstem
    if IDENT.match(t) and not t[:1].isupper():
        return False
    return any(w in LEX for w in words_of(t))


def fw_hit(t):
    if IDENT.match(t) and not t[:1].isupper():
        return False
    return any(w in FW for w in words_of(t))


def voc_hit(t):
    if IDENT.match(t) and not t[:1].isupper():
        return False
    return any(w in VOC for w in words_of(t))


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
                if pl_diac.search(t) or pl_words.search(t) or lex_hit(t) or fw_hit(t) or voc_hit(t):
                    kind = 'LOG' if is_log else 'TEKST'
                    if kind == 'TEKST' and KEY_CALL.search(l[:m.start()]):
                        kind = 'KLUCZ'
                    if (kind == 'LOG') == want_logs:
                        out.append((rel, i + 1, raw, kind))

for r in out:
    print('\t'.join([r[0], str(r[1]), r[2], r[3]]))
