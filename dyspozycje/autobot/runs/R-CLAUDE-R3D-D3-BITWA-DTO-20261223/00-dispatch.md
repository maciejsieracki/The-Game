# DISPATCH R-CLAUDE-R3D-D3-BITWA-DTO-20261223 (dział D3 SILNIK-DTO, pozycja 3)
RUNDA: 1/5. DATA: 2026-12-23. DOMAIN: GAME. ŚCIEŻKA: A (Workflow). MODEL: OPUS/low na wszystkich etapach.
WYZWALACZ: przydział orkiestratora (ZADANIA-DZIALOW.md, D3 poz. 3); zwolnił się slot po D3-1. Odbiorca: D2 poz. 8 BITWA-F.
BAZA: 7ed4e28b5921260eab67ac1a66c71752443c368b (wip).

## KONTEKST
- Komendy mostu bitwy oblężniczej (StartSiegeStorm, StepSiegeBattle, SkipSiegeBattle, FinishSiegeBattle, AbortSiegeBattle, SetSiegeBattleSpeed) odpowiadają już SiegeBattlePayload z polami actions: Vec<BattleActionDto> i frame: Option<BattleFrameDto> (engine/src/domain/siege_battle_apply.rs:531-534).
- Okno 3D bierze start bitwy z klatki silnika: RenderLayersDto.battle = BattleViewDto, które niesie tylko setup. src-tauri/src/gpu3d/battle.rs (nagłówek modułu) mówi wprost: "the engine frame does not carry them yet"; wejścia czekają w BattleOverlay::push_actions / push_frame (renderer/src/battle/playback.rs:675, 695).
- Web pin 07d2fbd72: gra/src/battle/battleScene.ts (zegar wirtualny ok. 9500-9515); wejścia do bitwy main.ts:33573, 34304, 36980, 37140.

## NAJPIERW
Stan PRZED (testy z BRAMKI). Zmapuj z plikami i liniami drogę akcji i klatek od pętli bitwy do odpowiedzi mostu, src-tauri i okna 3D; wskaż, w którym miejscu giną. Sprawdź, które bitwy (oblężenie, bitwa polowa) żywa sesja portu w ogóle prowadzi.

## GOAL
Okno bitwy może wziąć z odpowiedzi silnika akcje i klatki trwającej walki, z danymi jak web battle, bez liczenia czegokolwiek po stronie okna.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Tabela: dane, z których web battle rysuje walkę -> pole DTO; każdy brak dodany albo uzasadniony.
2. Jeśli dane już są w odpowiedzi mostu w całości: NIE dubluj ich drugim kanałem. Dostarcz test kontraktu i dokładny opis dla D2, skąd je brać (typ, komenda, kolejność). Nowe pole tylko przy realnym braku.
3. Test na bitwie prowadzonej komendami silnika (start -> kroki -> koniec): akcje w kolejności t0, bez zgubień i powtórzeń między krokami; klatka zgodna ze stanem; po końcu lub przerwaniu bitwy brak nowych akcji. Skip daje ten sam wynik co web skip.
4. Te same akcje i klatki przyjmuje BattlePlayback renderera bez błędu (test w client, jeśli to jedyny crate z oboma).
5. Test czerwienieje po mutacji producenta. bridge_contract zielony; zmiana drutu wyłącznie addytywna.

## ALLOWLISTA
rust-port/engine/src/bridge.rs i rust-port/engine/src/domain/siege_battle_*.rs, siege_tactics_{actions,frame,loop}.rs (tylko producent/odpowiedź DTO); rust-port/view-model/src/battle.rs; dekoder DTO w src-tauri/frontend-v2 tylko gdy zmienia się drut; testy engine, client i view-model; dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-BITWA-DTO-20261223/.
NIE: src-tauri/src/gpu3d/** (D2), rust-port/renderer/src/** (D1), rust-port/client/tests/bunt_oblezenie_silnik.rs (równoległa poz. 5), zasady i wynik walki (D6), mapgen (D4), gra/.

## BRAMKI
engine: testy bitwy i dotknięte + bridge_contract; client; view-model jeśli dotknięty; front gdy dekoder: z src-tauri/frontend-v2 `node --test $(find src tools -name '*.test.mjs')`; clippy, fmt, git diff --check.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zakaz uznania danych za brakujące bez sprawdzenia SiegeBattlePayload oraz zakaz testu na ręcznie złożonych akcjach zamiast na bitwie z komend silnika.
## PROCEDURA PRZY FAIL
Konkretny defekt i poprawka, to samo ID i ta sama gałąź; po 5 rundach LIMIT-5-EXCEEDED. Brak bitwy polowej w sesji portu = luka do opisania, nie do dopisania zasad.
## GRANICE
R-PROC-AUTOBOT.md §9. Bez pushu, merge, PR i deployu.
