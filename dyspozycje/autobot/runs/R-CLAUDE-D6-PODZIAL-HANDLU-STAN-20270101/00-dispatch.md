# R-CLAUDE-D6-PODZIAL-HANDLU-STAN-20270101 (D6-105)

DOMAIN: GAME. Baza: wip 1e1dcfc23f (zawiera D6-104). Worktree d6-handel, gałąź claude-wip/d6-handel. Od orkiestratora (zgłosił D3-40).

## GOAL
Podział handlu i Pracy w stanie sesji jak web (pin 07d2fbd72: gra/src game/empire-handel-split.ts, game/cities.ts, main.ts ~30890-30930
i to, co czyta ekonomia tury): pola w PlayableCity/PlayableState tam, gdzie trzyma je web (domyślne dla starych zapisów), wpięcie
w wejścia ekonomii i turę ekonomii 1:1. Komendy mostu robi D3, panel D2 — nie robić.

## Kryteria końca
- K1: tabela web -> port dla każdego pola i miejsca czytającego (plik:linia na pinie); luki jawne.
- K2: tura ekonomii używa podziału ze stanu; porównanie z uruchomionym webem (jak tests/p6_ekonomia_vectors/gen-ekonomia.mjs) dla
  co najmniej: domyślny podział, podział imperium zmieniony, wyjątek miasta. Testy czerwienieją przed zmianą.
- K3: zapis i wczytanie zachowują pola; stary zapis bez pól wczytuje się z domyślnymi.
- K4: pełne testy silnika, clippy, bridge_contract, szybkie bramki (tools/bramki-przed-push.mjs --base origin/rust-port-wip/civ3-claude-20261220).

## Allowlista
rust-port/engine/src/** (bez mapgen i render_frame), rust-port/engine/tests/**, rust-port/engine/Cargo.toml (generate.py), ten katalog runu. Zakaz gra/.
