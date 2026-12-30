STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-GPU3D-NAJWOLNIEJSZE-20261225 (rejestr D5 poz. 74)
GOAL: strona przebiegu gpu3d pokazuje 10 najwolniejszych testów z czasem i ostrzega, gdy test przekroczy próg, zanim job zbliży się do limitu.
ZMIANY/COMMIT: baza d0a4682140bd0d81118156397ddf9e31d32fdec2 (gałąź claude-wip/d5-gpu3d-wolne). Commit obrony z poprawkami: 6f04dca4e (pełny SHA końcowego commita w polu commit wyniku, to jest commit raportu). Allowlista, zmienione pliki:
- .github/workflows/tauri-gpu3d.yml (+7: krok Setup Node, actions/setup-node@v4, node-version 22, przed krokiem testów)
- tools/gpu3d-czasy.mjs (1 linia, ok. 235: prefiks ">= " dla testu przerwanego z dolną granicą)
- tools/gpu3d-czasy.test.mjs (+12: nowy test ostrzeżenia z ">=")
- dyspozycje/autobot/runs/R-CLAUDE-D5-CI-GPU3D-NAJWOLNIEJSZE-20261225/10-operator-r1.md (sekcja 3, lista MIERZONE: dopisany several_buttons z n=4)
- dyspozycje/autobot/runs/R-CLAUDE-D5-CI-GPU3D-NAJWOLNIEJSZE-20261225/12-obrona-r1.md (ten raport)
Nie zmieniono: src-tauri/, rust-port/, gra/, tools/bramki-przed-push.map.json, dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md. Niecommitowany plik 11-evaluator-r1.md w worktree zostawiony bez zmian (nie należy do commita Obrony).

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ — zarzut trafny. Sprawdzone na logach CI (gh api, joby gpu3d sześciu przebiegów 51666097318, 51664312003, 51724287594, 51723273315, 51722158449, 51719664750; czas testu = koniec linii testu minus koniec poprzedniej, jak w skrypcie). gpu3d::battle_camera::tests::several_buttons_work_like_in_the_web wystąpił w 4 z 6 przebiegów (51719664750, 51722158449, 51723273315, 51724287594; w 51666097318 i 51664312003 go nie ma w logu, bo test powstał później), próbki 65,5 / 65,9 / 43,4 / 44,3 s, mediana 54,9 s (n=4). Inne mediany z tego samego skryptu zgodne z sekcją 3 raportu Operatora: reach 156,7 s (n=6), bars 67,6 s (n=6), battle_window_changes 44,8 s (n=6). Poprawka: tools/…/10-operator-r1.md, sekcja 3, linia MIERZONE — dopisano several_buttons (n=4, mediana 54,9 s, z wyjaśnieniem n=4) przed battle_window_changes_free_gpu_resources, czyli jako 5. pozycja. Przewidywanie „ok. 21 s” pozostaje w sekcji PRZEWIDYWANE (54,9 × 0,376 ≈ 20,6), bo nie jest pomiarem nowej konfiguracji. Próg 30 s bez zmian.

2. PRZYJMUJĘ — nit trafny. tools/gpu3d-czasy.mjs:235 (commit 6f04dca4e): `${t.lowerBound ? '>= ' : ''}${fmtS(t.durS)} s`, czyli ostrzeżenie dla testu przerwanego pisze „took >= X s”, zgodnie z tabelą (linia 201). Dodany test „threshold: an interrupted test over the threshold is warned with a lower bound '>='” (tools/gpu3d-czasy.test.mjs, nowy blok po teście progu): analizuj() na logu z testem przerwanym (gpu3d::x::cut, brak wyniku) i ostatnim wpisem 40 s; asercja: ostrzeżenie zawiera „gpu3d::x::cut took >= ”. Dowód, że test łapie błąd: kopia skryptu z HEAD (sprzed poprawki) + nowy test → „not ok 14 - threshold: an interrupted test…”; po poprawce 22/22 zielone. (W tej kopii padł też test 22 — czyta .github z repo, kopia go nie ma; to artefakt kopii, nie defekt.)

3. PRZYJMUJĘ — ryzyko trafne, wybrano przypięcie node (nie komentarz). .github/workflows/tauri-gpu3d.yml:156–161 (commit 6f04dca4e): nowy krok „Setup Node” z actions/setup-node@v4 i node-version 22, przed krokiem „Tests (feature gpu3d, serial, REQUIRE_GPU=1)”; ten sam wzorzec co .github/workflows/bridge-contract.yml:76–79 i msrv.yml:59–61. Komentarz w YAML uzasadnia krok (skrypt czasu działa na node). Walidacja lokalna: actionlint .github/workflows/tauri-gpu3d.yml rc 0. Krok na runnerze nie był uruchomiony (brak rerunów CI zgodnie z granicami).

## TESTY

- node --test tools/gpu3d-czasy.test.mjs: 22/22 (przed obroną 21/21).
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: 378/378 (przed obroną 377/377).
- node --test tools/bramki-przed-push.test.mjs: 63/63.
- actionlint .github/workflows/tauri-gpu3d.yml: rc 0.
- git diff --check (staged, przed commitem): rc 0; `git diff --cached --check` przed commitem 6f04dca4e czysto.
- Mutacja nita: test z punktu 2 czerwony na skrypcie sprzed poprawki (patrz odpowiedź 2).
- Pomiar n=4 z logów CI: patrz odpowiedź 1 (dane pobrane gh api do scratchpada, nie do repo).
- Nie uruchamiano cargo ani lokalnego przebiegu gpu3d (plan: niewymagane, zmiany dotyczą skryptu, testu i YAML). Nie powstał CARGO_TARGET_DIR, nic do usunięcia.
- Worktree tematu nie usuwano.

## BLOKADY

Brak blokad Obrony. Otwarte, tylko na CI (jak w raporcie Operatora): pierwszy zielony przebieg na tym kodzie jest pomiarem nowej konfiguracji (opt-level) i progu 30 s; krok podsumowania po przekroczeniu limitu joba jest przewidywaniem (always()); krok Setup Node nie był uruchomiony na runnerze.

Do decyzji orkiestratora (poza allowlistą, nie zmieniano):
- Atrybucja commitu: dispatch wskazuje „Co-Authored-By: Claude <noreply@anthropic.com>”, a atrybucja systemowa sesji wskazuje „Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>”. Użyto wersji systemowej (Haiku 5.5) plus Claude-Session z dispatchu; tak samo jak Operator w R1, pkt 6. Do decyzji, czy zmienić.
- Rejestr D5 poz. 74 (dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md:386) podaje 157 s dla window_frames_do_not_accumulate_gpu_resources; właściwy test 157 s to window_frames_reach_the_screen_without_leaving_the_gpu (src-tauri/src/gpu3d/runtime.rs:2961). Plik poza allowlistą tematu.

## RUNDY

1/5 (Obrona R1).

## NASTĘPNY KROK

Final Control na commicie 6f04dca4e i raporcie obrony (kolejność: Operator R1 → Evaluator R1 → Obrona R1 → Final Control). Integracja przez orkiestratora po FC; bez push, merge, PR.

## DEPLOY/PUSH: NIE WYKONANO
