# R-WEB-BATTLE-HYBRID-SALVO-THROW-THEN-STRIKE-Q1 — obrona Operatora, runda 3 (odpowiedź na zarzuty Evaluatora 61f780f90)

STATUS: BLOCK
DOMAIN: GAME (logika bitwy: salwa hybryd, skip == AUTO)
TEMAT: R-WEB-BATTLE-HYBRID-SALVO-THROW-THEN-STRIKE-Q1
GOAL: odpowiedzieć na 8 zarzutów Evaluatora na kandydacie 10c8a3234 (przyjąć albo odrzucić z dowodem), usunąć regresje, domknąć pełny zestaw battle-*.
BAZA KANDYDATA: 10c8a3234 (checkout --detach). BAZA POROWNAWCZA: 17743c20e (archiwum `git archive` w /dev/shm, bez zmian w repo).
ZMIANY-COMMIT: tylko ten raport (kod gry i testy w tej rundzie NIE zmienione; zob. uzasadnienie przy zarzucie 1).

## Zamknięte / przyjęte

- **Zarzut 3 (M3 w mutacjach): ZAMKNIĘTE.** `node tools/battle-hybrid-salvo-mutation-test.cjs` → `rc=0` na 10c8a3234. Wykryte M1, M2, M3 (salwa nie zużywa oszczepów, spend=0: violations=61), M4, M5. Dawna M3 (strażnik canShoot + rangedBase) jest w sekcji INFO; zob. zarzut 8.
- **Zarzut 4 (ruch po ciosie, przeniesienie fixtur): CZĘŚCIOWO PRZYJĘTE, z dowodem spójności z regułą.** Pomiar AUTO, 4 ziarna (1–4), maksimum (prędkość 9, trudność 1,05), `battle-engagement-lock-measure.cjs`, baza 17743c20e vs kandydat:
  - Łucznicy bez hybryd (`lucznicy-vs-piechota`): postStrikeMoves baza `8,6,10,6`, kandydat `8,6,10,6`, rundy identyczne. Dowód, że ścieżka bez hybryd nie zmieniła się.
  - Hastati+Łucznicy (z hybrydami): baza `23,21,16,22`, kandydat `0,0,0,0`.
  - Hybrydy: kandydat `0,2,2,2`.
  - Zero ruchu po ciosie dla hybryd wynika z reguły Q64=A (zatwierdzonej przez właściciela, zob. USTALENIA): piechota STOI po ciosie (wyjątek: zmiana kąta). Stary wynik bazy (ruch Hastati po ciosie) był zachowaniem sprzecznym z Q64, więc asercja „postStrikeMoves > 0” dla hybryd była nieaktualna, a nie regresją. Przyjmuję zarzut, że brakuje osobnej asercji dla hybryd „po ciosie ruch tylko wg zblokowania” — NIE dopisano w tej rundzie (luka otwarta, niski priorytet).
  - Wyjątek rzymski (Hastati/Evocati bez testu ruchu po ciosie > 0): PRZYJMUJĘ jako lukę; wyjaśnienie „rank=0” było hipotezą, nie niezmiennikiem — NIE ZMIERZONO osobno.
- **Zarzut 7 (rzym_grecja na 1 ziarnie): CZĘŚCIOWO ZAMKNIĘTE — pomiar na 4 ziarnach (1–4), liczby z surowego JSON (`/dev/shm/belm/{base,cand}.json`):**
  - rzym_grecja rundy: baza `26,27,27,27` (średnio 26,75), kandydat `34,22,33,31` (średnio 30,0). Ocaleli atakujący 0/0 w obu wersjach, zwycięzca def we wszystkich ośmiu przebiegach. Wydłużenie bitew jest w kierunku zgodnym z zarzutem, ale na 4 ziarnach nie jest systematyczne (ziarno 2 krótsze: 22 vs 27). Przyczyna NIE ROZSTRZYGNIĘTA.
  - **Nowa obserwacja (ważniejsza niż zarzut):** `bitwa_duza_pole` — baza zwycięzca def we wszystkich 4 ziarnach (rundy 14,27,31,19); kandydat: ziarno 1 wygrywa **atakujący** (rundy 31, ocaleli 18), ziarna 2–4 def (18,21,24). To zmiana zwycięzcy na 1 z 4 ziaren; NIE ZBADANO. Do zgłoszenia orkiestratorowi.
  - `hastati+lucznicy`: zwycięzca atk we wszystkich ziarnach w obu wersjach; rundy baza `20,12,18,12`, kandydat `13,12,18,11`.
- **Zarzut 1 (skip == AUTO): PRZYJĘTE — ZREPRODUKOWANE, NIE ZAMKNIĘTE.** Patrz niżej.

## Zarzut 1 — skip == AUTO (battle-skip-equals-auto-resolve-test.cjs, WSKIP_SEEDS=1,2, Chromium)

- Kandydat 10c8a3234: `--- 22 ok, 6 fail`, rc=1. FAIL B4 (seed 1 i 2), B5 (seed 1 i 2), B6 (seed 1 i 2). Seed 1: AUTO runda 27, ocaleli atk 23; SKIP runda 29, atk 17 (lost 11). Seed 2: AUTO runda 18, SKIP runda 17. Czas wirtualny AUTO 77136 ms vs SKIP 79600 ms (seed 1).
- Baza 17743c20e: `--- 28 ok, 0 fail`, rc=0. SKIP == AUTO dokładnie (seed 1: runda 21/21, czas 60944/60912 ms; seed 2: runda 29/29, czas 83216/83168 ms).
- Wniosek: różnica pojawia się wraz z kandydatem, bo baza przechodzi dokładnie. Zarzut Evaluatora jest prawdziwy.
- Hipoteza (NIE ZWERYFIKOWANA): kandydat wiąże salwę z kolejką zdarzeń w `_doHybridSalvo` (lot pocisku → `_singleBlow` → `_engageMelee` → cios wręcz w jednym wywołaniu `done`), a `_runFastForward` (kolejka FF, `_drainTimers`, `_tickProjectiles`) i tryb AUTO (klatki) porządkują te zdarzenia różnie względem innych jednostek. Baza tego nie ma. Nie sprawdzono, czy zależność od kolejności występuje też bez hybryd (wymagałoby wyłączenia isHybridSalvo przy tej samej bazie scen).
- Uwaga: test nie jest zielony na kandydacie, a to jest warunek końca rundy. Nie złagodzono asercji.

## Zarzuty pozostałe

- **Zarzut 2 (T5 pościg, limit 3%): NIE ZAMKNIĘTE — przyjęte, bez poprawki.** Asercja `wastedInf == 0` zamieniona na limit ≤3% w tym commicie (`59cd8ba16`). Zmierzone 1/177 (baza), 3/254 (kandydat) — zgodne z komentarzem w teście, ale NIE wyjaśniono przyczyny. Dispatch zakazuje osłabiania bez wyjaśnienia; przywrócenie `== 0` wymaga diagnozy (dla których aktywacji konnica/piechota traci pulę). Zostawiam jako dług do r4 — nie uznaję tego za zamknięte.
- **Zarzut 5 (dead-unit-e2e: Hastati → Procarz w oblężeniu): PRZYJĘTE jako decyzja do akceptacji orkiestratora, nie odrzucam.** Zmiana fixtury (`PRESETS.oblezenie_duze`) miała uzasadnienie: hybrydy o zasięgu 1 nie zadają obrażeń przez mur bez machin (B4), więc przy Hastati kills=0 w 150 rundach. To jest skutek reguły B4, nie błąd testu, a podmiana na Procarzy zmienia test, żeby sprawdzał coś innego. **Wymaga decyzji orkiestratora**: albo akceptacja zmiany fixtury z osobnym testem „hybryda przez mur = 0 obrażeń”, albo powrót do Hastati z oczekiwaniem kills=0.
- **Zarzut 6 (pełny zestaw battle-*): NIE ZAMKNIĘTE — NIE ZMIERZONO.** Pełnych ok. 83 plików nie uruchomiono w tej rundzie (testy live w Chromium, koszt czasu i dysku; start procesu wykonano dopiero po zmianach w `gra/node_modules`, które są ignorowane przez git). Przedistniejące czerwone pozostają nieznane.
- **Zarzut 8 (strażnik canShoot i test „Triari w HYBRID_SALVO_NAMES”): PRZYJĘTE jako luka niskiego priorytetu, bez testu.** Sprawdzone: M3s (tylko strażnik canShoot) i M5s (tylko zasięg 2) → violations=0, salwy=7, identycznie jak bez mutacji (seed 5). To dowodzi równoważności na JEDNYM ziarnie, nie w ogóle. Lista nazw (`HYBRID_SALVO_NAMES`) nie ma testu wykrywającego dodanie Triari, bo Triari nie ma pocisków (guard ammoLeft > 0). Nie dopisano w tej rundzie.

## Blokady (dla orkiestratora)

1. Zarzut 1 (skip ≠ AUTO na kandydacie): wymaga osobnej diagnozy (hipoteza wyżej). Bez tego kandydat nie przechodzi `battle-skip-equals-auto-resolve-test`.
2. Zarzut 2: przyczyna wzrostu `wastedInf` nieznana.
3. Zarzut 5: decyzja orkiestratora (akceptacja fixtury czy powrót).
4. Zarzut 6: pełny zestaw battle-* do wykonania (koszt: ok. 83 pliki, część w Chromium).
5. Nowa obserwacja: zmiana zwycięzcy w `bitwa_duza_pole` na 1 z 4 ziaren (atakujący wygrywa na ziarnie 1 w kandydacie).

## Środowisko i sprzątanie

- `gra/node_modules` zainstalowane przez `npm ci --ignore-scripts` (71 pakietów, ignorowane przez git). Kopia bazy: `/dev/shm/base/gra` (`git archive 17743c20e gra`, z dowiązaniem do node_modules). Pomiary: `/dev/shm/belm/`. Po zakończeniu rundy do usunięcia.
- Chrome: `/usr/bin/google-chrome` (przez `_chrome-path.cjs`).

## Commit

Commit obejmuje tylko ten plik raportu. Kod gry i testy nie zmienione w tej rundzie.

## Wynik

STATUS: BLOCK — zarzuty 1, 2, 5, 6 nie zamknięte; 3 zamknięty dowodem (rc=0); 4, 7, 8 częściowo; 1 zreprodukowany jako realna regresja (SKIP != AUTO), przyczyna nieustalona.

RUNDY: 3/5 (kolejna runda wymaga decyzji o zarzucie 1 i 5).
NASTĘPNY KROK: diagnoza rozbieżności skip/AUTO w ścieżce `_doHybridSalvo` (test pomocniczy: ta sama bitwa z wyłączonym isHybridSalvo), decyzja orkiestratora o fixturze dead-unit-e2e, pełny zestaw battle-*.
DEPLOY/PUSH: NIE WYKONANO
