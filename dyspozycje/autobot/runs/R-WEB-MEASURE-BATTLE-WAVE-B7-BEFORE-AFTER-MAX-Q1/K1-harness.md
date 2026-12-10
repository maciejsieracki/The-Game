# K1 — harness pomiaru bitew (baza vs kandydat)

Wybrany harness: sonda `tools/battle-engagement-lock-entry.ts` w trybie `?mode=battle&seed=N&atk=…&def=…&teren=…&max=…`
(pełna bitwa AUTO na prawdziwej scenie `BattleScene`, Chromium, Vite dev server). Sonda owija tylko metody pomiarowe i nie zmienia logiki gry.
Uruchamiane przez `tools/battle-engagement-lock-run.cjs` (funkcja `runProbes`), sterowane skryptem `drv.cjs` z tego katalogu.

## Poziom "maksymalny" (ustawienia sondy)

- Prędkość: `_setSpeedIdx(9, {clamp:true})`, `speedMul = 8` (najwyższy indeks prędkości wbudowany w sondę; to ta sama wartość co w dispatchu „speedIdx 9 / speedMul 8”).
  Uwaga: w pomiarze `bitwa-duza` (AUTO, poprzednia runda) logowano `speedMul 512`; to inna ścieżka (`measure-auto.cjs`). Sonda `mode=battle` używa 8. Wynik logiczny nie zależy od prędkości (zegar klatek).
- Trudność: `attackerDifficultyCombatMult = defenderDifficultyCombatMult = 1.05`. W grze mnożnik `bonusWalka` z poziomu „Trudny” wynosi +0,05 (×1,05) i dotyczy tylko major AI (`ai-difficulty-bonus.ts`, `combat.ts`); gracz nie ma mnożnika. Najwyższy poziom = ×1,05 (poziom 3 z `ai.ts:692`). Sonda stosuje ×1,05 **symetrycznie** do obu stron — to przybliżenie, nie dokładna konfiguracja gry (wariant „gracz ×1,00 vs AI ×1,05” NIE ZMIERZONO).
- Teren: `Rownina` (domyślny w sondzie).
- Tryb: AUTO (`_manualMode` wyłączony). Tryb ręczny (S7) i zasadzka (S5) — NIE ZMIERZONO (sonda nie ma tych wariantów).

## Kopie kodu (poza repo)

- Kandydat: `git archive 8fdaef870 gra` → `/home/user/vb-bmeas-cand/gra`. Drzewo `gra` = `0b1d4f512937b094cc63d3ec0a2fcb8eb5969d60` (ta sama treść co ed46bfefe; 8fdaef870 zmienia tylko katalog dyspozycji).
- Baza: `git archive 1a571aee1 gra` → `/home/user/vb-bmeas-base/gra`. Drzewo `gra` = `a55b159da3ac9c1480d24b81cb81e9e522ba2307`.
- `node_modules` wspólne: `/home/user/vb-bmeas-nm` (`npm ci --ignore-scripts`), dowiązane symbolicznie do obu `gra`.
- Baza nie ma sondy `battle-engagement-lock-entry` ani metod `_liveEngagers` / `_engageMelee`. Do kopii bazy dołożono sondę z kandydata z dwoma shimami bez wpływu na logikę: `_liveEngagers` → `[]` i `_engageMelee` → no-op. Diff: `base-probe-shim.diff`. Skutek: niezmiennikowe liczniki (`violations`, `stat.*`) w bazie NIE są wiarygodne i nie są używane w wynikach. Wiarygodne są wyniki bitew: liczba rund, liczba żywych po obu stronach, czas.

## Ziarna i scenariusze

- Ziarna 1–8 (ten sam zestaw dla bazy i kandydata). Generator Math.random w sondzie (PRNG z ziarna) + RNG walki `seed ^ 0x9e3779b9`.
- Lista zapytań: `gen.cjs` → `qs.json` (40 zapytań: 5 scenariuszy × 8 ziaren).
- Scenariusze i składy (nazwy z `data/units.json`):
  - S1 lustro piechoty: `Wojownik tyrreński:14` vs `Wojownik tyrreński:14`
  - S2 hybrydy vs piechota: `Hastati:7,Wojownik germański:7` vs `Wojownik tyrreński:14`
  - S3 łucznicy vs piechota: `Łucznik:14` vs `Wojownik tyrreński:14`
  - S4a konnica zwarciowa vs piechota: `Konnica:7` vs `Wojownik tyrreński:14`
  - S4b rydwany vs piechota: `Rydwan egipski:4` vs `Wojownik tyrreński:14`
  - S5 zasadzka, S6 oblężenie z machinami (sonda `mode=battle` nie ma murów/machin), S7 bitwa ręczna: NIE ZMIERZONO.

## Uruchomienie

    node drv.cjs <drzewo-gra> qs.json <wyjscie.json>

Wyjścia: `cand-battles.json`, `base-battles.json` (surowe wyniki sondy na zapytanie). Agregacja: `node k4.cjs <katalog-pomiary>` → `k4-summary.json` i tabela w raporcie.
Obciążenie maszyny: `load-start.txt` (uptime przed startem). Maszyna współdzielona z innymi tematami (load ~4–5 na 4 rdzeniach) — czas ścienny NIE jest miarą wydajności.

## Znane ograniczenia

- Brak sumy MD5 artefaktu: sonda działa na Vite dev server z drzewa `gra`; identyfikacja kodu = hash drzewa git (podany wyżej), nie MD5 dist.
- Stary `measure-auto.cjs` (bitwa-duza) ma twardą ścieżkę do `/home/user/vb-bmeas-cand/` i nie jest powtarzalny po usunięciu kopii; zachowany jako zapis, nie używany w K4.
