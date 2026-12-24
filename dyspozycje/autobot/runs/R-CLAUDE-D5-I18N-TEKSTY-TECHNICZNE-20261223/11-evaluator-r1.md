# 11-evaluator-r1 — R-CLAUDE-D5-I18N-TEKSTY-TECHNICZNE-20261223

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-TECHNICZNE-20261223
GOAL: gracz nie widzi skrótu „P-A”; dwa teksty zmienione wg wariantu A; pozostałe teksty z nazwami z kodu wypisane z propozycjami A/B/C (K4), bez zmian w locales.
RUNDA: 1/5
OCENIANY COMMIT: 44f23369770dac1cb9ca8117af900a492a8b5b06 (claude-wip/d5-teksty-tech), baza 2dfd846dc (ancestor potwierdzony)
WORKTREE OCENY: /tmp/claude-0/s/978716030049/scratchpad/eval-KSTY-TECHNICZNE-20261223-r1 (detached na 44f233697; usuwany po ocenie)

## ZMIANY/COMMIT

Diff 2dfd846dc..44f233697 przeczytany w całości: 7 plików, +117 / −9.
- locales/pl/ui-panels.ftl, locales/en/ui-panels.ftl (pow-subtitle), locales/pl/ui-empire.ftl, locales/en/ui-empire.ftl (edpl-pkt-kanon-p-a): po jednej linii każdy.
- src-tauri/frontend-v2/tools/i18n-web-divergence.json: dwa wpisy pl z reason „wariant A”.
- src-tauri/frontend-v2/tools/i18n-ticket-number.test.mjs: messageHits, PA_RE/paIn/paHits/leakIn, trzy nowe testy (red na bazie, mutacja, wzorzec).
- dyspozycje/autobot/runs/.../00-dispatch.md (z commita 39ecb032d; katalog runs/<ID>/, dozwolone).

Allowlista: zgodna. Brak zmian w src/, gra/, WERSJE.md, parity-v2. `git diff --check` 2dfd846dc..HEAD: czysto.

## TESTY (własny świeży worktree na 44f233697)

| Bramka | Wynik |
|---|---|
| npm run typecheck | EXIT 0 |
| npm run check | EXIT 0; verify-pin-copies, repin-ui2/ui3, r4-exclusions: niezgodnych=0 |
| npm run test:i18n | 7/7 pass |
| node --test tools/i18n-ticket-number.test.mjs | 8/8 pass |
| node --test (39 plików *.test.* w src i tools) | 291/291 pass |
| npm run harness:i18n | WYNIK: PASS, EXIT 0 |
| npm run harness:newgame | EXIT 0; oczekiwane=127, known_bug=6, nieoczekiwane=0, nieaktualne=0 |
| git diff --check 2dfd846dc..HEAD | EXIT 0 |

npm ci w worktree oceny: OK (53 pakiety). Cargo nie uruchamiano (żadna bramka tematu go nie wymaga). Brak uruchomienia natywnej aplikacji Tauri.

Czerwony test K3 na bazie: nowy plik testu uruchomiony na drzewie 2dfd846dc (worktree pomocniczy). Test „żadna wartość pl ani en nie zawiera skrótu P-A” nie przechodzi z 4 trafieniami: pl/ui-empire.ftl:483 edpl-pkt-kanon-p-a („P‑A”), pl/ui-panels.ftl:27 pow-subtitle, en/ui-empire.ftl:483, en/ui-panels.ftl:27. Zgodne z raportem Operatora.

## KRYTERIA KOŃCA (niezależna weryfikacja)

- K1: SPEŁNIONE. Sprawdzone bajt w bajt: stara wartość po usunięciu fragmentu („ (P-A)”, „kanon P‑A · ”, „P-A canon · ”) równa się nowej wartości we wszystkich 4 liniach. Nowe wartości zgodne z dispatchem. Nazwy kluczy bez zmian. Po zmianie brak „P-A” i „P‑A” w locales/.
- K2: SPEŁNIONE. webValue pl zgodne bajt w bajt z gra/src/ui/powerOverlayHud.ts:167 (U+2014) oraz gra/src/ui/empireDetailPanel.ts:3853 (U+2011). Plik divergence jest z założenia PL-only (web nie ma wersji EN), więc brak wpisów EN nie jest luką. Bramki porównujące z webem zielone.
- K3: SPEŁNIONE. Czerwony na bazie (4 trafienia), zielony po zmianie. Test wzorca łapie wszystkie łączniki i nie łapie P-AUTO / XP-A / P-A2 / kanonP-A. Test mutacji zielony.
- K4: NIESPEŁNIONE (patrz ustalenia 1–2).
- K5: NIE WYKONANO (zgodnie z dispatchem; push przez dział).

Reguła przeciw samooszukiwaniu: potwierdzone wywołania src/ui/powerOverlayHud.ts:168 (`t('pow-subtitle')`) i src/ui/empireDetailPanel.ts:3913 (`i18nT('edpl-pkt-kanon-p-a')`). Wartości PL/EN po zmianie zgodne z raportem (tt-gates/show-t-post.txt). W src/ „P-A” występuje wyłącznie w komentarzach (diplomacyAudience.ts:144, powerOverlayHud.ts:2, power-labels.ts:5).

## USTALENIA

1. K4 niespełnione literalnie. Raport 10-operator-r1.md:74 oznacza K4 jako spełnione, a :205 sam przyznaje, że brzmień dla każdego klucza nie spisano. Kryterium wymaga „propozycji brzmienia dla każdego tekstu w układzie A/B/C”. Brak własnej pozycji (klucz → A/B/C) dla 29 kluczy z tt-gates/k4-keys.txt: err-field-power-{count, entry, finite, missing, no-entry, not-number, not-object, order, unit-id, units} (R7, :178 tylko jeden przykład); k08d-handel-{algorytm-podzialu-daninalblgen, bez-aktywnych-tras-handlowych, docelowo-dystans-miasta-cap, floor-handelnetto-handel-zamoz, handelbrutto-daninalblgen-pol, handelnetto-handelbrutto-strat, kroki-co-10-handel, nauka-floor-handelnetto-nauka, podziel-handelnetto-suwakami-s, stratakorupcji-handelbrutto-ha, suwak-ui-adjusthandelsplit, trasy-handlowe-z-budynkiem} (R2, :127 tylko przez regułę kopii kcs-*); k08e-karty-b-{efekty-zdejmuja-sie-od, liczy-porpct-od-tego, porpct, porpct-spada-kary-na, porpct-waga-sz-szpct, progi-porpct-efekty-gameplay, przelicza-na-szpct-i} (R3, :143–149 tylko przez regułę). Oczekiwana poprawka: dopisać do 10-operator-r1.md tabelę per klucz (klucz | plik:linia | PL A/B/C | EN A/B/C) dla wszystkich kluczy z k4-keys.txt. Gdy tekst w wariancie jest identyczny, wpisać „= B” lub „= A”. Zmienić status K4 w :74 na zgodny z faktem. Nie zmieniać locales.

2. Liczba i pokrycie kluczy snake_case niezgodne z danymi. Raport podaje 12 dodatkowych kluczy (:82, :203; razem 115). Skan tt-gates/k4-scan.txt daje 112 unikalnych kluczy, czyli 9 ponad 103. Osiem z nich nie jest w raporcie ani sklasyfikowanych: ihdhd-np-chce-handlowac, ihdhd-np-koniec-konfliktu, k04c-kultura-kazda-cywilizacja-ma-religie, k04c-porzadek-sz-i-prawo-sa, k06b-garnizon-profil-focus-wagi-score, k08e-karty-b-sz-i-prawo-sa, k08e-magazyn-auto-wyl-bez-auto, kus-wyl-to-miasto-dziedziczy. Większość to fałszywe trafienia skanu (zwykłe słowa „Sz”, „Prawo”, „Auto WYŁ”, „wagi score”), ale raport tego nie stwierdza. Oczekiwana poprawka: skorygować liczbę kluczy, dopisać te osiem do tabeli z werdyktem (widoczny tekst z nazwą kodu → A/B/C; fałszywe trafienie → krótkie uzasadnienie).

## BLOKADY

- K4 niespełnione (ustalenia 1–2). Naprawa przez Operatora w tym samym ID, runda 2/5.
- Decyzja właściciela (nie wada techniczna): układ A/B/C nie jest zdefiniowany w repo. Rejestr ZADANIA-DZIALOW.md, D5 poz. 41 (commit 0b8cac86d) mówi tylko „pozostałe tylko jako lista A/B/C”. Definicja robocza z raportu (:86–90) wymaga potwierdzenia właściciela.
- K5: NIE WYKONANO (przebieg CI po pushu przez dział).

## RUNDY

1/5. Ostatni werdykt: FAIL (K4). Bramki techniczne i K1–K3 zielone.

## NASTĘPNY KROK

Operator (ten sam ID, runda 2/5): uzupełnić tabelę K4 per klucz (ustalenia 1–2). Potem Evaluator r2 i Final Control. Integracja po poz. 27 dopiero po PASS. Wybór układu A/B/C przez właściciela jako osobny wątek.

DEPLOY/PUSH: NIE WYKONANO
