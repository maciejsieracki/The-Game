# Raport Evaluatora, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-WARSTWA-C-20261225 (D2-52, węzeł C)
GOAL: W trakcie szturmu gracz widzi nad oknem 3D znacznik pauzy, liczby obrażeń przy trafionych oddziałach i kartę oddziału pod kursorem, takie jak w web.

Kod działa zgodnie z pinem i bramki są zielone. Do naprawy są dwie luki w testach: dwie moje mutacje kodu tematu przeszły bez czerwonego testu.

## ZMIANY/COMMIT

Oceniony commit: `2365d671461a0af7f66a5d3a0e5e39069199280f`, we własnym świeżym worktree (usunięty). Kodu nie zmieniałem i nic nie commitowałem.

**Zakres.** Od bazy `a9afba44e2` gałąź ma 4 własne commity i 2 scalenia wip. Scalenia nie zawierają ręcznych zmian (`git show --remerge-diff` pusty). Różnica względem scalonego wip `819244c75f` to 27 plików, wszystkie na allowliście: jeden nowy plik w `gpu3d/` (`battle_layer.rs`), a `runtime.rs`, `lib.rs`, renderer, `rust-port/`, `.github/` i `gra/` bez zmian. W `battle.rs` doszła tylko funkcja testowa. Istniejących testów temat nie usunął ani nie osłabił.

## KRYTERIA

| Nr | Wynik | Jak sprawdziłem |
|---|---|---|
| 1 | PRAWDA | tabela przeczytana i porównana z pinem i kodem; różnice i braki źródła są wypisane |
| 2 | PRAWDA po stronie danych | test `the_page_hears_of_the_layer_only_when_it_changes`: stan pauzy w tej samej klatce; oba znaczniki na stronie zmieniają się razem. Na ekranie dochodzi opóźnienie okna |
| 3 | PRAWDA, z uwagą 1 | test każdego ciosu w trzech szturmach; Chromium: 0,0000 px różnicy; zamiana kolorów stron daje czerwone testy |
| 4 | PRAWDA | warunki otwarcia, ruchu i zamknięcia zgodne z `_onCanvasHoverMove`, także miejsce otwarcia (pierwsze zdarzenie) i przeciąganie lewym przyciskiem, które w trybie automatycznym web przesuwa kamerę |
| 5 | PRAWDA na stronie, w Chromium; Windows NIESPRAWDZONE | ruch, klik i kółko nad kartą i znacznikiem trafiają w tło strony |
| 6 | PRAWDA | fixture odtworzony z bieżącego kodu i pinu jest identyczny bajt w bajt. Zmiana rozmiaru okna bez testu (ustalenie 2) |
| 7 | PRAWDA | cisza bez zmian, najwyżej jedna wiadomość na klatkę; strona po 1500 liczbach wraca do stanu początkowego |
| 8 | PRAWDA z lukami | 3 z 6 moich mutacji czerwone, jedna zielona bez znaczenia, dwie zielone to ustalenia 1 i 2 |
| 9 | PRAWDA lokalnie | patrz TESTY; Windows w CI |

## TESTY

| Bramka | Wynik |
|---|---|
| `cargo test --features gpu3d --lib` (Rust 1.100.1) | 369 zielonych, 0 czerwonych, 12 pominiętych |
| clippy `--all-targets -D warnings`, z gpu3d i bez | 0 i 0 |
| `cargo fmt --check` | 0 |
| testy frontu (`node --test`) | 808: 807 zielonych, 0 czerwonych, 1 pominięty |
| `tsc --noEmit`, `npm run check`, budowa poza repo | 0, 0, 0 |
| `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate` | 0, 0, 0 |
| `check-new-code-en` od bazy | 0 trafień, 7 ostrzeżeń |
| `node tools/bramki-przed-push.mjs` | kod 0; długie bramki zostawia CI |
| `git diff --check` od scalonego wip | 0 |
| Chromium obok web z pinu, na stronie zbudowanej przeze mnie | 4 rozmiary okna, po 25 chwil i 42 liczby, 0 różnic, 0 błędów stron |
| `panel_window.rs` osobno, `cargo check` dla `x86_64-pc-windows-msvc` | zielony, bez ostrzeżeń |

**Własne mutacje Rust** (testy `siege_tests`, `battle_camera`, `battle_panels`):

| Mutacja | Wynik |
|---|---|
| zamiana stron `Own` / `Enemy` | CZERWONA |
| karta znika przy ruchu nad tym samym oddziałem | CZERWONA |
| procent zdrowia liczony z morale | CZERWONA |
| `BattlePanels::turn` nigdy nie jest ustawiane | ZIELONA, ustalenie 1 |
| warstwa zapamiętuje pierwszy rozmiar okna na stałe | ZIELONA, ustalenie 2 |
| `frame` nie czyści nieodebranych ruchów kursora | ZIELONA, bez znaczenia: przy panelach ruchy są odbierane wcześniej w tej samej klatce |

**Próbne scalenia:** aktualny wip `017eafde09` bez konfliktu. D2-92+23 (`c020798db4`) ma konflikt w `siege_tests.rs`, D2-18+86 (`52a9a2a1c2`) i D2-24+25+87 (`98ca233b01`) w `runtime.rs`. Każdy z tych trzech plików jest w konflikcie także z samym wip `819244c75f`, bez tego tematu.

## USTALENIA DO NAPRAWY

1. `src-tauri/src/gpu3d/battle_panels.rs:342` (`self.turn = round_no`): żaden test nie sprawdza numeru tury wysyłanego do strony. Od niego zależy szerokość niewidocznej etykiety „Tura N”, a więc miejsce znacznika „|| PAUZA” w pasku. Fixture i Chromium podają turę ręcznie. Oczekiwane: w `siege_tests.rs` sprawdzić w prawdziwym szturmie, że `board["turn"]` równa się ostatniej akcji `Turn` z odpowiedzi silnika, także po zmianie tury. Test ma czerwienieć po usunięciu przypisania.
2. `src-tauri/src/gpu3d/battle_layer.rs`, `Layer::look` (`self.canvas = Some(*canvas)`): żaden test nie zmienia rozmiaru okna w trakcie bitwy. Gdy warstwa zostaje przy starym rozmiarze, testy są zielone, a karta wskazywałaby zły oddział. Oczekiwane: w `siege_tests.rs` po zmianie rozmiaru okna najechać na oddział i sprawdzić, że karta dotyczy właśnie jego. Test ma czerwienieć po zamianie na `get_or_insert`.

## UWAGI (bez naprawy)

1. **Opóźnienie liczb przy ruchu kamery** o około jedną klatkę jest jawnie opisane. Pomiaru pod Xvfb nie powtarzałem, sprawdziłem tylko skrypt i zapisany wynik. Bez tej różnicy liczby musiałby rysować renderer, który jest poza allowlistą.
2. **Ostatnie liczby** znikają z końcem walki, a w web dogasają pod ekranem końca. Wynika to z kryterium 7.
3. **Windows:** sposób oddawania myszy oknu paneli zmienił się na odpytywanie kursora co 8 ms. Sprawdzona jest tylko kompilacja tego pliku i czysta funkcja `takes_mouse`. Całość skompiluje CI `tauri-windows-check.yml`; działanie wymaga próby na Windows.
4. **Koszt Rust** nie był przeze mnie mierzony ponownie. Koszt strony w moim przebiegu: mediana 0,1–0,2 ms przy stojącej kamerze i do 0,6 ms w ruchu, z 60 liczbami.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Obrona (ustalenia 1 i 2, tylko testy), potem Final Control
DEPLOY/PUSH: NIE WYKONANO
