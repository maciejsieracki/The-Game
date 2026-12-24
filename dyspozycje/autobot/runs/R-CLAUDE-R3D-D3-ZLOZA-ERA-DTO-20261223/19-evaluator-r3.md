# EVALUATOR r3: R-CLAUDE-R3D-D3-ZLOZA-ERA-DTO-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-ZLOZA-ERA-DTO-20261223
GOAL: DTO render_session ujawnia na mapie dokładnie te złoża, które web pokazuje na mapie, czyli według epoki fotela głównego.

Wszystkie sześć kryteriów jest spełnionych i nie ma wady do naprawy na gałęzi. Integracja ma jeden warunek: po scaleniu z wip test renderera `view_frame_objects.rs` nie kompiluje się bez jednego dopisanego wiersza (niżej, „Scalenie z wip").

Oceniono f721e603f (kod: 95a17c4fa) we własnym worktree.

## Zakres

- Diff od bazy 3ee3b5434: 29 plików, przeczytany kod i testy. Wszystkie w allowliście z rozszerzeniem rundy 3. `gra/` nietknięte.
- W `renderer/src` są tylko komentarze i dopuszczony wiersz `zloze_ukryte: None`.
- `git diff --check`: jedna spacja w cytowanej łatce w raporcie 14 (wiersz 86), nie w kodzie.

## Kryteria końca

| Kryterium | Pomiar | Wynik |
|---|---|---|
| K1 tabela reguły | Porównana z pinem: deposit-era.ts, main.ts:3096, :3213, :3241, resource-access.ts `hexHiddenDepositHint`, inca-llama-seed.ts. Zgodna | PRAWDA |
| K2 jedna reguła | `visible_zloze` i `hidden_deposit_hint` wołają to samo `is_deposit_visible` z tą samą epoką; renderer bez kopii | PRAWDA |
| K3 epoka fotela głównego | Test dwóch foteli: epoki 1/3, 2/3, 3/1, 3/2, oba fotele widzą zestaw fotela głównego. Test client przechodzi silnik -> most -> renderer z pustym `zloze_hidden` | PRAWDA |
| K4 inni odbiorcy | Panel kafla pokazuje podpowiedź z silnika, pod pełną mgłą nic. Plony, budowa i dostęp do zasobów czytają surowy model | PRAWDA |
| K5 brak wycieku | `zlozeUkryte` podaje nazwę ukrytego złoża, ale web też ją pokazuje w tooltipie | PRAWDA |
| K6 mutacje, rozmiar, drut | Mutacje czerwone; compact 341 817 B przy limicie 500 000 B; bridge_contract 34/34; pole tylko dodane | PRAWDA |

## Zadania rundy 3

- **Fotel główny.** `HUMAN_OWNER_ID = 1` (turn_war_inputs.rs:82) odpowiada webowemu ownerowi 0. W webie `overlayDepositEra` zawsze dostaje `player.era`, a tooltip `currentEra: player.era`. W ciele `switchActiveHuman` nie ma przypisania tej epoki.
- **Fotel główny odpadł lub go nie ma.** Opisane w kodzie i pokryte testem. Kod produkcyjny silnika nie usuwa wpisów z `state.players`; jedyne `retain` jest w teście mostu.
- **Lama.** Posiew w webie pomija heksy ze `zloze` i na pinie nikt go nie woła. Brak zmiany w kodzie jest uzasadniony.
- **Komentarze.** Mówią o epoce fotela głównego, nie patrzącego.

## ZMIANY/COMMIT

Brak zmian Evaluatora w kodzie, bez commita. Ten raport jest w worktree tematu nieśledzony.

## TESTY

Na f721e603f:

| Bramka | Wynik |
|---|---|
| engine --lib | 241/241 |
| bridge_contract | 34/34 |
| p4_1b_map_view / p4_364_dto_bridge / p4_364_render_frame | 12/12, 5/5, 52/52 |
| view-model | wszystkie zielone |
| client | wszystkie zielone (7, 1, 33, 13, 40, 7) |
| renderer bez gpu | 811/811 |
| src-tauri --lib | 22/22 |
| front: hexInfoPanel + renderPayload | 18/18 |
| front: pełny zestaw `*.test.mjs` | 218/218 |
| tsc, `npm run check` | czyste |
| clippy `-D warnings`: engine, view-model, renderer (domyślnie i ze wszystkimi cechami) | czyste |
| clippy client | czerwony poza zmianą: MSRV i nieużyte importy w save_load_client.rs:17, engine_bridge_renderer.rs:23 |
| rustfmt zmienionych plików Rust | czysty |

Mutacje własne (cofnięte z kopii pliku):

| Mutacja | Wynik |
|---|---|
| Epoka patrzącego zamiast fotela głównego | 2 czerwone |
| Surowe `zloze` | 4 czerwone |
| Pominięte `zlozeMinEra` heksa | 4 czerwone |
| Panel bez wiersza podpowiedzi | 1 czerwony |

Nie uruchomiono: testów renderera wymagających gpu (tylko kompilacja w clippy), harnessów DOM, aplikacji Tauri (zakaz).

## Scalenie z wip

- Ostatni wip 248ef96f414b166d36d567ced7c9108619efd2ce: `git merge-tree` kod 0, brak konfliktów, drzewo ba8cace94dd6bb948dbd846ce10ca2ce68408289.
- Pełna próba na drzewie z wcześniejszym wip d6bc5bf387d21ff5df03368ddb8072eaf709aec3 (też bez konfliktów, drzewo c67faa145a66fa37038b1ed55e4a096b290c315f):
  - **bez poprawki:** `error[E0063]: missing field zloze_ukryte`, view_frame_objects.rs:59;
  - **z poprawką:** view_frame_objects 1 zielony i 1 pominięty, clippy renderera ze wszystkimi cechami czyste, bridge_contract 34/34, p4_364_render_frame 52/52, client zielony, src-tauri --lib 24/24, compact 350 756 B, front 290/290, tsc i `npm run check` czyste.
- Między tymi dwoma wip pola brakuje nadal tylko w `view_frame_objects.rs`. Na 248ef96f4 sprawdziłem konflikty i listę literałów `HexDynDto`, bez uruchamiania testów.

Poprawka przy integracji, w view_frame_objects.rs po wierszu 64 (`zloze: None,`):

```diff
                 zloze: None,
+                zloze_ukryte: None,
```

Tego pliku nie ma na gałęzi tematu, więc nie jest to praca dla Obrony. Scalenie bez tego wiersza zepsuje kompilację testów renderera na wip.

## UWAGI

- Epoka w silniku jest stała przez całą partię (`owner_era_facts`). W grze zaczętej w Kamieniu metale zostaną ukryte, dopóki silnik nie zacznie awansować epok (D3-30). Różne epoki foteli sprawdza więc tylko test, przez publiczne `build_render_frame_with_deposit_facts`.
- Raport operatora r1 pomija dwa miejsca, w których web przypisuje `overlayDepositEra` (main.ts:14037 i :45205). Oba biorą `player.era`, więc reguła się nie zmienia.
- Twierdzenia operatora, że okno 3D nie rysuje jeszcze złóż, w tej rundzie osobno nie sprawdzałem.

BLOKADY: brak; przy integracji konieczny jeden wiersz w view_frame_objects.rs
RUNDY: 3/5
NASTĘPNY KROK: Final Control z własnym pomiarem merge-tree
DEPLOY/PUSH: NIE WYKONANO
