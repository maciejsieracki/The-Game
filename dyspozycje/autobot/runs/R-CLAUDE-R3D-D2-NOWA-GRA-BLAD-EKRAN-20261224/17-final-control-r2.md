# FINAL CONTROL, runda 2/5

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-NOWA-GRA-BLAD-EKRAN-20261224
GOAL: Gdy nowa gra się nie utworzy, gracz dowiaduje się o tym zwykłym językiem i jednym kliknięciem wraca do kreatora ze swoimi ustawieniami, z którego może spróbować ponownie.

## Zarzuty
1. **NAPRAW: poprawka jest już w commicie 1711254ad8, nic nie zostało do zrobienia.** Zarzut był trafny: poprzedni tekst podmiany (`startLock.unlock();` + `newGame.disabled = false;`) nie występuje w `onCancel` po przeniesieniu zdjęcia blokady do `closeWizard`. Odpowiedź potwierdzona pomiarem:
   - `npm run harness:i18n:mutate`: kod 0, 29 z 29 mutacji czerwonych; definicji mutacji 29 na wip 35f34c28a i 29 tutaj.
   - Podmiana M24 wykonana ręcznie: trafia dokładnie raz; 13 zielonych, 1 czerwony: „the start screen is inert while the wizard is open; cancelling releases it”. Bez mutacji 14 zielonych.
   - Dawna M24 na czystym wip: ten sam jeden czerwony test, 13 zielonych.
   - Opis i cel M24 bez zmian. Mutacja zamyka kreator i pomija tylko `startLock.unlock()` (oraz nieistotną tu obsługę wyjątku z `closeWizard`).

## Kryteria końca (zmierzone na 7326f5754c, świeży worktree)
| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. tabela-bledy.md | Odczyt: 14 wierszy, każdy ma stan silnika, widok gracza, działanie przycisku i test; wszystkie rodzaje błędów z dispatchu obecne. Wyrywkowo w kodzie: `bridge.rs:1859-1867, 1982-1992` (odmowa nie zmienia gry ani generacji), `lib.rs:227-229` (`event_emission` po wykonaniu komendy) | spełnione |
| 2. Ekran błędu | `main.newgame-error.test.mjs`: tytuł i treść, brak słów silnik/sesja/generacja/DTO, szczegóły zwinięte, błąd raz w konsoli. Teksty PL i EN przeczytane w `locales/`, zrzuty obejrzane | spełnione |
| 3. Powrót z wyborami | Testy „the wizard resumes with every field of NewGameParams” (lista pól czytana z interfejsu, wartości różne od domyślnych poza `startPreview`, które nie jest wyborem gracza), „the changed walk moves every setting…”, „a changed setting goes into the second try…”; podwójny klik daje jeden rozkaz na próbę. localStorage czyszczony przed próbą. Po usunięciu `resume` z main.ts: 18 z 21 testów czerwonych | spełnione |
| 4. Nieznany wynik | Testy „the first try is still running…” i „a late failure of an abandoned try…” zielone; druga próba pokazuje najnowszą generację. Silnik trzyma jedno `self.game` | spełnione |
| 5. Gra trwająca wcześniej | Opis w tabela-bledy.md; test „the game view has no way to the wizard” zielony; `assertNothingLeft` po każdym błędzie; `showNewGameError` zamyka wybór, atak, koniec bitwy i panele; `cityPick.test.mjs` zielony | spełnione |
| 6. Klawiatura i dostępność | Testy Enter i Escape zielone, `role="alert"`, 0 elementów `inert`. Chromium: fokus na przycisku, `inert` 0, Enter i Escape wracają do kreatora w 4 układach | spełnione |
| 7. Teksty PL/EN | `git grep create-unconfirmed -- src-tauri locales`: 0 trafień; 5 nowych kluczy w pl, en i w kodzie; test D5 sprawdza dokładne teksty wszystkich pięciu (przedtem dwóch); zmiana języka na ekranie błędu sprawdzona testem | spełnione |
| 8. Testy, cofnięcie, zrzuty, bramki | Z `main.ts` z wip: 19 czerwonych, w tym wszystkie 12 wierszy błędów, wiersz 13 i 14. `zrzut-chromium.mjs` uruchomiony ponownie: 7 plików identycznych bajt w bajt z zapisanymi, 0 błędów strony, brak przewijania w poziomie; obejrzane PL i EN w 1280x800 i 400x700. Zmiany w dawnych testach dotyczą selektora ekranu i nowego powrotu, bez osłabienia. Bramki niżej | spełnione |
| 9. M24 | Zarzut 1 wyżej | spełnione |
| 10. Kroki frontend-v2.yml | Lista niżej: wszystkie kroki sprawdzające zielone | spełnione |

Niezmierzone: natywna aplikacja Tauri i okno 3D (zakaz w dispatchu).

## ZMIANY/COMMIT
- Stan: 7326f5754c43acdad53fe0608abb76009c7a231b. Merge-base z wip: 35f34c28a; z pierwotną bazą: 4e64394f6.
- `git diff --name-only 35f34c28a HEAD`: 29 plików, wszystkie na allowliście (z dopiskiem rundy 2). Brak zmian w `gra/`, `src-tauri/src/`, `rust-port/`, `.github/`.
- Runda 2 w kodzie: tylko `src-tauri/frontend-v2/tools/dom-harness/mutate-i18n-panels.mjs`, 2 wiersze M24.
- Próbne scalenie (`git merge-tree`) bez konfliktów: claude-wip/d2-lista-dyplomacji (5071899771), 97f4de1fb (D2-55), origin/rust-port-wip/civ3-claude-20261220 (8889acfd58).
- Final Control nic nie poprawiał ani nie commitował.

## TESTY
Kroki `frontend-v2.yml`:

| Krok | Wynik |
|---|---|
| `node --test`, wszystkie `*.test.mjs` | kod 0: 686 testów, 685 zielonych, 0 czerwonych, 1 pominięty („on demand”: pomiar odświeżania największej mapy) |
| `npm run check` | kod 0 |
| `npm run harness:i18n` | kod 0, PASS |
| `npm run typecheck:harness` | kod 0 |
| `npm run harness:i18n:mutate` | kod 0, 29/29 czerwonych |
| `npm run harness:newgame-rust-path` (pin edb8fb56) | kod 0, 24 przypadki, 0 niespełnionych |
| `npm run typecheck` | kod 0 |
| `npm run harness:mapa-duza` (Chromium) | kod 0 |
| `npm run harness:newgame` (Chromium) | kod 0, nieoczekiwane 0, nieaktualne 0 |
| `npm ci`, pobranie pinów, instalacja Playwright | nie uruchomiono: użyto gotowych `node_modules` (lock bez zmian względem wip), pinów obecnych w repo i Playwright z `/opt/node-tools` |
| Wysłanie dowodu rozbieżności | nie dotyczy (tylko po porażce) |

Pozostałe: `npx tsc --noEmit` kod 0; `git diff --check` kod 0; `node tools/bramki-przed-push.mjs --base 35f34c28a` kod 0 (3 szybkie bramki zielone; długie `bridge-contract-cjs` i `i18n-testy` oraz bramki tylko-CI nieuruchomione, zrobi je CI). Bramek Rust dispatch nie wymaga.

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: push na rust-port-wip/claude-d2-nowa-gra-blad-fc i integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
