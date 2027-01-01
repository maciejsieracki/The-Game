# FINAL CONTROL — R-CLAUDE-R3D-D2-BITWA-DZWIEKI-M-20261231, runda 5/10

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-DZWIEKI-M-20261231
GOAL: W bitwie w porcie słychać te same dźwięki i tło co w web, w tych samych momentach; M wycisza i włącza jak w web.
ZMIANY/COMMIT: Przegląd stanu cfa4d7eb1254df448761562556609dd1aae14197 (gałąź claude-wip/d2-bitwa-r5, worktree d2-81, czysty poza nieśledzonym 27-evaluator-r5.md). Zakres względem bazy integracyjnej 514eb8103d: 29 plików, wszystkie w allowliście (src-tauri/frontend-v2/**, src-tauri/src/gpu3d/**, src-tauri/src/lib.rs nietknięty w tej rundzie, dyspozycje/.../runs/R-CLAUDE-R3D-D2-BITWA-DZWIEKI-M-20261231/**). Poza allowlistą: 0. Nie zmieniano kodu ani gra/.
TESTY: patrz tabela K1 poniżej.
BLOKADY: (1) Ryzyko ciszy przy gescie tylko w oknie 3D (zarzut 1) — jawnie NIE_ZMIERZONO w tabela-dzwieki.md, wiersz 3. (2) Fałszywe odniesienie do testu w tabela-dzwieki.md, wiersz 1 (patrz finding 1). (3) Różnice parytetu wiersze 6, 9, 13 oraz wiersz 1 (repeat) — do decyzji człowieka (zarzut 3, 4).
RUNDY: 5/10 (ten przegląd: runda 5 tematu; limit 10 nieosiągnięty).
NASTĘPNY KROK: Obrona poprawia tabela-dzwieki.md (finding 1 i 2) na tym samym ID i gałęzi; następnie ponowny przegląd FC. Decyzje z zarzutów 1, 3, 4 należą do właściciela.
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia rozstrzygające zarzuty

Numery zarzutów jak w zleceniu.

1. DO DECYZJI CZŁOWIEKA. Teza potwierdzona: `grep -rn 'autoplay\|additionalBrowserArgs\|autoPlay' src-tauri/src src-tauri/tauri.conf.json` = 0 trafień; `resume()` bez sprawdzenia aktywacji w `src-tauri/frontend-v2/src/battlePanels/battleAudio.ts:226` i `:246`; gest nasłuchuje na `target` (`controller/battleAudio.ts:141-142`). Odpowiedź (wariant „jawne NIE_ZMIERZONO”) spełnia wprost wariant wskazany w zarzucie. Naprawa natywna nie istnieje w allowliście. Akceptacja ryzyka należy do właściciela.
   Uwaga (nit): wiersz 3 ma w kolumnie „Status” „ZROBIONE”, a ryzyko okna 3D jest opisane tylko w tekście. Zalecana zmiana: „ZROBIONE w main / NIE_ZMIERZONO w oknie 3D”.

2. NAPRAW. Potwierdzone: `grep -c 'patrz BLOKADY' tabela-dzwieki.md` = 0. Wiersz 3 odsyła do `28-obrona-r5.md`, blokada 1. Zarzutu nie weryfikowano w treści raportu operatora (poza zakresem FC).

3. DO DECYZJI CZŁOWIEKA (z korektą dowodu, patrz finding 2). Różnice wierszy 6, 9 i 13 są opisane jako RÓŻNICA lub BRAK ŹRÓDŁA, zgodnie z kryterium 1 zlecenia. Czy to wystarcza na GOAL „w tych samych momentach”, rozstrzyga człowiek. Źródło (`rust-port/renderer/src/battle/playback.rs`, `rust-port/engine/src/domain/siege_tactics_loop.rs`) jest poza allowlistą, więc nie naprawiono.

4. DO DECYZJI CZŁOWIEKA (konflikt kryterium 3 zlecenia z zachowaniem web). Potwierdzone: web `_onKeyMute` (`gra/src/battle/battleScene.ts:10936-10949`, pin 07d2fbd72) nie sprawdza `e.repeat`; port: `controller/battleAudio.ts:147` (`if (!audio || event.repeat) return;`) i `public/map3d/input.js:161` (`isMuteKey(e) && !e.repeat`). Odstępstwo jest opisane w wierszu 1 tabeli z odnośnikami. Kryterium 3 zlecenia wprost wymaga „raz na naciśnięcie”, a standardowa dyspozycja każe iść za web. To konflikt, więc rozstrzyga właściciel.

## Ustalenia do naprawy (dla Obrony)

1. (important, fałszywa teza w tabeli) `tabela-dzwieki.md`, wiersz 1, kolumna „Port po”: cytowany test `M in the window toggles...` nie istnieje. `grep -rn "M in the window\|toggles" src-tauri/src` nie daje dopasowania do nazwy testu. Istniejące testy M po stronie Rust to `mute_key_of_the_map_window_reaches_main` (`src-tauri/src/gpu3d/battle_camera.rs:820`) i `mute_is_the_key_m_of_either_case_only` (`src-tauri/src/gpu3d/battle_audio.rs:162`). Poprawka: wpisać prawdziwe nazwy testów albo usunąć nieistniejący.
2. (important, dowód w wierszu 6 jest niepełny) `tabela-dzwieki.md`, wiersz 6: zapis „czy to zawsze jeden cios na wypad, nie zweryfikowano” jest już rozstrzygalny. Web `_doMeleeAttack` gra drugi cios kontrataku: `battleScene.ts:9141` (`_singleBlow(defender, attacker, false)`), który przez `_singleBlow` wywołuje `_sfxMelee` (`:8812`). Port: kontratak emituje `BattleAction::Damage`, a nie `BattleAction::Melee` (`rust-port/engine/src/domain/siege_tactics_loop.rs`, `counter_strike`, około `:7592`), więc `LungeStart` (`playback.rs:837`) nie pada dla kontrataku. Poprawka: w wierszu 6 wpisać ten dowód (BRAK ŹRÓDŁA dla kontrataku) zamiast „nie zweryfikowano”.
3. (nit) Dopisek „27-evaluator-r5.md” jest nieśledzony w worktree operatora (`git status`). Nie wchodzi do commita, nie blokuje, ale warto go nie zostawiać w gałęzi.
4. (nit, dane wejściowe) Zlecenie podaje stan końcowy `cfa4d7eb12b8e3f0a2b1d9c4e5f6a7b8c9d0e1f2`. Taki obiekt nie istnieje (`git cat-file -t` = fatal). Istnieje commit `cfa4d7eb1254df448761562556609dd1aae14197` o tym samym prefiksie 10 znaków i on został zmierzony. Zlecenie należy poprawić.

## K1: tabela kryteriów

Kryteria zebrane z dispatchu (00-dispatch.md, kryteria 1-5, dopiski rund 2, 3 i 5) oraz z bramek.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K-1 Tabela dźwięków, wiersze 1-14 z kolumną „port po” i statusem | Odczyt `tabela-dzwieki.md`: 14 wierszy, każdy z kolumną „Port po” i statusem ZROBIONE / RÓŻNICA / BRAK ŹRÓDŁA | spełnione co do formy; wiersz 1 zawiera fałszywy odnośnik do testu (ustalenie 1) |
| K-2 Parametry syntezy 1:1 z webem | Nie porównywano stałych liniowo w tym przebiegu. Potwierdzono tylko, że tabela i moduł (`battlePanels/battleAudio.ts`, runda 2) tego dotyczą | NIEZMIERZONE w tym przebiegu |
| K-3 M w oknie main i 3D, raz na naciśnięcie, warunki weba | `node --test src/controller/battleAudio.test.mjs src/battlePanels/battleAudio.test.mjs` w `src-tauri/frontend-v2`: 27/27 pass. `cargo test --features gpu3d --lib battle` (pełny filtr, 76 testów): 72 pass, 0 fail, 4 ignored (w tym `mute_key_of_the_map_window_reaches_main`). Filtr `event.repeat`: `controller/battleAudio.ts:147`, `public/map3d/input.js:161`. Warunki pola tekstowego i Ctrl/Meta/Alt: `input.js` oraz `battleAudio.ts` (czytane, nie testowane osobno) | spełnione (odstępstwo od web, patrz decyzja 4) |
| K-4 Koniec bitwy: milknięcie, brak dubli | Testy `battle_end_reaches_main_as_a_sound`, `battle_end_is_heard_once_at_the_speed_of_the_battle` (`battle_camera.rs:847`, `battle.rs:631`) w filtrze `battle`: pass. Node: 27/27 pass (obejmuje test teardown kontrolera) | spełnione (testy zielone) |
| K-5 Test przez prawdziwy kod frontu z atrapą AudioContext; czerwienieje po cofnięciu | Testy zielone. Mutacja (cofnięcie łącznika) NIE uruchomiona w tym przebiegu | NIEZMIERZONE (cofnięcie) |
| K-6 Parytet dźwięków: taran, katapulta, zwycięstwo, strzały, śmierć | Odczyt wierszy 7, 8, 10, 11, 12 tabeli. Źródła web potwierdzone grepem `_sfx*` w pinie | czytane, nie zmierzone runtime |
| K-7 Istniejące testy nieusunięte ani nieosłabione | `git diff 514eb8103..HEAD` na plikach `*.test.*` i `*_tests.rs`: zmiany to dopisywanie (main.cameraKeys.test.mjs: 6 linii, siege_tests.rs: 4 linie). Nie oceniano każdej linii osobno | spełnione co do znaku zmian (+/-) |
| K-8 Bramka: pełny `cargo test --features gpu3d --lib` | NIE uruchomiono pełnego zbioru (tylko filtr `battle`) | NIEZMIERZONE |
| K-9 Bramka: clippy z cechą i bez, `cargo fmt --check` | NIE uruchomiono | NIEZMIERZONE |
| K-10 Bramka: `tsc`, `npm run check`, `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate` | NIE uruchomiono | NIEZMIERZONE |
| K-11 Bramka: `node tools/bramki-przed-push.mjs` | NIE uruchomiono | NIEZMIERZONE |
| K-12 Bramka: `bridge_contract` po zmianie `lib.rs` | `lib.rs` zmieniony o 8 linii w gałęzi; test nie uruchomiony | NIEZMIERZONE |
| K-13 KOD-EN: `node tools/i18n/check-new-code-en.mjs --base 514eb8103d020e6b5bac143608721b7ab6eb3d87 --head HEAD` | exit 0; `0 hit(s); 0 warning(s); 1886 in-scope added line(s) in 14 file(s)` | spełnione |
| K-14 `git diff --check` | `git diff --check 514eb8103..HEAD`: brak wyjścia | spełnione |
| K-15 Allowlista | `git diff --name-only 514eb8103..HEAD` poza allowlistą: 0 plików | spełnione |
| K-16 Stopka commita `Co-Authored-By: Claude <noreply@anthropic.com>`, bez nazwy modelu | `git log` od 514eb8103: 16 wystąpień `Co-Authored-By: Claude <noreply@anthropic.com>` | spełnione (obok jest też linia Claude-Session z innego źródła, dopuszczalna) |
| K-17 Integracja z 514eb8103 (konflikt `main.ts`: obie strony) | `git merge-base --is-ancestor 514eb8103 HEAD`: tak. `main.ts` względem 514: +2 linie (`attachBattleAudio`), bez usuniętych wpisów D2-69 | spełnione co do ancestry i wiersza wpięcia |
| K-18 Odsłuch na sprzęcie | Poza zakresem agenta (NIE_ZMIERZONO z założenia) | NIE_ZMIERZONO |

Zmierzone wyniki testów: `log-FC-BITWA-DZWIEKI-r5/cargo-test-battle.log` (ostatnie 80 linii, wynik `72 passed; 0 failed; 4 ignored`) i `kod-en.log`. Katalog logów: `/tmp/claude-0/s/463370339795/scratchpad/log-FC-BITWA-DZWIEKI-r5/`.

## Zakres pracy FC

- Worktree: zamiast świeżego worktree zleconego w zadaniu użyto istniejącego `d2-81` (ten sam commit, czysty poza nieśledzonym raportem). Wynik: nie zmieniono nic w gałęzi.
- `.target` (CARGO_TARGET_DIR) usunięty po bramce cargo.
- Raport zapisany w worktree tematu, w katalogu runs, zgodnie ze zleceniem.

## Werdykt

FAIL. Powód: fałszywa teza w dowodzie kryterium (test w wierszu 1 nie istnieje, ustalenie 1) i nieaktualny dowód w wierszu 6 (ustalenie 2). Obie wymagają poprawki tabeli w kolejnej rundzie, bez zmian kodu. Decyzje 1, 3 i 4 należą do człowieka. Bramki K-8 do K-12 oraz pomiar K-5 nie były wykonane w tym przebiegu i nie są podstawą PASS.
