> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 25 Final Control r4 — R-CLAUDE-D5-KOD-EN-BLOKADA-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOD-EN-BLOKADA-20261224
GOAL: nowa linia kodu lub komentarza po polsku czerwieni CI, a działy nie dostają fałszywych blokad.
ZMIANY/COMMIT: Final Control nie zmienia kodu i nie commituje. Badany stan: 671805a99d3cb496e5e7d89f9dceaaab139fcac8 (gałąź claude-wip/d5-kod-en-blokada). Baza: merge-base = 847785fa1e6cbad20c8649ee865178090e9454c8. Zakres 19 plików mieści się w allowliście dispatchu (checker i test, plik dopuszczeń, code-language.yml, mapa bramek i jej test, katalog runs/). Brak zmian w gra/, DZIALY.md, WERSJE.md i kodzie działów.
TESTY: node --test checkera 94/94; node --test mapy bramek 47/47; node --test cargo-locked 18/18; node tools/cargo-locked-check.mjs naruszeń=0; actionlint rc 0; git diff --check rc 0; własna kontrola blokująca na zmianach tematu rc 0 (0 trafień, 68 ostrzeżeń). Szczegóły w §3 i §6.
BLOKADY: brak blokad technicznych. B9 nie jest mierzalne w Final Control (§4).
RUNDY: 4/5 (Final Control r4).
NASTĘPNY KROK: decyzja orkiestratora o integracji. Deploy i push wymagają osobnej autoryzacji po READY_FOR_DEPLOY. Final Control nie integruje.
DEPLOY/PUSH: NIE WYKONANO

## 1. Zakres i metoda

- Worktree świeży i odłączony: `git worktree add --detach` na 671805a99. Po pracy usunięty (`worktree remove --force`, `prune`). Drzewo było czyste.
- Dispatch (00-dispatch.md, 52 linie) zawiera jeden dopisek rundy: RUNDA 2 (pkt 1–4). Dopisków RUNDA 3 i RUNDA 4 w dispatchu nie ma. Kryteria K1 to B1–B9 z dispatchu oraz dopisek r2.
- Czytane artefakty: 00-dispatch.md; 21-pomiar-r4.tsv i 22-operator-r4.md (wskazane w zarzutach); 18-operator-r3.md, sekcja „Propozycja dla działów (B8)” (wskazana w zarzucie 2); kod checkera, testów, workflow i mapy. Nie czytano 20-obrona-r3, 24-obrona-r4 ani 23-proba-b5-r4.tsv. Próbkę B5 wylosowano od nowa (§5.4). Reszty katalogu raportów nie czytano.
- Kod checkera i testów w 671805a jest identyczny z f6f29e83f i a38d50935 (`git diff` dla tools/ i .github/ pusty).
- Surowe pomiary (poza repo): /tmp/claude-0/s/978716030049/scratchpad/fc-r4/ (push-sweep.jsonl, najpierw.json, hits299.txt, b5-sample.txt).

## 2. Zarzuty (orzeczenia)

### Zarzut 1 — brak kategorii „cytat z weba”: NAPRAW

Teza zarzutu jest prawdziwa: dispatch wymaga kategorii „cytat z weba”, a 21-pomiar-r4.tsv jej nie miał. Poprawka jest wykonana i zweryfikowana:
- TSV ma 17 kolumn; kolumna 15 to `web_cytat`; 66 wierszy danych. Każdy wiersz zgadza się z JSON checkera (`webSkipped`): suma 0, żaden zakres > 0.
- Populacja 1266 pushów: 6 cytatów w 3 pushach (455a59793f8990a3d1bdaf647e3eb21b994fe2a1: 3, ff639233609fd25daca3d8c994cbe1d9e49c4144: 1, 5df81ba45d2b37389a5c01544eca2646c6fad343: 2). Zdanie z sumą jest w 22-operator-r4.md §1.3 (linia 57). Wiersz w §1.2 (linia 45) też jest.
- Po usunięciu kolumny web_cytat TSV jest identyczny z wersją 6f5be6794 (16 kolumn, 66 wierszy).

### Zarzut 2 — propozycja B8 w sześciu zdaniach: NAPRAW

Teza zarzutu jest prawdziwa: w 18-operator-r3.md (linia 222) propozycja ma sześć zdań w trzech punktach (2+3+1). Poprawka jest w 22-operator-r4.md §7 (linie 107–113): trzy punkty, każdy jedno zdanie (1/1/1). Zapis r3 nie został zmieniony.
- Treść zgodna z kodem: `tools/i18n/check-new-code-en.mjs:1094` (`verdict.severity === 'block' && kind !== 'comment' && kind !== 'test-name'`) potwierdza, że znacznik `i18n-allow` nie dispensuje komentarzy ani nazw testów.
- Uwaga (nie blokuje): §7 ma przed propozycją dwa zdania wstępu („Zastępuje sześciozdaniową wersję…; ta wersja jest wiążąca dla r4.”). Nie są częścią propozycji, ale przy kopiowaniu do działów mogą się dostać. Patrz §7, N2.

## 3. Kryteria końca K1 — pomiar na 671805a

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| B1 — blokada w CI dla linii dodanych w pushu lub PR; istniejący kod nietknięty; linie scalenia nie liczone autorowi | Workflow: `--mode error`, `--push` tylko przy zdarzeniu push, diff względem bazy. `node --test tools/i18n/check-new-code-en.test.mjs`: 94/94. Testy przypadków scalenia na tymczasowych repozytoriach (mkdtemp w teście): `B1 dev merges wip into own branch`, `B1 orchestrator merges a feature branch into wip`, `B1 rebase onto a newer default branch`, `B1 push to the default branch`. Istniejący kod: `K4 merge, PR base: a Polish line already on main is not re-reported`. | spełnione |
| B2 — komentarze i nazwy testów blokują; literały i komunikaty mają dopuszczenie z powodem; bez powodu czerwieni | Testy zielone: `line exclusion: i18n-allow with a reason…`, `…without a reason does not exempt…`, `dispensation list: an entry without a reason… exit 2`, `B2 comments and test names are never dispensed`. Kod: linia 1094 (patrz zarzut 2). | spełnione |
| B3 — komunikat: plik, linia, słowo, jak poprawić, jak dopuścić; po polsku | Testy `B3 message: the annotation names file, line, the word found…` i `…a Polish literal names the inline marker and the list…` zielone. CLI na 455a59793 (rc 1) daje: `Polskie słowo bez znaków diakrytycznych (komentarz) w nowej linii: "Gracz" w …:28. Jak poprawić: komentarze i nazwy testów nie mają dopuszczenia: napisz po angielsku.` Dla komentarza i nazwy testu komunikat mówi, że nie ma dopuszczenia (zgodnie z B2). | spełnione (interpretacja B2 w komunikacie) |
| B4 — na NAJPIERW zero fałszywych blokad „według tabeli”; prawdziwe opisane liczbą | 66 zakresów odtworzonych poleceniem z raportu. TSV porównany z JSON wiersz po wierszu: 0 rozbieżności w 15 polach. 299 trafień, 136 ostrzeżeń. Klasyfikacja wszystkich 299 trafień: 299 prawdziwych, 0 fałszywych (§5.3). Tabela TSV nie ma osobnej kolumny fałszywe/prawdziwe (N1). | spełnione |
| B5 — polskie bez diakrytyków: trafienia i pomyłki; próg 1 na 20 | Populacja blokad bez diakrytyków w 1266 pushach: 5187 (5180 komentarzy, 7 nazw testów). Próba FC (60, ziarno 4242): 60/60 polskie. Próba operatora: 97/97 polskie. Razem 157/157, 0 pomyłek. Górna granica 95 % dla 0 z 157: ok. 1,9 %, poniżej progu 5 %. NAJPIERW: 18 takich trafień, wszystkie w komentarzach, wszystkie polskie. | spełnione |
| B6 — awaria kontroli daje osobny komunikat „to nie wina kodu” | Test `B6 infrastructure: a missing base object is a check failure that says it is not the code` zielony. CLI na korzeniu dde5e90348c6 (brak rodzica): rc 2, `error: awaria kontroli, to nie wina kodu: --base … nie jest commitem w tym klonie…`. | spełnione |
| B7 — mapa bramek i jej test zgodne ze zmienionym krokiem; lokalnie ten sam wynik co CI | `node --test tools/bramki-przed-push.test.mjs`: 47/47, w tym `B7 behaviour: local map command and CI step give the same exit code…`. Mapa i18n-kod-en: `--mode error --base 0×40 --fallback-base origin/main --base-candidate refs/remotes/origin/rust-port-wip/civ3-* --push`, zgodnie z workflow (lokalnie zawsze `--push`, bez `--own-branch`). Rozbieżności PR i push opisane w mapie. | spełnione |
| B8 — propozycja trzech zdań dla działów, w raporcie | 18-operator-r3.md (linia 222): 2+3+1 = 6 zdań (potwierdzone). 22-operator-r4.md §7 (linie 111–113): 3 zdania, po jednym na punkt (1/1/1). | spełnione (w r4) |
| B9 — przebieg CI po pushu przez dział (NIE WYKONANO w raportach agentów) | Nie mierzalne w Final Control: wymaga pusha i przebiegu CI, czego agenci nie robią. | niemierzalne, §4 |

Pozostałe pozycje dispatchu:

| Pozycja | Pomiar | Wynik |
|---|---|---|
| NAJPIERW: 20 ostatnich scaleń i gałęzie -fc (dispatch); dziś 46 refów -fc | Odtworzone w §5.2: 66 zakresów (20 scaleń, 46 -fc) | spełnione |
| Tabela z kategoriami: komentarz, nazwa testu, komunikat, literał w teście, cytat z weba, inne | 21-pomiar-r4.tsv: 17 kolumn, z web_cytat; zgodne z JSON (0 rozbieżności) | spełnione |
| Allowlista | 19 plików w diff względem bazy, wszystkie dozwolone | spełnione |
| Bez zmian w gra/, DZIALY.md, kodzie działów | `git diff --stat` względem bazy | spełnione |
| Dopuszczenia (kod-en-dopuszczenia.tsv, 13 wierszy) | Własna kontrola na 671805a przeszła, więc lista ładuje się i każdy wpis ma powód | spełnione |
| Cargo: prywatny CARGO_TARGET_DIR, usuwany po bramkach | Cargo nie uruchamiano (zmiana nie dotyczy Rust). Katalogu .target brak. | spełnione (nie dotyczy) |

## 4. Kryteria niemierzalne w Final Control

- B9 (przebieg CI po pushu przez dział): wymaga pusha i rerunu CI, a agenci nie mogą pushować. Zgodnie z dispatchem nie jest powodem DECISION_REQUIRED.
- Zbiór 1267 commitów zgodny z plikiem r3 `kod-en-r3/scope-commits.txt`: plik leży poza repo (scratchpad operatora), więc nie zweryfikowano. Liczba 1267 zgadza się z poleceniem z §1.1 raportu operatora.

## 5. Pomiary i klasyfikacja

### 5.1 Populacja pojedynczych pushów (1266 z 1267)

Polecenie: `git rev-list --no-merges 1edc369d -- rust-port/ src-tauri/ tools/ .github/`, dla każdego commita `--base C^ --head C --mode warn --json`.
- Blokady: 16 093 (komentarz 12 814; literał 2 314, z tego 1 483 w plikach testowych i 831 poza nimi; komunikat 552; nazwa testu 286; kod 127). Pushe z co najmniej jedną blokadą: 843.
- Ostrzeżenia: 5 876 (komentarz 659; literał 2 613; kod 1 648; komunikat 635; nazwa testu 321).
- Blokady z diakrytykami: 10 906. Bez diakrytyków: 5 187 (komentarz 5 180, nazwa testu 7).
- Cytaty z weba: 6 w 3 pushach (§2, zarzut 1).
- Korzeń dde5e90348c6: rc 2, komunikat B6. Zmierzonych: 1266.
- Informacyjnie: `quotedSkipped` (cytaty w odwróconych apostrofach, poza liczbami raportu) w populacji daje 54. Raport o tym nie wspomina.
- Wszystkie liczby zgadzają się z §1.3 raportu operatora.

### 5.2 NAJPIERW — 66 zakresów

- Scalenia (20, pierwszy rodzic, pin f0cbb6f40): 14 commitów własnych w pierwszym scaleniu, łącznie 144 commity scaleń.
- Gałęzie -fc (46, pin f0cbb6f40): 40 commitów własnych w 4 gałęziach (ci-cache 15, ci-windows-odczyt 10, grupy-stabilne 6, lista-armii 9).
- Zakresy z commitami własnymi: 24. Zakresy z liniami w zakresie: 15.
- Suma: commity własne 184; linie w zakresie 16 187 (scalenia 14 177 + -fc 2 010); linie dodane 16 809 (14 799 + 2 010); trafienia 299; ostrzeżenia 136; cytaty z weba 0.
- Rodzaje trafień: komentarz 174, nazwa testu 17, komunikat 19, literał 84 (64 w plikach testowych, 20 poza nimi), kod 5.
- Linie przeniesione (`movedSkipped`): 1 224. Linie scalenia nie liczone (`mergedInSkipped`): 82.
- Wariant `--push` dla scaleń: linie w zakresie 14 089 + 2 010 = 16 099; dodane 14 711 + 2 010 = 16 721 (zgodne z raportem, §1.2).
- Wariant CI dla nowej gałęzi (baza zerowa z kandydatami): 1 z 46 gałęzi -fc ma linie w zakresie, 45 z 46 daje 0 (zgodne z raportem).

### 5.3 Klasyfikacja 299 trafień NAJPIERW (B4 i zasada przeciw samooszukiwaniu)

Każde z 299 trafień odczytano w linii (plik, linia, rodzaj, słowo). Wynik: 299 prawdziwych, 0 fałszywych. Prawdziwe oznacza: polskie słowo w linii dodanej przez autora, które reguła B2/B5 każe blokować. Fałszywe oznaczałoby blokadę tekstu nieopartego na polszczyźnie albo blokadę, której reguła nie przewiduje. Nie znaleziono żadnej.

Przykłady linii (klasyfikacja „prawdziwe”):
- komentarz z diakrytykiem: `rust-port/engine/src/bridge.rs:163`, słowo `Odpowiedź`;
- komentarz bez diakrytyków (B5): `src-tauri/frontend-v2/tools/dom-harness/run-newgame-rust-path.mjs:201`, słowo `zmien` w `brzmienie`; `tools/bramki-przed-push.test.mjs:342`, słowo `wyjatki`;
- nazwa testu z polskim słowem: `src-tauri/frontend-v2/src/controller/diploList.test.mjs:92`, słowo `rodzajów`;
- literał danych gry w teście (blokuje, dopuszczalny z powodem wg B2): `src-tauri/frontend-v2/tools/dom-harness/unit-type-names.test.mjs:39`, `Łucznik`; `rust-port/view-model/tests/diplo_list_dto.rs:91`, `Grecy · miasto-państwo`;
- kod z polskim tekstem w literale regex: `src-tauri/frontend-v2/tools/verify-repin-ui3-copies.test.mjs:103`, `plików`;
- komunikat dla człowieka: `src-tauri/frontend-v2/src/controller/diploList.ts:132`, `być`.

Trafienia bez diakrytyków w NAJPIERW: 18, wszystkie w komentarzach, wszystkie polskie. Nie ma trafienia na angielskie słowo.

Pełna lista 299 wierszy jest w /tmp/claude-0/s/978716030049/scratchpad/fc-r4/hits299.txt.

### 5.4 Próba B5 (niezależna od próby operatora)

- Populacja: 5 187 blokad bez diakrytyków z populacji pushów.
- Losowanie: `random.Random(4242).sample(…, 60)`, wynik w b5-sample.txt.
- Ocena: 60 z 60 to polskie słowa w komentarzach (np. `brak`, `miast`, `kolejn`, `nie ma`, `wiersz`, `zasieg`, `zmien`, `BRAK`). Pomyłek 0.
- Razem z próbą operatora (97): 157 z 157, 0 pomyłek. Górna granica 95 % ok. 1,9 %.

## 6. Bramki (na 671805a)

- `node --test tools/i18n/check-new-code-en.test.mjs`: 94 pass, 0 fail, rc 0.
- `node --test tools/bramki-przed-push.test.mjs`: 47 pass, 0 fail.
- `node --test tools/cargo-locked-check.test.mjs`: 18 pass, 0 fail. `node tools/cargo-locked-check.mjs`: naruszeń=0, rc 0.
- `actionlint -no-color` (cały .github): rc 0.
- `git diff --check 847785fa..HEAD`: rc 0.
- Własna kontrola blokująca: `node tools/i18n/check-new-code-en.mjs --mode error --base 847785fa1e6cbad20c8649ee865178090e9454c8 --head HEAD`: rc 0. 16 commitów własnych, 1410 linii dodanych, 0 trafień, 68 ostrzeżeń (zgodnie z regułą, że kod i literały z polskim słowem bez diakrytyków tylko ostrzegają).

## 7. Uwagi (nie wymagają poprawki przed integracją)

- N1. 21-pomiar-r4.tsv nie ma kolumny fałszywe/prawdziwe. Klasyfikacja 299 trafień jest w tym raporcie (§5.3), z przykładami linii. Można ją dopisać do TSV lub do §3 raportu operatora, ale to nie jest warunek integracji.
- N2. 22-operator-r4.md §7: dwa zdania wstępu nie należą do propozycji dla działów. Przy rozsyłaniu wysyłać tylko punkty 1–3.
- N3. Decyzje per rodzaj trafienia (dispatch, NAJPIERW: „dla każdego rodzaju zdecyduj”) wynikają z B2, B5, dopisku r2 i nagłówka checkera. W r4 nie ma jednej tabeli „rodzaj → blokuje lub ostrzega → powód”. To tylko czytelność.
- N4. Tip origin/rust-port-wip/civ3-claude-20261220 się przesunął: dziś 71741f4c6, w raporcie 59b222ed9. Pomiar użył pinu 1edc369d (1267 commitów), zgodnie z raportem. Na 59b222ed9 polecenie daje 1290, co zgadza się z §1.1.
- N5. Lokalny przebieg checkera drukuje obok czytelnego tekstu linie w formacie GitHub (`::error`, `::warning`). Kosmetyka, bez wpływu na wynik.
- N6. 5 187 z 16 093 blokad (ok. 32 %) to słowa bez diakrytyków w komentarzach i nazwach testów. To skutek decyzji B5 (r2), nie błąd. Zmiana progu lub zakresu blokady należy do orkiestratora (DECISION_REQUIRED wg dispatchu).
- N7. Literały danych gry w plikach testowych stanowią 1 483 z 2 314 blokad literałów. Zgodnie z B2 wymagają dopuszczenia z powodem albo zmiany literału. Działy mogą to odczuć jako częste blokady. Decyzja produktowa, nie techniczna.

## 8. Werdykt

- Zarzut 1: NAPRAW (zrobione, zweryfikowane).
- Zarzut 2: NAPRAW (zrobione w §7 r4, zweryfikowane).
- Pomiary NAJPIERW i populacji 1266 pushów odtwarzają się co do wartości. Testy i bramki są zielone. Kryteria B1–B8 spełnione, B9 niemierzalne w FC.
- Status: PASS-WITH-NOTES, defenseNeeded=false. Uwagi N1–N7 nie wymagają poprawki przed integracją.
- Nie pushowano, nie mergowano, nie tworzono PR. gra/ nie zmieniona. Natywnej aplikacji Tauri nie uruchamiano.
