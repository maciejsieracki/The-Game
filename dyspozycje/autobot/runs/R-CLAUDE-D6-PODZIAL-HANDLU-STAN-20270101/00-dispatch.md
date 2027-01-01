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

## Dopisek D6 po rundzie 2 (decyzja działu)
- Luki K1 z aneksu (komendy mostu -> D3, panel -> D2, AI allocation -> D6-2/3, migracja zapisów web, podgląd) są poza zakresem tego
  tematu; integracja bez nich jest przyjęta.
- Czerwony test slow p6_d4_start_city_names::session_start_city_names_match_web jest czerwony także na bazie 1e1dcfc23f: nie należy
  do tematu; K4 ocenia się bez niego (zgłoszony orkiestratorowi).

## Dopisek D6 po rundzie 4 (decyzja działu)
L-1 (luksus podziału w szczęściu / order lane) należy do D6-34 PORZADEK-W-TURZE; tura sesji nie buduje OrderLaneCtx.
Test start_city_names naprawiony na nowszym wip. Temat idzie do integracji.
