# 10 OPERATOR, runda 1: R-CLAUDE-R3D-D3-ULEPSZENIA-BUDOWA-DTO-20261223

STATUS: PASS-WITH-NOTES (bez kodu; silnik nie ma mechaniki, która miałaby zasilić brakujące pole)
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-ULEPSZENIA-BUDOWA-DTO-20261223
GOAL: DTO render_session niesie dokładnie te stany ulepszeń w toku, które web rysuje na mapie; nic ponad web.

## WYNIK
Cel nie jest dziś osiągalny w granicach dispatchu. Nie jest to też "nie dotyczy":
- Web rysuje jeden stan wieloturowy: trwającą wycinkę lasu (ikona `wyrab` na heksie). DTO go nie niesie.
- Silnik Rust nie ma wycinki wieloturowej ani żadnej komendy budowy lub cofnięcia ulepszenia, więc pole nie miałoby źródła.
- Dispatch zakazuje dopisywania zasad gry i testu wstrzykującego wartość do DTO. Zgodnie z nim: opis luki, zero zmian w kodzie.

## TABELA WEB -> DTO (pin 07d2fbd72, gra/src)
| Stan webu | Skutek na mapie 3D | Skutek poza mapą | DTO / silnik Rust |
|---|---|---|---|
| Wycinka w toku: `hexClearingStates` (main.ts:15957), stan `{turnsLeft, pracaPerTurn, ownerId}` (game/improvement-tech.ts) | TAK: `spawnClearingMesh` 16958-16974, model `wyrab`, bez drogi i reliefu. Start ręczny 16680, automat gracza 40196, odczyt sejwu 47318. Mgła jak ulepszenia 3322-3328. Las stoi do końca wycinki; potem `finalizeHexClearing` 17008-17017 usuwa las i ikonę | tick 38710-38755 (drewno), zapis 37447, odczyt 47314-47317 | BRAK. Silnik nie ma stanu, startu ani ticku. Luka była już wpisana w `RENDER_FRAME_GAPS` (render_frame.rs, wiersz `overlays.buildHighlight zrodla spoza stanu`) |
| Postęp wycinki (`turnsLeft`) | NIE: `spawnClearingMesh(hexKey)` dostaje tylko klucz heksa, ikona jest taka sama przez całą wycinkę | licznik ticku | Nie dodawać do DTO; wystarczy lista heksów |
| Wycinka jako filtr kwalifikacji (`clearingHexKeys`, 16306; map/improvement-build.ts:1205) | TAK, pośrednio: heks w wycince znika z podświetlenia narzędzia `wyrab` | panel: `lasBeingCleared` (improvement-build.ts:1458) | Funkcja jest (`clearing_hex_keys`), wejście zawsze puste (render_frame.rs:1534) z braku stanu |
| Ulepszenie z bieżącej tury: `pendingImprovementsTurn` (15958) | Model: zwykły, stawiany od razu (16805-16816); brak osobnego wyglądu "w budowie". Podświetlenie: heks odfiltrowany (16374-16378, render/buildHighlight.ts:22-28). Duch: ten sam filtr (15822-15826) | cofnięcie 16548-16593; sąsiedztwo stadniny 6829, 16780, improvement-build.ts:910; zapis 37448; koniec tury 38207 | Model: warstwy idą w `ulepszenia` heksa. Filtr istnieje (overlays_view.rs:186), wejście zawsze puste (render_frame.rs:1083-1084, 1535), bo stan go nie niesie i nikt nie może go zapełnić |
| Zwykłe ulepszenie wieloturowe | nie istnieje: `commitBuildRequest` 16733-16824 kończy budowę w tej samej chwili | brak | nie dotyczy |
| Wycinka AI cywilizacji | nie istnieje: AI usuwa las od razu (42925 i dalej) | drewno od razu | nie dotyczy |
| Cud w budowie: `wonderBuildSites` (4027) | Modelu brak: `syncWonderRender` 4315-4318 rysuje tylko `placedWonderSnapshot` 4205-4210 (cuda ukończone). Pośrednio wyklucza heks z podświetlenia cudów (5205) | panel cudów 5217-5232 | Cud nie jest ulepszeniem; to osobny temat D3-11 CUDA-PLAC-BUDOWY-DTO |

Sprostowanie do KONTEKSTU dispatchu: `pendingImprovementsTurn` służy nie tylko do cofania. Wpływa też na podświetlenie i ducha.

## DOWÓD: SILNIK NIE MA TEJ MECHANIKI
- `EngineCommand` (engine/src/bridge.rs:47 i dalej), komplet wariantów: CreateSession, AddPlayer, SelectUnit, ClearSelection, MoveUnit, CancelPlannedMarch, FoundFirstCity, AdvanceTurn, GetState, DeclareWar, GetRenderLayers, GetFieldPower, GetTileYield, GetRenderMap, GetRenderFrame, StartSiegeStorm, StepSiegeBattle, SkipSiegeBattle, FinishSiegeBattle, AbortSiegeBattle, SetSiegeBattleSpeed, SaveGame, LoadGame, GetNewGameCatalog. Brak budowy, wycinki i cofnięcia.
- Bezpośrednie użycia `map.improvements` w engine/src, client/src i src-tauri/src to odczyty; `grep` nie znalazł push, remove, retain, clear, insert, extend, iter_mut ani konstruktora `PlayableHexImprovement`. W grze warstwy mogą pojawić się tylko z wczytanego stanu.
- `grep -rnE 'freshClearing|fresh_clearing|tickHexClearing|tick_hex_clearing|HexClearing'` w rust-port/*/src: 0 trafień.
- `PendingImprovementsTurn` (improvements.rs:1228) jest poza swoim plikiem używany tylko w testach.
- Gotowe klocki: dane `wyrab.wycinka` (data/terrain_map.rs:87), pula Pracy (playable.rs:627), kwalifikacja heksów (improvement_build.rs), model ikony w rendererze (renderer/src/models/improvements/p3a.rs:75).

## KRYTERIA KOŃCA
1. Tabela kompletna: PRAWDA. Uwaga: brak wycinki i `pending` uzasadnia brak mechaniki w SILNIKU, nie w webie.
2. Pole ze stanu silnika i test silnik->DTO: NIE DOTYCZY, pola nie dodano (brak komend).
3. Zapis/odczyt pola: NIE DOTYCZY.
4. Rozmiar DTO: format bez zmian; testu limitu 168x120 nie uruchamiałem. bridge_contract zielony: PRAWDA (34/34).

## KANDYDACI NA OSOBNE TEMATY
1. D6 (zasady) + D3: komenda budowy i cofnięcia ulepszenia, wycinka wieloturowa w stanie (start, tick 3 tury, zakończenie, cofnięcie), `pendingImprovementsTurn` w stanie, zapis i odczyt obu. Dopiero wtedy DTO: lista heksów w wycince BEZ `turnsLeft` oraz podłączenie `clearing_hex_keys` i `pending_undo_keys` w render_frame.rs. Potem D1: rysowanie ikony (dziś jawnie pominięte, renderer/src/improvements/sync/mod.rs:58).
2. Do sprawdzenia: `GetRenderMap` jest opisany jako "once per game", a niesie warstwy ulepszeń. Gdy pojawi się budowa w trakcie gry, trzeba ustalić, jak odświeżyć mapę.
3. Istniejąca rozbieżność, znaleziona przy okazji i nienaprawiona: `improvement_build_state` (render_frame.rs:1433, `BuildMap::new(hexes, Vec::new())`) i opis luki nadal zakładają "mapa bez złóż i rzek", choć `map.features` już je niesie (używa ich budowa mapy, render_frame.rs:391-453). Podświetlenie ulepszeń zależnych od złóż i rzek może być przez to błędne. Wniosek z czytania kodu, bez testu.

ZMIANY/COMMIT: wyłącznie ten raport w dyspozycje/autobot/runs/<ID>/10-operator-r1.md. SHA podaje struktura zwrotna. Kod bez zmian.

TESTY (engine, na bazie 2e315107a, rc=0):
| Zestaw | PRZED |
|---|---|
| bridge_contract | 34/34 |
| p4_364_render_frame | 48/48 |
| p4_1q6_2_build_highlight | 5/5 |
| p6_8a_pending_improvements | 7/7 |
| save_load | 6/6 |
| view_overlays_siege_wonder_save | 6/6 |

PO: nie uruchamiano ponownie, bo żaden plik źródłowy się nie zmienił. Z tego samego powodu pominięte: view-model, client, src-tauri --lib, front, clippy, fmt. `git diff --check`: czysty. Katalog `.target` usunięty.

BLOKADY: brak dla tego etapu. Pełny GOAL czeka na mechanikę z kandydata 1.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator (sprawdzenie tabeli i dowodu braku mechaniki); orkiestrator decyduje o założeniu tematu D6.
DEPLOY/PUSH: NIE WYKONANO

Uwaga o commicie: stopka zawiera dwie linie (Co-Authored-By i Claude-Session bieżącej sesji) według reguł atrybucji tej sesji. Zadanie prosiło o samą linię Claude-Session z innym adresem i bez nazwy modelu.

## ZAŁĄCZNIK: TRAFIENIA W WEBIE (surowe)
```text
$ grep -nE "hexClearingStates|[cC]learingMesh|clearAllHexClearing|freshClearingState|tickHexClearing" gra/src/main.ts
1177: freshClearingState,
1179: tickHexClearing,
3322: for (const [hexKey, group] of clearingMeshes) {
15956: const clearingMeshes = new Map<string, THREE.Group>();
15957: const hexClearingStates = new Map<string, HexClearingState>();
16172: hexClearingStates.delete(hk);
16173: removeClearingMesh(hk);
16199: hexClearingStates.delete(hk);
16200: removeClearingMesh(hk);
16306: clearingHexKeys: new Set(hexClearingStates.keys()),
16559: stillExists = hexClearingStates.has(req.hexKey);
16560: hexClearingStates.delete(req.hexKey);
16561: removeClearingMesh(req.hexKey);
16653: if (hexClearingStates.has(req.hexKey)) return;
16672: const clr = freshClearingState(req.key, 0);
16673: if (clr) hexClearingStates.set(req.hexKey, clr);
16680: spawnClearingMesh(req.hexKey);
16948: function removeClearingMesh(hexKey: string): void {
16949: const old = clearingMeshes.get(hexKey);
16953: clearingMeshes.delete(hexKey);
16958: function spawnClearingMesh(hexKey: string): void {
16964: removeClearingMesh(hexKey);
16973: clearingMeshes.set(hexKey, g);
16976: function syncClearingMeshesFromState(): void {
16977: for (const mesh of clearingMeshes.values()) {
16981: clearingMeshes.clear();
16982: for (const hexKey of hexClearingStates.keys()) spawnClearingMesh(hexKey);
16985: function clearAllHexClearing(): void {
16986: hexClearingStates.clear();
16987: for (const mesh of clearingMeshes.values()) {
16991: clearingMeshes.clear();
17015: removeClearingMesh(hexKey);
28167: if (hexClearingStates.has(key)) continue;
28191: // Czyta REALNY `hexClearingStates` (ten sam Map co w `applyBuildRequest`) — dowód,
28193: isClearing: (q: number, r: number): boolean => hexClearingStates.has(`${q},${r}`),
29439: naRzece: civTestOnRiver(q, r), clearing: hexClearingStates.has(keyOf(q, r)),
30628: clearingMeshes: clearingMeshes.size,
30629: hexClearingStates: hexClearingStates.size,
37447: hexClearingStates: Array.from(hexClearingStates.entries()),
38710: for (const [hexKey, st] of hexClearingStates) {
38712: const { pracaGrant, expired } = tickHexClearing(st);
38752: hexClearingStates.delete(hexKey);
40155: clearingHexKeys: new Set(hexClearingStates.keys()),
40173: // klik gracza (`hexClearingStates` + `tickHexClearing`) — bez
40180: if (hexClearingStates.has(hexKey)) continue;
40194: const clrAuto = freshClearingState(pick.key, hOid);
40195: if (clrAuto) hexClearingStates.set(hexKey, clrAuto);
40196: spawnClearingMesh(hexKey);
40205: // `tickHexClearing` (linia ~29233, kilkaset linii WCZEŚNIEJ w tej samej
40209: // wieloturowe `hexClearingStates`/`tickHexClearing`, więc żaden wcześniejszy
42928: // `hexClearingStates` (tick niżej w pętli tury liczy WYŁĄCZNIE ownerId 0 /
42932: // ścieżka gracza (applyStolarniaDrewnoMapInflow wołane z tickHexClearing wyżej,
42936: // (applyStolarniaDrewnoMapInflow called from tickHexClearing above, ~line
45171: clearAllHexClearing();
45442: clearAllHexClearing();
45697: clearAllHexClearing();
45931: clearAllHexClearing();
47310: clearAllHexClearing();
47314: const savedClr = saved.meta?.hexClearingStates as Array<[string, HexClearingState]> | undefined;
47316: for (const [hk, st] of savedClr) hexClearingStates.set(hk, st);
47318: syncClearingMeshesFromState();

$ grep -nE "pendingImprovementsTurn" gra/src/main.ts
6829: pendingUndoKeys: pendingImprovementsTurn.getUndoKeySet(),
15825: pendingImprovementsTurn.getUndoKeySet(),
15958: let pendingImprovementsTurn = new PendingImprovementsTurn();
16307: pendingUndoKeys: pendingImprovementsTurn.getUndoKeySet(),
16377: pendingImprovementsTurn.getUndoKeySet(),
16549: const pending = pendingImprovementsTurn.remove(req.hexKey, req.key);
16554: // pendingImprovementsTurn mógł zostać osierocony przez inny mechanizm
16638: if (pendingImprovementsTurn.has(req.hexKey, req.key)) {
16646: if (!pendingImprovementsTurn.has(req.hexKey, req.key)
16674: pendingImprovementsTurn.add({
16780: pendingUndoKeys: pendingImprovementsTurn.getUndoKeySet(),
16809: pendingImprovementsTurn.add({
37448: pendingImprovementsTurn: pendingImprovementsTurn.toSave(),
38207: pendingImprovementsTurn.commitTurn();
40065: // Q4=A: commit od razu na EOT (bez pendingImprovementsTurn / cofnięcia).
40174: // `pendingImprovementsTurn`, bo auto-ulepszenia commitują od razu
42880: // od razu -- brak pendingImprovementsTurn/cofnięcia w tej samej turze.
45172: pendingImprovementsTurn = new PendingImprovementsTurn();
45443: pendingImprovementsTurn = new PendingImprovementsTurn();
45698: pendingImprovementsTurn = new PendingImprovementsTurn();
45932: pendingImprovementsTurn = new PendingImprovementsTurn();
47311: pendingImprovementsTurn = PendingImprovementsTurn.fromSave(
47312: saved.meta?.pendingImprovementsTurn as PendingImprovementEntry[] | undefined,

$ grep -n "wonderBuildSites" gra/src/main.ts
4027: let wonderBuildSites: WonderBuildSite[] = [];
5205: buildingWonderHexes: wonderBuildSites.map(s => ({ q: s.q, r: s.r })),
5217: const sites = wonderBuildSites.filter(s => isMe(s.ownerId));
5232: wonderBuildSites.filter(s => isMe(s.ownerId)).map(s => s.wonderId),
5251: wonderBuildSites = wonderBuildSites.filter(s => s !== site);
5263: wonderBuildSites = wonderBuildSites.filter(s => s !== site);
5320: wonderBuildSites,
5325: wonderBuildSites = result.sites;
5338: if (ownerHasWonderBuildInProgress(wonderBuildSites, 0)) {
5358: wonderBuildSites.push({ wonderId, q, r, ownerId: 0, postep: 0 });
5364: const site = wonderBuildSites.find(s => s.wonderId === wonderId && s.ownerId === 0);
5502: // NIE kolejka produkcji miasta. Postęp z puli Pracy imperium (wonderBuildSites).
26781: if (ownerHasWonderBuildInProgress(wonderBuildSites, 0)) {
30643: wonderBuildSites: wonderBuildSites.length,
37451: wonderBuildSites: wonderBuildSites.slice(),
40005: for (const oid of new Set(wonderBuildSites.map(s => s.ownerId).filter(id => id > 0))) {
45100: wonderBuildSites = [];
45417: wonderBuildSites = [];
45671: wonderBuildSites = [];
45905: wonderBuildSites = [];
46462: wonderBuildSites = Array.isArray(saved.meta?.wonderBuildSites)
46463: ? (saved.meta.wonderBuildSites as WonderBuildSite[]).slice()

$ grep -rnE "hexClearingStates|clearingMeshes|pendingImprovementsTurn|wonderBuildSites" gra/src/render gra/src/ui gra/src/map (bez testow)
src/render/lasy-modele.ts:72: * 4. Heks las+wyrąb (hexClearingStates, main.ts:4371): na czas wycinki
src/render/scene.ts:1718: // dynamiczny wyrąb (hexClearingStates) — na starcie las ma być PEŁNY, nie wyglądać na wyrąbany.
```
