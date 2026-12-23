# OPERATOR r2: R-CLAUDE-R3D-D3-ZLOZA-ERA-DTO-20261223

STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-ZLOZA-ERA-DTO-20261223
GOAL: DTO render_session ujawnia na mapie dokładnie te złoża, które web pokazuje patrzącemu graczowi w jego bieżącej epoce.

Podpowiedź o ukrytym złożu dochodzi już z silnika do frontu, ale panel kafla jeszcze jej nie wyświetla. Kryterium 4 pozostaje więc niespełnione. Brakuje zmiany w `hexInfoPanel.ts`, który jest poza allowlistą. Ustalenie FC wymaga tu decyzji orkiestratora, a ani dispatch pod df84b7ea8, ani zlecenie rundy 2 allowlisty nie rozszerza. Pliku nie ruszyłem; sprawdzona łatka jest niżej.

## Decyzja dla orkiestratora

- **A (zalecane):** dopisać do allowlisty `src-tauri/frontend-v2/src/ui/hexInfoPanel.ts` i `hexInfoPanel.test.mjs`, potem nałożyć łatkę.
- **B:** wyjąć panel z kryterium 4 i przenieść go do osobnego tematu. Do tego czasu panel przy ukrytym złożu nie pokaże nic.

## ZMIANY/COMMIT

Commit kodu: 5aae5fa60188d29c609b6300d18dde7c66fdd744 (gałąź lokalna claude-wip/d3-zloza-era). Raport jest w następnym commicie.

- `view-model/src/map.rs`: nowe pole `HexDynDto.zloze_ukryte` (JSON `zlozeUkryte`). Brak klucza czyta się jako `None`, a `None` zapisuje się jako jawne `null`, bo tego wymaga kontrakt (`json_strict`).
- `engine/src/domain/map_view.rs`: `hidden_deposit_hint`, port webowego `hexHiddenDepositHint` (resource-access.ts:109-117). O ukryciu decyduje ta sama `is_deposit_visible` i ta sama epoka patrzącego co przy `zloze`.
- `src-tauri/src/render_payload.rs`: compact wysyła pole tylko wtedy, gdy jest wypełnione.
- `frontend-v2/src/rendering/renderPayload.ts`: wartość domyślna `null`. Fikstury przegenerował test Rust.
- `renderer/src/session_map/mod.rs`: jeden wiersz `zloze_ukryte: None` w domyślnym heksie. Bez niego crate się nie kompiluje; renderer pola nie czyta.
- Testy: engine, client, view-model, renderer (w rendererze tylko uzupełnione literały).

`zloze` pozostaje przefiltrowane jak w r1. `gra/` nietknięte.

**Dlaczego nie istniejące `active_access::hex_hidden_deposit_hint`.** Przyjmuje `BuildHex`, który nie niesie `zlozeMinEra` heksa. Dla heksu z własną epoką dałoby inny wynik niż `zloze`. Plik należy do D6, więc go nie zmieniałem. Skutek: tabela trzech nazw epok jest teraz w dwóch miejscach. Reguła widoczności nadal jest jedna.

## Kryteria końca

1. PRAWDA, bez zmian od r1. Nowy wiersz tabeli: `hexHiddenDepositHint` (resource-access.ts:109-117, hexContextTooltip.ts:355) -> map_view.rs `hidden_deposit_hint`.
2. PRAWDA. Jedna reguła w silniku, renderer bez kopii.
3. PRAWDA, z zastrzeżeniami U1 i U2 z r1. Testy sprawdzają teraz także podpowiedź, w tym u dwóch graczy w różnych epokach.
4. **FAŁSZ do czasu decyzji.** Dane są w DTO i po stronie frontu, brakuje wiersza w panelu.
5. PRAWDA. Nowe pole podaje nazwę ukrytego złoża, ale web też ją pokazuje w tooltipie. Jak `zloze`, jest wypełnione również dla heksów pod pełną mgłą; panel kończy przed tym wierszem.
6. PRAWDA. Drut zmieniony tylko addytywnie, compact 341 817 B przy limicie 500 000 B.

## TESTY

PRZED (pomiar FC r1): engine 34/34, 12/12, 5/5, 50/50; src-tauri --lib 22/22; compact 315 719 B.

PO:
- engine: --lib 241/241, bridge_contract 34/34, p4_1b_map_view 12/12, p4_364_dto_bridge 5/5, p4_364_render_frame 51/51 (+1).
- view-model: wszystkie pliki zielone. client: wszystkie pliki zielone (7, 1, 33, 13, 40, 7).
- renderer bez gpu: 118 zestawów, 811 testów, zielone.
- src-tauri --lib: 22/22. Mapa 168x120: compact 341 817 B (+26 098 B), full 5 472 582 B.
- front: renderPayload.test.mjs i hexInfoPanel.test.mjs razem 17/17, tsc czysty, `npm run check` bez niezgodności.
- clippy `--all-targets -D warnings`: view-model, engine, renderer (z gpu) czyste. client czerwony na kodzie spoza zmiany: engine/src/bridge.rs:34 (MSRV) i nieużyte importy w save_load_client.rs:17 oraz engine_bridge_renderer.rs:23. Clippy dla src-tauri nie uruchomiono.
- fmt: zmienione pliki czyste; zastany dryf w dwóch testach client.
- `git diff --check`: czysto.

Mutacje na p4_364_render_frame (każda dała 2 czerwone testy, wszystkie cofnięte):

| Mutacja | Wynik |
|---|---|
| M1 brak podpowiedzi | czerwony |
| M2 podpowiedź zawsze dla epoki 1 | czerwony |
| M3 treść bez `zlozeMinEra` heksa | czerwony |

W trakcie pracy pierwsza wersja pola pomijała klucz przy `None`. `json_strict` to odrzucił, więc zmieniłem pole. Do listy pól nullable w tym teście dopisałem jedną pozycję.

Nie uruchomiono: testów renderera wymagających gpu (tylko kompilacja w clippy), aplikacji Tauri (zakaz).

## Łatka panelu (niezacommitowana)

Sprawdzona na kopii frontendu poza repo: hexInfoPanel.test.mjs 13/13, tsc czysty.

```diff
--- a/src-tauri/frontend-v2/src/ui/hexInfoPanel.ts
+++ b/src-tauri/frontend-v2/src/ui/hexInfoPanel.ts
@@ -128,6 +128,8 @@
   if (isObj(dyn)) {
     if (typeof dyn.nakladka === 'string' && dyn.nakladka !== 'brak') row(doc, list, 'hex-overlay', t('hex-overlay'), dyn.nakladka);
     if (typeof dyn.zloze === 'string' && dyn.zloze) row(doc, list, 'hex-deposit', t('hex-deposit'), dyn.zloze);
+    // Deposit hidden from the viewer's era: the engine sends the web hint (`hexContextTooltip.ts:355`).
+    else if (typeof dyn.zlozeUkryte === 'string' && dyn.zlozeUkryte) row(doc, list, 'hex-deposit', t('hex-deposit'), dyn.zlozeUkryte);
     // With engine yields the improvements get their own web-style block below.
     if (tileYield?.status !== 'ok' && typeof dyn.ulepszenie === 'string' && dyn.ulepszenie !== 'brak') {
       row(doc, list, 'hex-improvement', t('hex-improvement'), dyn.ulepszenie);
--- a/src-tauri/frontend-v2/src/ui/hexInfoPanel.test.mjs
+++ b/src-tauri/frontend-v2/src/ui/hexInfoPanel.test.mjs
@@ -51,6 +51,14 @@
   assert.equal(text(panel, 'hex-units'), 'wojownik (Rzym (id 1)) HP 8/10');
 });
 
+test('panel kafla: złoże ukryte przed epoką gracza ma podpowiedź z silnika, a pod pełną mgłą nic', () => {
+  const r = rendered();
+  const hint = 'Ruda żelaza — ukryte (widoczne od epoki Żelazo)';
+  for (const [q, y] of [[2, 1], [0, 0]]) Object.assign(r.frame.hexState[idx(q, y)], { zloze: null, zlozeUkryte: hint });
+  assert.equal(text(renderHexInfoPanel(document, { t, hex: { q: 2, r: 1 }, rendered: r, state }), 'hex-deposit'), hint);
+  assert.equal(text(renderHexInfoPanel(document, { t, hex: { q: 0, r: 0 }, rendered: r, state }), 'hex-deposit'), null);
+});
+
 test('panel kafla: pusty kafel bez rzeki i miasta; odkryty-poza-zasięgiem; nieodkryty bez szczegółów', () => {
   const r = rendered();
   const empty = renderHexInfoPanel(document, { t, hex: { q: 3, r: 0 }, rendered: r, state });
```

## UWAGI

- **Treść w ustaleniu FC.** Web pisze „Ruda żelaza — ukryte (widoczne od epoki Żelazo)", nie „Żelazo — ukryte …": etykieta pochodzi z `ZLOZE_LABEL` (resource-access.ts). Test trzyma się pinu.
- **Węgiel.** Web daje „Węgiel — ukryte (widoczne od epoki Kamień)", choć węgla nigdy nie pokazuje. Przeniesione wiernie; generator węgla nie kładzie.
- **Lama.** Tooltip webu pomija podpowiedź na heksie z nakładką lamy u cywilizacji spoza Andów (hexContextTooltip.ts). Pole tego nie uwzględnia. Czy taki heks może mieć zarazem ukryty metal, nie sprawdzałem.
- **Język.** Podpowiedź jest po polsku, jak w webie; nie przechodzi przez tłumaczenia frontu.
- **Stopka commita.** `Co-Authored-By: Claude Opus 5.6`, zgodnie z ustawieniem sesji i commitami r1, zamiast `Claude` ze zlecenia.
- Raporty 11-evaluator-r1.md i 13-final-control-r1.md są w worktree nieśledzone; nie dodawałem ich.

BLOKADY: decyzja o allowliście dla hexInfoPanel.ts i jego testu (A albo B)
RUNDY: 2/5
NASTĘPNY KROK: decyzja orkiestratora; przy A nałożenie łatki przez Operatora, potem Evaluator i Final Control
DEPLOY/PUSH: NIE WYKONANO
