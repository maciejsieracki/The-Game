> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOD-EN-REGULA-20261223
GOAL: Lint wykrywa polskie znaki w nowo dodanych liniach kodu i działa w CI w trybie ostrzeżeń, nie blokując istniejącego kodu.
RUNDA: 3/5 (ewaluacja, commit 1394aa6bebd95612b85f27e2e4bf860590f55cbd, gałąź claude-wip/d5-kod-en-regula)

## ZAKRES I ALLOWLISTA
Baza z dispatchu 2257fd2940f5 (= merge-base). Diff: 14 plików, wszystkie w allowliście:
- tools/i18n/check-new-code-en.mjs (nowy, 439 linii)
- tools/i18n/check-new-code-en.test.mjs (nowy, 523 linie)
- .github/workflows/code-language.yml (nowy, 63 linie)
- katalog runs/ tematu: 00-dispatch.md, raporty 10/12/14/16/18, pięć skryptów pomiarowych k7-*.mjs i k8-*.mjs.
Nie zmieniono istniejących plików ani gra/. git diff --check: czysto.

## KRYTERIA KOŃCA
- K1 (skrypt node bez zależności, porównanie baza-HEAD, plik:linia i fragment, nazwy i komunikaty po angielsku): SPEŁNIONE. Skrypt sam przechodzi lint w trybie error: 0 trafień, 1025 linii w 3 plikach.
- K2 (zakres i wyłączenia w jednym miejscu): NIESPEŁNIONE. Patrz ustalenie 1 (katalogi *_vectors/ nie są wyłączone, mimo że K2 wymienia wektory). Pozostałe wyłączenia (locales/, gra/, dyspozycje/, docs/, pin-manifest/pinned/, fixtures, web:, i18n-allow z powodem, pliki danych przez rozszerzenie) są zaimplementowane i mają powód w tablicy EXCLUSIONS.
- K3 (tryby warn/error, zła baza = kod != 0): SPEŁNIONE. Warn: exit 0. Error: exit 1. Błędy git i baza zerowa bez fallbacku: exit 2. Potwierdzone testami i ręcznie.
- K4 (płytki klon, nowa gałąź, merge, rename, przeniesione linie): SPEŁNIONE w zakresie listy K4. Ustalenie 2 to poza listą (nazwy z cudzysłowem).
- K5 (test node --test w mkdtemp, każde wyłączenie, oba tryby, K4, co najmniej 3 mutacje): SPEŁNIONE. Patrz TESTY.
- K6 (workflow push i pull_request, warn, contents: read, własna concurrency, timeout 5 min, uruchamia test K5, actionlint bez błędów): SPEŁNIONE. Istniejące workflow nietknięte.
- K7 (pomiar na historii, liczba trafień, 5 przykładów, odsetek FA z próby 20): CZĘŚCIOWO. Pin: odtworzono w pełni (patrz TESTY). Tipy: liczby odtworzono, ale brak przeglądu FA i przykładów (ustalenie 4).
- K8 (słownik i tryb error jako kandydaci, bez wdrożenia): SPEŁNIONE co do zakresu (nic nie wdrożono, tryb error nie włączony, liczby per rdzeń odtworzone co do jednej linii). Wada opisu: ustalenie 3.

## USTALENIA
1. tools/i18n/check-new-code-en.mjs:71 (K2, important). Wzorzec `/(^|\/)([\w-]*fixtures|vectors)\//` dopasowuje katalog `vectors/` dokładnie, a `*fixtures/` z prefiksem. Katalogi `*_vectors/` nie są wyłączone. Przykłady w zakresie: rust-port/engine/tests/p6_m08_vectors/gen_m08_vectors.mjs:9 (komentarz po polsku), rust-port/engine/tests/p4_1c_fog_vectors/gen.mjs:335 (`typeId: 'Łucznik'`). Pomiar na b8c8bdfc7: 86 z 23 440 trafień leży w katalogach *_vectors/ (p6_repin_unit_replace_vectors 32, p6_repin_ai_zakup_vectors 14, p6_unit_replace_defs_vectors 10, p4_1j_general_target_vectors 7, p6_unit_replace_cost_vectors 6 i kilka pojedynczych). Okno 20 tipów ich nie zawiera (0 wystąpień w 20 commitach), więc 159 trafień nie zmienia się. Poprawka: pattern `/(^|\/)[\w-]*(fixtures|vectors)\//`; w check-new-code-en.test.mjs, tablica PATH_EXCLUSIONS (ok. linia 151), dodać przypadki `rust-port/engine/tests/p6_m08_vectors/gen_m08_vectors.mjs` i `rust-port/engine/tests/p6_repin_unit_replace_vectors/x.rs` z oczekiwanym powodem `excluded: fixtures-and-vectors` (obecnie oba dają null). Potem powtórzyć K7 i K8. Oczekiwany wynik pinu: ok. 23 354 trafień (do potwierdzenia pomiarem). Słownik K8 ma wtedy inne liczby dla kilku rdzeni (wlasciciel, surowc, kamien, braz itd. mogą się zmniejszyć).

2. tools/i18n/check-new-code-en.mjs:137-140 (headerPath) i :156-158 (nit). Git zapisuje w cudzysłowach nazwy zawierające `"`, `\` lub TAB, mimo core.quotePath=false. headerPath nie zdejmuje cudzysłowów, więc ścieżka `"b/..."` nie przechodzi outOfScopeReason i plik jest po cichu pomijany. Odtworzone w tymczasowym repo: tools/a"b.mjs, tools/back\slash.mjs, tools/tab<TAB>x.mjs, każdy z polskim komentarzem: scannedFiles=1, hits=0, exit 0. Poprawka: w headerPath dla ścieżek zaczynających się od `"` zdjąć cudzysłowy i odescapować `\"`, `\\`, `\t`, `\n` oraz zapis ósemkowy; dodać test z takimi nazwami. Nie jest to bezpośrednio punkt K4, więc to nie FAIL sam w sobie.

3. dyspozycje/autobot/runs/R-CLAUDE-D5-KOD-EN-REGULA-20261223/18-operator-r3.md:73 (nit, opis). Nagłówek „Suma dla 21 rdzeni (bez deduplikacji między rdzeniami): 12 121 … 11 388” jest błędny. 12 121 i 11 388 to unia linii (każda linia liczona raz). Potwierdzono przebiegiem k8-slownik-pomiar.mjs na b8c8bdfc7 (anyRoot 12121, anyRootNoPl 11388) oraz przeliczeniem unii z pliku wyjściowego (21 rdzeni: 12121/11388/985 commitów; 19 rdzeni bez modul i regul: 10378/9704/890). Suma kolumny tabeli to 12 815 (bez PL 12 060); dla 19 rdzeni 10 964 / 10 269 / 2 958 commitów. Poprawka: zmienić etykietę na „unia linii, każda raz”, opcjonalnie podać sumy kolumn. Liczby unii są poprawne.

4. dyspozycje/autobot/runs/R-CLAUDE-D5-KOD-EN-REGULA-20261223/18-operator-r3.md:27-31, 89, 100 (K7, important). Okno 20 na tipach (159 trafień, 7 commitów z trafieniem) podano bez przeglądu ręcznego (raport sam to mówi). Brak odsetka fałszywych alarmów i 5 przykładów, których K7 wymaga. Pięć pierwszych trafień z k7-okno20-tip.mjs (np. `/// Bronze era (`Epoka = Brąz`)`, `// Żelazo), as the web rows do.`) wygląda na polskie komentarze, ale to nie jest pomiar. Okno 20 na pinie (3 trafienia) przejrzano w R2. Poprawka: systematyczna próba 20 z trafień okna na tipie e6bc726a2 lub aktualnym tipie, ręczna klasyfikacja, 5 przykładów i odsetek FA w raporcie; albo jawne oznaczenie K7 dla tipu jako niezmierzone.

## TESTY (wyniki własne, świeży worktree na 1394aa6be, usunięty po ocenie)
- node --test tools/i18n/check-new-code-en.test.mjs: 43 pass, 0 fail (5,5 s).
- actionlint .github/workflows/code-language.yml oraz actionlint bez argumentów (cały repo): exit 0.
- git diff --check 2257fd29..HEAD: czysto.
- Self-lint zakresu 2257fd29..HEAD w trybie error: 0 trafień, 1025 linii w 3 plikach.
- Mutacje skryptu (kopia pliku, przywracana przez cp, na końcu cmp identyczny z oryginałem):
  M1 usunięcie ł z regex: 15 testów czerwonych;
  M2 tryb error nigdy nie zwraca 1: 1 czerwony;
  M3 i18n-allow bez powodu zwalnia linię: 1 czerwony;
  M4 baza zerowa bez fallbacku nie kończy błędem: 1 czerwony;
  M5 brak wykrywania ruchów: 2 czerwone;
  M6 wyłączenie web: nieaktywne: 2 czerwone;
  M7 usunięty katalog .github/ z zakresu: 1 czerwony.
- K7 pin b8c8bdfc7 (pełny klon k7-full, dane k7-r3-rows.jsonl przeliczone): 1 478 commitów, 0 błędów, 23 440 trafień, 738 commitów z trafieniem, 856 789 linii w zakresie, 6 177 przeniesionych, okno 20 = 3 trafienia i 5 082 linii. Zgodne z raportem.
- K7 okna tipów (k7-okno20-tip.mjs z lintem 1394aa6be): fc5c5e753 159 / 3 423; c52d09bc2 159 / 3 423; e6bc726a2 159 / 3 446. Zgodne z raportem.
- K8 slownik (k8-slownik-pomiar.mjs, pin): 1 522 commity, 852 858 linii w skanie, 23 436 PL, 6 175 przeniesionych, i liczby per rdzeń (trafienia, commity, bez PL) zgodne co do jednej linii z tabelą.
- K8 próba 20 (odtworzone pozycje floor((k+0.5)N/20) z wyjścia k8-slownik-pomiar): modul 16/20 wygląda na angielskie module, regul 5/20 na regular, zgodnie z raportem. Pozostałe 19 rdzeni: sprawdzono wycinek, bez pełnej ponownej klasyfikacji.
- Zdalny wip ma już nowszy tip 03d5c365d (ZADANIA-DZIALOW). Nie przeliczano okna dla niego.

## NOTATKI DLA FINAL CONTROL (nie są ustaleniami)
- Workflow: timeout-minutes 5 obejmuje actions/checkout z fetch-depth 0 na całej historii. Czasu checkoutu w CI nie zmierzono; to ryzyko przekroczenia limitu, a nie błąd kodu.
- k8-proba20.mjs czyta scan-hits.jsonl spoza repo. Ten plik odtwarza k8-slownik-pomiar.mjs (ten sam schemat), więc łańcuch jest powtarzalny z commita, co raport mógłby napisać wprost.
- Commit trailer: Co-Authored-By Haiku 5.5 zgodnie z wytycznymi systemowymi, nie z dispatchu. Bez wpływu na ocenę.

## BLOKADY
- Brak blokad technicznych. Nie uruchamiano natywnej aplikacji Tauri. Cargo i npm: nie dotyczy (lint nie wymaga). Nic do usuwania z CARGO_TARGET_DIR.
- Decyzje właściciela (poza zakresem ewaluatora, zgodnie z raportem operatora): zarzut 5 (literały testów z polskim tekstem), wdrożenie słownika K8 i zestaw rdzeni, tryb error.

## RUNDY
3/5. Ocena: FAIL. Rekomendacja: poprawka operatora w rundzie 4 (ustalenia 1 i 4 są ważne, 2 i 3 do poprawy przy okazji), potem ponowna ocena pod tym samym ID.

## NASTĘPNY KROK
Defense (defenseNeeded=true) → Operator R4 z poprawkami ustaleń 1–4 → Evaluator R4 (pomiar K7 i K8 po poprawce 1) → Final Control. Integracja dopiero po Final Control i decyzjach właściciela.

## DEPLOY/PUSH: NIE WYKONANO
Nie pushowano, nie tworzono PR, nie mergowano, nie zmieniano gra/. Worktree ewaluatora usunięto. Plik raportu nie został zapisany (instrukcje agenta zakazują zapisu plików raportów .md); treść jest w tym polu.
