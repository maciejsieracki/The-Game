# 18-operator-r3 — R-CLAUDE-D5-KOD-EN-REGULA-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOD-EN-REGULA-20261223
GOAL: Lint wykrywa polskie znaki w nowo dodanych liniach kodu i działa w CI w trybie ostrzeżeń, nie blokując istniejącego kodu.
RUNDA: 3/5 (poprawka po ustaleniach Final Control z 17-final-control-r2.md)
BAZA KODU: ba08e8f38164a8a4408d07ccc63d9c503de2fe86 (kod lintu i workflow bez zmian w tej rundzie)

## ZMIANY/COMMIT

- Kod lintu (`tools/i18n/check-new-code-en.mjs`, `tools/i18n/check-new-code-en.test.mjs`) i workflow (`.github/workflows/code-language.yml`): w tym raporcie operatora bez zmian. Zmiany kodu lintu (wzorzec `_vectors/`, C-quoting ścieżek) wprowadziła obrona R3, patrz `20-obrona-r3.md`. Workflow bez zmian. K8 wymaga, żeby słownik nie był wdrażany.
- Nowe pliki w katalogu runs/ tematu (powtarzalne pomiary, bez wdrożenia):
  - `k8-czestosc-rdzeni.mjs` (wyprowadzenie rdzeni z 23 440 fragmentów trafień),
  - `k8-slownik-pomiar.mjs` (pomiar słownika na pełnej historii pinu b8c8bdfc7),
  - `k8-proba20.mjs` (systematyczna próba 20 na każdy rdzeń),
  - `k7-okno20-tip.mjs` (okno 20 ostatnich kod-commitów od dowolnego tipu).
- Ten raport: `18-operator-r3.md`.
- Commit tematu: SHA w polu `commit` wyniku. Pliki dodane po nazwie (bez `git add -A`). Niedodane: `15-evaluator-r2.md` i `17-final-control-r2.md` (untracked, artefakty poprzednich ról).
- Trailery commita: użyto wersji z wytycznych systemowych (`Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz `Claude-Session`), a nie wersji z dispatchu (`Co-Authored-By: Claude <noreply@anthropic.com>`). To samo odstępstwo co w R1 i R2; do potwierdzenia przez orkiestratora.
- `gra/` nietknięte. Brak push, PR, merge i rerunów CI.

## ODPOWIEDZI NA USTALENIA FINAL CONTROL R2

1. **K8, słownik polskich rdzeni: NAPRAWIONO (opis z liczbami, bez wdrożenia).** Kandydaci opisani w sekcji „K8” niżej: 21 rdzeni wyprowadzonych z fragmentów 23 440 trafień, każdy z liczbą trafień w pełnej historii (pin b8c8bdfc7) i wynikiem próby 20. Lista nie jest wdrożona (żadnej zmiany w `tools/i18n/` ani w workflow). Decyzja o wdrożeniu należy do właściciela.

2. **Pin i okno 20 na remote: NAPRAWIONO (pin nazwany, wynik podany).** K7 nadal dotyczy pinu `b8c8bdfc7` (pełny SHA `b8c8bdfc7f6ca95ddedf9dfbfb0817ba426c7376`). Okno 20 ostatnich kod-commitów, zmierzone tym samym lintem (`k7-okno20-tip.mjs`, bez ręcznego przeglądu):
   - tip `fc5c5e753` (stan z FC): 20 commitów, **159 trafień**, 7 commitów z trafieniem, 3 423 dodane linie w zakresie (zgodne z FC),
   - tip `c52d09bc2` (remote w chwili fetch na początku rundy): 20 commitów, **159 trafień**, 7 commitów z trafieniem, 3 423 linie,
   - tip `e6bc726a2` (remote w chwili końcowego fetch, najnowszy): 20 commitów, **159 trafień**, 7 commitów z trafieniem, 3 446 linii.
   Remote porusza się w trakcie rundy, więc liczby są podane z tipem, dla którego zostały zmierzone. Okno 20 na pinie (3 trafienia) pozostaje bez zmian.
   **Przegląd ręczny okna 20 (zarzut 4 Evaluatora R3):** tip `be1bb4e2b` (najnowszy remote przy obronie R3), 20 commitów, 159 trafień, 7 commitów z trafieniem. Próba systematyczna 20 z 159 (pozycje `floor((k+0.5)·159/20)`, od najnowszego), klasyfikacja ręczna: **19 P, 1 D** (nazwy zgodne z webem w komentarzu, `unit_era_variant.rs:193`), **0 F**, odsetek fałszywych alarmów **0 %**. Pięć przykładów i tabela: `20-obrona-r3.md`, sekcja zarzut 4. Ten sam wynik 159 daje lint sprzed poprawki i po niej (okno nie zawiera plików `_vectors/`).

3. **Liczba testów w 14-operator-r2.md: NAPRAWIONO w tym raporcie.** Tam podano „38 pass”, co było nieaktualne. Aktualnie: `node --test tools/i18n/check-new-code-en.test.mjs` → **43 pass, 0 fail** (ba08e8f). Plik historyczny nie był edytowany (precedens R1).

4. **Zarzut 5 (literały testów z polskim tekstem): DO DECYZJI CZŁOWIEKA.** Wyłączeń nie zmieniano. Decyzja właściciela: czy literały testów z polskim tekstem (UI lub dane gry) są wyjątkiem K2. Przykłady z pinu: `"tył"` w `rust-port/engine/tests/p4_1i3_actions.rs:468`, `("zelazo", "Żelazo")` w `rust-port/engine/tests/p6_8h2_capital_labels.rs:102`, `'Zapisz grę'`/`'Wczytaj grę'` w `src-tauri/frontend-v2/src/main.mapView.test.mjs:173–175` (okno 20). Ta sama klasa (klucze danych zgodne z webem) pojawia się w słowniku K8 (sekcja niżej), więc jedna decyzja rozstrzyga oba przypadki.

## K8 — SŁOWNIK POLSKICH RDZENI (kandydaci, bez wdrożenia)

**Definicja.** Rdzeń to zwinięta do ASCII, małymi literami forma polskiego słowa (bez ogonków), dopasowywana do segmentu identyfikatora (podział po wielkiej literze i `_`), od początku segmentu. Słownik miałby wykrywać polskie identyfikatory bez ogonków, których obecna reguła (polskie diakrytyki) nie widzi.

**Wyprowadzenie rdzeni.** Źródło: 23 440 fragmentów trafień (`k7-r3-rows.jsonl`, pin b8c8bdfc7, przed poprawką zarzutu 1). `k8-czestosc-rdzeni.mjs`: z fragmentów wyodrębniono słowa z polskimi diakrytykami, zwinięto je do ASCII (5 310 różnych form). Z 45 najczęstszych form wybrano rdzenie długości co najmniej 4. Odrzucono formy krótkie lub kolidujące z ASCII (`sie`, `sa`, `juz`, `wiec`, `zeby`, `moze`, `pol`). Wybór rdzeni z listy był ręczny. Po poprawce zarzutu 1 listy rdzeni nie wyprowadzano ponownie (wybór ręczny); ponowny pomiar dotyczy liczb i próby.

**Pomiar pełnej historii (po poprawce wzorca `_vectors/`, zarzut 1).** `k8-slownik-pomiar.mjs` na klonie `k7-full`, tip `b8c8bdfc7`, lint po poprawce: 1 522 commity nie-merge dotykające katalogów zakresu. Zakres i wyjątki jak w lincie (ta sama funkcja `outOfScopeReason`). Pominięto 155 linii z wzorcem `web:` i 6 175 linii będących ruchem (multiset usuniętych linii z tego samego commita, jak w lincie).

**Walidacja pomiaru.** Linie w zakresie z polskimi diakrytykami: 23 350 (lint po poprawce: 23 354 trafień, różnica 4 — bez zmian względem pomiaru sprzed poprawki). Linie przeniesione: 6 175 (lint: 6 177). Poprawka wzorca zmniejszyła trafienia z 23 440 do 23 354 (−86); wszystkie 86 usuniętych trafień leży w plikach `*_vectors/` (sprawdzono skryptem porównującym wiersze przed i po poprawce). Liczba linii w zakresie różni się od lintu (827 963 w skanie K8, 831 894 w K7). Przyczyn nie badano; nie wpływa na liczbę trafień ani na wnioski o rdzeniach.

**Próba 20 (ponownie wylosowana po poprawce).** Dla każdego rdzenia: pozycje `floor((k+0.5)·N/20)` w kolejności skanu (od najnowszego), gdzie N to nowa liczba trafień rdzenia. Zmiana N przesunęła pozycje prób, więc każde z 420 wylosowanych wierszy sklasyfikowano od nowa, nie przeniesiono klasyfikacji z poprzedniej wersji. **P** = polskie słowo w komentarzu, tekście, identyfikatorze lub literale (prawdziwy trafień, łącznie z nazwami danych zgodnymi z webem). **F** = angielskie słowo lub inny kod (fałszywy alarm).

| Rdzeń | Formy (przykłady z fragmentów) | Trafienia (linie, pełna historia) | Commity | Bez polskich diakrytyków (nowe względem obecnej reguły) | Próba 20: P / F |
|---|---|---|---|---|---|
| wartosc | wartosc, wartosci | 2 012 | 446 | 1 986 | 20 / 0 |
| kolejnosc | kolejnosc, kolejnosci | 1 034 | 304 | 1 020 | 20 / 0 |
| wlasciciel | wlasciciela | 962 | 249 | 958 | 20 / 0 |
| kamien | kamien, kamienny | 1 289 | 204 | 1 218 | 20 / 0 |
| modul | modul | 1 262 | 397 | 1 225 | **7 / 13** |
| surowc | surowce, surowcow | 1 392 | 153 | 1 012 | 20 / 0 |
| wejscie | wejscie, wejscia | 395 | 218 | 389 | 20 / 0 |
| wylacznie | wylacznie | 213 | 144 | 209 | 20 / 0 |
| uzycie | uzycie | 160 | 91 | 159 | 20 / 0 |
| dokladnie | dokladnie | 165 | 128 | 161 | 20 / 0 |
| zalozen | zalozenie | 301 | 160 | 298 | 20 / 0 |
| lucznik | lucznik | 233 | 70 | 144 | 20 / 0 |
| galaz | galaz | 236 | 121 | 230 | 20 / 0 |
| sciezk | sciezka, sciezki | 335 | 151 | 331 | 20 / 0 |
| regul | regula, reguly | 511 | 112 | 488 | **16 / 4** |
| szczegol | szczegoly | 81 | 21 | 77 | 20 / 0 |
| domyslni | domyslnie | 134 | 71 | 134 | 20 / 0 |
| panstw | panstwa | 494 | 88 | 484 | 20 / 0 |
| zasieg | zasieg | 416 | 99 | 394 | 20 / 0 |
| cial | cialo, ciala | 124 | 44 | 121 | 20 / 0 |
| braz | braz (Brąz) | 723 | 109 | 682 | 20 / 0 |

**Sumy (poprawione, zarzut 3).** Unia linii dla 21 rdzeni, każda linia raz (linia trafiona przez kilka rdzeni liczy się raz): **11 788 linii**, z tego 11 058 bez polskich diakrytyków, 975 commitów. Suma kolumny „Trafienia” w tabeli wynosi 12 472 (linia liczona w każdym rdzeniu, do którego pasuje), a kolumny „Bez polskich diakrytyków” 11 720. Liczby te zastępują wcześniejsze 12 121 / 11 388 i sumy 12 815 / 12 060 sprzed poprawki wzorca.

**Wnioski z próby.**
- 19 z 21 rdzeni: 20/20 P. Trafienia to polskie słowa w komentarzach, tekście, identyfikatorach i literałach.
- **`modul`: 7/20 P, 13 F.** Fałszywe alarmy to angielskie `module`: `module.exports`, `'module'`, `new Function('module', 'exports', ...)`, `node_modules`, `stubbedModules`, `module` w komentarzach. Rdzeń nie nadaje się w tej postaci (poprzednia próba: 4/20).
- **`regul`: 16/20 P, 4 F.** Fałszywe alarmy to angielskie `regular`: `maybeResolveRegularWarOnCityCapture`, `recordRegularWarCityLoss`, `regularWarCapturedByPairKey` (w komentarzu po polsku, bo trafienie pochodzi z identyfikatora), klucz `c["regular"]`. Rdzeń wymaga dopasowania całego segmentu albo wyjątku dla `regular` (poprzednia próba: 15/20).
- **Klasa danych.** Część trafień to klucze danych lub pola zgodne z webem (np. `.wartosc`, `"wartosc"`, era `braz`, `kamien`, `zelazo`). Zaliczono je jako P. Ich liczby w próbie nie rozdzielono. Są tej samej natury co zarzut 5 i wymagają tej samej decyzji właściciela.

**Zestawienie (bez `modul` i `regul`).** 19 rdzeni: unia linii 10 121 (każda linia raz), z tego 9 450 bez polskich diakrytyków, 880 commitów. Suma kolumn dla 19 rdzeni: 10 699 linii, z tego 10 007 bez polskich diakrytyków. W próbie 380 z 380 P (w tym dane). Estymacja precyzji oparta na próbie 20 na rdzeń, nie na pełnej populacji.

**Co dalej (bez wdrożenia).** Wdrożenie słownika, jego zestaw rdzeni i wyjątki (`regular`, `module`, `modules` oraz klucze danych) to decyzja właściciela. Nie zmieniono `tools/i18n/` pod kątem słownika ani workflow. Słownik w trybie `warn` nie blokuje CI, ale tryb `error` wymaga tej decyzji (K8, tryb error opisany w R2).

## TESTY

- `node --test tools/i18n/check-new-code-en.test.mjs` (po poprawkach obrony R3, patrz `20-obrona-r3.md`): **47 pass, 0 fail** (w operatorze R3 była wersja sprzed poprawek: 43 pass).
- Pomiary (powtarzalne, uruchomione w tej rundzie):
  - `k7-okno20-tip.mjs` na tipach `fc5c5e753`, `c52d09bc2`, `e6bc726a2`: 159 trafień w każdym.
  - `k8-czestosc-rdzeni.mjs` na 23 440 fragmentach: 5 310 form.
  - `k8-slownik-pomiar.mjs` na `b8c8bdfc7` (lint po poprawce): walidacja 23 350 vs 23 354 (patrz wyżej).
  - `k7-okno20-proba.mjs` na tipie `be1bb4e2b`: 159 trafień, próba 20 ręczna (patrz zarzut 4 w `20-obrona-r3.md`).
  - `k8-proba20.mjs`: próba 20 na 21 rdzeni, klasyfikacja ręczna.
- Bramki kodu (`actionlint`, `git diff --check` na kodzie lintu): bez zmian kodu, nie uruchamiano ponownie. `git diff --check` na nowych plikach runs/: patrz wynik commita.
- Cargo i npm: nie dotyczy. Nie utworzono `CARGO_TARGET_DIR`, nie było czego usuwać.

## BLOKADY

- Zarzut 5 (literały testów z polskim tekstem): decyzja właściciela.
- Słownik K8 (wdrożenie, zestaw rdzeni, wyjątki dla `regular`/`module` i kluczy danych): decyzja właściciela. Nie wdrażano.
- Remote wip porusza się w trakcie rundy (`fc5c5e753` → `c52d09bc2` → `e6bc726a2` → `be1bb4e2b`). Pomiar okna 20 podano dla każdego tipu. K7 dla pinu bez zmian.
- Brak push, PR, merge i rerunów CI (granice dispatchu).

## NOTATKI DLA EWALUATORA

1. Sekcja K8: sprawdzić powtarzalność (`k8-slownik-pomiar.mjs` i `k8-proba20.mjs` w katalogu runs/; wejście `scan-hits.jsonl` jest poza repo w scratchpadzie, nie w commicie). Próba 20 jest systematyczna, klasyfikacja ręczna.
2. Liczby okna 20 dla trzech tipów są różne tylko w liczbie linii w zakresie (3 423 / 3 446), trafienia są takie same (159). Różnica linii wynika z przesunięcia okna przez nowsze commity.
3. Odstępstwo od trailera z dispatchu jak w R1 i R2 (patrz ZMIANY/COMMIT).

## RUNDY

3/5

## NASTĘPNY KROK

Evaluator R3 weryfikuje sekcję K8 (liczby, próbę 20, skrypty w runs/) i okno 20 na trzech tipach. Final Control zamyka rundę 3. Decyzje właściciela, bez których nie ma integracji: (a) zarzut 5 (literały testów z polskim tekstem, klucze danych), (b) czy słownik K8 powstaje i z jakim zestawem rdzeni (`modul`, `regul` wymagają wyjątków albo wykluczenia), (c) tryb `error`. Integracja przez orkiestratora dopiero po Final Control i tych decyzjach.

## DEPLOY/PUSH: NIE WYKONANO
