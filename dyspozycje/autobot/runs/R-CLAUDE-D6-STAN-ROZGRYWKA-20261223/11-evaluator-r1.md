# 11 — Evaluator r1

STATUS: FAIL (zarzuty do Obrony; główne ustalenia o stanie silnika potwierdzone, niespełnione K2)
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-D6-STAN-ROZGRYWKA-20261223
GOAL: Istnieje sprawdzony raport stanu rozgrywki w silniku Rust (rust-port/engine na 5aa0efdb9) względem webu (pin 07d2fbd72): co jest zrobione, co otwarte i jakie są luki dla pozycji 2-20 działu D6, każda z dowodem plik:linia po obu stronach.

Skróty: `D/` = `rust-port/engine/src/domain/`, `W/` = `gra/src/` na pinie.

## 1. Zarzuty

**Z1. Niepełna lista scaleń (K2). Waga: wysoka.**
Miejsce: 10b §8; 10a §2.
K2 wymaga potwierdzenia commitem dla `TURA-AI-*` i `SESJA-*`. Z `SESJA-*` jest tylko SESJA-MAPA-A, a w 10a brakuje pierwszych dwóch części tury AI. Wszystkie poniższe są na liście `git log 5aa0efdb9`:
- SESJA-AI-A `060f3412`, B `31fe0488`, B2-A `566852b1`, B2-B `4962e513`, C-ROZPOZNANIE `11de8fae`, C-A `c8e15b61`, SESJA-AI-ROZPOZNANIE `65d73863`;
- TURA-AI-A `d9776506`, TURA-AI-B `5b2b3a4c`, TURA-AI-ROZPOZNANIE `fd760eb4`.

**Z2. Temat 16a (repin danych) nie jest mały ani niezależny. Waga: wysoka.**
Miejsce: 10c §5 poz. 16 (16a) i §6 pkt 1 („małe, niezależne”).
- Bajty `units.json` są przypięte do wektora webowego: `rust-port/engine/tests/p6_1d_civ_bonuses.rs:161` porównuje `dataFnv.units`. Policzone: plik Rust `5049afb95122976d` (zgodny z wektorem), plik z pinu `642eb20f6bd9e320`. Po repinie ten test będzie czerwony, dopóki wektor nie zostanie odnowiony.
- ECHO G3 właściciela mówi: „wektory webowe bez regeneracji” (REJESTR-RUST.md:4196 na `claude/rust-sivvrn`). ECHO padło w kontekście DATA-ID, więc trzeba rozstrzygnąć, czy obejmuje repin. Raport 10c nie wymienia ani testu, ani G3, a 10b §5 pkt 3 traktuje G3 jako rozstrzygnięte.
- W tabeli 10c temat 16a ma wielkość M, a w §6 jest „mały”.
Oczekiwane: zależność od G3, test w plikach tematu, kandydat do decyzji, poprawiona kolejność.

**Z3. Pomylone dwa klucze kontaktu dyplomatycznego. Waga: średnia.**
Miejsce: 10a §3 pkt 6 i §6 Z5.
Raport opisuje jeden klucz `diplomaticallyDiscoveredOwners`, który „planista rozumie”. To dwa różne stany:

| Stan | Czyta w Rust | Zapis web | Producent web |
|---|---|---|---|
| `diplomaticContactEstablished` | planista, `D/ai_turn_core/overlays.rs:24`, `:28-50` | W/main.ts:37307 | W/main.ts:13301, 13325, 22559, 23497, 42040 |
| `diplomaticallyDiscoveredOwners` | faza wojny, `D/turn_war_pipeline.rs:232-238` | W/main.ts:37311 | W/main.ts:22528 |

Prawdą pozostaje, że faza wojny nie rozumie formatu par. Skutek błędu: B4-E w obecnym opisie dałby producenta tylko jednego z dwóch stanów.

**Z4. Sprzeczne ustalenia, czy ekonomia miast należy do pozycji 17. Waga: średnia.**
Miejsce: 10b §6 („brak na liście 20 zadań”) i §4 kol. 13 („wymaga osobnego tematu”); 10a §3 („osobny temat ekonomii tury”); 10c §5 (17c–17f planuje ją w poz. 17).
Oczekiwane: jedno ustalenie. Od niego zależą części pozycji 3, 6, 18 i 20.

**Z5. Te same tematy zaplanowane dwa razy, bez odsyłaczy i z różnymi zależnościami. Waga: średnia.**
Miejsce: 10a §3 (B4-A do B4-G), 10c §5 (poz. 16 i 19) i §6.

| 10a | 10c | Rozbieżność |
|---|---|---|
| B4-A | 19a | brak odsyłacza |
| B4-C, zależy od B4-A | 16c | 10c nie podaje zależności |
| B4-D, 250-400 linii | 16d, M/L (300 do ponad 800) | inna wielkość |
| B4-F, zależy od B4-A i B4-E | 19c | 10c nie podaje zależności od kontaktu, a producenta kontaktu nie planuje |
| B4-G | 19d, 19e, 19f | inny podział |
| decyzja P2 | decyzja P1 | to samo pytanie pod dwoma numerami |

Limit miast AI jest w 10a (B4-B) i w 10b §6. Oczekiwane: jeden właściciel i jedno ID na temat oraz jedna wspólna kolejność.

**Z6. Dwie luki opisane jako działające, choć dziś nie mają skutku w grze. Waga: średnia.**
- 10b §2 poz. 5 i ADV-B1: koszt budynków AI to „realna luka”. Różnica w kodzie jest prawdziwa (`D/ai_turn_exec.rs:405-410`), ale kolejki budynków się nie posuwają (10c §2: `advance_production` bez wołającego), więc koszt niczego nie zmienia do czasu 17e.
- 10b §6 „AI zakłada miasta bez limitu” i 10a B4-B „zależności: brak”: brak limitu w kodzie jest prawdziwy, ale AI nie założy drugiego miasta. Źródło musi mieć ludność co najmniej 3 (`D/ai_turn_exec.rs:26-28`, `:262-267`), miasta startują z 1 (`D/playable.rs:461`), a ludność nie rośnie. W moim biegu po 40 turach było nadal 35 miast.
Oczekiwane: dopisać brak skutku dziś i zależność od ekonomii miast.

**Z7. Nieprecyzyjna wartość ataku Falangi. Waga: niska.**
Miejsce: 10c §3, wiersz 1 („atak 5 zamiast 7”).
To pole `meleeAttack` (5 → 7). Pole `Atak` ma 6 → 7. Pominięto też „Bonus vs Spearman %” 0 → 30. Podać nazwy pól.

**Z8. Pominięte różnice w `econ-params.json`. Waga: niska.**
Miejsce: 10c §3 i temat 17a.
Rust ma nadal `ai_rush_jednostka_rezerwa_zlota` i `ai_rush_jednostka_max_na_ture`, których pin już nie ma. Struktura w `rust-port/engine/src/data/economy_society.rs:310-313` ich wymaga, więc repin 17a wymaga też zmiany parsera, a nie tylko „`data/`, testy”.

**Z9. Pozycje 10 i 11 bez dowodu plik:linia w kodzie po obu stronach (K1). Waga: niska.**
Miejsce: 10b §1 i §3. Są tylko odwołania do dokumentów. Wystarczy wskazać miejsce formatu zapisu w Rust i w webie albo jawnie wpisać „nie dotyczy”.

## 2. Potwierdzone samodzielnie

| Twierdzenie | Wynik |
|---|---|
| Wojna z hamulca nie ustawia relacji `War` | POTWIERDZONE w kodzie i testem (sekcja 3); web ustawia ją w W/main.ts:11700-11713 |
| `DeclareWar` odrzucany; `declare_war_by_player` bez wołającego; rozejm wymaga metadanych | POTWIERDZONE: `bridge.rs:1661`, `D/turn_war_dipl_steps.rs:751-766` |
| `advance_turn` nie liczy ekonomii, produkcji ani wzrostu | POTWIERDZONE: `D/playable.rs:2269-2404` |
| `victoryMode` ignorowany | POTWIERDZONE: `D/playable.rs:2734`, W/main.ts:43479 |
| Miasta-państwa powstają mimo `off` | POTWIERDZONE w kodzie (`D/start_found.rs:62-69`, `D/playable.rs:1564`, W/main.ts:44436) i testem |
| Koszt budynków AI bez tempa | POTWIERDZONE w kodzie, W/main.ts:42772-42781; skutek: Z6 |
| Brak limitu miast AI | POTWIERDZONE w kodzie, W/main.ts:42565, W/game/cities.ts:1316-1327; skutek: Z6 |
| Barbarzyńcy niepodłączeni | POTWIERDZONE: brak `barbarians::` poza modułem w `engine/src` i `src-tauri/src`; `barbarians_level` tylko w definicji i wartości domyślnej |
| Dane: 18 plików identycznych, 11 różnych | POTWIERDZONE porównaniem bajtów; 52 pola w `units.json` i 53 wpisy w `ai-params.json` też się zgadzają |
| Szturm, atak na człowieka i D-ZMA-7 odłożone | POTWIERDZONE: `D/ai_turn_attack.rs:474`, `:492`, `D/city_capture_apply.rs:1528-1532` |
| Plony pomijają rzekę i złoże | POTWIERDZONE: `D/tile_yield_view.rs:131-140`, W/ui/hexContextTooltip.ts:262-271 |

Odwołania dodatkowe, wszystkie trafne:
- 10a: `D/siege_battle_apply.rs:1966`, `D/city_capture_apply.rs:608-611` i `:1709`, `D/barbarians.rs:172`, `:386`, `:424`, W/main.ts:17880, W/main.ts:10312, W/game/ai.ts:5397 i `:4640`.
- 10b: `D/playable.rs:148-151` i `:1794`, `D/turn_war_inputs.rs:830`, `D/playable_map_gen.rs:113-138` i `:156-165`, `bridge.rs:821-835` (78 wystąpień konstruktorów błędów), W/main.ts:37473-37475, front `newGameFlow.ts:313`, `:522-525`, `:1886`.
- 10c: `D/ai_turn_research.rs:414`, `D/siege_battle_adapter.rs:171`, `D/siege_battle_session.rs:217`, `D/playable_map_gen.rs:590`, `tests/data_compliance.rs:1-3`, W/game/auto-battle-power.ts:155.

Numery pytań (K3): Q64 i G3 mają źródło (`runs/R-CLAUDE-DTO-NAZWY-PLONY-ROZPOZNANIE-20261221/`, REJESTR-RUST.md:4196). Q46 i Q76 to tylko wzmianki. Q9, Q9-B, Q18 i Q41 w tym znaczeniu występują tylko w ZADANIA-DZIALOW.md; „Q9” w REJESTR-RUST.md dotyczy innego tematu. Zgodne z 10b §7.

Zakres diffu względem 5aa0efdb9: tylko katalog runu (4 pliki przed tym raportem). `git diff --check` czysty.

## 3. Test wojny AI

Osobny worktree na 5aa0efdb9, plik testowy poza repo tematu, nowa gra (ziarno 42), pierwsze miasto, 40 tur `advance_turn`, `advanced.cityStateDifficultyOverride = "off"`:

| Wariant | Pary w `brake_phase.at_war` | Relacje `War` |
|---|---|---|
| Relacje startowe bez zmian | 4: (1,9), (2,9), (9,16), (9,23) | 0 |
| Relacje wyzerowane ręcznie | kilkaset | 0 |

- Hamulec dochodzi do progu także przy zwykłych relacjach startowych. To zamyka punkt NIE_SPRAWDZONO z 10a §7, dla jednego ziarna.
- Mimo `off` plan startu miał 30 właścicieli w `typ_city_copy_owners` (razem 35 graczy i 35 miast).
- Ludność miast nie zmieniła się przez 40 tur.

Worktree i katalog target usunięte.

## 4. NIE_ZMIERZONO
- Przeliczenie 480 kosztów badań (10c poz. 18) i pełna lista modułów „bez śladu w Rust” (10c §4).
- Piny wektorów w tabeli 10c §4.
- Pełny zestaw testów silnika i bieg aplikacji.

ZMIANY: tylko ten plik
COMMIT: brak
TESTY: `cargo test --locked --test ev_war` (test tymczasowy): 1 passed w obu wariantach; `git diff --check` czysty
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Obrona r1 (Z1–Z9)
DEPLOY/PUSH: NIE WYKONANO
