# Raport Final Control, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-PANELE-20261224
GOAL: Po zakończonym szturmie gracz widzi ekran końca bitwy taki jak w web, z prawdziwym wynikiem, stratami i łupem z silnika, i to on wraca z niego na mapę.

Wszystkie kryteria są spełnione w zakresie, który da się zmierzyć bez natywnej aplikacji. Łupu silnik nie liczy, więc ekran pokazuje „— / Łupy · brak danych” (dopuszcza to kryterium 3). Uwagi nie wymagają poprawki przed integracją.

## ZMIANY/COMMIT

- Stan oceniany: `68335640f5f8abde30af19f6c5d3e00c37dbd3f8`, świeży worktree (usunięty). Bez zmian kodu i bez commita.
- Merge-base z dispatchem: `eaaa7cf119`. Baza `d4df7c63b4` jest przodkiem stanu.
- Zakres względem dispatchu: 20 plików, wszystkie w allowliście. `rust-port/`, `gra/`, `.github/` i wspólne `locales/`: 0 zmian.

## Zarzuty

Brak zarzutów i odpowiedzi, więc nie ma czego orzekać (NAPRAW: 0, ODDAL: 0, DO DECYZJI CZŁOWIEKA: 0).

## Kryteria końca

Dispatch nie ma dopisków kolejnych rund. „Rust” to `cargo test --features gpu3d --lib`, „front” to `siegeEnd.test.mjs` na prawdziwym `main.ts` w jsdom.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Tabela paneli | Odczyt `tabela-panele.md`: są wszystkie wymagane panele, źródła i stany. Odczyt ok. 30 odwołań do web (`git show 07d2fbd72:…`) i 5 do silnika: zgodne, poza jednym numerem linii (uwaga 1) | spełnione |
| 2. Ekran przy każdym końcu, pola i układ jak w web, dane z silnika | Rust `the_end_screen_carries_the_result_of_the_engine`: wygrana i remis przez skip, przegrana przez walkę do końca; wynik zgodny z `result` po Finish i z `testdata/siege-end.json`. Front: DOM równy panelom z pinu poza łupem, powtórką i remisem w szczegółach. Front liczy tylko różnicę HP i procenty, tak jak panel web | spełnione |
| 3. Nic zmyślonego | `grep` w `rust-port`: jest tylko parametr `recruit_cost_pct`, liczenia łupu nie ma. Kafel „— / Łupy · brak danych”; braki silnika w tabeli jako K1–K3 i K5. Mutacja „0 zamiast —”: 2 testy czerwone | spełnione |
| 4. Zapis dopiero po zamknięciu, Finish raz | Rust: 60 s otwartego ekranu, 0 zapisów, pole otwarte; dwa zamknięcia dają 1 `Applied`. Front: trzy kliknięcia, 1 odpowiedź; klawisze pod ekranem nie działają. Mutacja „Finish po 2 s”: 3 testy czerwone | spełnione |
| 5. Bitwa nie zostaje porzucona | Rust `the_window_ends_the_battle_when_main_does_not_show_the_end`: cisza 5 s, odmowa 2 s, przeładowany `main` do 1,1 s, zdarzenie niewysłane do 3 s. `a_new_session_takes_the_end_screen_away`: 0 zapisów, stan nowej sesji bez zmian. Mutacje „bez limitu ciszy” i „stary numer”: czerwone | spełnione |
| 6. Szczegóły i powtórka | Front: nazwy, HP przed i po, los i liczności zgodne z danymi silnika; DOM szczegółów równy web dla wygranej i przegranej. „Rozegraj ponownie” nieaktywne, z podpowiedzią i zmienioną stopką | spełnione |
| 7. Panele w trakcie walki | Żaden nie doszedł. Okno 3D nie ma warstwy HTML (`public/map3d`: `index.html`, `input.js`), a jego strona jest poza allowlistą. Tabela opisuje każdy panel z powodem; decyzja K9 | spełnione |
| 8. Po zamknięciu | Front: jedno `get_state` i `render_session`, N i Escape znów działają, okno wyboru miasto/jednostka działa przed ekranem i po nim. Rust: jedno zdarzenie stanu, na wierzch idzie okno mapy (w widoku 2D nie) | spełnione; prawdziwe przejście fokusu niezmierzone |
| 9. Testy, wygląd, bramki | Wspólny fixture w Rust i we froncie, odpowiedź wraca aż do przyjętego Finish. 10 z 10 moich mutacji czerwonych. Asercje D2-8 zostały, dwa testy przechodzą teraz przez otwarty ekran. Zrzuty wygranej i remisu obejrzane: układ jak w web poza opisanymi różnicami. Bramki niżej | spełnione |

### Nie da się zmierzyć

- Prawdziwe wysuwanie okien, fokus systemowy i WebView2 przy zminimalizowanym `main`: natywne uruchomienie aplikacji jest zakazane.
- Pochodzenie zrzutów: obejrzałem dostarczone pliki PNG, nie wykonałem ich ponownie w Chromium. Zgodność z pinem potwierdza niezależnie porównanie DOM i stylów.

## TESTY

| Bramka | Wynik |
|---|---|
| `cargo test --features gpu3d --lib` | 225 ok, 0 błędów, 5 pominiętych |
| `cargo clippy --all-targets` z cechą gpu3d | kod 0, 0 ostrzeżeń |
| `cargo clippy --all-targets` bez cechy | kod 0, 0 ostrzeżeń |
| `cargo fmt --check` | kod 0 |
| `node --test` (src i tools) | 528: 527 ok, 0 błędów, 1 pominięty |
| `npx tsc --noEmit` | kod 0 |
| `npm run check` | kod 0 |
| `git diff --check` | kod 0 |

Mutacje frontu (6, wszystkie czerwone): podwójny klik, obca sesja, nowa gra bez zdjęcia ekranu, klawisz N pod ekranem, zdarzenie `close`, łup jako 0.
Mutacje Rust (4, wszystkie czerwone): brak limitu ciszy, Finish po 2 s, odpowiedź ze starym numerem, zły zwycięzca.

### Próbne scalenie

Gałęzi lokalnych podanych w dispatchu już nie ma, użyłem ich wersji `-fc` z `origin`.

| Z gałęzią | Konflikty |
|---|---|
| `claude-d2-szturm-przycisk-fc` (`1280c5ae35`) | `main.ts`, `state_event.rs` |
| `claude-d2-armia-lista-fc` (`f2db4031e8`) | `main.ts`, `state_event.rs`, `siege_tests.rs` |
| lokalny wip (`017eafde09`) | brak |

## Uwagi (bez poprawki przed integracją)

1. `tabela-panele.md`, wiersz „Karta zaznaczonego oddziału”: `BS:15792` wskazuje pozycję paska oddziałów, nie kartę. Drugie odwołanie (`BS:3392`) jest poprawne, wniosek się nie zmienia.
2. Teksty leżą w `src/i18n/locales/`, bo wspólne `locales/` jest poza allowlistą. Wspólne bramki kluczy ich nie widzą, pilnuje ich `siegeEnd.test.mjs`. Kandydat K10.
3. Integracja z D2-44 i D2-47 wymaga ręcznego scalenia konfliktów i ponownych bramek po scaleniu.
4. Do decyzji właściciela, bez wpływu na ten werdykt: K6 (remis w szczegółach; oddział, który uciekł, jako „Zniszczone, 0%”, tak samo jak w web) i K9 (gdzie mają być panele walki).

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: push na rust-port-wip/claude-d2-bitwa-panele-fc i integracja przez orkiestratora
DEPLOY/PUSH: NIE WYKONANO
