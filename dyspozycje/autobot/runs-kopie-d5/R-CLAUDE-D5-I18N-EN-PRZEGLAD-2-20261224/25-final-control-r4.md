# 25-final-control-r4 — R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224
GOAL: Angielski gracz rozumie każdy tekst tak samo jak polski, a to samo pojęcie nazywa się wszędzie tak samo.
ZMIANY/COMMIT: brak zmian w repo (Final Control nie poprawia kodu i nie commituje). Badany stan: 6d636d877eba2645d684e1b0be9119c5a4348246 (gałąź claude-wip/d5-en-przeglad-2), świeży worktree detached, merge-base z bazą 772bb221774de88dd4a098aa1a9beb4f0e0cc8ba = baza. Diff vs baza: 40 plików, 0 poza allowlistą, 0 w gra/, 0 w Rust, 0 w WERSJE.md, 0 w src/main.ts.
RUNDY: 4/5 (wynik: FAIL; po poprawce NAPRAW-1 pozostaje runda 5/5, ostatnia)
NASTĘPNY KROK: Operator r5 wykonuje NAPRAW-1 (jedna linia komentarza na dwóch liniach testu), potem Evaluator i Final Control r5 powtarzają bramkę tools/i18n/check-new-code-en.mjs i pełny zestaw. Po limicie 5 rund: LIMIT-5-EXCEEDED.
DEPLOY/PUSH: NIE WYKONANO

## 1. Zarzuty — rozstrzygnięcie (brak odpowiedzi, każdy zarzut liczy się jak PRZYJMUJĘ; weryfikacja punkt po punkcie na 6d636d877)

1. ODDAL. Teza nieprawdziwa w badanym stanie. Cytowane frazy nie istnieją: session.ftl:86 ma „Hex q={ $q }, r={ $r }” (nie „Tile q=…”), session.ftl:87 „Hex outside the map.”, ui-city3.ftl:62 ma „surrounding hexes (👤 on hexes)” bez „tiles”. W wartościach locales/en słowo „tile” nie występuje (3 trafienia to „Projectiles” i „Hostile”); „tile” siedzi tylko w kluczach i komentarzach (common.ftl:13–73, ui-panels.ftl:79–83, których wartości brzmią „hex”). Jedna nazwa EN: „hex” (119 linii wartości). Dwie nazwy nie istnieją; zarzut dotyczy stanu sprzed r4 (commit 6d636d877 „jeden termin mapy (hex)”).
2. ODDAL (już naprawione w 6d636d877, przed tą rundą). Zero wystąpień „SP” w locales/en. Wszystkie wskazane klucze mają „Science pts”: ui-city2.ftl:431 (k07a-fundament-pkt-nauki-ture), ui-hud.ftl:31–32 (hd-duza-liczba-stock-pkt, hd-brutto-rate-netto-rate2), ui-shared.ftl:8 (nk-cost-suffix), ui-cards.ftl:77 (spr-pn), ui-cards.ftl:143 (ttvw-kosztcelu-pn), ui-diplomacy.ftl:320 (dae-na-stole-przyjmij-w), ui-empire.ftl:149 (edpl-pn-2). Żądanie „Science points” w glosariuszu odrzucone: w locales/en nie ma ani jednego „Science points”, a „pts” jest spójne z resztą UI (Culture pts, Labour pts, Money pts). Jedna nazwa na pojęcie jest zachowana; nie ma czego zmieniać.
3. ODDAL w tym temacie (poza zakresem; realna wada do osobnego tematu). Zweryfikowane: locales/pl/newgame.ftl:213 „ng-sum-easy = Latwy” (web: „Łatwy”, gra/data/ui-params.json:88 @07d2fbd72) i :150 „ng-city-limit-hint” z fragmentem „/ EN: …”. Oba obecne w bazie 772bb221; plik locales/pl/newgame.ftl nie jest zmieniony w diffie; allowlista dla locales/pl to tylko P3. Nie wlicza się do FAIL tego tematu.

## 2. Bramki (stan 6d636d877, świeży worktree, npm ci w src-tauri/frontend-v2, cargo z prywatnym CARGO_TARGET_DIR usuniętym po bramce)

- npm run typecheck — exit 0
- npm run typecheck:harness — exit 0
- npm run check — exit 0 (verify-port-completeness: src=294, z odpowiednikiem w webie=123, bez wpisu=0, wyjątków=1)
- npm run test:i18n — exit 0
- npm run harness:i18n — WYNIK: PASS
- npm run harness:i18n:mutate — exit 0 (32 mutanty CZERWONY „oczekiwane”; wynik zgodny z oczekiwaniem)
- npm run harness:newgame — exit 0 (oczekiwane=139, known_bug=6, nieoczekiwane=0, nieaktualne=0)
- node --test wszystkich 80 plików *.test.mjs — 735 testów: pass 734, fail 0, skipped 1
- harness:repin-ui2c, ui3b, ui3c, ui3d z --web-dir (git archive 9b019a7d8 gra/src gra/data poza repo) — exit 0 każdy; ui3b: zaobserwowano=39, dopasowano=39, nieoczekiwanych=0, nieaktualnych=0
- cargo +1.100.1 test --locked (rust-port/i18n) — exit 0, 6 passed
- git diff --check 772bb221..6d636d877 — exit 0, pusty wynik
- tools/i18n/check-new-code-en.mjs --mode error --base 772bb221774de88dd4a098aa1a9beb4f0e0cc8ba — exit 1, 2 trafienia (NIESPEŁNIONE, patrz NAPRAW-1)

## 3. NAPRAW (defekty do usunięcia przed integracją)

NAPRAW-1. tools/i18n-nazwy-z-kodu-tekst.test.mjs:42 oraz :44 — bramka check-new-code-en (mode error) pada: „Nowy kod po polsku” dla „zwrócił” (l.42) i „pól” (l.44). Linie są zmienione w diffie, bo zmieniono w nich część EN (l.42: „1 tile” → „1 hex”; l.44: „of tiles” → „of hexes”), a polski literał PL w tej samej linii jest oczekiwanym tekstem fixture. Poprawka: dopisać na tych dwóch liniach komentarz `// i18n-allow: <powód>` (mechanizm: tools/i18n/check-new-code-en.mjs:143–145), np. „polski tekst oczekiwany w fixture PL; linia zmieniona tylko w części EN”. Nie wolno przenosić polskiego literału na nowe linie ani zmieniać asercji. Warunek zamknięcia: check-new-code-en --mode error --base 772bb221… → exit 0, reszta bramek bez zmian.

## 4. Uwagi (NOTES, nie blokują po NAPRAW-1)

- N1. Dwa wiersze tsv klasyfikowane jako „sztywne, ale poprawne” zostały przepisane: ng-epoch-civ-count („civs” → „civ(s)”) i cac-garrison-units („units” → „unit(s)”). P2 zakazuje przepisywania sztywnych tekstów. „1 civs” jest jednak błędem odmiany — przeklasyfikować w tsv na „błąd odmiany”; bez zmiany kodu.
- N2. Pięć wierszy data-matrix-reason-* ma ocenę „DO DECYZJI CZŁOWIEKA”, a ich tekst jest identyczny z webem (civ-matrix-semantic.ts:403/418/421/423 @07d2fbd72). Dispatch: jeśli web rozstrzyga, robić jak w webie; DECISION tylko gdy web nie rozstrzyga. Właściwa ocena to „zgodne z webem”, a uwagę produktową (notatki procesowe widoczne dla gracza) można zapisać osobno.
- N3. Termin „koszt badań” został ujednolicony do „Science cost” (data-setting-game_speed-desc-*, k05a/k05b, ttvw-koszt-nauki, tar-koszt-nauki). Jest to zgodne z P5 (jedna nazwa na koszt badania; w EN nie ma już „research cost”). Słowniczek musi to zapisać wprost, bo „Research” zostaje w tar-surowiec-wymog-badania („Resource (research requirement)”) i w nazwach paneli.
- N4. Poza tematem (osobny temat): PL „Kafel q=” w locales/pl/session.ftl:92 przy „Heks” w reszcie PL (dual naming po stronie PL, spoza allowlisty P3); plus newgame.ftl:213 i :150 z sekcji 1 pkt 3.
- N5. Nie mierzone przez FC: P1 „liczby na plik i ocena w raporcie”, P5 słowniczek (~40 pojęć) — są w raporcie operatora, którego katalogu FC nie czyta. P7 (CI po pushu) nie wykonywano i nie jest kryterium FC; nie stanowi powodu DECISION_REQUIRED.

## 5. Tabela kryteriów końca (K1) — pomiar na 6d636d877

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| P1: tsv ma wiersz dla każdego klucza locales/en | klucze EN (26 plików) = 5060; wiersze tsv 20-przeglad-r1.tsv = 5060; braki w tsv = 0 | spełnione |
| P1: tsv ma wiersz dla każdego klucza locales/pl i locales/en/data.ftl | klucze PL = 4698, braki w tsv = 0; klucze data.ftl = 362, braki w tsv = 0 | spełnione |
| P1: liczby na plik i ocena w raporcie | wymaga raportu operatora (nie czytany). Rozkład ocen z tsv: dobrze 4961, sztywne 37, zły termin 45, błąd sensu 5, błąd odmiany 2, błąd terminu 2, DO DECYZJI 5, OTWARTE 3; suma 5060 | nie mierzalne (raport operatora poza zakresem FC) |
| P2: błędy sensu, urwane zdania, złe terminy poprawione | błąd sensu 5, błąd odmiany 2, błąd terminu 2, zły termin 45 — każdy ma EN_po; zastosowane w locales/en: 146/154 dokładnie, 8 pozostałych to plural wielolinijny (sprawdzone ręcznie, zastosowane). Wiersze „urwane zdanie”: 0 | spełnione |
| P2: sztywne nie przepisywać; do 30 najgorszych wypisać | 37 wierszy sztywne; 2 przepisane (ng-epoch-civ-count, cac-garrison-units) — patrz N1 | spełnione z uwagą (N1) |
| P2: sens w razie wątpliwości z weba | ocena FC: 100 losowych kluczy „dobrze” (35 seed 20261224 + 65 seed 7, z 4961): 0 przeoczonych błędów sensu (limit wg reguły: >5 = FAIL) | spełnione |
| P3: „+N handel” odmieniane po liczbie PL i EN | edpl-handel-handel: selektor {$handelNum} [one]/[few]/[many]/*[other] w PL i EN; wywołanie empireDetailPanel.ts:1188 podaje handelNum | spełnione |
| P3: „1 budynki” odmieniane po liczbie | edpl-budynki-licznik (PL: budynek/budynki/budynków; EN: building/buildings); wywołanie empireDetailPanel.ts:1191 podaje count i countNum; stary klucz edpl-budynki usunięty z PL i EN, 0 odwołań | spełnione |
| P3: aria-label mapy przez t() | visibleMapSvg.ts:23 bez literału PL; main.ts:552 t('session-map-aria'); EN session.ftl:47 „Map … session generation …” | spełnione |
| P4: zmienne bez zmian | skrypt parity na 150 zmienionych kluczach EN: niezgodność zmiennych = 1 (edpl-handel-handel, dodana handelNum = P3) | spełnione |
| P4: tagi bez zmian | niezgodność tagów = 0 | spełnione |
| P4: liczba form bez zmian | niezgodność selektorów = 1 (edpl-handel-handel = P3) | spełnione |
| P4: PL zmienia się tylko dla przykładów P3 | git diff 772bb221..HEAD -- locales/pl: tylko locales/pl/ui-empire.ftl (edpl-handel-handel; edpl-budynki → edpl-budynki-licznik) | spełnione |
| P5: słowniczek ~40 pojęć (PL, EN, odrzucone warianty z liczbą zmian) | w raporcie operatora — nie mierzalne przez FC. Pośrednio: „epoch” w tekście EN 0, „research cost” 0, „SP” 0, „Science points” 0, „tile” w wartościach 0 | nie mierzalne w pełni (raport poza zakresem FC) |
| P6: strażnik pisowni z poz. 26 i pozostałe testy i18n zielone | test:i18n exit 0; node --test 734 pass / 0 fail / 1 skip; harness:i18n PASS; harness:i18n:mutate exit 0 | spełnione |
| P6: bramki z dispatchu zielone | typecheck, typecheck:harness, check, harness:newgame, repin ui2c/ui3b/ui3c/ui3d, cargo i18n — exit 0; check-new-code-en --mode error — exit 1 | niespełnione (NAPRAW-1) |
| P6: oczekiwane teksty EN w testach i harnessach zaktualizowane | testy i manifesty w diffie (i18n-nazwy-z-kodu-tekst.test.mjs, i18n-plural-*.test.mjs, visibleMapSvg.test.mjs, page.test.mjs, i18n-web-divergence.json, exceptions.json); wszystkie zielone | spełnione |
| P7: przebieg CI po pushu | brak pushu, CI nie uruchamiany; NIE WYKONANO. Nie jest kryterium FC | nie mierzalne (poza zakresem FC) |
| Granice: allowlista, bez gra/, Rust, workflow, WERSJE.md, bez merge/PR | diff: 0 plików poza allowlistą; 0 w gra/; 0 w Rust; 0 w WERSJE.md; git diff --check exit 0 | spełnione |

## 6. Werdykt

FAIL. Defekt NAPRAW-1 (czerwona bramka check-new-code-en, 2 linie testu) jest realny i blokuje integrację. Zarzuty 1–3 są odrzucone (ODDAL): 1 i 2 nie odpowiadają stanowi 6d636d877, 3 jest poza zakresem tematu. Brak DO DECYZJI CZŁOWIEKA dla zarzutów; uwagi N2 i N3 są do zapisania w tsv i słowniczku.

Worktree FC (/tmp/claude-0/s/978716030049/scratchpad/fc-1-EN-PRZEGLAD-2-20261224-r4) został usunięty po pomiarach; repo nie zmieniono.
