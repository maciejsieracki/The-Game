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
