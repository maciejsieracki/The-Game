# 18-operator-r3 — R-CLAUDE-D5-KOD-EN-REGULA-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOD-EN-REGULA-20261223
GOAL: Lint wykrywa polskie znaki w nowo dodanych liniach kodu i działa w CI w trybie ostrzeżeń, nie blokując istniejącego kodu.
RUNDA: 3/5 (poprawka po ustaleniach Final Control z 17-final-control-r2.md)
BAZA KODU: ba08e8f38164a8a4408d07ccc63d9c503de2fe86 (kod lintu i workflow bez zmian w tej rundzie)

## ZMIANY/COMMIT

- Kod lintu (`tools/i18n/check-new-code-en.mjs`, `tools/i18n/check-new-code-en.test.mjs`) i workflow (`.github/workflows/code-language.yml`): bez zmian. Ustalenia 1–4 tej rundy (K8, pin i okno 20, liczba testów, zarzut 5) dotyczą opisu, pomiaru i decyzji właściciela, nie kodu. K8 wymaga, żeby słownik nie był wdrażany.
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

3. **Liczba testów w 14-operator-r2.md: NAPRAWIONO w tym raporcie.** Tam podano „38 pass”, co było nieaktualne. Aktualnie: `node --test tools/i18n/check-new-code-en.test.mjs` → **43 pass, 0 fail** (ba08e8f). Plik historyczny nie był edytowany (precedens R1).

4. **Zarzut 5 (literały testów z polskim tekstem): DO DECYZJI CZŁOWIEKA.** Wyłączeń nie zmieniano. Decyzja właściciela: czy literały testów z polskim tekstem (UI lub dane gry) są wyjątkiem K2. Przykłady z pinu: `"tył"` w `rust-port/engine/tests/p4_1i3_actions.rs:468`, `("zelazo", "Żelazo")` w `rust-port/engine/tests/p6_8h2_capital_labels.rs:102`, `'Zapisz grę'`/`'Wczytaj grę'` w `src-tauri/frontend-v2/src/main.mapView.test.mjs:173–175` (okno 20). Ta sama klasa (klucze danych zgodne z webem) pojawia się w słowniku K8 (sekcja niżej), więc jedna decyzja rozstrzyga oba przypadki.

## K8 — SŁOWNIK POLSKICH RDZENI (kandydaci, bez wdrożenia)

**Definicja.** Rdzeń to zwinięta do ASCII, małymi literami forma polskiego słowa (bez ogonków), dopasowywana do segmentu identyfikatora (podział po wielkiej literze i `_`), od początku segmentu. Słownik miałby wykrywać polskie identyfikatory bez ogonków, których obecna reguła (polskie diakrytyki) nie widzi.

**Wyprowadzenie rdzeni.** Źródło: 23 440 fragmentów trafień (`k7-r3-rows.jsonl`, pin b8c8bdfc7). `k8-czestosc-rdzeni.mjs`: z fragmentów wyodrębniono słowa z polskimi diakrytykami, zwinięto je do ASCII (5 310 różnych form). Z 45 najczęstszych form wybrano rdzenie długości co najmniej 4. Odrzucono formy krótkie lub kolidujące z ASCII (`sie`, `sa`, `juz`, `wiec`, `zeby`, `moze`, `pol`). Wybór rdzeni z listy był ręczny.

**Pomiar pełnej historii.** `k8-slownik-pomiar.mjs` na klonie `k7-full`, tip `b8c8bdfc7`: 1 522 commity nie-merge dotykające katalogów zakresu. Zakres i wyjątki jak w lincie (ta sama funkcja `outOfScopeReason` z `check-new-code-en.mjs`). Pominięto linie z wzorcem `web:` i linie będące ruchem (multiset usuniętych linii z tego samego commita, jak w lincie).

**Walidacja pomiaru.** Linie w zakresie z polskimi diakrytykami: 23 436 (lint: 23 440 trafień, różnica 4). Linie przeniesione: 6 175 (lint: 6 177). Liczba linii w zakresie różni się od lintu (852 858 w skanie, 856 789 w K7). Przyczyny nie badano; nie wpływa na wnioski, bo wynik walidacji dotyczy liczenia polskich diakrytyków, a nie zakresu.

**Próba 20.** Dla każdego rdzenia: pozycje `floor((k+0.5)·N/20)` w kolejności skanu (od najnowszego), ręczna klasyfikacja. **P** = polskie słowo w komentarzu, tekście, identyfikatorze lub literale (prawdziwy trafień). **F** = angielskie słowo lub inny kod (fałszywy alarm).

| Rdzeń | Formy (przykłady z fragmentów) | Trafienia (linie, pełna historia) | Commity | Bez polskich diakrytyków (nowe względem obecnej reguły) | Próba 20: P / F |
|---|---|---|---|---|---|
| wartosc | wartosc, wartosci | 2 062 | 456 | 2 033 | 20 / 0 |
| kolejnosc | kolejnosc, kolejnosci | 1 079 | 307 | 1 065 | 20 / 0 |
| wlasciciel | wlasciciela | 977 | 251 | 973 | 20 / 0 |
| kamien | kamien, kamienny | 1 295 | 205 | 1 224 | 20 / 0 |
| modul | modul | 1 332 | 430 | 1 295 | **4 / 16** |
| surowc | surowce, surowcow | 1 400 | 153 | 1 020 | 20 / 0 |
| wejscie | wejscie, wejscia | 416 | 228 | 410 | 20 / 0 |
| wylacznie | wylacznie | 218 | 148 | 214 | 20 / 0 |
| uzycie | uzycie | 196 | 123 | 195 | 20 / 0 |
| dokladnie | dokladnie | 172 | 133 | 168 | 20 / 0 |
| zalozen | zalozenie | 302 | 160 | 299 | 20 / 0 |
| lucznik | lucznik | 234 | 71 | 145 | 20 / 0 |
| galaz | galaz | 236 | 121 | 230 | 20 / 0 |
| sciezk | sciezka, sciezki | 390 | 165 | 386 | 20 / 0 |
| regul | regula, reguly | 519 | 115 | 496 | **15 / 5** |
| szczegol | szczegoly | 81 | 21 | 77 | 20 / 0 |
| domyslni | domyslnie | 135 | 72 | 135 | 20 / 0 |
| panstw | panstwa | 500 | 88 | 490 | 20 / 0 |
| zasieg | zasieg | 420 | 100 | 398 | 20 / 0 |
| cial | cialo, ciala | 128 | 47 | 125 | 20 / 0 |
| braz | braz (Brąz) | 723 | 109 | 682 | 20 / 0 |

Suma dla 21 rdzeni (bez deduplikacji między rdzeniami): 12 121 linii, z tego 11 388 bez polskich diakrytyków (linie, których obecny lint nie widzi).

**Wnioski z próby.**
- 19 z 21 rdzeni: 20/20 P. Trafienia to polskie słowa w komentarzach i kodzie.
- **`modul`: 4/20 P.** Fałszywe alarmy to angielskie `module` (`node:module`, `'module'`, `MODULES`, `getModuleHandleW`, `byModule`). Rdzeń nie nadaje się w tej postaci.
- **`regul`: 15/20 P.** Fałszywe alarmy to angielskie `regular` (`regularWarCapturedByPairKey`, `cleanup_regular_war_on_peace`, klucz `"regular"`). Rdzeń wymaga dopasowania całego segmentu albo wyjątku dla `regular`.
- **Klasa danych.** Część trafień to klucze danych lub pola zgodne z webem (np. `.wartosc`, `"wartosc"`, era `braz`, `kamien`, `zelazo`). Zaliczono je jako P. Ich liczby w próbie nie rozdzielono. Są tej samej natury co zarzut 5 i wymagają tej samej decyzji właściciela.

**Zestawienie (bez `modul` i `regul`).** 19 rdzeni: 10 378 linii, z tego 9 704 bez polskich diakrytyków, 890 commitów. W próbie 380 z 380 P (wszystkie w klasie „P”, w tym dane). Estymacja precyzji oparta na próbie 20 na rdzeń, nie na pełnej populacji.

**Co dalej (bez wdrożenia).** Wdrożenie słownika, jego zestaw rdzeni i wyjątki (`regular`, `module`, `modules` oraz klucze danych) to decyzja właściciela. Nie zmieniono `tools/i18n/` ani workflow. Słownik w trybie `warn` nie blokuje CI, ale tryb `error` wymaga tej decyzji (K8, tryb error opisany w R2).

## TESTY

- `node --test tools/i18n/check-new-code-en.test.mjs` (ba08e8f): **43 pass, 0 fail**.
- Pomiary (powtarzalne, uruchomione w tej rundzie):
  - `k7-okno20-tip.mjs` na tipach `fc5c5e753`, `c52d09bc2`, `e6bc726a2`: 159 trafień w każdym.
  - `k8-czestosc-rdzeni.mjs` na 23 440 fragmentach: 5 310 form.
  - `k8-slownik-pomiar.mjs` na `b8c8bdfc7`: walidacja 23 436 vs 23 440 (patrz wyżej).
  - `k8-proba20.mjs`: próba 20 na 21 rdzeni, klasyfikacja ręczna.
- Bramki kodu (`actionlint`, `git diff --check` na kodzie lintu): bez zmian kodu, nie uruchamiano ponownie. `git diff --check` na nowych plikach runs/: patrz wynik commita.
- Cargo i npm: nie dotyczy. Nie utworzono `CARGO_TARGET_DIR`, nie było czego usuwać.

## BLOKADY

- Zarzut 5 (literały testów z polskim tekstem): decyzja właściciela.
- Słownik K8 (wdrożenie, zestaw rdzeni, wyjątki dla `regular`/`module` i kluczy danych): decyzja właściciela. Nie wdrażano.
- Remote wip porusza się w trakcie rundy (`fc5c5e753` → `c52d09bc2` → `e6bc726a2`). Pomiar okna 20 podano dla każdego tipu. K7 dla pinu bez zmian.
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
