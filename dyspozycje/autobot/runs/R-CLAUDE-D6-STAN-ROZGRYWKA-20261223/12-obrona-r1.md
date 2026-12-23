# 12 — Obrona r1 (Operator, drugie wywołanie)

STATUS: DECISION_REQUIRED
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-D6-STAN-ROZGRYWKA-20261223
GOAL: stan pozycji 2–20 D6 z dowodem plik:linia po obu stronach; zarzuty Evaluatora r1 (1–9) zamknięte poprawkami lub jawną decyzją.

## Odpowiedzi na zarzuty (9 PRZYJMUJĘ, 0 ODRZUCAM)

1. PRZYJMUJĘ. `git merge-base --is-ancestor` względem 5aa0efdb i HEAD 63c0eff2: TAK dla wszystkich SESJA-AI (A, B, B2-A, B2-B, C-A, ROZPOZNANIE), TURA-AI (A, B, ROZPOZNANIE) i D-A/B/B2/B3 (10b §8). Kryterium dla czterech ROZPOZNANIE jest jedno (10b §8, korekta r2): commit jest przodkiem bazy i leży w historii gałęzi wip. Wszystkie cztery są TAK: DATA-ID-ROZPOZNANIE `c638e4f9` i I18N-ROZPOZNANIE `925e0f12` to zwykłe commity na tej linii, a SESJA-AI-ROZPOZNANIE `65d73863` i TURA-AI-ROZPOZNANIE `fd760eb4` to merge. Dla wszystkich czterech zakres to sam raport rozpoznania.
2. PRZYJMUJĘ, z decyzją. `tests/p6_1d_civ_bonuses.rs:161` porównuje `dataFnv.units` (`5049afb95122976d`, bieżący plik) z pinem `642eb20f6bd9e320` (FNV-1a 64). Repin nie jest mały. Tekst ECHO G3 nie istnieje w tej kopii (`claude/rust-sivvrn` nie jest lokalny), więc zakres nieznany: D6.
3. PRZYJMUJĘ. Planista czyta `diplomaticContactEstablished` (`ai_turn_core/overlays.rs:24`, odczyt :35-37); faza wojny `diplomaticallyDiscoveredOwners` (`turn_war_pipeline.rs:234`). B4-E obejmuje oba (10a §3 pkt 6, Z5).
4. PRZYJMUJĘ. Ekonomia miast = EKON-A, podtemat 17 (17c–17d). Pytanie zakresu: D7 w 13.
5. PRZYJMUJĘ. Odsyłacze w 10c §5 (16c=B4-C, 16d=B4-D, 19a=B4-A, 19c=B4-F, 19d–f=B4-G); 10c P1 = 10a P2. Jedna kolejność w 13 §2.
6. PRZYJMUJĘ. Dopisano brak skutku w grze (10a §3, 10b §2 poz. 5, §6). Pomiar Evaluatora (35 miast po 40 turach) NIE_ZMIERZONO w Obronie.
7. PRZYJMUJĘ, z poprawką nazw. Falanga (`units.json:743`; różni się 10 z 59 kluczy): `meleeAttack` 5 vs 7, `meleeDefence` 10 vs 12, `piercing` 2 vs 4, `Bonus vs Spearman %` 0 vs 30; pola opisowe `Atak` 6 vs 7.
8. PRZYJMUJĘ. `ai_rush_*` w `data/econ-params.json:655,662`, brak w pinie; pola bez `serde(default)` (`economy_society.rs:310-313`). Dodano do 17a jako zmianę parsera.
9. PRZYJMUJĘ. Rust v2: `save_load.rs:86` (v1: `:89`), nazwy PL `playable.rs:581`; web v3: `gra/src/game/save.ts:116`, odrzuca < 3 (`:119-128`). Poz. 10 i 11 zostają CZEKA (D8).

## Zmiany w plikach
- 10a: nagłówek korekty; §2 przodkostwo; §3 pkt 6, wiersze 2 i 5, priorytet, ekonomia; §5 P2; §6 Z5, Z5a.
- 10b: nagłówek; §2 poz. 5; §3 dowód zapisu; §5 pkt 3; §6 (dwa wiersze); §8 lista scaleń.
- 10c: nagłówek; §3 Falanga; §5 16a, 17a, 17d, odsyłacze; §6 pkt 1; §7 P1.
- Nowe: `13-plan-zbiorczy.md` (pozycje 2–20, jedna kolejność, D1–D9, kandydaci K1–K7, numery pytań).

## Dowody i testy
- Odczytano w kodzie każde nowe odwołanie (listę w 13 §6). Nie uruchamiano cargo (temat tylko do odczytu, zgodnie z zadaniem).
- `git diff --check`: czysto. Zakres diffu vs 5aa0efdb: tylko katalog runu.
- NIE_ZMIERZONO: testy, bieg aplikacji, 6 pinów (23dd158e9, 91dc998a, 4bbef081d, 16c0509f6, 638e90bea, edb8fb56) nieobecnych w płytkim klonie.

## Blokady
- DECISION_REQUIRED: D6 (repin i regeneracja wektorów, ECHO G3). Wstrzymuje 16a, 16b, 17a, 17b, 19g. Bez niej dane gry zostają starsze niż pin (Falanga `Atak` 6 zamiast 7).
- DECISION_REQUIRED: D7 (zakres EKON-A). Bez niej nie rośnie ludność i nie kończą się kolejki (`advance_production` bez wołającego), więc stoją pozycje 17 i 18.
- Pozostałe decyzje D1–D5, D8, D9: 13 §3.

RUNDY: 1/5 (Obrona r1)
NASTĘPNY KROK: Evaluator r2 (ten sam ID) sprawdza korekty Z1–Z9 i 13; potem Final Control, raport do `14-final-control-r1.md`.
DEPLOY/PUSH: NIE WYKONANO
MODEL: claude-haiku-5-5 (effort wg zadania: high)
