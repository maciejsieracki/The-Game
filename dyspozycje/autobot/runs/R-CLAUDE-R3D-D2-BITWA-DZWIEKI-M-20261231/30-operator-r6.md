# OPERATOR — R-CLAUDE-R3D-D2-BITWA-DZWIEKI-M-20261231, runda 6/10

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-DZWIEKI-M-20261231 (D2-81)
GOAL: W bitwie w porcie słychać te same dźwięki i tło co w web, w tych samych momentach, a M wycisza i włącza jak w web.

ZMIANY/COMMIT: commit kodu i tabeli 7c7b756b552b089b116756e33be62c5398d54e87 (poprzedni stan cfa4d7eb1254df448761562556609dd1aae14197) oraz osobny commit z tym raportem. Gałąź claude-wip/d2-bitwa-r5.
- src-tauri/src/gpu3d/battle_audio.rs, battle.rs: cios wręcz słychać w chwili trafienia (nowy defekt, patrz niżej).
- runs/.../tabela-dzwieki.md: ustalenia 1-3.
- runs/.../29-final-control-r5.md: dołączony do gałęzi (tak jak raporty FC rund 3 i 4).

## Ustalenia Final Control

1. Wiersz 1: ustalenie jest trafne tylko częściowo. Cytowany test ISTNIEJE: `M in the window toggles the sounds and the music once per press`, src-tauri/frontend-v2/src/controller/battleAudio.test.mjs:211. FC szukał tylko w src-tauri/src, a nazwa w tabeli była ucięta. Poprawka: pełne nazwy i ścieżki trzech testów (frontowego oraz dwóch z Rusta). Ta sama wada była w wierszu 14 (ucięta nazwa testu), też poprawiona.
2. Wiersz 6: wpisany dowód, z korektą przesłanki. Web rzeczywiście woła `_sfxMelee` drugi raz przy kontrataku (battleScene.ts:9141 → :8812), ale synchronicznie w tej samej klatce, więc limit 40 ms (:11046) ten dźwięk odrzuca: przy speedMul<16 słychać jeden cios. Wniosek z czytania kodu, niezmierzony w przeglądarce. Port nie emituje Melee dla kontrataku (`counter_strike` daje `Damage`, siege_tactics_loop.rs:7592; jedyna emisja `Melee` :3597). BRAK ŹRÓDŁA zostaje dla speedMul>=16: gdy pierwszy cios odpadnie w losowaniu 18%, web losuje drugi raz (:11047), a port nie.
3. Wiersz 3: status brzmi teraz „ZROBIONE w main / NIE_ZMIERZONO w oknie 3D”.
4. 27-evaluator-r5.md: usunięty z worktree, przeniesiony (nie skasowany) do /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-BITWA-DZWIEKI-M-20261231/27-evaluator-r5.md.
5. Potwierdzone: właściwy SHA stanu po rundzie 5 to cfa4d7eb1254df448761562556609dd1aae14197.

## Nowy defekt, znaleziony i naprawiony w tej rundzie (spoza listy)

Port grał cios wręcz na starcie wypadu (`SceneCall::LungeStart`), a web gra go w chwili trafienia `localT >= BLOW_HIT_T` = 150 ms (battleScene.ts:9122-9124). Przy prędkości 1 dźwięk był o ok. 150 ms za wcześnie, wbrew GOAL „w tych samych momentach”; tabela tego nie wykazywała. Naprawa w allowliście, jak w web:
- `take_new` trzyma cios do `t0 + BLOW_HIT_T` czasu bitwy (pauza i prędkość działają przez vNow);
- cios, który trafiłby po końcu bitwy, milczy (web :9118).

Uwaga: w oblężeniu vNow przesuwa się z odpowiedziami silnika, więc dźwięk czeka tak samo jak widoczny wypad. W natywnym oknie NIE_ZMIERZONO.

## TESTY (RUSTUP_TOOLCHAIN=1.100.1)

- cargo test --features gpu3d --lib: 426 passed, 0 failed, 14 ignored (przed rundą 424; +2 nowe testy). Po tym przebiegu zmieniły się tylko numery linii w komentarzach.
- Nowe testy: `melee_clash_is_heard_when_the_blow_connects`, `a_blow_cut_off_by_the_end_of_the_battle_is_silent`.
- Mutacja (cios znowu w t0, potem przywrócenie z kopii, cmp zgodny): oba nowe testy czerwone.
- W teście `new_calls_are_heard_once_and_in_order` zmieniona tylko sygnatura wywołania i pole licznika; asercje bez osłabienia.
- cargo fmt --check, clippy z cechą gpu3d i bez (--all-targets -D warnings): exit 0.
- git diff --check 514eb8103..HEAD: exit 0.
- check-new-code-en --base 514eb8103: 0 trafień, exit 0.
- node --test na wszystkich plikach *.test.mjs frontend-v2: 970 testów, 963 pass, 0 fail, 7 skipped.
- node tools/bramki-przed-push.mjs: exit 0, szybkie bramki zielone (w tym frontend-v2-szybkie, testdata-gen, i18n-kod-en).
- bridge_contract: nie uruchamiany, src-tauri/src/lib.rs jest identyczny z bazą 514eb8103.
- Czerwień rust-testy-po-lint z bazy (dopisek orkiestratora) nie była ponownie mierzona.
- NIE_ZMIERZONO: odsłuch, natywne okno, harnessy Playwright i pełne gpu3d na lavapipe (tylko CI).

## BLOKADY

Brak blokad technicznych. Do decyzji człowieka (bez zmian):
- ryzyko ciszy, gdy gest był tylko w oknie 3D (wiersz 3, NIE_ZMIERZONO);
- parytet wierszy 6 (teraz tylko kontratak przy speedMul>=16), 9 i 13;
- powtórzenia klawisza M: kryterium 3 zlecenia („raz na naciśnięcie”) kontra zachowanie web.

RUNDY: 6/10
NASTĘPNY KROK: Evaluator rundy 6 (w szczególności nowa zmiana w gpu3d i korekty ustaleń 1 i 2), potem Final Control.
DEPLOY/PUSH: NIE WYKONANO
