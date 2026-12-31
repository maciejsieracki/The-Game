# DISPATCH R-CLAUDE-R3D-D1-JEDNOSTKI-KOLOR-20261224 (dział D1 RENDERER, poz. 51 JEDNOSTKI-KOLOR-WLASCICIELA)
## WYZWALACZ
Zgłoszenie D3 (raport R-CLAUDE-R3D-D3-WEJSCIA-MODELI-DTO-20261224, uwaga 1), przydział orkiestratora 2026-12-24: okno 3D nie czyta z DTO koloru właściciela ani relacji jednostek, więc żetony mają kolor zapasowy. Dane w DTO są gotowe.
## MODEL
Operator / Evaluator / Obrona / Final Control: OPUS, effort LOW (praca 3D). ŚCIEŻKA: A (Workflow). DOMAIN: GAME. RUNDA: 1/5.
## KONTEKST
Web = pin 07d2fbd72f758705f8e1d59cc4968027ffbafe75: gra/src/main.ts 10336-10346 (unitRingStanceForPlayer, setRingStanceResolver, setOwnerColorFn civColorFn), 10373-10384 (setOwnerEmblemResolver, civId null dla barbarzyńców); gra/src/render/units.ts 5884-5908 i użycia koloru w budowie żetonu, tabliczki, chorągwi i pierścieni; civ-visual.ts:59-70.
Port: rust-port/renderer/src/map_units/mod.rs ma settery set_ring_stance_resolver, set_owner_color_fn i set_owner_emblem_resolver (179-194), ale nie woła ich ani src/view, ani src-tauri. DTO: OwnerViewDto (rust-port/view-model/src/owners.rs): color, civ_icon_id, ring_hex, is_barbarian, is_city_state, relation_to_viewer. Miasta biorą te dane już dziś w src/view/cities.rs: skorzystaj z tej samej ścieżki.
## NAJPIERW
Stan PRZED: co w żetonie zależy od koloru właściciela, relacji i emblematu (web i port, plik:linia), jakie wartości ma dziś okno, i jak web zachowuje się, gdy kolor lub relacja zmieni się w trakcie gry (przebudowa żetonu, zmiana materiału, pamięć tekstur).
## GOAL
Jednostki na mapie mają w oknie kolor właściciela i obwódkę relacji z DTO sesji, tak jak w webie, także po zmianie relacji i właściciela.
## KRYTERIA KOŃCA
1. MapScene przekazuje rendererowi jednostek kolor, relację i emblemat z owners[] klatki; test na prawdziwej ścieżce okna (sesja z kilkoma państwami, scene.rs) porównuje kolory partii żetonów z wartościami webu i czerwienieje po odpięciu każdego z trzech.
2. Relacje: gracz, sojusz, pokój, wojna, brak kontaktu, państwo-miasto i barbarzyńcy, każda z wartością z kodu webu (test tabelaryczny).
3. Zmiana relacji (np. wypowiedzenie wojny) lub właściciela między klatkami zmienia obraz żetonu tak, jak w webie; klatka bez zmian niczego nie przebudowuje (licznik), a koszt klatki na mapie 168x120 nie rośnie.
4. Scena web_compare owner_colors na KOŃCU list: jednostki kilku właścicieli i relacji, wejście portu idzie przez MapScene i DTO, a nie przez settery w teście; ROI na żeton i na pierścień; PASS w medium i high przy niezmienionych progach; checkDrawOrder bez wrong i webOnly; wpis na liście high CI i w README.
5. Negatywy w obu jakościach: kolor zapasowy zamiast koloru właściciela i zła relacja dają FAIL z ROI, z marginesami.
6. Klatki dotychczasowych 48 scen identyczne bajtowo z bazą; zmienione wypisz i pokaż, że bliżej weba.
## REGUŁA PRZECIW SAMOOSZUKIWANIU
Wywołany setter nie jest dowodem koloru na ekranie: dowodem są partie okna i klatka. Nie zakładaj, że zapasowy kolor różni się od właściwego dla każdego gracza: wybierz do testów właścicieli, u których się różni, i pokaż to.
## ALLOWLISTA
rust-port/renderer/src/view/units.rs, src/view/cities.rs (tylko wspólna funkcja), src/view/frame.rs (minimalne wywołanie), src/view.rs, src/map_units/**, src/gpu/objects.rs i src/gpu/plates.rs (tylko wada wykryta przez scenę), rust-port/renderer/tests/**, rust-port/renderer/tools/web_compare/**, src-tauri/src/gpu3d/scene.rs (podpięcie i testy), .github/workflows/rust-renderer.yml (lista high, liczby i komentarze web_compare), dyspozycje/autobot/runs/R-CLAUDE-R3D-D1-JEDNOSTKI-KOLOR-20261224/.
Równolegle trwają D1-4+33+34+35 i D1-29+32 (nowe sceny web_compare), a D3 czeka na view/frame.rs: zmiany w plikach wspólnych ogranicz do minimum, istniejących wpisów nie przestawiaj. Rysowanie gwiazdek, odznak, medalionu i obwódki generała w oknie to poz. 27, nie ten temat.
## IZOLACJA
Jeden worktree tematu, gałąź claude-wip/d1-jednostki-kolor, baza c8b9b0bd385c60597a6ceccef5153237d137d69c (wip + D1-15+39 + D1-3+6 + D1-40+30 + D3-12/13/14, 48 scen). Przed pracą git log -1 i git status --short; rozbieżność = BLOCK (nieśledzone raporty NN-*.md w katalogu runs/<ID>/ i .target są oczekiwane, nie commituj ich). Mutacje cofaj przez kopię pliku, nie przez git checkout.
## BRAMKI
Z rust-port/renderer: cargo test bez cech i z gpu (--test-threads=1), clippy -D warnings (oba), fmt --check; run.sh all medium i all high (rc=0); negatywy; check-reference.sh; src-tauri --features gpu3d: clippy --all-targets i test --lib; rust-port/client cargo test; actionlint; git diff --check. Kod musi się kompilować na Rust 1.88 (cargo +1.88 jest zainstalowane).
## PROCEDURA PRZY FAIL
Evaluator wskazuje konkretny defekt (plik:linia) i poprawkę; kolejna runda na tym samym ID i gałęzi, najwyżej 5 rund, potem LIMIT-5-EXCEEDED.
## GRANICE
R-PROC-AUTOBOT.md §9; progi i kamery istniejących scen bez zmian; bez gra/, engine, view-model i client; bez push, merge, PR, deployu i natywnego uruchamiania aplikacji. Decyzja produktowa, zmiana progu lub DTO = DECISION_REQUIRED.
## ŚRODOWISKO
Równolegle działają inne tematy na tych samych 4 rdzeniach: pliki robocze i WORK_DIR trzymaj we własnym podkatalogu /tmp/claude-0/s/218333677448/scratchpad/tmp-kolor, nie zmieniaj cudzych katalogów ani procesów. Ustaw CARGO_PROFILE_DEV_DEBUG=0 i CARGO_PROFILE_TEST_DEBUG=0; duże katalogi (target, node_modules, klatki) usuń po użyciu.

## RUNDA 2, dopisana 2026-12-24
Wyzwalacz: runda 1 skończyła się BLOCK wyłącznie na allowliście (raport 10-operator-r1.md); Evaluator i Final Control kodu jeszcze nie oceniali. Rozszerzenie allowlisty zatwierdził orkiestrator 2026-12-24: rust-port/client/tests/engine_bridge_renderer.rs (test scene_is_built_once_per_session_and_keeps_caller_state, oparty na regułach obiektów mapy zamiast na kolorach) i rust-port/client/src/lib.rs (tylko komentarz). Powód: test zapisuje usuwaną wadę (żeton gracza z obwódką wroga i kolorem zapasowym). Granica „bez client" obowiązuje dalej poza tymi dwoma plikami.
Baza rundy: fed09bbb9c55ae369460b89dd027898289d60442 = praca rundy 1 scalona bez konfliktów z wip (zawiera 2138cebab).
Kryteria rundy 2 (kryteria rundy 1 obowiązują nadal):
R2-1. Test klienta nadal czerwienieje, gdy scena powstaje na nowo w tej samej sesji (mutacja), i sprawdza kolor oraz obwódkę gracza z DTO; komplet testów klienta zielony.
R2-2. Bez regresji po scaleniu: run.sh all medium i all high rc=0 (49 scen), 48 dotychczasowych klatek identycznych bajtowo z wip 2138cebab, komplet bramek z rundy 1.
R2-3. node tools/bramki-przed-push.mjs (nowa zasada działu D5) bez czerwonych bramek; niesprawdzone wypisz z powodem.
R2-4. Najcieńszy margines pełnej klatki (ring@0#right w medium, 0,0063 nad progiem): potwierdź przyczynę pomiarem i oceń, czy ROI da się zdefiniować z geometrii tak, by obejmowało samą obwódkę. Progów nie zmieniaj; jeśli zostaje, opisz to w README.
