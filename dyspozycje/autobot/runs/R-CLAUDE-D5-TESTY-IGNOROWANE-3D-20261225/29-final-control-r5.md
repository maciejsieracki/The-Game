STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225
GOAL: Ręczny przebieg CI wykonuje wszystkie testy #[ignore] gpu3d i renderera; strona przebiegu mówi, które działają, które nie i jakie wypisały pomiary (dispatch, runda 5/5).
ZMIANY/COMMIT: Stan oceniony: 5b6628dc91d202564a0e92194ccb2e9a8bcb26f7 (claude-wip/d5-ignorowane-3d). Zakres rundy 5 (diff df25aaf40e..HEAD), wszystko w allowliście: tools/ignorowane-testy-lista.json, tools/ignorowane-testy.mjs, tools/ignorowane-testy.test.mjs, katalog runu (00-dispatch.md). Brak zmian w gra/, kodzie Rust, Cargo.toml, Cargo.lock. Nie commitowano, nie poprawiano kodu.
TESTY: patrz tabela K1 poniżej.
BLOKADY: brak blokad formalnych. Pomiar G2 w tej rundzie nie wykonany (powód w tabeli). Raporty operatora i obrony nie były czytane (zgodnie z dispatchem).
RUNDY: 5/5 (ostatnia runda; limit osiągnięty, ale werdykt jest PASS-WITH-NOTES, więc nie LIMIT-5-EXCEEDED). Ostatni werdykt przed tą rundą: FC r4 (25-final-control-r4.md) nie był czytany; werdykt tej rundy oparty na pomiarze.
NASTĘPNY KROK: integracja orkiestratora po READY_FOR_DEPLOY; przed integracją uwagi z sekcji "Uwagi" (nie blokują). Ręczny przebieg G2/G3 na GitHubie wykonuje dział po wypchnięciu gałęzi -fc (zgodnie z dopiskiem rundy 2).
DEPLOY/PUSH: NIE WYKONANO

## Zarzuty i odpowiedzi
Dispatch: zarzutów brak, odpowiedzi brak. Nic do rozstrzygnięcia (NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA: nie dotyczy).

## Kontrola zakresu
- merge-base(5b6628dc91, 38e8e9e9) = 38e8e9e9 (baza). merge-base(5b6628dc91, df25aaf40e) = df25aaf40e.
- Diff rundy 5 (df25aaf40e..HEAD): 4 pliki, wszystkie w allowliście (tools/ + katalog runu). Bez gra/.
- Diff skumulowany względem bazy 38e8e9e9 (232 pliki): zawiera pliki Rust src-tauri/src/gpu3d (recovery.rs, runtime.rs, siege_tests.rs itp.) oraz testdata, pochodzące z commitów innych tematów wciągniętych przez wip (np. 286e1cd580, 2d690edd78, 3669f6421a z R-CLAUDE-R3D-D2-AWARIA-GPU). Nie są to zmiany D5 w tej rundzie; zob. uwagi.
- rust-port-wip/claude-d5-gpu3d-wolne-fc@a0912113f (poz. 74) jest przodkiem HEAD (`git merge-base --is-ancestor` = 0), więc jej zmiany w tauri-gpu3d.yml już są w gałęzi; wynik merge-tree: zbędny, zawarte.
- gra/ w diffie skumulowanym: 0 plików.
- `git diff --check` (base..HEAD i df25aaf..HEAD): exit 0.

## K1: tabela kryteriów (pomiar na 5b6628dc91)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| G1 spis #[ignore] (policzyć samemu) | `grep -rn '#\[ignore' src-tauri/src/gpu3d rust-port/renderer` = 14 (src-tauri 11: runtime.rs:2758,3340; resize_leak_tests.rs:648; map_ui_tests.rs:622; scene.rs:4287,4829,5204; siege_tests.rs:1154,1847,2621; state_event.rs:133; renderer 3: pick_terrain_accel.rs:252; view_frame_objects.rs:193,240). Straznik: `OK: 14 #[ignore] w zrodle, 14 wpisow na liscie, wszystkie z powodem`. Rejestr podawał 9+3=12, pomiar daje 14. | spełnione (liczba rozbieżna z rejestrem, zob. uwagi) |
| G1 pola na liście (plik, nazwa, powód, GPU, profil, pliki/zmienne, zapis) | `node -e` na liście: pola plik, funkcja, powod, gpu, profil, srodowisko, cel, limitSekund, dzial; `sprawdzListe` odrzuca brak pól. Pole `linia` usunięte zgodnie z R2. | spełnione (plik:linia podaje teraz grep, nie lista) |
| G2 każdy test na lavapipe, wynik, czas real/user, pomiar | NIE ZMIERZONO w tej rundzie. Powód: 14 testów po max 900 s każdy plus budowy release na 4 rdzeniach; od pomiaru r4 (bce25fe566, kod 77b9806155) zmieniło się 60 plików Rust z wip innych działów, więc stary pomiar nie opisuje 5b6628dc91. Ostatni wynik (r4): 14/14 OK, plik 24-g2-pomiar-r4.txt. Pomiar nie został też wykonany w miejsce kryterium. | niespełnione-niezmierzone (podany powód) |
| G3 job tylko na żądanie, nie blokuje push; wejście w istniejącym workflow; uzasadnienie; gotowe polecenie gh api | tauri-gpu3d.yml: `workflow_dispatch:` l.111, input `testy_ignorowane` l.113-116, job `ignorowane` l.276 z `if: github.event_name == 'workflow_dispatch' && inputs.testy_ignorowane` (l.278); `actionlint` na tauri-gpu3d.yml i rust-renderer.yml exit 0. Uzasadnienie z dopisku działu r2 (przebiegi workflow_dispatch tauri-windows.yml bez pliku na main). Gotowe polecenie gh api: nie sprawdzono (raporty nie były czytane zgodnie z dispatchem). Ręczny przebieg na GitHubie: nie wykonany, poza zakresem FC. | spełnione (polecenie gh api: nie sprawdzono, z powodu zakazu czytania raportów) |
| G4 brak GPU / pominięcie / zero testów czerwieni job; jeden padnięty nie zatrzymuje reszty; pomiary bez progów | `node --test tools/ignorowane-testy.test.mjs` = 40 pass, 0 fail; testy ocenWynik (SKIPPED, `running 0 tests`, brak `ok. 1 passed`) i uruchomWszystkie (kontynuacja po błędzie). Kod: ocenWynik i uruchomWszystkie w tools/ignorowane-testy.mjs. Bez przebiegu cargo. | spełnione (testy jednostkowe) |
| G5 nowy #[ignore] bez listy wykrywa straznik wpięty w job i bramki; powód wymagany | straznik w tauri-gpu3d.yml l.176 (job gpu3d) i l.309 (job ignorowane); mapa bramek tools/bramki-przed-push.map.json wpis `ignorowane-testy` (l.101-108) i wpis gpu3d (l.406). Mutacja (a) poniżej: nowy #[ignore] → exit 1. | spełnione |
| G6 niedziałające testy nie naprawiane ani nieusuwane; lista z przyczyną i działem | lista ma powod i dzial dla 14 wpisów (wymagane przez sprawdzListe); `git diff --name-only df25aaf40e..HEAD` nie dotyka kodu testów. | spełnione |
| G7 mutacje: nowy #[ignore] spoza listy; test z listy usunięty z kodu; pusty filtr | (a) nowy `#[ignore = "nowy"] #[test] fn perf_nowy_mut` dopisany do runtime.rs → exit 1, `#[ignore] spoza listy` + `liczba 15 != 14`. (b) `#[ignore = "measurement (llvmpipe), run on demand"]` z runtime.rs:2758 zamieniony na `#[test]` → exit 1, `T01 ... wpis z listy bez #[ignore]` + `liczba 13 != 14`. (c) pusty filtr: test `ocenWynik` na `running 0 tests` → FAIL (zielony w 40/40). Kod przywrócony `git checkout`, `git status` czysty. | spełnione (c przez test jednostkowy, nie przez cargo) |
| G8 actionlint; node --test tools/*.test.mjs tools/i18n/*.test.mjs; strażniki workflow; mapa bramek test K2; KOD-EN --base 38e8e9e9; git diff --check | actionlint exit 0. `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 524 pass, 0 fail. rust-testy-po-lint: violations=0, exit 0. rust-lint-coverage: missing=0 stale=0, exit 0. cargo-locked-check: naruszeń=0, exit 0. bramki-przed-push.test.mjs: 66 pass. check-new-code-en.mjs --mode error --base 38e8e9e9: 0 hit, exit 0 (42 ostrzeżeń nieblokujących). git diff --check: exit 0. | spełnione |
| R1 przesunięcie linii testu nie czerwieni straznika | wstawienie linii na początku runtime.rs (przesunięcie T01) → `ignorowane-testy: OK: 14 ... 14 wpisow`, exit 0; test 'moved to another line ... stays green' zielony. | spełnione |
| R2 pole linia usunięte lub informacyjne; wszystkie czytniki zgodne | `grep linia tools/ignorowane-testy-lista.json` = 0 trafień; `sprawdzListe` nie wymaga linia; czytniki linia w mjs to tylko lokalne wyniki z pliku źródła (`znajdzIgnorowane`, komunikat duplikatu). Test 'the list has no linia field, so its absence is valid' zielony. | spełnione |
| R3 wstawienie linii zostawia straznika zielonym; mutacje G7 nadal czerwone | R1 zielone (powyżej); test 'a new #[ignore] added above a listed test is still red' zielony; mutacje (a), (b) czerwone. | spełnione |
| R4 bramki G8 na bieżącym wip | wszystkie bramki z G8 wykonane na 5b6628dc91 (powyżej). | spełnione |

Kryteria niemierzalne w tej rundzie (osobno, z powodem):
- G2 pomiar lavapipe 14 testów: koszt czasu i zmiana Rust od pomiaru r4 (zob. tabela).
- G3 gh api dispatches: zakaz czytania katalogu raportów w tej roli; ręczny przebieg na GitHubie wykonuje dział po wypchnięciu -fc.

## Uwagi (nie blokują PASS-WITH-NOTES, nie wymagają poprawki przed integracją)
1. Liczba #[ignore] wynosi 14 (11 src-tauri + 3 renderer), rejestr podaje 9 i 3. Lista i straznik są zgodne z kodem (14/14), więc to rozbieżność w rejestrze, nie w tym temacie. Do uzgodnienia z działem D5 przy aktualizacji rejestru.
2. Skumulowany diff gałęzi względem bazy 38e8e9e9 zawiera zmiany Rust (src-tauri/src/gpu3d, testdata) z commitów innych tematów (np. R-CLAUDE-R3D-D2-AWARIA-GPU) wciągniętych przez wip. Dispatch zakazuje zmian Rust w tym temacie; w rundzie 5 nie ma ich w diffie. Integrator powinien to sprawdzić przy scalaniu, tak aby D5 nie wnosił kodu Rust obcego działu.
3. G2 jest ostatnio zmierzone na 77b9806155 (r4). Przed integracją warto powtórzyć pomiar na wip albo zaakceptować stary pomiar świadomie.
4. KOD-EN: 42 ostrzeżenia nieblokujące, m.in. polskie komunikaty asercji w tools/ignorowane-testy.test.mjs:412 i :429. Komunikaty guarda są po polsku z góry projektu, więc to nit.
5. Nie pushowano, nie tworzono PR, nie merge'owano, nie uruchamiano natywnej aplikacji Tauri, nie uruchamiano npm run build/dev w gra/.

## Werdykt
PASS-WITH-NOTES. defenseNeeded=false: wszystkie mierzalne kryteria K1 (G1, G3-G8, R1-R4) spełnione na 5b6628dc91; G2 niezmierzone w tej rundzie z podanym powodem; uwagi nie wymagają poprawki przed integracją.
