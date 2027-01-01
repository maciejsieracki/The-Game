# R-CLAUDE-D6-WIOSKI-NAGRODY-20270101 (D6-111)

DOMAIN: GAME. Baza: wip 72f2815d74 (zawiera testy D5-154: rust-port/engine/tests/village_rewards_web_vectors*). Worktree d6-wioski,
gałąź claude-wip/d6-wioski.

## GOAL
Port wykonuje nagrody z wiosek 1:1 jak web (pin 07d2fbd72: gra/src villageRewards.ts, gra/src/main.ts ~31794-31972
checkVillageRewardAt i wszystko, co woła): wejście jednostki na wioskę we wszystkich ścieżkach ruchu, losowanie, złoto,
jednostka, wykluczenia, zniknięcie wioski, komunikat/zdarzenie.

## Kryteria końca
- K1: tabela web -> port (plik:linia na pinie), także dla AI i hot-seat tak jak web; rodzaje nagród bez odpowiednika w porcie jako jawne luki.
- K2: ta sama sekwencja losowania co web (ziarno i kolejność zużycia RNG), pomiar uruchomionym kodem web (git archive pinu).
- K3: zapis i wczytanie: zebrana wioska nie wraca; testy czerwienieją przed poprawką; playable.rs ~510 NOT_IMPLEMENTED usunięte.
- K4: pełne testy silnika, clippy, bridge_contract, szybkie bramki zielone.

## Allowlista
rust-port/engine/src/** (bez mapgen i render_frame), rust-port/engine/tests/**, rust-port/engine/Cargo.toml (generate.py),
src-tauri/frontend-v2/src/controller/bridgeTypes*.ts (tylko nowe pola), ten katalog runu. W bridge.rs tylko dodawać. Zakaz gra/.

## Dopisek D6 po rundzie 3 (decyzje działu; nic dla właściciela)
- K2: web losuje Math.random bez ziarna, więc identyczna sekwencja liczb nie jest wymaganiem. Wymagane: te same rozkłady i ta sama
  kolejność decyzji (kategoria, potem kwota/jednostka), strumień zapisywalny/deterministyczny w porcie jak dziś. Id jednostki poza kryterium.
- K3: test przez prawdziwą ścieżkę zapisu i wczytania (jeśli save_json jest cfg(not(test)), test w tests/ lub przez most save_game/load_game).
- Zakres jak web: AI (main.ts:42537), zwiadowca (43693), G7 (43644), awans epoki z nauki — w temacie; potem usunąć NOT_IMPLEMENTED.
  Hot-seat (D6-33), wykluczenie terytorialne (brak właściciela heksu w stanie) i komunikat UI: jawne luki z plikiem i linią.
- „Szybkie bramki” = node tools/bramki-przed-push.mjs --base origin/rust-port-wip/civ3-claude-20261220 --cel-cargo <target>.
