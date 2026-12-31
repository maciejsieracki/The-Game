# 31 Evaluator, runda 6/10

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231 (D2-17)
GOAL: od otwarcia okna 3D do pierwszej klatki gracz widzi to co w web podczas ładowania; plansza w głównym oknie do pierwszej klatki sesji.

## ZMIANY/COMMIT

Oceniany 60b6b650857ee536a3e97b3335b5c6e726a4350e (scalenie 683d7d38d8 z wip 6d91bd9568 i raport operatora). Baza zakresu: 6d91bd95682bc301dc594f66332a123909894063. 25 plików; poza allowlistą 0; perfReport.ts i tools/i18n bez zmian. Rozwiązanie konfliktu (`--remerge-diff`) zachowuje obie strony: `redrawSaveButtons` i `showLoaded` z wip oraz `beginMap3dBoard('load', ...)` w `showLoaded`. Dopasowania atrap w siegeEnd.test.mjs i main.nextArmy.test.mjs tylko pomijają `boardUp`; asercje bez zmian. Evaluator kodu nie zmieniał i nie commitował.

## USTALENIE (blokuje)

1. Wyścig: sygnał pierwszej klatki może dojść przed `beginMap3dBoard`, a wtedy przepada.
   - `src-tauri/src/lib.rs:233-239`: `engine_command` wysyła `SessionChanged` do pętli renderu przed zwróceniem odpowiedzi.
   - Pętla renderu przeładowuje scenę i prezentuje klatkę niezależnie od `main`; `runtime.rs` `after_present` ogłasza każdą generację tylko raz.
   - `main` woła `beginMap3dBoard` dopiero po odpowiedzi `create_session`/`load_game` ORAZ po `render_session` i dekodowaniu (`main.ts:891`, `main.ts:785`, `controller/saveLoad.ts` `load`).
   - Zdarzenie nie ma payloadu. Listener (`main.ts:273-276`) ustawia `pending=false`, po czym `beginMap3dBoard` (`main.ts:253`) z powrotem ustawia `true`, pokazuje planszę i przez `boardUp` podnosi `main` nad okno 3D. Drugiego sygnału nie będzie.
   - Skutek: gracz ma „Tworzenie świata” / „Wczytywanie zapisu” nad gotową mapą 3D przez 90 s (do limitu).
   - Dowód: tymczasowa sonda na prawdziwym `main.ts` (kopia main.map3dBoard.test.mjs, atrapa `render_session` dostarcza `map3d://first-frame` przed zwróceniem odpowiedzi): nowa gra i wczytanie, oba FAIL (plansza zostaje w DOM); pozostałe 10 testów pass. Sonda usunięta. Log: log-R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231/eval-r6/probe.log.
   - Częstość w natywnej aplikacji: NIE_ZMIERZONO. Kod nie daje żadnej gwarancji kolejności.
   - Wada pochodzi sprzed scalenia (rundy 3-5), nie z samego merge; żaden wcześniejszy raport jej nie opisuje.
   - Oczekiwana poprawka: zdarzenie `map3d://first-frame` niesie generację sesji (`after_present` ją ma; `mod.rs:382-383`, `runtime.rs:143-157`). `main` zapamiętuje ostatnio ogłoszoną generację, a `beginMap3dBoard` dostaje `sessionGeneration` i nie pokazuje planszy, gdy ta generacja już miała pierwszą klatkę. Sygnał innej (starej) generacji nie zdejmuje planszy nowej. Testy przez prawdziwy `main.ts`: sygnał przed odpowiedzią `render_session` (nowa gra i wczytanie) oraz sygnał starej generacji; czerwone po cofnięciu poprawki.

## Uwaga poboczna (nie blokuje)

- Komentarz `src-tauri/src/gpu3d/mod.rs:380` wskazuje nieistniejącą ścieżkę `main/src/main.ts`; powinno być `frontend-v2/src/main.ts`. Poprawić przy okazji punktu 1.

## TESTY (własny świeży worktree na 60b6b65085)

| Bramka | Wynik |
|---|---|
| `cargo test --features gpu3d --lib` (1.100.1, flock) | 442 passed, 0 failed, 14 ignored |
| clippy `--features gpu3d --lib --tests` (-D warnings) | rc=0 |
| clippy `--lib --no-default-features` (-D warnings) | rc=0 |
| `cargo fmt --check`, `git diff --check` | rc=0 |
| `npm run typecheck` | rc=0 |
| `node --test`, jawna lista śledzonych `*.test.mjs` frontend-v2 | 963: 955 pass, 1 fail, 7 skipped |
| check, harness:i18n, typecheck:harness, harness:i18n:mutate, test:i18n | rc=0 |
| check-new-code-en `--base 6d91bd956` | 0 trafień |
| `bramki-przed-push.mjs --base 6d91bd956` | rc=0, szybkie bramki zielone; długie i tylko-CI nie uruchomione |
| mutacja: usunięcie `beginMap3dBoard('load', ...)` | 9 pass, 1 fail (czerwienieje), plik przywrócony z kopii |

Jedyny fail `node --test`: „locale-only files carry the narrow mark...” (plik testu i `perfReport.ts` poza diffem). Zgodne z raportem operatora; na czystej bazie nie powtarzałem.

NIE URUCHOMIONO: bridge_contract (lib.rs bez zmian względem bazy), tests/bridge_contract.cjs, harnessy Chromium, MSRV, Windows.

Porównanie z raportem operatora (30): liczby testów i bramek zgodne. Raport nie wykrywa wady z punktu 1.

## BLOKADY

Brak technicznych. NIE_ZMIERZONO: natywny z-order, fokus, widoczność planszy, częstość wyścigu z punktu 1.

## RUNDY

6/10.

## NASTĘPNY KROK

Obrona/Operator: punkt 1 (ten sam ID i gałąź), potem ponowna ocena i Final Control.

## DEPLOY/PUSH: NIE WYKONANO
