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


---

# RUNDA 2/5 (ten sam ID; Operator HAIKU; baza 24f7be8da)

STATUS: BLOCK (częściowo zmierzone)
DOMAIN: GAME (pomiar; zero zmian w gra/src i gra/data w drzewie commita)
TEMAT: R-WEB-SAVE-LOAD-AI-STATE-DIVERGENCE-BREADTH-Q1
GOAL: po naprawie liczników zerowego zaufania sprawdzić rozjazd po wczytaniu na innych ziarnach/cywilizacjach, T40, oraz osobny werdykt resetNeighborTenureSession.

## Wynik krótko

- resetNeighborTenureSession: stan ROZJAZDU POTWIERDZONY pomiarem licznika (egipt s4242, T25): licznik sąsiedztwa jest zerowany przy wczytaniu i odbudowywany od tury wczytania. Mutacja (odtworzenie licznika sprzed zapisu) NIE zmienia mierzonych pól w T25–T31: obie wersje RÓWNE. Wpływ licznika na decyzje AI (kara graniczna) poza mierzonymi polami NIE ZMIERZONO.
- T40: NIE ZMIERZONO. Jeden przebieg kontroli nie mieści się w limicie 590 s pojedynczego wywołania Bash (patrz niżej). Tabela T40 (min. 4 komórki × 2 kontrole + zapis) NIE powstała.
- Pola AI poza miastami/jednostkami/skarbem/żywnością (wojny, traktaty, trasy, kolejka budowy): NIE ZMIERZONO w tej rundzie.
- Kontrola podwójna (control2) i inne ziarna/cywilizacje w tej rundzie: NIE ZMIERZONO (rundy 1 nie powtarzano).

## Pomiar licznika sąsiedztwa (krok 3)

Przebieg: egipt s4242, T25, zapis (saveRoundTrip), patch diagnostyczny tylko w kopii (runs/.../diag-neighbor-tenure.patch, zbudowany do scratchpadu; potem przywrócono gra/src).

- Przed zapisem (tura 25), pary -> wartość since -> tenure = 25 − since:
  1_7 (9 -> 16), 10_25 (12 -> 13), 1_28 (17 -> 8), 13_37 (18 -> 7), 16_22 (19 -> 6), 19_31 (20 -> 5), 4_7 (22 -> 3), 4_31 (24 -> 1).
- Po wczytaniu mapa jest pusta; od tury 26 wszystkie pary mają since = 26, czyli tenure = 0.
- Kara graniczna z harderPairDeltas = −floor(tenure/10) × 1 (limit −6). Dla pary 1_7 w turze 26 gra ciągła ma −1 (tenure 17), wersja po wczytaniu 0. Pary 10_25 (tenure 14 vs 0) też.
- Kontrola (gra ciągła) nie była zrzucana z licznikiem; ciągłość wynika z kodu: neighborSinceTurn czyszczony jest tylko w prepareSessionForLoad i nowej grze (main.ts ~10618, ~2862).

| Porównanie (T25–T31, miasta/jednostki/skarb/żywność) | Wynik |
|---|---|
| kontrola vs zapis bez mutacji | RÓWNE w 7/7 turach |
| kontrola vs zapis + odtworzenie licznika | RÓWNE w 7/7 turach |

Werdykt: ROZJAZD stanu licznika potwierdzony; wpływ na mierzone pola w 6 turach NIE WIDOCZNY (mutacja nie zmienia wyniku). Nie da się przypisać rozjazdu pól do tego licznika w tym horyzoncie. Minimalna naprawa do rozważenia (NIE wdrożona, to zmiana gry): zapisywać neighborSinceTurn w meta na wzór meta.zeroTrustCounters i odtwarzać przy wczytaniu. Czy to ma wpływ na grę, rozstrzyga właściciel.

## Czas przebiegu (limit 590 s)

- Kalibracja T25 kontrola, egipt s4242: 07:33:54 -> 07:40:01, 367 s (tury 25–31).
- T40 kontrola, egipt s4242: start 07:40:23, zabita przez timeout 595 o 07:50:18. Runner nie ma checkpointu wewnątrz przebiegu, więc przebieg jest niewznawialny. Szacunek 46 tur ≈ 545 s plus start, czyli ponad limit jednego wywołania.
- Zabicie procesu zapisało checkpoint z błędem browserContext.close i bez tur. Usunąłem ten plik, żeby nie został uznany za wykonany. To błąd runnera do poprawy: przy SIGTERM nie zapisywać checkpointu.

## Zmiany w repo (commit)

- gra/tools/saveload-matrix-q2-runner.cjs: opcje MATRIX_TENURE=1 (zrzut licznika w każdym snapshocie) i MATRIX_MUTATE_TENURE=1 (odtworzenie licznika po wczytaniu). Tylko diagnostyka; działanie domyślne bez zmian.
- runs/.../diag-neighbor-tenure.patch: hak window.__neighborTenureDiag (dump/restore) w diplomacy-harder.ts i main.ts. Do builda w kopii, NIE w drzewie gry.
- runs/.../evidence/cmp-tenure.cjs, t25-control-egipt-s4242.json.gz, t25-save-tenure-egipt-s4242.json.gz, t25-save-mutTenure-egipt-s4242.json.gz.
- runs/.../10-operator-claude.md: ten raport (rundy 1 i 2).

## TESTY / bramki

- npm ci --ignore-scripts: OK (ostrzeżenie audytu nie blokuje).
- vite build kandydata 24f7be8da: OK, 17,21 s. Build diagnostyczny: OK, 15,82 s.
- Przebiegi T25: 3 (kontrola, zapis z licznikiem, zapis z odtworzeniem licznika), 0 błędów przebiegu.
- git diff --check i typecheck: NIE uruchamiane (nie wymagane dispatchem).

## BLOKADY

1. T40 niemierzalne w tej architekturze (brak checkpointu wewnątrz przebiegu przy limicie 590 s na wywołanie). Potrzebna zmiana runnera (checkpoint co kilka tur) albo zgoda orkiestratora na przebieg w tle. Zakaz run_in_background został przestrzegany.
2. Brak tabeli T40 (min. 4 komórki) i brak kontroli podwójnej poza T25 egipt s4242.
3. Brak pomiaru wpływu licznika na decyzje AI (kara graniczna nie przekłada się na pola w 6 turach).

## RUNDY

2/5. Ostatni werdykt: BLOCK (T40 niemierzalne w limicie wywołania; resetNeighborTenureSession: stan potwierdzony, wpływ na pola nie widoczny w T25–T31).

## UWAGI-DLA-ORKIESTRATORA

- Runner: przebieg zabity przez timeout zapisuje checkpoint z błędem (patrz wyżej); poprawić przed kolejnymi rundami macierzy.
- Dispatch wskazywał MATRIX_AIDIAG i hooki jako istniejące; nie są. Hak __neighborTenureDiag dodany tylko diagnostycznie w patchu.
- Kandydat naprawy (do decyzji, nie wdrożony): serializacja neighborSinceTurn w meta zapisu (wzór zeroTrustCounters). Dotyczy gry, więc wymaga decyzji właściciela.

## NASTĘPNY KROK

Runda 3 po zgodzie orkiestratora: (a) checkpoint w runnerze co kilka tur, żeby mierzyć T40; (b) kontrola druga i kolejne ziarna przy maksimum (Trudny, koszty ×4, rzeki Dużo, civTypesCount=14), zgodnie z ZASADĄ TESTOWANIA; (c) mutacja licznika z dłuższym horyzontem lub pomiar kary granicznej w AI.

DEPLOY/PUSH: NIE WYKONANO
