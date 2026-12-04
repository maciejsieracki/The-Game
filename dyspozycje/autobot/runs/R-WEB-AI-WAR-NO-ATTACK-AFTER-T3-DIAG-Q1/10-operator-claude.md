# R-WEB-AI-WAR-NO-ATTACK-AFTER-T3-DIAG-Q1 — raport Operatora (runda 1/5)

STATUS: BLOCK (pomiar niekompletny; brak werdyktu błąd/artefakt; zero zmian w grze)
DOMAIN: GAME (diagnoza), ograniczona harnessem
TEMAT: R-WEB-AI-WAR-NO-ATTACK-AFTER-T3-DIAG-Q1
BAZA: dc4149b7037d5f6e1d639f82aeb4b228c5def46c (origin/main, FALA 958)
GOAL: rozstrzygnąć ZMIERZENIEM, czy AI przestaje atakować po turze 3 mimo wojny i jednostek przy stolicy gracza (błąd AI), czy to artefakt scenografii setWar/addUnit.

## ZMIANY/COMMIT

- `gra/tools/ai-war-noattack-diag-live.cjs` — narzędzie pomiarowe (z gałęzi dispatchów, `salvage-r1-lost`) z jedną zmianą: po 120 s zawieszenia endTurn zapisuje zrzut (`report.stall`: tura, `isEndTurnInProgress`, flaga `awaiting` z `__truceTestDebug.wearDiagForTest` dla każdej pary) i kończy błędem zamiast czekać 900 s.
- `gra/tools/ai-war-noattack-patch-bundle.cjs` — bez zmian względem salvage (dodaje `window.__dbgUnits` i `window.__dbgCmdLog` tylko w kopii bundla poza repo).
- `dyspozycje/autobot/runs/R-WEB-AI-WAR-NO-ATTACK-AFTER-T3-DIAG-Q1/data/*.json` — surowe wyniki czterech przebiegów (patrz niżej).
- Zero zmian w `gra/src/**`, `gra/data/**`, `WERSJE.md`, `gra-robocza/`, `rust-port/`.

Bundle zbudowany poza repo: `test-hook-setcitylimit-live-bundle.cjs` (esbuild) + patch; katalog roboczy w scratchpadzie sesji (`/tmp/claude-0/-home-user-The-Game/cbf4a126-dca3-5f50-bfb0-2a747b18a590/scratchpad/noattack/{base,patched}`). Zamiast `vite build` w `/tmp/<własny>` (dispatch) użyto esbuild z harnessu repo — ta sama logika gry, bez `npm run build`.

## TESTY (surowe wyniki)

Parametry: `MAX_PARAMS` z harnessu (Trudny, koszty jednostek Wysoki, dyplomacja trudna, kultura trudna, barbarzyńcy trudni, rzeki Dużo, civTypesCount 14, mapa Mała, 9 rywali). Uznane za maksimum zgodnie z helperem w `DODATKU` (poziomy o najwyższej dostępnej wartości); NIE ZMIERZONO, czy `generals-max-level.cjs` daje inne wartości.

| Przebieg | Plik | Tury zmierzone | Wynik |
|---|---|---|---|
| scen, ziarno 777, setWar AI#1 + 2× Wojownik AI przy stolicy od T3 | data/scen-777-t8.json, data/scen-777-t12.json | T1–T6 (snapshot); endTurn T6 nie ruszył | blad: zawieszenie endTurn przy turze 6 |
| ctrl, ziarno 777, bez setWar i addUnit | data/ctrl-777-t8.json | T1–T9 | ok |
| ctrl, ziarno 777, bez setWar i addUnit | data/ctrl-777-t30.json | T1–T17 (snapshot); endTurn T17 nie ruszył | blad: zawieszenie endTurn przy turze 17 |

Tabela tur (scenariusz sztuczny, ziarno 777; dane z `scen-777-t8.json` i `scen-777-t12.json`):

| Tura | Status pary gracz↔AI#1 | Jednostki AI przy stolicy (83,18; promień 3) | Rozkazy ataku AI#1 | Walka przy stolicy (hpDrops) |
|---|---|---|---|---|
| 3 | neutralni (setup po endTurn T3) | 0 | 0 (move) | — |
| 4 | wojna | 2× Wojownik (84,18 i 82,18), hp 22/22 | 2× attack na jednostkę gracza `diffbonus_1_0_new953` | brak spadku hp przed zrzutem |
| 5 | wojna | 2× Wojownik (83,18 hp 12; 82,18 hp 22) | 0 ataków; move obu na pole stolicy 83,18 | gracz: 2 jednostki zabite (kills me=2); AI: 1 spadek hp (22→12) |
| 6 | wojna | 2× Wojownik na 83,18 (hp 16 i 22) | NIE ZMIERZONO (endTurn T6 nie ruszył) | NIE ZMIERZONO |

Tabela kontroli naturalnej (ziarno 777, bez setWar/addUnit; `ctrl-777-t30.json`): status wszystkich par „neutralni” / brak wojny w T1–T17, 0 ataków AI, 0 walk. Jedna jednostka AI w promieniu 3 w T10 (bez wojny, bez ataku).

## Obserwacje

1. **Hipoteza „AI przestaje atakować po T3” NIE została potwierdzona w zmierzonym oknie.** AI wydało rozkazy ataku w T4 (2 ataki) i walka w T4→T5 zakończyła się zabiciem obu jednostek gracza przy stolicy. W T5 AI nie wydało ataku, bo w promieniu 3 nie było już jednostek gracza (`meNear=0` od T5). Brak ataków w T6+ jest więc co najmniej częściowo wyjaśniony brakiem celu, ale T6+ nie jest zmierzone.
2. **Stan jest niewiarygodny w zrzutach T1–T3:** lista jednostek gracza przy stolicy zawiera wpisy z `hp 0` (np. `diffbonus_1_0_new953`), które są celem ataku AI w T4. Nie wiadomo, czy to martwe wpisy, które harness nie usuwa z `getUnits`, czy realnie stojące jednostki. Do ustalenia (NIE ZMIERZONO).
3. **Zawieszenie endTurn** występuje w obu scenariuszach i nie jest związane z wojną: w scen przy T6 (wojna z AI#1, `turnsAtWar=2`, `awaiting=false`), w ctrl przy T17 (brak wojny). W obu przypadkach `isEndTurnInProgress()=false` i tura się nie zmienia, czyli endTurn nie został uruchomiony (prawdopodobnie bramka `canPlayerInitiateEndTurn` albo otwarte okno/podsumowanie, które harness nie zamyka). Przyczyna NIE ZMIERZONA; w harnessie nie ma obsługi takich okien. Zgodne z wcześniejszym znaleziskiem BATTLEFLAG (#275: podsumowanie bitwy niezamykane = artefakt harnessu), ale tu zawieszenie występuje też bez bitwy w ctrl.
4. **Kontrola naturalna w T1–T17 nie dała wojny** na ziarnie 777 (Trudny), więc nie ma bazy „naturalnych ataków” do porównania w tym oknie. Zadanie wymagało ≥20 tur naturalnej wojny; nie osiągnięto tego.
5. Zrzut `__dbgCmdLog` w T5 pokazuje, że AI przeniosło obie jednostki na pole stolicy (83,18) bez ataku. Czy miasto zmieniło właściciela, NIE ZMIERZONO (harness nie zrzuca właściciela miasta).

## TESTY NIE WYKONANE / BLOKADY

- Ziarno 4242 — NIE ZMIERZONO (brak czasu i ograniczenie do jednego ziarna w tej rundzie).
- Kontrola ≥20 tur z naturalną wojną — NIE ZMIERZONO (brak wojny do T17 na 777; zawieszenie endTurn przy T17).
- Bramki tsc / logic 213 / tech-tree 20 / research 33 / unit-replace / combat / unit-power / ai-test — NIE URUCHAMIANO: brak zmian w kodzie gry (zgodnie z kryterium „zero zmian”).
- Dispatch zakazuje `run_in_background`; każdy przebieg harnessu był pierwszoplanowy (limit 590 s). Scen przy 12 turach nie mieści się w jednym wywołaniu, a stan Chromium nie przechodzi między wywołaniami.

## RUNDY

1/5 (ta runda). Werdykt nie został osiągnięty; kolejna runda wymaga naprawy harnessu (obejście zawieszenia endTurn) albo zgody na dłuższy przebieg w tle.

## UWAGI-DLA-ORKIESTRATORA

- Ten sam wzorzec zawieszenia endTurn (inProg=false, tura stoi) może zakłócać inne testy live z długimi przebiegami; warto zbadać bramkę `canPlayerInitiateEndTurn` w tym stanie (kandydat do osobnego tematu diagnostycznego, bez zgadywania).
- Ta sama lista jednostek z wpisami `hp 0` przy stolicy może zafałszowywać inne pomiary bitew. Warto sprawdzić, czy `getUnits` zawiera martwe jednostki.
- Pomiar nie wymaga zmiany balansu. Żadnych pytań ABC w tym temacie.

NASTĘPNY KROK: osobny temat diagnostyczny zawieszenia endTurn (bramka `canPlayerInitiateEndTurn` przy T6/T17 w harnessie), potem ponowna runda tego tematu: scen 777 i ctrl 4242 do T12 (przy działającym endTurn, w jednym wywołaniu ≤590 s albo po ustaleniu zgody na tło).
DEPLOY/PUSH: NIE WYKONANO
