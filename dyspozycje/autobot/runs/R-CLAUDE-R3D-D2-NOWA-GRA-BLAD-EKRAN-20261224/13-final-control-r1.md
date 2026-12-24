# FINAL CONTROL r1

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-NOWA-GRA-BLAD-EKRAN-20261224
GOAL: Gdy nowa gra się nie utworzy, gracz dowiaduje się o tym zwykłym językiem i jednym kliknięciem wraca do kreatora ze swoimi ustawieniami, z którego może spróbować ponownie.
ZMIANY/COMMIT: oceniony stan 310080a20dd94f42db72fe8e8ac2948a076b01a5; FC nie zmienia kodu i nie commituje.

## Zakres
- `git merge-base 4e64394f6f HEAD` = 4e64394f6fc27bf1575ef697b556e310cd7770ba, zgodnie z dispatchem.
- 25 plików, wszystkie z allowlisty: `main.ts`, nowy `ui/newGameError.ts`, `ui/newGameFlow.ts`, `locales/{pl,en}/session.ftl`, testy i fixture w `src/`, `tools/*.test.mjs`, `tools/repin-ui3-manifest.json`, katalog runu. Zmian w `gra/`, `src-tauri/src/`, `rust-port/`, `.github/`: 0.

## Zarzuty
Brak zarzutów do rozstrzygnięcia (NAPRAW: 0, ODDAL: 0, DO DECYZJI CZŁOWIEKA: 0).

## Kryteria końca (pomiar własny, świeży worktree)
Skrót „test błędów” = `src/main.newgame-error.test.mjs` (prawdziwe `main.ts` i kreator). „Mutacja” = cofnięcie jednego fragmentu poprawki i ponowny przebieg testów.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Tabela błędów | Odczyt `tabela-bledy.md`: 14 wierszy z kolumnami stan silnika, co widzi gracz, przycisk; są wszystkie rodzaje z dispatchu. Sprawdzone w kodzie: `bridge.rs:1859-1870` (odmowa zostawia grę i generację), `lib.rs:227-229` (`event_emission` po wykonaniu komendy), kody `CREATE_SESSION_BUSY` i `STALE_SESSION_RESPONSE` w `sessionEvents.ts` | spełnione |
| 2. Ekran błędu | Test błędów: tytuł i dwa zdania, brak słów silnik/sesj/generacj/DTO, „szczegóły” zwinięte, błąd raz w konsoli. Potwierdzone na zrzutach | spełnione |
| 3. Powrót z wyborami | Test „every field of NewGameParams” porównuje listę pól z interfejsem w źródle; każde pole poza `startPreview` (wynik podglądu, nie wybór gracza) ma wartość inną niż domyślna. Ponowna próba wysyła te same parametry, zmieniona prędkość idzie w drugiej próbie, podwójny klik daje jeden rozkaz. Mutacje: `resume` 19 błędów, krok 19, ziarno 13, opcje zaawansowane 14, rywale 14, listy liczb 14, odblokowanie przycisku 19 | spełnione |
| 4. Nieznany wynik | Testy: spóźniona odpowiedź na ekranie błędu, spóźniony błąd przy otwartym kreatorze, widok z najnowszej generacji. Silnik trzyma jedną grę. Mutacja usunięcia `attempt !== latestStartAttempt` w `catch`: 3 błędy | spełnione |
| 5. Gra trwająca wcześniej i okna gry | Opis w `tabela-bledy.md`; test „the game view has no way to the wizard” zielony. `main.ts:594-597` zamyka wybór, atak, ekran końca bitwy i panele. Mutacja `activeGeneration = 0`: 1 błąd. Patrz uwaga 1 | spełnione |
| 6. Klawiatura i dostępność | Testy Enter, Escape, trzymany klawisz, fokus, `role="alert"`, brak `inert`. Mutacje: fokus 12 błędów, alert 15, trzymany klawisz 2, Escape 1, `startLock.unlock` 1. Chromium: fokus na przycisku, `inert` 0, Enter i Escape otwierają kreator | spełnione |
| 7. Teksty PL i EN | `git grep create-unconfirmed` poza `dyspozycje/` i `docs/`: 0. Test D5 ma 5 nowych par dosłownych w miejsce 2. Zmiana języka na ekranie błędu w teście; mutacja `refreshSessionView`: 2 błędy | spełnione |
| 8. Testy, zrzuty, bramki | 12 testów wierszy 1-12 z kliknięciem i udaną drugą próbą; wiersze 13 i 14 mają osobne testy. `zrzut-chromium.mjs` uruchomiony ponownie: 4 układy, brak błędów strony i przewijania w poziomie, 7 plików PNG identycznych bajtowo z zatwierdzonymi; wszystkie 7 obejrzane. Wcześniejsze testy zmieniły tylko selektor ekranu i oczekiwany przycisk, zgodnie z decyzją właściciela | spełnione |

Niezmierzone: zachowanie natywnego okna Tauri i okna 3D (zakaz uruchamiania, NIE_ZMIERZONO). Nie jest to osobne kryterium końca.

TESTY:
- `node --test $(find src tools -name '*.test.mjs')`: 674 testy, 673 pass, 0 fail, 1 skip (pomiar na żądanie).
- `npx tsc --noEmit`: 0. `npm run check`: 0. `npm run harness:i18n`: PASS. `npm run harness:newgame` (Chromium): 0, nieoczekiwane 0.
- `node tools/bramki-przed-push.mjs --base 4e64394f6f`: kod 0, szybkie bramki zielone; długie i tylko-CI nieuruchomione przez skrypt. `cargo test` w `rust-port/i18n` uruchomiony osobno: 6 pass, 0 fail.
- `git diff --check`: 0.
- Mutacje: 17, wykryte 16. Mutacje 0-6 na wszystkich testach używających `bootMain`, 7-16 na teście błędów i `cityPick.test.mjs`.

## Uwagi (nie wymagają poprawki)
1. Niewykryta mutacja: usunięcie naraz czterech zamknięć okien w `main.ts:594-597` nie czerwieni uruchomionych testów. To zabezpieczenie: kreator otwiera się tylko z ekranu startowego, a `onStart` zamyka te okna także przed narysowaniem widoku. Nie znalazłem drogi, na której okno gry zostałoby na ekranie błędu.
2. Próbne scalenie (`git merge-tree`): z `97f4de1fb` (D2-55) bez konfliktu; z `claude-wip/d2-lista-dyplomacji` (D2-57) jeden konflikt w `main.ts`, w `catch` funkcji `onStart`. Przy integracji zostaje wersja tego tematu, a `diploList.drop()` z D2-57 trzeba przenieść do `showNewGameError`, obok `siegeEnd.drop()`. Bez tego lista dyplomacji może zostać na ekranie błędu.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora (z uwagą 2, jeśli D2-57 wchodzi do tej samej bazy)
DEPLOY/PUSH: NIE WYKONANO
