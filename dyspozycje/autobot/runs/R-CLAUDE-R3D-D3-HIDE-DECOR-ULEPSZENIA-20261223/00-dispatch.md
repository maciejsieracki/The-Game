# DISPATCH R-CLAUDE-R3D-D3-HIDE-DECOR-ULEPSZENIA-20261223 (dział D3 SILNIK-DTO; 3D: OPUS low)
KONTEKST: HIDE-DECOR (2b3cc0015) chowa dekor pod miastami i cudami; web chowa go też przy ulepszeniach (tarasy, farma na lesie: main.ts:16801/16884) i na placach budowy cudów — DTO render_session tego nie niesie.
NAJPIERW: stan PRZED (engine testy dotknięte + bridge_contract, renderer gpu/bez). Web pin 07d2fbd72: dokładne warunki hideDecorAtHex dla ulepszeń i placów budowy (lista wywołań z liniami).
GOAL: silnik przekazuje w DTO render_session (kompaktowo) dane potrzebne do tych warunków (np. heksy z ulepszeniem chowającym dekor, plac budowy cudu); renderer dodaje je do zbioru ukrytych heksów (jedna funkcja zbioru, nie czwarte miejsce — zobacz frame.rs, session_map/objects.rs, view::solid_hidden_hexes). Tylko warunki z weba.
DOWÓD: test silnik→DTO→renderer: heks z tarasem/farmą na lesie i plac budowy → 0 brył/lasu, sąsiedzi bez zmian; rozmiar DTO 168x120 w limicie testu; bridge_contract zielony.
ALLOWLISTA: rust-port/engine/src/** (DTO render_session i źródło danych), src-tauri/src/render_payload.rs, rust-port/renderer/src/** (tylko zbiór ukrytych heksów i loader DTO), frontend-v2 dekoder DTO tylko jeśli format drutu się zmienia, testy, runs/<ID>/. NIE: src-tauri/src/gpu3d (D2 i sesja główna), dekor rozmieszczenia (trwa DEKOR-PARYTET).
BRAMKI: engine test (dotknięte + bridge_contract), renderer gpu/bez, src-tauri --lib jeśli render_payload, clippy, fmt, diff --check.

---

# RUNDA 2/5 (dopisek działu D3, 2026-12-23)
WYZWALACZ: orkiestrator zgłosił, że D1-22 ULEPSZENIA-SESJA-OKNO jest na wip (8367eca48) i zlecił przebazowanie. Runda 1 miała FC PASS-WITH-NOTES, więc to nie jest poprawka po FAIL.
BAZA: aktualny wip (gałąź robocza założona z 3045ba7f3). Kod rundy 1: commit 988c6a09bf4cd921eb754345acae463523c1b8f3 (na origin/rust-port-wip/claude-d3-hidedecor-ulepszenia-fc), jeszcze NIE na wip.
KOREKTA RUNDY 1: punkt „plac budowy → 0 brył/lasu” z pierwszego dispatchu jest NIEWAŻNY. Web nie chowa dekoru na placu budowy cudu (main.ts:5358). Test ma pilnować, że plac budowy dekoru NIE chowa.
KONTEKST: D1-22 dodał w `MapScene` obiekty mapy, `covering_improvement` i `set_map_object_rules`. Próbne scalenie 988c6a09b z wip daje jeden konflikt: `renderer/src/session_map/objects.rs`; pozostałe pliki scalają się same, co nie dowodzi zgodności znaczenia.
WSKAZÓWKA D1 (do sprawdzenia, nie do przyjęcia na wiarę): zbiór ukrytych heksów powstaje w `MapScene::apply` i trzeba go przeliczać także w `set_map_object_rules`; warunek weba to main.ts:16877-16946, a nie samo `covering_improvement`.
NAJPIERW: stan PRZED na nowej bazie (testy renderera bez i z `gpu`, client, src-tauri gpu3d) oraz odczyt warunku w pinie.
GOAL: na aktualnym wip zbiór ukrytych heksów (miasta, cuda, ulepszenia według main.ts:16877-16946) jest liczony jedną funkcją i jest aktualny po `apply` oraz po `set_map_object_rules`, w dowolnej kolejności wywołań.
KRYTERIA KOŃCA:
1. Kod rundy 1 przeniesiony na nową bazę, konflikt rozwiązany bez utraty zmian D1-22 i innych z wip.
2. Jedna funkcja zbioru (`view::decor_hide::solid_hidden_hexes`); `covering_improvement` nie steruje chowaniem dekoru.
3. Ustalone z kodu, czy reguły `ExternalInputs` wpływają na zbiór. Jeżeli wpływają: przeliczenie w `set_map_object_rules` i test, który czerwienieje bez niego. Jeżeli nie wpływają: dowód (linie) i test, że wynik po apply→rules, rules→apply oraz zmianie reguł jest taki sam jak w świeżej scenie; bez zbędnego przeliczania.
4. Test silnik→DTO→renderer: taras oraz farma na lesie chowają bryłę/las, sąsiedzi bez zmian, plac budowy cudu nie chowa.
5. Heks, który wypada ze zbioru w kolejnej klatce, odzyskuje bryły (różnica wobec trwającej sesji weba opisana jak w rundzie 1).
6. Mutacje: wyłączenie gałęzi tarasów, gałęzi lasu i gałęzi wzniesień czerwienią testy.
ALLOWLISTA: rust-port/renderer/src/view.rs, rust-port/renderer/src/view/**, rust-port/renderer/src/session_map/objects.rs, testy w rust-port/renderer/tests/** i rust-port/client/tests/decor_hidden_improvements.rs, runs/<ID>/.
NIE: rust-port/renderer/src/session_map/mod.rs, renderer/src/improvements/sync/**, view-model, engine/src, render_payload.rs (trwa D3-8 ZLOZA-ERA); src-tauri/src/gpu3d; decor/placement; gra/. Potrzeba zmiany poza listą: opisz w raporcie, nie zmieniaj.
BRAMKI: renderer bez i z `--features gpu`; client; src-tauri `cargo test --features gpu3d --lib`; clippy -D warnings dla renderera w obu wariantach; fmt; git diff --check. Wynik podaj obok stanu PRZED.
PLIKI POMOCNICZE: tylko pod nazwami tematu (`hidedecor-*`) w scratchDir; nie używaj wspólnych mut.sh ani mut.log (równolegle pracują inne tematy). Mutacje cofaj z kopii pliku, nie przez git checkout.
REGUŁA PRZECIW SAMOOSZUKIWANIU: „scaliło się bez konfliktu” i „komentarz tak mówi” nie są dowodem. Zakaz twierdzenia o warunku weba bez linii z pinu i o teście bez pokazania, że czerwienieje po mutacji.
PROCEDURA PRZY FAIL: runda 3 na tym samym ID i gałęzi.
GRANICE: bez push, merge, PR i deployu; bez uruchamiania natywnej aplikacji.
