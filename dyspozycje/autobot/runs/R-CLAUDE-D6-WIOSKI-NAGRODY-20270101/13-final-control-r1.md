STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-WIOSKI-NAGRODY-20270101 (D6-111)
GOAL: Port wykonuje nagrody z wiosek 1:1 jak web (pin 07d2fbd72: gra/src/game/villageRewards.ts, gra/src/main.ts ~31794-31972 checkVillageRewardAt).
Ta runda: ocena etapu częściowego. Temat NIE jest zamknięty (K1, K2, K3 niespełnione; K4 spełnione po pomiarze FC).

ZMIANY/COMMIT:
- Zakres zbadany: 18e4f4b3c2 (HEAD, po obronie r1), worktree detach, usunięty po pracy. Merge-base z wip 72f2815d74.
- Zmiany względem 72f2815d74 (5 plików, wszystkie w allowliście): rust-port/engine/src/domain/village_rewards.rs (nowy), rust-port/engine/src/domain/mod.rs (+1), rust-port/engine/tests/village_rewards_web_vectors.rs, dyspozycje/autobot/runs/R-CLAUDE-D6-WIOSKI-NAGRODY-20270101/00-dispatch.md, 10-operator-r1.md.
- gra/ : 0 zmienionych plików. git diff --check 72f2815d74..18e4f4b3c2: OK.
- Obrona 18e4f4b3c2 vs dafec4f4bd: zmieniony tylko test village_rewards_web_vectors.rs (16 dodanych, 10 usuniętych linii), kod portu nietknięty.

TESTY (pomiary FC na 18e4f4b3c2):
- cargo test -j 2 --test suite_g06 village_rewards: 8 passed, 0 failed, EXIT 0.
- Mutacja FC (tymczasowa, cofnięta git checkout): w village_rewards.rs wyłączony warunek `!can_unit_occupy_city_hex(...)` -> suite_g06 village_rewards nadal 8 passed. Potwierdza zarzut 2.
- cargo clippy -j 2 --lib --tests -- -D warnings: EXIT 0, czysto.
- cargo test -j 2 --test bridge_contract: 70 passed, 0 failed, EXIT 0.
- cargo test -j 2 (pełne testy civ-engine): EXIT 0, 52 binarek test result, 6015 passed, 0 failed.
- Operator: rustfmt --check na zmienionych plikach OK (nie powtarzano).
- Nie uruchomiono natywnej aplikacji Tauri, npm ci nie było potrzebne. Target CARGO usunięty.

KRYTERIA KONCA (K1 z dispatchu i dopisków rund; pomiar na 18e4f4b3c2):
| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: tabela web -> port (plik:linia na pinie), także AI i hot-seat; luki jawne | Nagłówek testu wymienia G1-G10 jako luki (plik:linia). Brak portu checkVillageRewardAt: git grep checkVillageRewardAt w rust-port/src-tauri trafia wyłącznie w komentarze i gen.mjs/vectors.json (village_rewards.rs:14, village_rewards_web_vectors.rs:16). Brak tabeli ścieżek AI/hot-seat jako osobnego artefaktu. | NIESPEŁNIONE (częściowo: tylko funkcje czyste i spawn) |
| K2: ta sama sekwencja losowania co web (ziarno, kolejność RNG), pomiar uruchomionym kodem web | Pin: gra/src/main.ts:31853 `pickVillageReward(Math.random(), ...)`, :31926 `Math.random().toString(36)` dla id jednostki; gra/src/game/villageRewards.ts:133 `villageGoldAmount(era, rand = Math.random)`. Brak wstrzyknięcia RNG po stronie web i brak pomiaru sekwencji całej nagrody. Zgodne z operatorem. | NIESPEŁNIONE |
| K3: zapis i wczytanie (zebrana wioska nie wraca), testy czerwieniejące przed poprawką, playable.rs ~510 NOT_IMPLEMENTED usunięte | git grep 18e4f4b3c2: rust-port/engine/src/domain/playable.rs:510 nadal `villageRewardsEnabled:NOT_IMPLEMENTED`; lootedVillageHexKeys wyłącznie w komentarzu village_rewards.rs:13; brak zdejmowania wioski z mapy (playable_movement.rs:71 wg operatora). | NIESPEŁNIONE |
| K4: pełne testy silnika, clippy, bridge_contract, szybkie bramki zielone | Pełne testy civ-engine: 6015 passed, 0 failed (EXIT 0). clippy -D warnings: EXIT 0. bridge_contract: 70 passed. Szybkie bramki (nie wymienione osobno w dispatchu) nie mierzone przez FC. | SPEŁNIONE dla pomiarów FC (pełne testy, clippy, bridge_contract); "szybkie bramki" niezmierzone |

Kryteria niemierzalne w tej rundzie: brak pomiaru "szybkich bramek" (dispatch nie podaje ich polecenia). Ponadto K1 i K2 zawierają zakres nieobjęty tą rundą (pełny mapping AI/hot-seat, sekwencja RNG po stronie web), którego nie da się zmierzyć bez wpięcia i pomiaru w rundzie 2.

ZARZUTY:
1. NAPRAW (już w 18e4f4b3c2). Zarzut dotyczył stanu dafec4f4bd: tam nagłówek zawierał "there is no pick, gold, spawn or exclusion function in the port", "The port has no spawn function yet" oraz odwołanie do 16-obrona-r2.md. W 18e4f4b3c2 te zdania są usunięte (git show dafec4f4bd:...village_rewards_web_vectors.rs linie 16, 21-22, 27 vs obecne linie 16-27). Obecny nagłówek: funkcje czyste i spawn są na kodzie portu (port_functions_match_web_vectors, pętla spawn), brak wpięcia w grę, luki G1-G10. Nie znaleziono odwołania do 16-obrona-r2.md w 18e4f4b3c2 (git grep). Nie wymaga poprawki.
2. NAPRAW w rundzie 2 (zarzut prawdziwy, luka zadeklarowana w nagłówku G10). Potwierdzone: gen.mjs:192 `cities: []`; vectors.json nie zawiera klucza "cities" w żadnym wektorze; tymczasowe wyłączenie warunku can_unit_occupy_city_hex (village_rewards.rs:153) nie zmienia wyniku 8 testów. Nie jest to defekt tej rundy ponad zadeklarowaną lukę, ale oczekiwana poprawka (wektor z miastem z gen.mjs albo osobny test oznaczony jako niezależny od wektorów web) jest wymagana w rundzie 2 przed zamknięciem K1.

BLOKADY:
- K1 niespełnione: brak portu checkVillageRewardAt, brak tabeli ścieżek AI i hot-seat, luki G1-G10 jawne.
- K2 niespełnione: brak wstrzyknięcia RNG po stronie web i brak pomiaru sekwencji losowania.
- K3 niespełnione: brak zapisu lootedVillageHexKeys, brak zdejmowania wioski, NOT_IMPLEMENTED w playable.rs:510.
- Zarzut 2 (G10) do wykonania w rundzie 2.

RUNDY: 1/10 (runda bieżąca zakończona oceną FC; temat otwarty).
NASTĘPNY KROK: Runda 2 — operator: (a) wpięcie stanu wiosek (zdjęcie przy wejściu, zapis zlupionych heksów), (b) checkVillageRewardAt na ścieżkach G4-G9 z wstrzykniętym RNG oraz decyzja, czy AI i hot-seat wchodzą w ten temat, czy osobny temat, (c) usunięcie NOT_IMPLEMENTED dopiero po testach czerwieniejących, (d) wektor z miastem dla G10, (e) pomiar sekwencji RNG po stronie web (K2). Bramka: Evaluator, potem Final Control przy zamykaniu tematu.
DEPLOY/PUSH: NIE WYKONANO

ROZSTRZYGNIĘCIA:
1. NAPRAW (naprawione w 18e4f4b3c2).
2. NAPRAW w rundzie 2.
Werdykt: PASS-WITH-NOTES (etap częściowy; temat nie zamknięty). defenseNeeded=false: żadna uwaga nie wymaga poprawki przed kolejną rundą poza już zadeklarowanym planem rundy 2.
