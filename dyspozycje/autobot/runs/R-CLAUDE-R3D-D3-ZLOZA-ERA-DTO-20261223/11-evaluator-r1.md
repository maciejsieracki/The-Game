# EVALUATOR r1: R-CLAUDE-R3D-D3-ZLOZA-ERA-DTO-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-ZLOZA-ERA-DTO-20261223
GOAL: DTO render_session ujawnia na mapie dokładnie te złoża, które web pokazuje patrzącemu graczowi w jego bieżącej epoce.

Cel dotyczący mapy jest spełniony. Nie ma wady do naprawy w allowliście. Kryterium 4 jest spełnione tylko częściowo: panel kafla nie pokazuje podpowiedzi o ukrytym złożu, którą daje web (N1). Naprawa wymaga plików spoza allowlisty, więc potrzebny jest osobny temat.

## ZMIANY/COMMIT

Oceniony commit: 95251404434b46518327a974ed531ffb4f992ee7, baza 3ee3b54341c29615ddc5485a54ec151070955978. Przeczytałem cały diff kodu: 9 plików, wszystkie w allowliście. W `renderer/src` i `view-model/src` zmieniły się tylko komentarze. `mapgen/**`, `bridge.rs`, `gpu3d/**` i `gra/` są nietknięte. Evaluator niczego nie zmienił w kodzie ani nie commitował.

## Kryteria

| # | Wynik | Dowód własny |
|---|---|---|
| 1 | PRAWDA | Porównałem deposit-era.ts:11-28 z pinu z `mapgen/params.rs`. Zgodne: metale, pierwszeństwo `zlozeMinEra`, węgiel nigdy, `''` jak brak złoża, domyślna epoka 1. Lama to inna reguła (main.ts:3102-3110), nietknięta. |
| 2 | PRAWDA | `visible_zloze_of` tylko przekłada pola i woła istniejące `visible_zloze` / `is_deposit_visible`. Renderer nie ma kopii reguły. |
| 3 | PRAWDA, z zastrzeżeniem | Test client idzie przez most, DTO i nakładki renderera, z pustym `zloze_hidden`. Epokę zmienia publiczne pole stanu, co dispatch dopuszcza. Test dwóch graczy wstrzykuje `OwnerEraFacts` do funkcji składającej ramkę, bo stan nie niesie epok per gracz. Nie jest to więc dowód z sesji. |
| 4 | CZĘŚCIOWO | Mapa, plony, podświetlenie budowy i dostęp do zasobów nie czytają `hexState.zloze`. Jedyny odczyt we froncie to hexInfoPanel.ts:130, patrz N1. |
| 5 | PRAWDA | `MapViewDto` nie ma pola złoża, a serializacja stanu usuwa `map.features` (bridge.rs:291). `nakladka` jest jawna także w webie. |
| 6 | PRAWDA | Mutacje i rozmiar niżej. Kształt drutu bez zmian. |

Epoka w webie: wszystkie przypisania `overlayDepositEra` biorą `player.era`, czyli fotel główny (main.ts:13713, :13771). `switchActiveHuman` (:13896-14035) jej nie zmienia; przypisanie :14037 leży już poza tą funkcją.

Okno 3D (U4 operatora): potwierdzone. `scene.rs` nie używa `SessionObjects` ani `MapObjectsLayer`. Poza rendererem nie ma ich żadnego wywołania w src-tauri ani client/src, więc okno nie rysuje dziś żadnych złóż.

## TESTY

Własny świeży worktree na ocenianym commicie:
- engine: --lib 241, bridge_contract 34, p4_1b_map_view 12, p4_364_dto_bridge 5, p4_364_render_frame 50, p6_m02_deposit_river 7; wszystkie zielone;
- client: 7, 1, 33, 13, 40, 7; wszystkie zielone;
- view-model: wszystkie zielone;
- renderer bez gpu, pełny zestaw: 811 testów zielonych, 0 czerwonych (operator uruchomił 3 pliki);
- src-tauri --lib, pełny: 22/22 (operator uruchomił 4). Mapa 168x120: compact 315 719 B przy limicie 500 000 B, zgodnie z raportem.

Mutacje (cofnięte):

| Mutacja | engine | client |
|---|---|---|
| M1 surowe `zloze` | 2 czerwone | czerwony |
| M2 pominięte `zlozeMinEra` heksa | 2 czerwone | zielony |
| M3 zawsze epoka fotela głównego | 1 czerwony | zielony |
| M4 epoka o 1 za wysoka (własna) | 2 czerwone | czerwony |

- Clippy `-D warnings`: engine, view-model, renderer czyste. client czerwony wyłącznie w plikach spoza diffu. Nowy `zloza_era_session.rs` jest czysty po wyłączeniu zastanego lintu MSRV z `bridge.rs:34`.
- Fmt: dryf tylko w dwóch zastanych plikach client spoza diffu.
- `git diff --check`: czysto.

Nie uruchomiono: renderera z cechą gpu (w rendererze zmieniły się tylko komentarze), testów frontu (front bez zmian), natywnej aplikacji (zakaz). Stanu PRZED nie odtwarzałem na bazie; mutacja M1 przywraca surowe `zloze` i daje ten sam czerwony wynik w teście client.

## UWAGI (bez Obrony w tej rundzie)

- **N1, panel kafla.** Web pokazuje dla ukrytego złoża „<nazwa> — ukryte (widoczne od epoki …)" (hexContextTooltip.ts:355, resource-access.ts:109-117). Panel portu pokazywał dotąd surowe id, a teraz nie pokazuje nic. Epoka w silniku jest statyczna, więc w grze od Kamienia potrwa to całą partię. Potrzebny osobny temat: producent podpowiedzi w silniku (`hex_hidden_deposit_hint` już istnieje) i jej odczyt we froncie. Operator opisał to uczciwie w U3.
- **N2, hot-seat (U1).** Port używa epoki patrzącego, a web zawsze epoki fotela głównego. To wymóg kryterium 3, nie błąd operatora, ale odstępstwo od pinu powinien potwierdzić orkiestrator. Dziś nie daje różnicy.
- **N3, statyczna epoka (U2).** `owner_era_facts` daje każdemu epokę startu. Metale odsłonią się w trakcie partii dopiero, gdy silnik zacznie awansować epoki.
- **N4, nieścisłości raportu operatora.** Lista przypisań epoki pomija main.ts:14037 i :45205. Opis clippy client pomija zastany nieużyty import w save_load_client.rs:17. Żadna nie zmienia wniosków.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control; orkiestrator potwierdza N2 i rejestruje temat dla N1
DEPLOY/PUSH: NIE WYKONANO
