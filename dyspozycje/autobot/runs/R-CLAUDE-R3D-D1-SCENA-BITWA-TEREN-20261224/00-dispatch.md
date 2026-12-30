# DISPATCH R-CLAUDE-R3D-D1-SCENA-BITWA-TEREN-20261224 (dział D1 RENDERER, poz. 41 SCENA-BITWA-TEREN)
## WYZWALACZ
Obrazu planszy bitwy nigdy nie porównano z webem: Final Control BITWA-B wpisał „parytet pikselowy z webem NIE_ZMIERZONO”, a web_compare ma 57 scen i żadnej z bitwy.
## MODEL
Operator / Evaluator / Obrona / Final Control: OPUS, effort LOW (praca 3D). ŚCIEŻKA: A (Workflow). DOMAIN: GAME. RUNDA: 1/5.
## KONTEKST
Web (pin 07d2fbd72): gra/src/battle/battleScene.ts, klasa BattleScene:
- 3413-3468: WebGLRenderer (antialias, PCFSoftShadowMap, ACESFilmic, ekspozycja 1.05), tło 0x05070b, FogExp2 0.012 zastąpiona przez 0.005, kamera 48° (cel = środek strefy gry, dystans playSpan * 0.92), światła Ambient / Hemisphere / słońce z cieniem 2048 / fill;
- _buildBattlefield 4769 i dalej (paleta zwykła i pustynna 1215), mur 4021-4069 (_placeSiegeWall), zabudowa za murem 4286 (_buildSiegeInteriorBuildings), strefa rozstawiania _buildDeployZone, kamera _applyCamera 10765, zoom 10778-10808.
Port: rust-port/renderer/src/battle/field.rs, view.rs (BattleView), siege_wall.rs, siege_towers.rs; rysowanie src/gpu/battle.rs (battle_batches, battle_shadow, battle_effects, battle_lights, battle_clear_color); okno rysuje bitwę przez src-tauri/src/gpu3d/battle.rs i battle_camera.rs.
Narzędzia: tools/web_compare (entry.ts, run.sh, README.md) i tests/gpu_web_compare.rs z modułami; nowe sceny dopisuje się NA KOŃCU listy SCENES, ROI_SCENES w run.sh i listy high w rust-renderer.yml, liczba scen w README i yml.
## NAJPIERW
(a) Jak uruchomić prawdziwą scenę bitwy weba z pinu w harnessie: klasa BattleScene ma interfejs HTML, dźwięk i pętlę animacji. Wybierz najmniejszą drogę, która używa kodu weba, a nie jego kopii, i zatrzymuje obraz na klatce deterministycznej; opisz ją. (b) Tabela ustawień web / port / to, co naprawdę rysuje okno: tło, mgła, światła, cień, ton, kamera, wygładzanie w każdej jakości mapy. (c) Lista elementów planszy z palety zwykłej i pustynnej (kafle, las, skały, woda, trawa, mur, wieże, brama, zabudowa, strefa rozstawiania) z modelem po obu stronach.
## GOAL
Pusta plansza bitwy (bez oddziałów) z kamerą bitwy weba wygląda w porcie tak jak w webie, i pilnują tego stałe sceny web_compare.
## KRYTERIA KOŃCA
1. Nowe sceny w medium i high, rc 0, progi bez zmian: battle_field (zwykła plansza, kamera domyślna), battle_desert (paleta pustynna) i battle_siege (mur z bramą i wieżami, zabudowa za murem). Strefa rozstawiania ma ROI w jednej z nich. Ten sam układ kafli po obu stronach, potwierdzony porównaniem danych, nie tylko obrazu.
2. Kamera zgodna: rzuty co najmniej 6 punktów planszy różnią się najwyżej o 0,1 px w kadrze domyślnym i przybliżonym.
3. ROI na każdy rodzaj elementu z NAJPIERW (c) i na cień słońca; negatywy czerwienieją w obu jakościach: brak elementu, inny kolor palety, brak cienia, brak mgły albo wyłączone światło fill. Jeśli któregoś negatywu obraz nie łapie, raport podaje dlaczego i co łapie go zamiast obrazu.
4. Znalezione różnice portu są naprawione w kodzie renderera, którego używa okno; droga okna (gpu3d/battle.rs) rysuje tymi samymi ustawieniami co scena, potwierdzone testem albo wskazaniem wspólnej funkcji plik:linia. Różnica wymagająca zmian poza allowlistą = opis z dokładnym miejscem.
5. Sprawdzona też kolejność rysowania (checkDrawOrder) i liczba obiektów web = port.
6. 57 dotychczasowych scen bez zmian: klatki identyczne bajtowo z bazą w medium i high.
## REGUŁA PRZECIW SAMOOSZUKIWANIU
Ciemna plansza na prawie czarnym tle daje niskie MAE nawet wtedy, gdy elementów brakuje: wynik całej klatki nie jest dowodem, liczą się ROI i negatywy. Kopia kodu weba w harnessie nie jest webem. Obejrzyj klatki obu stron.

## REGUŁA WEB ROZSTRZYGA (dyspozycja właściciela 2026-12-24, zasada 13 w CLAUDE.md na claude/rust-sivvrn)
Jeśli masz pytanie, najpierw sprawdź w kodzie gry webowej (pin 07d2fbd72f758705f8e1d59cc4968027ffbafe75, git show i git grep w gra/src), czy nie ma rozwiązania i konkretnego sposobu działania. Jeśli jest, przyjmij je tak jak w wersji webowej, bez pytania, i zapisz w raporcie z plik:linia. Pytanie (DECISION_REQUIRED) zgłoś dopiero, gdy widzisz konflikt, nierozwiązany problem albo coś w webie nie jest przedstawione, lub gdy sprawa jest spoza gry (allowlista, limit rund, uprawnienia, środowisko). Dotyczy to też uwag Final Control oznaczonych jako decyzja człowieka.
## ALLOWLISTA
rust-port/renderer/src/battle/**, src/gpu/battle.rs i pliki gpu potrzebne do znalezionej różnicy (z uzasadnieniem w raporcie), rust-port/renderer/src/gpu.rs (eksport oraz nieaktualne słowo „unlit” w komentarzu w wierszu 30, uwaga Final Control D1-37+38+46), rust-port/renderer/tests/** (sceny i testy tematu, najlepiej nowy moduł), rust-port/renderer/tools/web_compare/**, .github/workflows/rust-renderer.yml (lista high i opis), dyspozycje/autobot/runs/R-CLAUDE-R3D-D1-SCENA-BITWA-TEREN-20261224/.
Kod src-tauri/src/gpu3d prowadzi D2 (w toku: paski oddziałów do kamery, minimapa bitwy): tylko czytaj. Oddziały na planszy robi osobna poz. 42.
## IZOLACJA
Jeden worktree tematu, gałąź claude-wip/d1-scena-bitwa-teren, baza 6303c652a01140d369770eea7491fd76311a8a61 (wip + D1-37+38+46 + D1-51, 57 scen). Przed pracą git log -1 i git status --short; rozbieżność = BLOCK (nieśledzone raporty NN-*.md w katalogu runs/<ID>/ i .target są oczekiwane, nie commituj ich). Mutacje cofaj przez kopię pliku, nie przez git checkout.
## BRAMKI
Z rust-port/renderer: cargo test bez cech i z gpu (--test-threads=1), cargo +1.100.1 clippy -D warnings (oba) i fmt --check (wersja z CI); run.sh all medium i all high z OSOBNYMI CARGO_TARGET_DIR, jeśli równolegle (klatka portu leży w $CARGO_TARGET_DIR/web_compare); src-tauri --features gpu3d: clippy --all-targets i test --lib; rust-port/client cargo test; cargo +1.88 check; actionlint; node tools/bramki-przed-push.mjs --plan i bramki szybkie; git diff --check.
## PROCEDURA PRZY FAIL
Evaluator wskazuje konkretny defekt (plik:linia) i poprawkę; kolejna runda na tym samym ID i gałęzi, najwyżej 5 rund, potem LIMIT-5-EXCEEDED.
## GRANICE
R-PROC-AUTOBOT.md §9; progi bez zmian; bez gra/ (web tylko z pinu), engine, view-model i client; bez push, merge, PR, deployu i natywnego uruchamiania aplikacji. Zmiana progu lub decyzja produktowa = DECISION_REQUIRED.
## ŚRODOWISKO
Równolegle działają inne tematy na tych samych 4 rdzeniach: pliki robocze i WORK_DIR trzymaj we własnym podkatalogu /tmp/claude-0/s/218333677448/scratchpad/tmp-bteren, nie zmieniaj cudzych katalogów ani procesów. Ustaw CARGO_PROFILE_DEV_DEBUG=0 i CARGO_PROFILE_TEST_DEBUG=0; duże katalogi (target, node_modules, klatki) usuń po użyciu.

# RUNDA 2/5: poprawka testu strażnika listy scen (dopisek orkiestracji D1, 2026-12-25)
## WYZWALACZ
Runda 1: Final Control PASS-WITH-NOTES. Po dołączeniu wip bramka web-compare-high-testy jest czerwona: test tools/check-web-compare-high.test.mjs (D5-76) zakładał, że owner_colors kończy listę scen high, a ten temat dopisał sceny za nią. Orkiestrator zgodził się na zmianę tego pliku osobnym commitem, pod warunkiem Evaluatora i Final Control.
## ZMIANA
Commit po scaleniu: tools/check-web-compare-high.test.mjs, tylko test „a scene removed from the high step fails the run”. Strażnik check-web-compare-high.mjs bez zmian. Wykonana ręcznie przez orkiestrację D1, dlatego wymaga niezależnej oceny.
## ZAKRES RUNDY 2 (Evaluator i Final Control)
Oceniana jest WYŁĄCZNIE ta poprawka i stan po scaleniu z wip; obrazu scen nie mierz od nowa (renderer i testy scen nie zmieniły się od rundy 1 poza scaleniem).
R2-1. Test usuwa owner_colors z listy high niezależnie od miejsca w wierszu (początek dopisków, środek, koniec) i nie trafia w komentarz; asercja „dokładnie jeden wiersz” działa: zero albo dwa wiersze = czerwony test.
R2-2. Test nadal wykrywa zepsutego strażnika: gdy strażnik nie zgłasza brakującej sceny, test jest czerwony (mutacja, cofnięta przez kopię pliku).
R2-3. node --test tools/*.test.mjs tools/**/*.test.mjs: 0 niezdanych; node tools/check-web-compare-high.mjs: rc 0.
R2-4. git diff względem wip poza dyspozycje/ zawiera tylko pliki z allowlisty rundy 1 oraz tools/check-web-compare-high.test.mjs.
R2-5. cargo +1.100.1 fmt --check i clippy -D warnings --features gpu w rust-port/renderer rc 0; node tools/bramki-przed-push.mjs rc 0 (node_modules frontend-v2 są zainstalowane).
## ALLOWLISTA RUNDY 2
Jak w rundzie 1 oraz tools/check-web-compare-high.test.mjs.
## STAN NA 2026-12-30
Dołączony wip e5fad4d3f (scalenie 49e440974, bez konfliktów). Oceniany jest HEAD gałęzi.
