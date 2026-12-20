STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-RENDER-PAYLOAD-A-20261220
GOAL: Kompaktowe DTO odpowiedzi `render_session` (format 2, wariant B, prog <= 500 kB) bez zmiany engine_command/view-model/engine; front dziala bez zmian do czesci B.
ZMIANY/COMMIT: src-tauri/src/render_payload.rs (nowy: kodowanie/dekodowanie), src-tauri/src/lib.rs (komenda render_session z opcjonalnym `format`, enum odpowiedzi, testy), src-tauri/Cargo.toml (+ civ-view-model path - typy DTO) i Cargo.lock (+1 linia; konsekwencja zaleznosci; poza literalna allowlista, minimalne i konieczne). Brak zmian w engine/view-model/renderer/front/gra. SHA: w odpowiedzi strukturalnej.
TESTY:
- POMIAR PRZED (seed 13732, Standardowy 168x120, test w lib.rs): pelna odpowiedz = 4 945 633 B (zgodne z rozpoznaniem 4 944 357 B + 1,3 kB roznicy parametrow sesji).
- POMIAR PO: format 2 = 53 554 B (-98,9 %); twarda asercja <= 500 000 B zielona.
- cargo test --locked -p civ-desktop: 9 passed (w tym 3 nowe: rozmiar+lossless 168x120, round-trip z kafelkami niedomyslnymi/rzekami/mgla, odrzucanie wadliwych ladunkow i nieznanego formatu).
- Round-trip: JSON -> CompactRenderSession -> decode_session == MapViewDto / RenderLayersDto z pelnej odpowiedzi (PartialEq, bez straty).
- cargo fmt --check OK (src-tauri; fmt zmienil tez stare niesformatowane importy w lib.rs - tylko pliki src-tauri); cargo clippy --locked --all-targets -D warnings OK.
- rust-port/engine test bridge_contract::tauri_shell_wires_the_same_command_and_event_contract (pilnuje `#[tauri::command]\nfn render_session(` i generate_handler) OK.
- git diff --check: patrz commit (wykonano przed commitem).
BLOKADY: brak. NIE_ZMIERZONO: czas serializacji/IPC w oknie Tauri (poza zakresem A).

DECYZJA WERSJONOWANIA (uzasadnienie): `render_session(session_generation, format: Option<u32>)`. `format` nieobecny lub 1 -> stare pelne DTO `{sessionGeneration,map,frame}` (obecny front dziala bez zmian, zero kosztu utrzymania - ta sama sciezka, jeden wariant enuma untagged); `format: 2` -> kompaktowy. Czesc B przelacza front na `invoke('render_session',{sessionGeneration, format:2})` i moze potem usunac stary wariant. Inne wartosci -> BridgeError (przed praca). Sygnatura komendy nadal zaczyna sie `fn render_session(` (test kontraktu zielony).

SCHEMAT FORMATU 2 (dla czesci B, JSON camelCase):
{
 "format": 2, "sessionGeneration": u64,
 "map": {
   "width": u32, "height": u32, "seed": f64,
   "terrain": { "dict": ["rownina","morze",...]  /* snake_case jak Terrain, kolejnosc pierwszego wystapienia */,
                "runs": [dictIdx, len, dictIdx, len, ...] /* RLE po hexes r-major,q-minor; suma len = width*height */ },
   "riverEdges": [[hexIdx, [krawedzie 0..5]], ...],   /* tylko hexy z niepustym rzekaKrawedzie; reszta [] */
   "rivers": [RiverPathDto...], "riverRenderPaths": [[{q,r}...]...]  /* bez zmian */
 },
 "frame": {
   "contractVersion", "viewer", "turn",
   "hexState": [ {"i": hexIdx, "nakladka"?: str, "ulepszenie"?: str, "ulepszenia"?: [str], "improvementKey"?: str, "zloze"?: str, "villagePresent"?: true, "terraces"?: true, "coveringImprovement"?: true, "roadMask"?: 1..63 }, ... ]
        /* rosnaco po i; tylko hexy != domyslny; pole nieobecne = domyslne: nakladka/ulepszenie "brak", ulepszenia/improvementKey/zloze null, bool false, roadMask 0 */,
   "fog": [state, len, state, len, ...] /* state 0/1/2, suma len = width*height */,
   "owners","cities","units","stacks","sieges","wonders","territory","overlays","battle" /* jak w RenderLayersDto */, "reveal"? /* tylko gdy jest */
 }
}
Dekodowanie: coord hexu i = (i % width, i / width); referencja w Rust: render_payload::decode_session.
Skalowanie: rozmiar rosnie z liczba kafli != domyslnych (las ~27 B/kafel) i przebiegow terenu/mgly (najgorszy przypadek ~4 B/przebieg ~ 80 kB na teren i 80 kB na mgle), nie z polem mapy.

RUNDY: 1/5
NASTEPNY KROK: Evaluator; potem RENDER-PAYLOAD-B (front: dekoder + format:2, testy .mjs, harness).
DEPLOY/PUSH: NIE WYKONANO
