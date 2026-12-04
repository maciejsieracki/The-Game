# R-WEB-SAVE-LOAD-AI-STATE-DIVERGENCE-BREADTH-Q1 — raport Operatora (runda 1/5)

STATUS: BLOCK (częściowo zmierzone; kryterium binarne niespełnione w dwóch punktach: brak werdyktu T40 i brak werdyktu resetNeighborTenureSession — patrz BLOKADY)
DOMAIN: GAME (pomiar na zbudowanym kliencie; zero zmian w grze)
TEMAT: R-WEB-SAVE-LOAD-AI-STATE-DIVERGENCE-BREADTH-Q1
GOAL: sprawdzić, czy po naprawie liczników zerowego zaufania (kandydat 91be0e0ea) wczytany zapis nadal rozjeżdża się z grą ciągłą na innych ziarnach/cywilizacjach i wskazać kolejne niezapisywane stany AI.

## Baza i środowisko

- Kandydat/baza: `91be0e0ea9bcd2040cd5ec6fd9a5754ed89600d5` (checkout --detach, worktree `wf_79b139aa-efa-1`).
- Build: `node ./node_modules/vite/bin/vite.js build --outDir <scratchpad>/dist --emptyOutDir` po `npm ci --ignore-scripts` (exit 1 z npm audit, nie wpływa na build; build OK, 16 s).
- Runner: `gra/tools/saveload-matrix-q2-runner.cjs` bez zmian, uruchamiany z `MATRIX_TOPUP=300`, `MATRIX_RUNS=control,control2,save`, `MATRIX_CELLS` = cztery komórki T25 (wysoki tempo). Przebiegi: start → tura T25 → (save: saveRoundTrip) → reseed → 6 tur (T25..T31).
- Maksimum ustawień w MAX_PARAMS runnera: trudność Trudny, koszty budynków wysokie (×4), kultura/religia trudna i trudna dla AI, dyplomacja-wojna trudna, barbarzyńcy trudni, rzeki Dużo, civTypesCount 14, rywale 2, cityStates 2, mapa Standardowa, Kontynenty. Maksimum uznane za zgodne z dispatchem.
- Uwaga harnessu: `MATRIX_TOPUP=300` doładowuje skarbiec gracza (owner 0) do 300 przed każdą turą, identycznie w kontroli i w zapisie (wymóg runnera, reguła prognozy skarbca blokuje koniec tury).

## Wyniki (kryterium: kontrola vs zapis→wczytanie, T25..T31)

Porównanie: miasta (id/właściciel/położenie), jednostki, skarb i zapas żywności każdego właściciela. Każda komórka ma dwa przebiegi kontroli (control, control2) i przebieg zapisu (save). Dane surowe: `evidence/matrix-t25-raw.tar.gz`, skrypt porównania: `evidence/cmp.cjs`.

| Komórka | Kontrola1 vs Kontrola2 | Kontrola vs Zapis (T25..T31) | Werdykt |
|---|---|---|---|
| egipt s4242 T25 (kontrola naprawy, oczekiwane 0) | identyczne | identyczne (0 różnic) | RÓWNE |
| rzymianie s4242 T25 | identyczne | identyczne (0 różnic) | RÓWNE |
| egipt s1337 T25 | identyczne | identyczne (0 różnic) | RÓWNE |
| egipt s777 T25 | identyczne | identyczne (0 różnic) | RÓWNE |

- Zapis zakończony sukcesem we wszystkich 4 komórkach (`saveInfo.saved=true`, turAtSave=25). Snapshot po wczytaniu (post) = kontrola T25 we wszystkich czterech.
- Brak błędów strony (`errors`) i brak błędów przebiegu we wszystkich 12 przebiegach.
- Rozmiar próbki nietrywialny: na T31 ok. 190 miast, 445–547 jednostek, skarb i zapas żywności dla 14–16 właścicieli na komórkę.
- Kontrola-kontrola identyczna we wszystkich komórkach, więc żadna komórka nie kwalifikuje się jako NIEPORÓWNYWALNA.
- Żadnego rozjazdu nie stwierdzono, więc nie wskazano „pierwszego różniącego się składnika” ani pola AI.

## Co NIE zostało zmierzone

- **T40 (wszystkie komórki): NIE ZMIERZONO.** Pojedynczy przebieg T40 (kontrola) trwa dłużej niż limit 590 s pojedynczego wywołania Bash; runner nie ma checkpointów wewnątrz przebiegu. Pierwsze podejście (kontrola T40 egipt s4242) zostało przerwane na world0. Odtworzenie wymaga osobnego runu lub checkpointu w runnerze.
- **Mutacje pól AI (krok 2, wymuszenie równości pola po wczytaniu): NIE ZMIERZONO.** Nie było rozjazdu do zmutowania. Dodatkowo w `gra/src` na 91be0e0ea nie ma hooków `window.__aiDivSettings` ani `window.__aiStateDiagTest`, na które wskazują flagi `MATRIX_AIDIAG`, `MATRIX_ZERO`, `MATRIX_MUTATE_ZERO`, `MATRIX_MUTATE_DIFF` w runnerze (próba z `MATRIX_AIDIAG=1` kończyła się TypeError w każdym przebiegu). Dispatch zakładał, że te haki są w `gra/tools`; w rzeczywistości nie są.
- **Mutacja resetNeighborTenureSession (krok 3): NIE ZMIERZONO → werdykt NIE ROZSTRZYGNIĘTY.** Bez rozjazdu w zmierzonych komórkach nie da się przypisać resetNeighborTenureSession żadnego wpływu. Mutacja (zapis/odtworzenie licznika w kopii, patch w runs) nie została przygotowana w tej rundzie.
- Ziarna i cywilizacje poza powyższymi nie były mierzone (zakres dispatchu tylko częściowo).

## Zdarzenia procesowe (dla orkiestratora)

- Raz wywołanie Bash przekroczyło 595 s i harness przeniósł je do tła; nie uruchamiałem żadnego procesu z `run_in_background`. Wynik odczytano z pliku logu.
- Równoległe przebiegi (3 procesy Chromium) nie zmieściły się w czasie: wszystkie przerwane przez `timeout`. Ostatecznie wszystkie przebiegi wykonano sekwencyjnie, po jednym na wywołanie (~7–8 min na przebieg T25).
- Katalog `/tmp/sq2-*` (build i checkpointy pierwszej serii, ok. 40 min pracy) zniknął w trakcie rundy (prawdopodobnie sprzątanie /tmp, por. INFRAFORK). Przebiegi wykonano ponownie w katalogu scratchpad sesji; wyniki z pierwszej serii nie są używane jako dowód (zostały utracone razem z katalogiem), a raport opiera się wyłącznie na archiwum z drugiej serii.
- Link `/tmp/code-sign` istnieje (symlink na `/opt/env-runner/environment-manager`); podpis commitów działa.

## ZMIANY/COMMIT

- Zmiany w grze: brak (`gra/src`, `gra/data` nietknięte; runner i narzędzia nietknięte).
- Dodane: `dyspozycje/autobot/runs/R-WEB-SAVE-LOAD-AI-STATE-DIVERGENCE-BREADTH-Q1/10-operator-claude.md` (ten raport), `.../evidence/matrix-t25-raw.tar.gz` (surowe JSON, 12 przebiegów), `.../evidence/cmp.cjs` (porównanie).
- Commit: patrz SHA w polu `sha` zwrotu.

## TESTY

- `npm ci --ignore-scripts`: zainstalowano (exit 1 z ostrzeżeniem audytu, nie blokuje).
- `vite build` (kandydat 91be0e0ea): OK, `built in 16.27s`.
- Matryca T25: 4 komórki × 3 przebiegi = 12 przebiegów, 0 błędów; porównania: 4/4 RÓWNE (kontrola1 = kontrola2, kontrola = zapis, T25..T31).
- Nie uruchamiano `typecheck` ani testów jednostkowych (nie były wymagane przez dispatch).

## BLOKADY

1. Brak werdyktu dla T40 (limit czasu pojedynczego wywołania; runner bez checkpointów wewnątrz przebiegu).
2. Brak werdyktu resetNeighborTenureSession (brak rozjazdu do przypisania; mutacja nie zrealizowana).
3. Brak hooków diagnostycznych AI w `gra/src` na kandydacie (dispatch wskazywał je jako istniejące).
4. Brak pomiaru innych cywilizacji/ziaren poza czterema komórkami T25 (rzymianie s4242 to jedyna inna cywilizacja).

## RUNDY

1/5 (runda operatorska). Ostatni werdykt: brak (pierwsza runda).

## NASTĘPNY KROK

Runda 2 tego samego ID (lub osobny temat, jeśli orkiestrator woli): (a) checkpoint w runnerze po każdej turze albo podział T40 na dwa przebiegi (sejwy po T32) — żeby zmierzyć T40 w 4 komórkach z dwiema kontrolami; (b) patch diagnostyczny (tylko w runs) dodający `__aiDivSettings`/`__aiStateDiagTest` do kopii `main.ts`, żeby odblokować mutacje; (c) mutacja resetNeighborTenureSession (zapis/odtworzenie licznika w kopii) — niezależnie od tego, czy T40 da rozjazd; (d) ziarna i cywilizacje poza T25 wg dispatchu.

Pytania do właściciela: brak (nie wystąpiły decyzje gry w tej rundzie).

DEPLOY/PUSH: NIE WYKONANO
