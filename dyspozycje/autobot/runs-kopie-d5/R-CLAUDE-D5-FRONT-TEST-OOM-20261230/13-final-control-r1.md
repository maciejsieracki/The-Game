# 13-final-control-r1 — R-CLAUDE-D5-FRONT-TEST-OOM-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-FRONT-TEST-OOM-20261230
GOAL: pełny przebieg testów frontendu kończy się lokalnie bez braku pamięci; plik src/main.newgame-error.test.mjs zużywa rozsądną pamięć; przyczyna usunięta, limit Node nie podniesiony.
ZMIANY/COMMIT: badany stan 42f2d25f9598704f0fdc1358ecfc1be3baa98d46 (gałąź claude-wip/d5-front-oom), baza 16de03b37dcaca03f83ebff04b1b4b1968194cd5, merge-base = baza. Diff względem bazy: 4 pliki, +179 linii. Kod: wyłącznie src-tauri/frontend-v2/src/viewRefresh.fixture.mjs (+14, −0): komentarz, `earlierWindows`, `releaseEarlierImages()`, wywołanie na początku `bootMain`, wpis okna. Pozostałe 3 pliki to katalog runu (nie czytany przez FC zgodnie z dyspozycją). gra/: brak zmian. Allowlista: plik pomocniczy testów, zgodny. Nic nie commitowano ani nie pushowano. Worktree tymczasowe usunięte.
TESTY: tabela K1 poniżej.
BLOKADY: (1) Zarzut 4 wymaga decyzji człowieka (patrz niżej). (2) Odtworzenie OOM w pliku osobno jest zależne od warunków: patrz pomiary. (3) Tekst korekt w 10-operator-r1.md i 12-obrona-r1.md nie został zweryfikowany przez FC (katalog raportów poza zakresem); weryfikowano tezy faktyczne na repo. (4) Zmierzone wartości w raporcie operatora/Obrony mieszają metryki (RSS i żywy stos), patrz ustalenie 1.
RUNDY: 1/5. Ustalenia do Obrony r2 (korekty raportu i komentarza, bez zmiany testów); wynik nie wymaga nowej bramki testowej.
NASTĘPNY KROK: Obrona r2 (ustalenia 1–2 poniżej); decyzja właściciela w sprawie zarzutu 4; następnie Final Control r2 albo integracja orkiestratora po akceptacji.
DEPLOY/PUSH: NIE WYKONANO

## Tabela K1 (kryteria z dispatchu; rozszerzeń z dopisków rund brak, runda 1/5)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| M1 PRZED/PO: szczyt RSS i stosu, plik osobno i pełny przebieg | Plik osobno, baza 16de03b37d, `node --test src/main.newgame-error.test.mjs`, bez limitu: RSS 5 221 060 KB, 21/21. Ten sam plik z `--max-old-space-size=12000` i probe (żywy stos po major GC): 1687 MB, RSS 6 403 072 KB, 21/21. Z domyślnym limitem i probe: 3 z 3 przebiegów przerwane SIGABRT („Ineffective mark-compacts near heap limit”). Bez probe z domyślnym limitem: 2 z 2 przebiegów 21/21. Pełny przebieg (87 plików, `find src tools -name '*.test.mjs' \| sort`), baza: 818 testów, 813 pass, 0 fail, 5 skipped, exit 0, RSS max 5 224 328 KB. PO 42f2d25, plik osobno: RSS 2 099 516 KB (21/21, bez probe), 1 514 688 KB (probe), żywy stos po major GC 564 MB (21/21), użyty stos próbkowany 1218 MB. Pełny przebieg PO: 818 testów, 813 pass, 0 fail, 5 skipped, exit 0, RSS max 2 139 864 KB. | spełnione (pomiar wykonany; patrz BLOKADY 2) |
| M2 przyczyna plik:linia; czy dzieje się u gracza, jeśli to kod aplikacji | Przyczyna w harnessie testowym: `src-tauri/frontend-v2/src/viewRefresh.fixture.mjs:28-38` (zachowane okna poprzednich bootów w cache ESM z obrazami hero jako data URL). Obrazy: `src/ui/assets/hero/hero-intro.png` (2 039 500 B, ok. 2,72 MB base64, kreator) i `hero-menu.png` (2 175 174 B, ok. 2,90 MB base64, ekran startowy). Dowód pośredni: po poprawce żywy stos po major GC spada z 1687 do 564 MB. Kod aplikacji nie jest przyczyną (nie stwierdzono nasłuchów przeżywających w aplikacji); pytanie o gracza nie dotyczy harnessu. | spełnione |
| M3 PO niższy szczyt w tych samych warunkach; 21 testów i sens asercji bez zmian; brak usuniętych lub pominiętych testów | Bez probe: RSS 5 221 060 → 2 099 516 KB (−60%). Żywy stos po major GC 1687 → 564 MB (−67%). Testy w pliku: 21/21 przed i po, 0 skipped. Asercje w `main.newgame-error.test.mjs`: 54 przed i 54 po (plik niezmieniony w diffie). Diff fixture: 0 usunięć, brak `skip`/`only`, brak zmiany `--max-old-space-size` w `package.json` i skryptach. | spełnione |
| M4 pełny `node --test` frontendu (lista z frontend-v2.yml) zielony, z liczbą testów | `cd src-tauri/frontend-v2 && node --test <87 plików z find src tools -name '*.test.mjs'>`: PO: tests 818, pass 813, fail 0, skipped 5, exit 0. Baza: tests 818, pass 813, fail 0, skipped 5, exit 0. 5 skipped to testy bramkowane (`on demand` i `CIV_TESTDATA_EXTERNAL=1` albo wejście z cargo w gen-*); krok CI `node --test` uruchamia to samo polecenie, więc są pomijane także w CI. | spełnione |
| M5 mutacje, które testy wykrywają, nadal czerwienią (co najmniej 3) | Mutacje w `src/main.ts` na worktree PO, każda cofnięta kopią pliku (cmp identyczny z backupem): A: linia 110 `seed: params.seed,` → `seed: 0,` → 19 pass, 2 fail (not ok 13, not ok 16). B: linia 675 `open?.hideNewGameFlow();` → `void open;` → 3 pass, 18 fail. C: linia 727 `latestStartAttempt = ++nextStartAttempt;` → `latestStartAttempt = latestStartAttempt;` → 20 pass, 1 fail (not ok 15). | spełnione (3 z 3) |
| M6 typecheck, check, KOD-EN z `--base 16de03b37d`, `git diff --check` | `npm run typecheck` (tsc --noEmit): exit 0. `npm run check`: exit 0 (w tym verify-port-completeness: bez_wpisu=0). `node tools/i18n/check-new-code-en.mjs --base 16de03b37dcaca03f83ebff04b1b4b1968194cd5 --head 42f2d25f9598704f0fdc1358ecfc1be3baa98d46`: 0 trafień, 14 linii w zakresie, exit 0. `git diff --check 16de03b37d 42f2d25f` (cały zakres): exit 0. | spełnione |
| Ograniczenie z dispatchu: bez podnoszenia `--max-old-space-size`, bez dzielenia pliku | Diff nie zawiera zmian limitu ani podziału pliku. | spełnione |

Kryteria niemierzalne: brak. Nie uruchamiano natywnej aplikacji Tauri ani cargo (zgodnie z dispatchem); nie tworzono katalogu CARGO_TARGET_DIR.

## Zarzuty

1. NAPRAW (dokumentacja). Teza zarzutu prawdziwa: w bazie 16de03b37d `await import(` jest w `src-tauri/frontend-v2/src/viewRefresh.fixture.mjs:160` (jedyne wystąpienie w kodzie; trafienia w komentarzach to linie 21 i 39). Raport operatora podaje 158, to błąd. Uwaga: w 42f2d25 ta linia to :174 (+14 linii). Numer musi być podany z oznaczeniem bazy. Obrona zadeklarowała korektę na :160; tekstu raportu FC nie weryfikował.
2. NAPRAW (dokumentacja). Teza prawdziwa: `src/viewRefresh.fixture.mjs` nie istnieje w repo (`ls` bez wyniku); poprawna ścieżka `src-tauri/frontend-v2/src/viewRefresh.fixture.mjs`. Obrona zadeklarowała korektę; tekstu raportu FC nie weryfikował.
3. NAPRAW (wykonane w 42f2d25). Komentarz w linii 32 fixture: „A test that reads the `src` of an image in an earlier window after the next boot gets an empty value; no current test does.” Sprawdzenie: cztery pliki importujące fixture (`main.viewRefresh.test.mjs`, `main.viewRefresh.error.test.mjs`, `main.newgame-error.test.mjs`, `main.newgame-reopen.test.mjs`) przeszukane pod kątem `img`, `getAttribute('src')` i `.src`: 0 trafień. Zachowanie kodu zgodne z komentarzem: `releaseEarlierImages()` usuwa `src` ze wszystkich `img` poprzednich okien przy każdym kolejnym `bootMain`. Brak defektu.
4. DO DECYZJI CZŁOWIEKA. Fakt zgodny co do kierunku, metryka wymaga sprostowania (patrz ustalenie 1). Po poprawce żywy stos po major GC wynosi 564 MB (zarzut podaje 549 MB; różnica mieści się w rozrzucie przebiegów). Przyrost 15 MB na test nie był mierzony przez FC. Czy 564 MB to „rozsądna ilość pamięci” z GOAL, rozstrzyga właściciel; ten raport nie rozstrzyga. Bez poprawki w tym temacie.

## Ustalenia do Obrony r2

1. Raport operatora i Obrony (korekty tekstu, bez zmiany kodu): wartości pamięci podać z nazwą metryki. Przed: żywy stos po major GC 1687 MB, RSS 5,2 GB (bez limitu, bez probe), RSS 6,4 GB (z probe i podniesionym limitem). Po: żywy stos 564 MB, RSS 1,5–2,1 GB. Wartość „2,2 GB” z zarzutu 4 nie jest szczytem żadnego zakończonego przebiegu; zbieżna jest z RSS przerwanych przebiegów (2 183 536 KB). Usunąć albo opisać. Numery linii podawać z oznaczeniem bazy 16de03b37d (`:160`).
2. Komentarz w `src-tauri/frontend-v2/src/viewRefresh.fixture.mjs:30` (zmiana wyłącznie komentarza): liczba „about 80 MB of heap” nie została zmierzona w tej rundzie. Usunąć liczbę albo podać pomiar. Rozmiar „about 2.7 MB” zmienić na „about 2.7–2.9 MB” (dwa obrazy hero, patrz M2).

## Uwagi do pomiarów (nieobjęte blokadą)

- `node -e` pokazuje domyślny `heap_size_limit` 8240 MB, a przerwany proces potomny osiągał RSS ok. 2,2 GB. Nie wyjaśnione.
- Odtworzenie OOM w bazie zależało od probe: 3 z 3 przebiegów z probe przerwane, 2 z 2 bez probe zakończone. Pełny przebieg bazy (bez probe) zakończył się zielono. Różnica RSS (5,2 vs 2,1 GB) i żywego stosu (1687 vs 564 MB) jest jednak powtarzalna w pomiarach i zgodna z hipotezą harnessu.
- Maszyna współdzielona z innymi tematami (load average ok. 6–7 na 4 rdzeniach). Czasy porównywano pomiędzy przebiegami w tych samych warunkach, z podaniem czasu CPU (user) w logach.
- Logi pomiarów w `/tmp/claude-0/s/978716030049/scratchpad/fc-*.log` (poza repo).
