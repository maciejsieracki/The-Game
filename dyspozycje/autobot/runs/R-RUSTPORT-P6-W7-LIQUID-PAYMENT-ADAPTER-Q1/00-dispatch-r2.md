# W7 · Wznowienie bramek adaptera płynnych aktywów

TEMAT: R-RUSTPORT-P6-W7-LIQUID-PAYMENT-ADAPTER-Q1
RUNDA: 2/5
DATA: 2026-12-02
DOMAIN: GAME
ŚCIEŻKA: B (odrębne role Codex)
MODEL + EFFORT podstawowych ról: Operator, Evaluator, Final Control gpt-6-luna high.

## WYZWALACZ

Runda 1 zapisała odrębny kandydat `8bd4150ec6c8adac22d19ba0fa1422eba80293d2` zgodnie z `00-dispatch.md` i `00b-odrebny-modul.md`. Poprzedni wykonawca nie miał slotu Cargo i zakończył tę próbę bez bramek Rust. Ponowny odczyt potwierdza kandydata i bazę `dc287e5411a1547a474e63bb9e00416fd304275d`, brak konkurencyjnego raportu W7. W9 A zakończył swoją pełną bramkę Operatora w `5353ffdc`; ocena W9 A używa gotowej binarki i nie rezerwuje Cargo. #422 nadal czeka na natywne Z1.

## GOAL

Potwierdzić na zachowanym kandydacie kontrakt połączenia skarbca i surowców właściciela z istniejącym planerem zapłaty W7, zgodnie z pierwotnym rozpoznaniem i wektorami WEB.

## BRAMKI

Na niezmienionym kandydacie potwierdzić regenerację fixtury z pinu, test adaptera z planerem, `fmt --all -- --check` i Clippy. W odrębnym, lokalnym pomiarze z kopią źródła sprawdzić, że pominięcie floor skarbca lub sumowanie po zaokrągleniu zabija test, z dokładnym kodem i odtworzeniem oryginalnego blobu. Sprawdzić kontrolę obcego właściciela oraz rozdzielenie pieniądza od surowca o kluczu `zloto`. Cały zestaw engine `test --offline --locked --all-targets --no-fail-fast` po decyzji orkiestratora o utrzymaniu slotu Carga po próbach celowanych i bieżącym odczycie kolejki 3D. Zachować SHA i kody wszystkich logów. Raport częściowy przed długim przebiegiem. Pełne bramki i odrębne role są obowiązkowe przed kwalifikacją do integracji.

## ALLOWLISTA I IZOLACJA

Dokładnie `8bd4150ec6c8adac22d19ba0fa1422eba80293d2`, wyłącznie detaszowany worktree `run-w7-liquid-20261202` i niezależny target/Cargo home. Sprawdź ≥8 GB wolnego i brak równoczesnego Cargo. Nie publikować zmian produkcyjnych, nie dotykać diffu W9 ani V6. Kod zachowany, poza chwilową mutacją jednego źródła w izolacji i przywróceniem z kopii. Raporty/logi do katalogu tego runu. Przy braku śledzonego locka użyć lokalnego roboczego locka, zachować jego SHA-256 i nie publikować go jako zmianę portu.

## REGUŁA PRZECIW SAMOOSZUKIWANIU

Makieta koszyka nie potwierdza działania rzeczywistego planera. Zielony test celowany nie zastępuje pełnej bramki. Adapter płynnych aktywów nie oznacza obustronnej wyceny w normalnej turze AI–AI ani wykonania transferu.

## PROCEDURA NAPRAWCZA I OBIEG

Operator → niezależny Evaluator → warunkowa Obrona → niezależny Final Control → integracja wyłącznie po zielonych bramkach. Numerowane braki i korekty w tym samym ID, max 5 rund. Bez przepinania zwykłej tury, zapisu, danych WEB czy wydań.
