# R-WEB-SAVE-LOAD-AI-WONDER-STUCK-COUNTER-MEASURE-Q1 — raport Operatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar; zero zmian w gra/src i gra/data)
TEMAT: R-WEB-SAVE-LOAD-AI-WONDER-STUCK-COUNTER-MEASURE-Q1
GOAL: zmierzyć, czy brak zapisu licznika „utykania cudu” AI (aiWonderStuckTurnsByOwner) powoduje rozjazd między grą ciągłą a grą po wczytaniu.
BAZA: 91be0e0ea9bcd2040cd5ec6fd9a5754ed89600d5 (origin/main, detached).

## 1. Mechanizm (kod w bazie 91be0e0, gra/src/main.ts)

- Deklaracja: ~6038 (Map ownerId → liczba tur).
- Wzrost i zerowanie: ~48749–48771. Przed decyzją próg progKosztX jest rozluźniany przez `relaxedWonderCostThreshold(progKosztX, stuckTurns, loadAiWonderStuckRelaxTurMax(data))`. Po `decideAiWonderBuild`:
  - decyzja != null → licznik = 0 (cud trafił do kolejki);
  - decyzja == null, `buildableForAi.length > 0` i brak cudu w budowie → licznik + 1;
  - w pozostałych przypadkach → licznik = 0.
  - Szczegółowej formuły `relaxedWonderCostThreshold` nie weryfikowałem.
- Zapis: ~43168–43171, `meta.aiWonderStuckTurnsByOwner = Array.from(map.entries())` (dopisek R-WEB-SAVE-STATE-FIX-Q1 FIX #1).
- Odtworzenie przy wczytaniu: ~53476–53479 (clear, potem odczyt z `saved.meta`). Stary zapis bez pola = pusta mapa.
- Uwaga do premisy DISPATCH: opis „zerowany przy wczytaniu ~11607/48690/50433” jest nieaktualny dla bazy 91be0e0. W tej bazie licznik jest zapisywany i odtwarzany. Nie ustaliłem, czy przypisania `clear()` na ~11900 i ~51673 leżą na ścieżce wczytania. Pomiar niżej pokazuje, że po wczytaniu licznik jest równy wartości sprzed zapisu.

## 2. Pomiar na żywo (Chromium headless, realny bundle z vite)

- Bundle: baza 91be0e0 + hak diagnostyczny z `runs/.../wonder-stuck-hook.patch` (tylko w kopii buildu; drzewo gry wycofane po buildzie, `git status` czyste poza runs i gra/tools).
- Parametry (runner `gra/tools/ai-wonder-stuck-measure.cjs`, kopia saveload-matrix-q2-runner.cjs): civ Egipt, poziom Trudny, koszt budynków „wysoki” (parametr z MAX_PARAMS; nie zweryfikowałem, czy to maksimum dostępne w haku), tempo wzrostu wysokie, ziarno 4242, zapis w turze T=3, 6 tur po wczytaniu (tury 4–9).
- Kontrole: dwie (kontrola, kontrola2) i przebieg z zapisem (saveRoundTrip = realny persistSaveToSlot + loadGameFromSlot).

Tabela (ziarno 4242, Egipt, zapis T=3):

| Właściciel AI | licznik przed zapisem (T3) | licznik po wczytaniu (T3) | licznik T4..T9 (kontrola) |
|---|---|---|---|
| 1, 4, 7, 10, 13, 16, 19, 22, 25, 28, 31, 34, 37 | 2 (każdy) | 2 (każdy) | rośnie o 1/turę (np. właściciel 1: 3…8) |

Porównanie tura po turze (miasta, jednostki, skarb, zapas żywności, licznik, kolejka cudów/budowy):

| Porównanie | Tury 2–9 |
|---|---|
| kontrola vs kontrola2 (determinizm) | ZGODNE |
| kontrola vs zapis w T3 (baza 91be0e0) | ZGODNE |
| kontrola vs MUTACJA: licznik = 0 po wczytaniu | rozjazd TYLKO w polu licznika (tury 3–9); miasta, jednostki, skarb, żywność, kolejka — ZGODNE |

- Kolejki produkcji w oknie tur 1–9: wyłącznie pozycje `palac`, `stolarnia`, `garncarnia`. Ani jeden cud nie trafił do kolejki w żadnym przebiegu. Wpływu licznika na decyzję o cudzie nie dało się więc zaobserwować.
- Zapisy kontrolne: kontrola/kontrola2 — 0 błędów konsoli, 0 błędów strony; zapis — `saved: true`, `turnAtSave: 3`.

## 3. Mutacja

- Mutacja „licznik = 0 po wczytaniu” (odtworzenie starego błędu) zmienia licznik od T3 do T9, ale nie zmienia żadnego zmierzonego pola gry w oknie 6 tur. Rozjazd decyzji o cudzie: NIE ZMIERZONO (brak decyzji o cudzie w oknie).
- Mutacja „przywróć licznik sprzed zapisu”: nie wykonana osobno, bo w bazie licznik już jest przywracany (pre == post).

## 4. Werdykt

- Licznik po wczytaniu w bazie 91be0e0: RÓWNE (pre == post dla wszystkich 13 właścicieli AI, ziarno 4242, T=3).
- Wpływ licznika na decyzje o cudach po wczytaniu: NIE ZMIERZONO (w oknie 9 tur nie powstała żadna decyzja o cudzie; sam licznik osiąga 8 u części właścicieli, ale efekt progu nie wystąpił).
- Propozycja minimalnej naprawy: brak — w bazie nie stwierdzono rozjazdu licznika. Dalszy pomiar potrzebny dla dłuższego horyzontu (co najmniej do pierwszej decyzji o cudzie) — nie wykonany (patrz NIE ZMIERZONO).

## 5. Luki (NIE ZMIERZONO)

- Ziarno 1337, tury zapisu T=10 i T=25, inne cywilizacje (Rzymianie, Grecy), poziomy innych suwaków: NIE ZMIERZONO (zakres rundy ograniczony do jednej komórki).
- Horyzont powyżej 9 tur: próba N=15 (tury do 18) dwukrotnie nie przeszła startu gry (`waitForFunction` timeout 180 s; obciążenie maszyny load ~5–7 na 4 rdzeniach, równoległe agenty), raz przerwana przez zamknięcie strony. Nie zmierzono.
- Wartość maksymalna suwaków (ZASADA TESTOWANIA): użyto parametrów z MAX_PARAMS runnera (Trudny, koszt budynków „wysoki”); nie potwierdzono, czy to maksimum dostępne w menu — NIE ZMIERZONO.

## 6. Pliki i dowody

- Runner (nowy, tylko gra/tools): `gra/tools/ai-wonder-stuck-measure.cjs`
- Hak diagnostyczny (tylko w kopii buildu, nie w drzewie): `dyspozycje/autobot/runs/R-WEB-SAVE-LOAD-AI-WONDER-STUCK-COUNTER-MEASURE-Q1/wonder-stuck-hook.patch`
- Surowe JSON (gzip): `dyspozycje/autobot/runs/R-WEB-SAVE-LOAD-AI-WONDER-STUCK-COUNTER-MEASURE-Q1/evidence/` — `kontrola-s4242-T3.json.gz`, `kontrola2-s4242-T3.json.gz`, `zapis-s4242-T3.json.gz`, `mutacja-zero-s4242-T3.json.gz`
- Porównanie: `dyspozycje/autobot/runs/R-WEB-SAVE-LOAD-AI-WONDER-STUCK-COUNTER-MEASURE-Q1/evidence/cmp-licznik.cjs`

Uwaga o dowodach: pierwszy komplet surowych JSON (przebiegi w /tmp/wsq1-out) zniknął w trakcie pracy, najpewniej przez sprzątanie /tmp poza tematem. Pomiar wykonano ponownie w katalogu sesji (scratchpad). Wyniki powtórzonego pomiaru są zgodne z pierwszym zestawieniem (kontrola vs zapis ZGODNE; mutacja zmienia tylko licznik).

## 7. Zakazy i procedura

- Zero zmian w gra/src i gra/data: potwierdzone (`git checkout -- gra/src/main.ts` po każdym buildzie).
- Build: `node ./node_modules/vite/bin/vite.js build --outDir <katalog sesji>`; `npm ci --ignore-scripts` w gra/. Nie uruchamiano `npm run build/dev`.
- Brak `run_in_background`, brak narzędzi tworzących sesje/zadania, brak `--no-gpg-sign`.
- Commit podpisany zwykłą konfiguracją (commit.gpgsign=true, /tmp/code-sign obecny).

## 8. UWAGI-DLA-ORKIESTRATORA (poza zakresem, bez działania)

- Runner `saveload-matrix-q2-runner.cjs` w bazie 91be0e0 wywołuje `window.__aiStateDiagTest` i `window.__aiDivSettings` przy MATRIX_AIDIAG/MATRIX_SETTINGS itd. Tych haków NIE MA w gra/src/main.ts (sprawdzone grep-em). Te opcje runnera nie działają w tej bazie.
- Sprzątanie /tmp usunęło pliki sesji tematu w trakcie rundy (patrz pkt 6). Zgodne z INFRAFORK (#171).
- W katalogu gra/ pozostaje `node_modules` z `npm ci --ignore-scripts` (poza gitem); usunięte na końcu rundy.

## RUNDY

1/5 (bez kolejnej rundy: pomiar kończy się PASS-WITH-NOTES; luki z pkt 5 do decyzji orkiestratora).

## NASTĘPNY KROK

Orkiestrator decyduje: (a) dłuższy horyzont dla ziarna 4242 (cel: pierwsza decyzja o cudzie AI) — wymaga stabilniejszego startu przeglądarki; albo (b) zamknięcie tematu jako RÓWNE dla zmierzonej komórki. Naprawy nie proponuję bez wykazanego rozjazdu.

DEPLOY/PUSH: NIE WYKONANO
