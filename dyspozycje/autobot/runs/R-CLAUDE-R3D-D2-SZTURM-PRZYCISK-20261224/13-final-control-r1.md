# FINAL CONTROL, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-SZTURM-PRZYCISK-20261224
GOAL: Gracz z jednostką przy obcym mieście z murem klika je w oknie 3D, dostaje w main ten sam wybór co w web i przyciskiem szturmu zaczyna bitwę, którą okno 3D odtwarza do końca.
ZMIANY/COMMIT: ocena stanu bdb535533eb179d2d015dc75021e9669bdfd2b03; Final Control nie zmienia kodu i nie commituje.

## Zarzuty

Brak zarzutów i odpowiedzi, więc nie ma czego orzekać (NAPRAW / ODDAL / DO DECYZJI: 0 / 0 / 0).

## Baza i zakres

- Historia: 8c94da3f27 (baza) → 02b080ba73 (dispatch) → 6fdc7c98f9 → a980091caf → bdb535533e; merge-base z 02b080ba73 = 02b080ba73.
- `git diff --name-only 8c94da3f HEAD`: 23 pliki, wszystkie z allowlisty. Bez zmian w `ui/**`, `siege_lead.rs`, `battle.rs`, `lib.rs`, `rust-port/`, `gra/`. W `runtime.rs` tylko `World::click` i obsługa jego wyniku, w `mod.rs` sama deklaracja modułu.

## Kryteria końca

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Tabela dróg i odmów | Odczyt `tabela-szturm.md` i porównanie z `git show 07d2fbd72:` (`main.ts` 32470-32670, 36799-36834; `map-attack-city.ts`; `mapSiegeDetect.ts`) oraz `prepare_storm`. Są: klik z zaznaczeniem i bez, panel oblężenia, wybór ataku, pole bitwy / auto / anuluj, warunki, odmowy | spełnione |
| 2. Wybór w warunkach web, klik nic nie zmienia | `the_choice_opens_when_the_web_opens_it` (16 przypadków, stan przed = po) i test drogi: zielone. Mutacje: bez wojny, bez muru, bez zdarzenia, bez mgły: każda czerwona (mgłę łapie `click_on_a_foreign_city_marches_next_to_it`). `Board::attacker` zgodny z `resolveEnemyCityClick` | spełnione |
| 3. preBattle albo zapisana RÓŻNICA | Web pokazuje preBattle, silnik nie daje szans ani składów. Tabela zapisuje RÓŻNICĘ, BRAK ŹRÓDŁA i listę pól dla silnika. Port nie wylicza ani nie wstawia zmyślonych liczb | spełnione (gałąź RÓŻNICA) |
| 4. Sprawdzenie okna 3D przed komendą | Test „without the 3D window no command is sent” (brak okna, widok 2D, błąd odczytu) zielony; bez warunku `runsBattles` czerwony | spełnione |
| 5. Jedna komenda, bieżąca sesja, odmowy | Testy: podwójny klik + Enter + 2, inna sesja, wczytanie, koniec tury w trakcie, 8 odmów z prawdziwego silnika i 4 inne: zielone. Mutacje jednorazowości, sesji, zamknięcia przy wczytaniu i czekania na turę: czerwone. Chromium po podwójnym kliknięciu: jedna komenda (900, 7001). Zmianę stanu w tej samej sesji rozstrzyga silnik odmową bez zmiany stanu | spełnione |
| 6. Fokus i jedno odświeżenie | Test: komenda, potem `focus_map3d`, okno znika; po `map3d://state-changed` dokładnie 1 odczyt stanu. Rust `assert_told(1)` po bitwie | spełnione (fokus natywny: niżej) |
| 7. Oblegaj, Odstąp, machiny | Test: „Oblegaj” `disabled`, z powodem na ekranie, klawisz 1 z obu okien nic nie robi; mutacja bez `turnSiegeOff` czerwona. Panel oblężenia się nie otwiera; tabela wskazuje D6-35 | spełnione |
| 8. Escape, klawisze, klik obok; D2-43/46/47 | Testy Escape, Wycofaj, klik obok i nacisk mapy zielone. `git diff`: istniejące testy frontu bez zmian; w `siege_tests.rs` tylko dostosowanie do zdarzenia nacisku z D2-47, z dokładniejszą asercją, nic nie usunięte | spełnione |
| 9. Cała droga, wspólny fixture, zrzut, bramki | Rust: klik strony → zdarzenie = `event` z fixture; `command` z fixture → prawdziwy silnik → okno otwiera i kończy bitwę. Front: prawdziwy `main.ts` w jsdom, `event` → dokładnie `command`. Ponowione `zrzut-chromium.mjs`: bez błędów strony, różnice wobec web tylko w wyłączonym „Oblegaj” i podpisie klawiszy; zrzuty okna 1280 (web i port) i odmowy obejrzane | spełnione |

Nie do zmierzenia: natywny fokus okna i klawisze V, H, P w działającej aplikacji Tauri, bo dispatch zabrania jej uruchamiania (NIE_ZMIERZONO).

TESTY (świeży worktree):
- `cargo test --features gpu3d --lib`: 226 passed, 0 failed, 5 ignored.
- `cargo clippy --all-targets -- -D warnings` z `gpu3d` i bez: kod 0; `cargo fmt --check`: 0.
- `node --test` (cały `src` i `tools`): 542 testy, 541 pass, 0 fail, 1 skipped; `npx tsc --noEmit`: 0; `npm run check`: 0.
- `git diff --check 8c94da3f HEAD`: 0.
- Mutacje: 6 we froncie i 4 w Rust, wszystkie czerwone, cofnięte z kopii plików.

## Uwagi (nie wymagają poprawki przed integracją)

1. Próbne scalenie z `claude-wip/d2-armia-lista`: kod scala się sam, konflikt add/add jest tylko w dwóch dokumentach tamtego tematu (`00-dispatch.md`, `tabela-lista.md` w R-CLAUDE-R3D-D2-ARMIA-LISTA-ZAMKNIECIE-20261224). Do rozwiązania przy integracji.
2. Lokalnej gałęzi `claude-wip/d2-wyciek-resize` już nie ma; próbne scalenie z `origin/rust-port-wip/claude-d2-wyciek-resize-fc` jest bez konfliktów.
3. Różnice wobec web zapisane w tabeli: szturm bez preBattle; szturm z własnego oblężenia idzie przez okno wyboru, nie przez panel; bez wojny klik nic nie otwiera. Wymagają danych lub komend silnika albo osobnego tematu.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: push na rust-port-wip/claude-d2-szturm-przycisk-fc i integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
