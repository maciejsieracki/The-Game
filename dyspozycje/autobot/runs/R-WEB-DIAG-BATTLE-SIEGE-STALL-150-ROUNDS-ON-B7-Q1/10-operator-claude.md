# R-WEB-DIAG-BATTLE-SIEGE-STALL-150-ROUNDS-ON-B7-Q1 — raport Operatora, runda 2/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (diagnoza; zero zmian w gra/ w repo, zero zmian w testach)
TEMAT: R-WEB-DIAG-BATTLE-SIEGE-STALL-150-ROUNDS-ON-B7-Q1
GOAL: ustalić przyczynę zastoju oblężenia na B7 (ebfb05805: remis po 150 rundach, 0 poległych przegranego) i rozstrzygnąć (a) zamierzone wg M1/M2, (b) błąd, (c) pułapka dla gracza.
BAZA: ebfb05805 (B7). Kopia robocza poza repo: /home/user/vb-siege-r2/gra (git archive ebfb05805), node_modules z `npm ci --ignore-scripts` w kopii.
ZMIANY/COMMIT: tylko katalog `runs/R-WEB-DIAG-BATTLE-SIEGE-STALL-150-ROUNDS-ON-B7-Q1/` (ten raport + `pomiary/r2/`). Zero zmian w gra/.

## Wynik w jednym zdaniu (stan na koniec rundy 2)

Zastój nie jest spowodowany brakiem ataku hybryd ani sprzętem bitwy; na B7 atakujący stoi za murem (154 kafle, brama zamknięta, brak wylomu), jego łucznicy (zasięg 3, 12 strzał) zatrzymują się 4 kratki od muru i nie robią kroku w kierunku obrońców, a falanga na murze ma 2/40 HP i nie ginie. Jednoznacznego winowajcy kodu NIE WSKAZANO: dwie hipotezy wytypowane w tej rundzie zostały obalone lub nie potwierdzone (patrz K2/K4). Klasyfikacja (a)/(b)/(c) NIE ROZSTRZYGNIĘTA — dowodu do niej jeszcze nie ma.

## K1 — odtworzenie (ziarno 1, siege=1, skip, atkhp=1, defhp=0.04)

| wersja | wynik | rundy | atk na mapie | def na mapie | poległych przegranego |
|---|---|---|---|---|---|
| B7 ebfb05805 (run B7r2, instrumentacja) | remis (limit) | 150 | 28 | 27 | 0 (remis) |
| B7 + mutacja A (kopia, patrz niżej) | remis (limit) | 150 | 28 | 27 | 0 |

Surowe dane: `pomiary/r2/B7r2d-skip-s1-seed1.json` (próbki co 5 rund, pola per jednostka), `pomiary/r2/MUTA-skip-s1-seed1.json`.
Reprodukcja potwierdzona (zgodna z r1: 28/27, remis 150 rund). Czas przebiegu ~17–27 s na ziarno.

## K2 — scenariusz i pomiar (co 5 rund, z instrumentacji w kopii)

Wpis harnessu: `gra/tools/battle-defeat-survivor-retreat-browser-entry.ts` (bez zmian). Kopia z instrumentacją: `pomiary/r2/r2-siege-entry.ts` (+ patch.cjs, patch2–4.cjs; sampler w `scene`, bez zmian w silniku poza mutacją A).

**Skład** (PRESETS.oblezenie_duze): atakujący 10 Hastati (hybryda, dystans wyłączony po B3, zasięg 1), 10 Łuczników (rangedBase, zasięg 3, 12 strzał), 8 Konnicy (rydwan/konnica, zasięg 0). Brak katapulty, tarana, wieży. Obrońca: 10 Falanga (na murze), 10 Łuczników na murze (zasięg 6, 12 strzał), 8 Konnicy za murem.

**Mur**: `siegeWallCol = 40`, 154 kafle muru, wiersze 0–155 (pełna kolumna), `wallEverBreached = false`, `gateOpen = false`, `towerAtWallRows = 0`. W `siegeTowers` 39 wież (wiersze 2, 6, …, 154), żadna nie zniszczona. (Wieże to zapewne wieże obronne muru; ich rola w strzelaniu nie była sprawdzana.)

**Stan w czasie** (zmierzone):
- Rundy 15–40: obie strony w ustawieniu wyjściowym; atakujący Hastati/łucznicy zbliżają się do muru z wschodu (kol. 25 → 36–38 do r. 100).
- Od ok. rundy 50 do 150: jedyna zmiana to śmierć obrońcy `def5` (falanga, HP 2, pozycja 40,71) między rundami 40 a 50. Jedyny zabity w bitwie. Nikt inny nie zmienia HP ani pozycji. Atakujący: 0 poległych.
- Grupa Hastati (atk0–4) do r. 100 stoi w kol. 36–38, r. 71–76, najbliżej muru w odległości manhattan 2–4 od falangi na kol. 40. Zablokowana przez mur (M2); nie ma salwy (salwa wymaga zwarcia z sąsiadem, a sąsiad jest za murem).
- Grupa łuczników (atk10–12, zasięg 3): stoi w kol. 36–37, r. 71–76; najbliższy wróg w odległości manhattan 4–5. Dwa z trzech mają w odległości 3 od siebie wolne, przechodnie pole (np. atk10 na 36,74 ma wolne 37,74, a z 37,74 cel def8 na 40,74 jest w zasięgu 3). Przez rundy 30–150 nie wykonali tego kroku. Zob. K2.1 — jednoznaczne wskazanie reguły NIE ZROBIONE.
- Grupa łuczników obrońcy (def10–19, zasięg 6, 12 strzał): stoi na murze, kol. 40, r. 79–89. Najbliższy atakujący jest w odległości ≥7 od każdego z nich (np. atk12 na 36,76 — def10 na 40,79: 4+3=7). Brak celu w zasięgu — brak strzałów. Strzelanie obrońcy zatem NIE jest zablokowane, po prostu nikt nie wchodzi w zasięg 6.
- Konnica atakująca (atk20–27, kol. 36–38, r. 24–30) i konnica obrońcy (def20–27, kol. 41–43, r. 23–31) stoją po obu stronach linii wiersza 23–31 w odległości 4–6 i przez całą bitwę się nie ruszają. Mur biegnie przez wszystkie wiersze (zob. wyżej), więc konnica atakująca jest związana zakazem M2 (`_siegeApproachRestricted`, gałąź konnicy: brak bramy i brak wylomu). Zachowanie obrońcy NIE WYJAŚNIONE.

**Dlaczego 10 łuczników nie zabija obrońców (K2 — pytanie kluczowe z r1):** zmierzony mechanizm to „łucznicy nie robią kroku naprzód", nie „strzał jest zablokowany". Na każdym pomiarze łucznik atakujący ma `primaryRanged = true`, `restricted = false` (nie jest związany zakazem muru), `moveLeft = 3`, `acted = false`, `shootingEnabled = true`, `ammo > 0`, a `_siegeMoveRefused` dla kroku w stronę wroga zwraca `false`. Mimo to łucznik nie wykonuje kroku na wolne pole, z którego cel byłby w zasięgu. Dokładne miejsce, w którym activation łucznika się zatrzymuje, NIE ZMIERZONO.

## K2.1 — hipotezy sprawdzone w tej rundzie

1. **Bramka „zachowaj linię za wręcz" w `_rangedForwardStep`** (`battleScene.ts` ok. l. 7185: `stepAllowed = meleeLine && doctrine === 'steady' ? _rangedFiringStepStaysBehindMelee(...) : _compactAttackAllowsStep(...)`). Test: mutacja A w KOPII (wyłączenie bramki: `stepAllowed = true`), ziarna 1, 3, 5. **Wynik: obalona jako wystarczająca przyczyna.** Remis 150 rund, 28/27 na wszystkich trzech ziarnach; łucznicy nadal na 36,74 / 37,71 itd. (MUTA-skip-s1-seed1.json). Bramka może być współczynnikiem, ale sama jej usunięcie nie odblokowuje bitwy.
2. **Zasięg ostrzału obrońców (wieże 39 szt. + łucznicy na murze)** blokujący krok łuczników: sprawdzone przez `_siegeMoveRefused` — zwraca `false` dla łuczników (nie są związane). Hipoteza nie potwierdzona przez ten kanał; inne ścieżki w `_rangedForwardStep`/`_bestForwardStep` NIE SPRAWDZONE.
3. **Tryb harnessu `skip`** może nie wykonywać tych samych aktywacji co gra na żywo. Test w trybie `auto` (ziarno 1, real-time) przerwany po 480 s bez wyniku (`timedOut: true`) — NIE ROZSTRZYGNIĘTE; wymagałby dłuższego przebiegu w tle (nohup, >8 min).

## K3 — bisekcja i izolacja B3 (ZROBIONE CZĘŚCIOWO, ustalenia z r1 bez zmian)

Przy r1 wskazano wejście zmiany na 18519ecfa (B3). W r2 NIE WYKONANO izolacji składowych B3 (salwa/_doAttack/canShoot osobno) ani bisekcji ziaren 3 i 5. Wniosek z r1 („hipoteza hybryd obalona") pozostaje — mutacje Evaluatora z r1 + mutacja A w tej rundzie wskazują, że przyczyna leży w ruchu łuczników, nie w zasięgu hybryd.

## K4 — oblężenie z machinami (NIE ZROBIONO)

Harness nie ma parametrów `rams`/`towers` w trybie skip; zbudowanie wariantu wymaga instrumentacji `ensureSiegeMachines` w kopii. Nie wykonano w tej rundzie. Wniosek „zastój = brak machin" pozostaje NIETESTOWANY.

## K5 — co gra robi przy zastoju (kod, bez zmian w rundzie 2)

- `battleScene.ts` `_roundCapVerdict()` (l. ~10330–10336): mur stoi, brak wylomu → sufit `siegeNoBreachMaxRounds` (150) → werdykt REMIS „szturm odparty". Komentarz w kodzie wskazuje decyzję właściciela ABC 2026-11-10. Więc 150 rund jest celowym wyjściem z zastoju, nie błędem.
- Skutek dla gracza: atak bez machin na mur bez wylomu kończy się po 150 rundach remisem bez strat obu stron (potwierdzone pomiarem: 28/27, 0 poległych atakującego).
- Skutek dla AI: AI szturmująca miasto bez machin utknie na 150 rund (ta sama mechanika). Kampanie AI NIE ZMIERZONO na poziomie kampanii; tylko harness bitwy.

## K6 — wniosek i rekomendacja

Na dziś nie ma dowodu dla (a), (b) ani (c). Zachowanie łuczników w rundach 30–150 jest zmierzone (stoją w odległości 4 od muru, mimo wolnego pola w zasięgu 3), ale reguła, która je zatrzymuje, nie jest jeszcze zidentyfikowana. Dopóki to nie jest znane, nie wolno:
- zmieniać testu bitwy (asercja „remis dozwolony" pozostaje),
- zadawać pytania ABC do właściciela (r1 rekomendowała pytanie o hybrydy — to jest już wykluczone przez mutację A i pomiar, pytanie nie ma podstaw).

Następny krok (r3, ten sam ID): (1) prześledzić `_rangedAction` → `_rangedForwardStep` → `_bestForwardStep` dla atk10 w rundzie 30 (instrumentacja: który warunek zwraca `null`/`done` bez kroku); (2) uruchomić `auto` w tle (nohup + odpytywanie), żeby odróżnić różnicę harness skip vs gra na żywo; (3) K4 z machinami (zbudować wariant); (4) izolacja B3 (salwa vs canShoot).

## Czego NIE zmierzono (jawnie)

- Powód, dla którego łucznik nie wykonuje kroku na wolne pole w zasięgu (K2.1 pkt 2–3 nierozstrzygnięte).
- Ziarno 3 i 5 w tej rundzie: tylko wynik końcowy (mutacja A), bez próbek co 5 rund.
- Kto zabił `def5` (rundy 40–50): prawdopodobnie łucznik atk11 z pozycji 37,71 (odległość 3 od 40,71) — NIE ZMIERZONO wprost.
- Konnica obrońcy (def20–27) nie atakuje konnicy atakującej mimo odległości 4–6 — przyczyna NIE ZMIERZONA.
- Przebieg `auto` (real-time): przerwany, bez wyniku.
- Poziom „maksymalny" (ZASADA TESTOWANIA): parametry siły to atkhp=1 (100% HP atakującego) i defhp=0.04 (wybrane przez harness); nie sprawdzano innych ustawień trudności. Przyjęte jako maksimum dla tego scenariusza.

## BLOKADY

- Brak blokad technicznych po stronie repo. Chromium działało (`/usr/bin/google-chrome`, headless, jeden naraz). Auto-tryb przekroczył limit czasu (480 s) — nie blokada, tylko koszt.
- Komunikaty proxy 403 (android.clients.google.com) pojawiły się przy przebiegu auto — nie dotyczą testu, nie wykonywano żadnych obejść.

## RUNDY

2/5 (ta runda: K1, K2 częściowo, K2.1 mutacja A, K5/K6 kod). K3 izolacja, K4 — NIE ZROBIONO w tej rundzie.

## NASTĘPNY KROK

Runda 3/5 (ten sam ID): (1) instrumentacja wyboru kroku łucznika (`_rangedForwardStep`, `_bestForwardStep`) dla atk10 r. 30–50; (2) przebieg `auto` w tle (nohup) dla ziarna 1; (3) K4 z machinami; (4) izolacja B3.
Pytań do właściciela NIE zadawać.

DEPLOY/PUSH: NIE WYKONANO
