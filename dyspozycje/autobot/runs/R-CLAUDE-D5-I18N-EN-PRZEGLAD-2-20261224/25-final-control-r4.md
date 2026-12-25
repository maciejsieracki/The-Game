> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-EN-PRZEGLAD-2-20261224
GOAL: Angielski gracz rozumie każdy tekst tak samo jak polski, a to samo pojęcie nazywa się wszędzie tak samo.
ZMIANY/COMMIT: brak zmian w repo (Final Control nie poprawia kodu i nie commituje). Badany stan: 6d636d877eba2645d684e1b0be9119c5a4348246 (gałąź claude-wip/d5-en-przeglad-2), świeży worktree detached, merge-base z bazą 772bb221774de88dd4a098aa1a9beb4f0e0cc8ba = baza. Diff vs baza: 40 plików, 0 poza allowlistą, 0 w gra/, 0 w Rust, 0 w WERSJE.md, 0 w src/main.ts.
RUNDY: 4/5 (wynik: FAIL; po poprawce NAPRAW-1 pozostaje runda 5/5, ostatnia)
NASTĘPNY KROK: Operator r5 wykonuje NAPRAW-1 (komentarz i18n-allow na dwóch liniach testu), potem Evaluator i Final Control r5 powtarzają bramkę check-new-code-en oraz pełny zestaw. Po limicie 5 rund: LIMIT-5-EXCEEDED.
DEPLOY/PUSH: NIE WYKONANO

1. Zarzuty — rozstrzygnięcie (brak odpowiedzi, każdy zarzut liczy się jak PRZYJMUJĘ; weryfikacja na 6d636d877)

1. ODDAL. Teza nieprawdziwa w badanym stanie. Cytowane frazy nie istnieją: session.ftl:86 ma „Hex q={ $q }, r={ $r }”, session.ftl:87 „Hex outside the map.”, ui-city3.ftl:62 ma „surrounding hexes (👤 on hexes)” bez „tiles”. W wartościach locales/en słowo „tile” nie występuje (3 trafienia to „Projectiles” i „Hostile”); „tile” jest tylko w kluczach i komentarzach. Jedna nazwa EN: „hex” (119 linii wartości).
2. ODDAL (już naprawione w 6d636d877). Zero „SP” w locales/en. Wszystkie wskazane klucze mają „Science pts” (ui-city2.ftl:431, ui-hud.ftl:31–32, ui-shared.ftl:8, ui-cards.ftl:77 i :143, ui-diplomacy.ftl:320, ui-empire.ftl:149). Żądanie „Science points” odrzucone: 0 wystąpień w locales/en, „pts” spójne z Culture/Labour/Money pts.
3. ODDAL w tym temacie (poza zakresem; realna wada do osobnego tematu). locales/pl/newgame.ftl:213 („Latwy”, web „Łatwy” w gra/data/ui-params.json:88 @07d2fbd72) i :150 (fragment „/ EN: …”) są pre-existing w 772bb221; plik nie jest w diffie; allowlista PL to P3.

2. Bramki (stan 6d636d877; npm ci w src-tauri/frontend-v2 w worktree; cargo z prywatnym CARGO_TARGET_DIR usuniętym po bramce)
- npm run typecheck — exit 0
- npm run typecheck:harness — exit 0
- npm run check — exit 0
- npm run test:i18n — exit 0
- npm run harness:i18n — WYNIK: PASS
- npm run harness:i18n:mutate — exit 0 (32 mutanty CZERWONY „oczekiwane”)
- npm run harness:newgame — exit 0 (oczekiwane=139, known_bug=6, nieoczekiwane=0, nieaktualne=0)
- node --test wszystkich 80 plików *.test.mjs — 735 testów: pass 734, fail 0, skipped 1
- harness:repin-ui2c, ui3b, ui3c, ui3d z --web-dir (git archive 9b019a7d8 gra/src gra/data poza repo) — exit 0 każdy; ui3b: zaobserwowano=39, dopasowano=39
- cargo +1.100.1 test --locked (rust-port/i18n) — exit 0, 6 passed
- git diff --check 772bb221..6d636d877 — exit 0
- tools/i18n/check-new-code-en.mjs --mode error --base 772bb221… — exit 1, 2 trafienia (NIESPEŁNIONE)

3. NAPRAW
NAPRAW-1. tools/i18n-nazwy-z-kodu-tekst.test.mjs:42 oraz :44 — check-new-code-en pada: „Nowy kod po polsku” dla „zwrócił” (l.42) i „pól” (l.44). Linie są zmienione w diffie (zmieniono część EN), a polski literał to oczekiwany tekst fixture. Poprawka: komentarz `// i18n-allow: <powód>` na obu liniach (tools/i18n/check-new-code-en.mjs:143–145). Nie przenosić polskiego literału na nowe linie i nie zmieniać asercji. Warunek: check-new-code-en exit 0.

4. Uwagi (NOTES, nie blokują po NAPRAW-1)
- N1. ng-epoch-civ-count („civs” → „civ(s)”) i cac-garrison-units („units” → „unit(s)”) przepisane mimo klasyfikacji „sztywne”; to błędy odmiany — przeklasyfikować w tsv.
- N2. 5 wierszy data-matrix-reason-* „DO DECYZJI CZŁOWIEKA” ma tekst identyczny z webem (civ-matrix-semantic.ts:403/418/421/423 @07d2fbd72); web rozstrzyga — ocena „zgodne z webem”.
- N3. „koszt badań” → „Science cost” (game_speed-desc, k05a/k05b, ttvw-koszt-nauki, tar-koszt-nauki) zgodne z P5; słowniczek musi to zapisać, bo „Research” zostaje w tar-surowiec-wymog-badania.
- N4. Poza tematem: PL „Kafel q=” (locales/pl/session.ftl:92) przy „Heks” w PL.
- N5. Nie mierzone przez FC: P1 liczby na plik i ocena w raporcie; P5 słowniczek — w raporcie operatora (katalog raportów nie czytany). P7 (CI) NIE WYKONANO, nie kryterium FC.

5. Tabela kryteriów końca (K1) — pomiar na 6d636d877
| Kryterium | Pomiar | Wynik |
|---|---|---|
| P1: tsv wiersz dla każdego klucza locales/en | klucze EN = 5060; wiersze tsv = 5060; braki = 0 | spełnione |
| P1: tsv wiersz dla każdego klucza locales/pl i data.ftl | klucze PL = 4698, braki = 0; klucze data.ftl = 362, braki = 0 | spełnione |
| P1: liczby na plik i ocena w raporcie | wymaga raportu operatora (nie czytany). Rozkład ocen z tsv: dobrze 4961, sztywne 37, zły termin 45, błąd sensu 5, błąd odmiany 2, błąd terminu 2, DO DECYZJI 5, OTWARTE 3 | nie mierzalne (poza zakresem FC) |
| P2: błędy sensu, urwane zdania, złe terminy poprawione | błąd sensu 5, błąd odmiany 2, błąd terminu 2, zły termin 45 — każdy z EN_po; zastosowane w locales/en: 146/154 dokładnie, 8 wielolinijnych plurali sprawdzone ręcznie; „urwane zdanie”: 0 wierszy | spełnione |
| P2: sztywne nie przepisywać; do 30 najgorszych | 37 sztywne; 2 przepisane (N1) | spełnione z uwagą (N1) |
| P2: sens wg weba/kodu; reguła przeciw samooszukiwaniu | FC: 100 losowych kluczy „dobrze” (35 seed 20261224 + 65 seed 7): 0 przeoczonych błędów sensu (limit >5) | spełnione |
| P3: „+N handel” odmiana PL i EN | edpl-handel-handel: {$handelNum} [one]/[few]/[many]/*[other]; wywołanie empireDetailPanel.ts:1188 podaje handelNum | spełnione |
| P3: „1 budynki” odmiana | edpl-budynki-licznik (PL budynek/budynki/budynków; EN building/buildings); empireDetailPanel.ts:1191; stary klucz usunięty, 0 odwołań | spełnione |
| P3: aria-label mapy przez t() | visibleMapSvg.ts:23 bez literału; main.ts:552 t('session-map-aria') | spełnione |
| P4: zmienne bez zmian | parity na 150 zmienionych kluczach EN: niezgodność zmiennych = 1 (edpl-handel-handel, P3) | spełnione |
| P4: tagi bez zmian | niezgodność = 0 | spełnione |
| P4: liczba form bez zmian | niezgodność selektorów = 1 (edpl-handel-handel, P3) | spełnione |
| P4: PL zmienia się tylko dla P3 | git diff 772bb221..HEAD -- locales/pl: tylko ui-empire.ftl (dwa klucze P3) | spełnione |
| P5: słowniczek ~40 pojęć w raporcie | w raporcie operatora — nie mierzalne przez FC; pośrednio: „epoch” w tekście 0, „research cost” 0, „SP” 0, „Science points” 0, „tile” w wartościach 0 | nie mierzalne w pełni |
| P6: testy i18n zielone i strażnik pisowni | test:i18n exit 0; node --test 734 pass / 0 fail / 1 skip; harness:i18n PASS | spełnione |
| P6: bramki z dispatchu zielone | typecheck, typecheck:harness, check, harness:newgame, repin ui2c/ui3b/ui3c/ui3d, cargo i18n — exit 0; check-new-code-en — exit 1 | niespełnione (NAPRAW-1) |
| P6: oczekiwane teksty EN w testach i harnessach zaktualizowane | testy i manifesty w diffie; wszystkie zielone | spełnione |
| P7: CI po pushu | brak pushu; NIE WYKONANO | nie mierzalne (poza zakresem FC) |
| Granice: allowlista, gra/, Rust, WERSJE.md, bez merge/PR | 0 plików poza allowlistą; 0 w gra/; 0 w Rust; 0 w WERSJE.md; git diff --check exit 0 | spełnione |

6. Werdykt: FAIL. NAPRAW-1 jest realny i blokuje integrację. Zarzuty 1–3 odrzucone (ODDAL). Brak DO DECYZJI CZŁOWIEKA. Worktree FC usunięty; repo nie zmienione.
