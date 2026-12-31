# 15 EVALUATOR r2 — R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224 (pozycja 38 D6, część A)
GOAL: zweryfikować rundę 2 (commit f28546add, gałąź claude-wip/d6-marsz-bitwa): marsz z atakiem otwiera bitwę w polu jak web (pin 07d2fbd72), a gracz rozstrzyga ją automatycznie z tym samym skutkiem na mapie; kryteria K1–K8 z dispatchu i dopisków.
ZMIANY/COMMIT: Evaluator nie zmienił kodu i niczego nie commitował. Oceniany commit: f28546add (raport operatora r2 na 8f0e24d65). Zakres tematu to 12 commitów pierwszej linii 1588fe7f0..f28546add, z czego scalenie wip 5caf8a14e wnosi około 1157 plików spoza tematu (zgodnie z dopiskiem, nie jest zmianą tematu). Zmiany tematu (bez scalonego wip) mieszczą się w allowliście: rust-port/engine/src/bridge.rs, domain/* (bez render_frame, view DTO, mapgen), tests/* (p6_marsz_bitwa*, bridge_contract.rs, p4_1h_move_q6.rs, r3d_ruch_sciezka_kontrakt.rs, suites/generate.py i wygenerowane g08–g12), bridgeTypes.ts, bridgeTypes.typetest.ts, commands.ts (tylko typy), dyspozycje/autobot/runs/R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224/**. Brak zmian w gra/, render, mapgen, gpu3d, WERSJE.md. Nowe komendy ResolveFieldBattle i CancelFieldBattle dopisane na końcu COMMAND_KINDS (indeksy 34 i 35). Brak nowych użyć Forest w kodzie tematu. Repo po ocenie: worktree Evaluatora usunięty, katalog .target tematu usunięty, bez zmian w gałęzi.

TESTY (Evaluator, świeży worktree na f28546add):
- Wektory K3 odtworzone z kodu pinu 07d2fbd72 (git archive pinu do katalogu poza repo, esbuild z worktree tematu, tylko do odczytu): k3.json identyczny bajt w bajt (24561 B).
- `python3 rust-port/engine/tests/suites/generate.py --check`: OK.
- `cargo +1.100.1 test --locked --test suite_g08 p6_marsz_bitwa`: 26 passed, 0 failed.
- `cargo +1.100.1 test --locked --no-fail-fast` (silnik, pełny): passed 5753, failed 0, ignored 8, EXIT 0.
- `cargo +1.100.1 clippy --locked --all-targets -- -D warnings`: EXIT 0. `cargo +1.100.1 fmt --check`: EXIT 0. `git diff --check 8f0e24d65 HEAD`: EXIT 0.
- MSRV `cargo +1.88.0 check --locked` w civ-view-model, civ-i18n, civ-client: EXIT 0 każdy.
- frontend-v2: `tsc --noEmit`: EXIT 0; `node src/i18n/i18n.test.mjs`: EXIT 0.
- `node tools/i18n/check-new-code-en.mjs --base 59b222ed952bec5f4e0e6cab7670b2ba8716edf4 --head HEAD --mode error`: 0 trafień blokujących, 36 ostrzeżeń (nieblokujące).
- Mutacja w worktree Evaluatora (cofnięta, plik przywrócony): usunięty warunek dojścia w `attack_pending` (playable_movement.rs:754-763). Wynik: 26/26 testów p6 zielone; w suite z r3d (suite_g12) 2 testy czerwone (r3d_ruch_sciezka_kontrakt). Patrz ustalenie 1.

NIE ZMIERZONO przez Evaluatora: pełny `node tools/bramki-przed-push.mjs`, frontend-v2-testy-node, bridge-contract-cjs, client-clippy, src-tauri-clippy, MSRV civ-desktop (src-tauri), toolchain 1.97.0, czerwień K1 na bazie 59b222ed (ustalenie 2).

KRYTERIA (wynik weryfikacji):
- K1: zgodne z pinem. `tryLaunchMarchAttack` (main.ts:31132-31143) sprawdza widoczność, dystans <= 1, potem `clearPlannedMarch(force)` i `openPlayerMapUnitAttack`. Odmowa przy ukrytym celu w `planMarchTo` (main.ts:31248-31251, `return false`) zgodna z portem. Testy: ukryty cel przy rozkazie (odrzucony bez zmiany stanu), widoczny cel w zasięgu (bitwa otwarta, plan skasowany), nieistniejący cel (brak bitwy). Luka: przypadek "dalej niż 1" po dojściu nie jest testowany (ustalenie 1). Czerwień na bazie nie zmierzona (ustalenie 2).
- K2: dane bitwy są w serializacji PlayableState (pole `fieldBattle`, addytywne, pomijane gdy brak) i testowane (k2_battle_data_in_state_dto_is_additive). Miasto na heksie odrzucane przed zmianą stanu (K8 pkt 3, linia webu). Fort +100% i posterunek +50% oraz mnożnik trudności przypięte testami. Zaokrętowanie: brak pola w PlayableUnit, udokumentowane w K8 pkt 2, zgodnie z warunkiem K2.
- K3: komenda ResolveFieldBattle istnieje. `resolve_auto_battle_by_power` testowany względem wektorów webu (70 przypadków: zwycięzca, straty, upset, rngCalls). Licznik `field_battles_resolved` w stanie i w zapisie (DEC-5). Wektory regenerują się bit w bit z pinu.
- K4: web `onCancel` = `hidePreBattle()` (main.ts:33630). `hidePreBattle` (ui/preBattle.ts:277-288) tylko zdejmuje overlay, klawiaturę, scrim, muzykę i HUD, bez zmiany stanu gry. Port: CancelFieldBattle zdejmuje sesję bez zmiany stanu; test k4_cancel_closes_window_without_state_change zgodny.
- K5: okno modalne (preBattle.ts:268 pushOverlay). Zapis dozwolony (main.ts:33632, doQuickSave(false)). Odrzucane przy oknie: move, select, cancel plan, advance_turn, add_player, found_first_city, StartSiegeStorm i ustawiacze skarbca. Testy k5_* zielone.
- K6: kod war_consent_required, stan bez zmian (plan_march_to pracuje na kopii). Test k6 zielony.
- K7: zmiana testu p4_1h (cel_wrog_ukryty_przy_rozkazie_jest_odrzucany) uzasadniona pinem (planMarchTo zwraca false dla ukrytego celu). Typy bridgeTypes/commands zgodne, tsc zielony.
- K8: lista odchyleń w nagłówku field_battle.rs. Punkty 1–15 przeczytane i zgodne z pinem i testami; punkty nie były sprawdzane pojedynczo co do linii.

BLOKADY: brak blokad zmieniających zachowanie względem webu. Braki dowodowe opisane w ustaleniach 1–3.

RUNDY: 2/5 (ocena Evaluatora r2).

NASTĘPNY KROK: Obrona r2 usuwa ustalenia 1–3 na tym samym ID i gałęzi, potem Final Control r2.

DEPLOY/PUSH: NIE WYKONANO

USTALENIA DO NAPRAWY:
1. rust-port/engine/src/domain/playable_movement.rs:754-763 (warunek `attack_pending`) oraz rust-port/engine/tests/p6_marsz_bitwa.rs:191-205 (`k1_target_farther_than_1_does_not_open_battle`). Test używa ruchu 0, więc segment się nie wykonuje i gałąź dystansu po dojściu nie jest sprawdzana. Mutacja usuwająca warunek przechodzi wszystkie 26 testów p6; łapie ją dopiero r3d w suite_g12. Poprawka: dodać test K1, w którym segment faktycznie się wykonuje (ruch > 0) i kończy się w odległości 2 od widocznego celu. Oczekiwane: brak bitwy, plan z celem zostaje, jednostka przesunięta. Opcjonalnie przypadek celu niewidocznego przy dojściu; jeśli go nie da się zbudować, zapisać to w raporcie.
2. Kryterium K1 "test czerwony na bazie" nie zmierzone (raport operatora: NIE ZMIERZONO). Baza 59b222ed nie ma modułu field_battle, więc testy nie kompilują się zamiast pokazywać czerwień zachowania. Poprawka: pokazać czerwień zachowania (np. harness testowy kompilujący się na bazie) albo oznaczyć kryterium jako niespełnione.
3. Bramki z dispatchu niewykonane: MSRV 1.88.0 dla civ-desktop (src-tauri), toolchain 1.97.0 oraz długie bramki (frontend-v2-testy-node, bridge-contract-cjs, client-clippy, src-tauri-clippy). Poprawka: uruchomić je albo wpisać każdą jako CI-pending, a nie jako zamkniętą.

UWAGI (nie blokują):
- Komunikaty statusu w kodzie tematu zostały przepisane na angielski (playable_movement.rs ok. linii 766: "Unit {unit_id} reached the attack target."; field_battle.rs, funkcje cancel_field_battle i resolve_field_battle_auto, ok. linii 343-410). Są widoczne dla gracza w polskim UI, a sąsiednie statusy silnika zostają po polsku. Decyzja dla Final Control lub właściciela: zostawić zgodnie z checkerem albo oznaczyć i18n-allow.
- Ziarno losowania bitwy w porcie jest deterministyczne (splitmix z tury, jednostek i licznika), a nie z RNG webu. Jest to udokumentowane w K8 pkt 8 i zgodne z DEC-5.
