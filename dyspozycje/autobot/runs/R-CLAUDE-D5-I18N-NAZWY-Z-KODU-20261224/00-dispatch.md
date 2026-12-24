# 00-dispatch — R-CLAUDE-D5-I18N-NAZWY-Z-KODU-20261224

TEMAT: R-CLAUDE-D5-I18N-NAZWY-Z-KODU-20261224 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-24
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: e7d23dacae672655e25ebf5355700eb9c9a2d12c
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-nazwy-z-kodu, gałąź claude-wip/d5-nazwy-z-kodu

## WYZWALACZ
Rejestr D5 poz. 44. Decyzja właściciela 2026-12-23 (przekazana przez orkiestratora): WARIANT B, nazwy z kodu w tekstach dla gracza zastąpić zwykłymi słowami, np. „Tworzenie nowej gry…”, „strata z korupcji = handel brutto × …”. Lista i propozycje B dla każdego klucza, PL i EN: runs/R-CLAUDE-D5-I18N-TEKSTY-TECHNICZNE-20261223/10b-k4-tabela-r1.md (102 klucze + 10 fałszywych trafień) i 10-operator-r1.md (glosariusz B). BAZA zawiera poz. 40 (odmiana po liczbie) i wip.

## NAJPIERW — stan PRZED
Powtórz skan z raportu poz. 41 na BAZIE (część tekstów zmieniła poz. 40). Tabela: klucz, plik:linia, tekst dziś, tekst B, czy klucz jest w pliku z nakładką weba, gdzie jest wywoływany. Klucz nieużywany w src/ zaznacz.

## GOAL
Gracz nie widzi w polskiej ani angielskiej wersji żadnej nazwy funkcji, pola, pliku ani stałej z kodu; zdania są zrozumiałe i mówią to samo co dotąd.

## ROZSTRZYGNIĘCIA (obowiązują, nie pytać ponownie)
- Brzmienia z kolumny B i z glosariusza. Gdy B brzmi źle po polsku lub angielsku, popraw styl, zachowując sens, i zapisz różnicę w tabeli.
- Znaczenie liczbowe wzorów bez zmian (te same składniki, działania, zaokrąglenie „floor” → „zaokrąglone w dół” / „rounded down” albo ⌊…⌋, jednolicie).
- „Rust”, „serde”, „DTO”, „CreateSession”, „NOT_IMPLEMENTED” znikają z tekstów widocznych dla gracza; „silnik” / „the engine” jest dopuszczalny.
- Teksty błędów zachowują wartość diagnostyczną: `{ $message }` i inne zmienne zostają.
- Ekran create-unconfirmed-*: zmień tylko brzmienie zgodnie z B; przyciski i układ są osobnym pytaniem do właściciela.
- Teksty EN w pisowni brytyjskiej; terminy zgodne z resztą locales/en (Labour, Treasury, Order).
- Klucze (nazwy) i zestaw zmiennych bez zmian, poza argumentem liczby, jeśli nowe słowo wymaga odmiany; wtedy wzorem poz. 40 (pluralCountSelector, wpis plural).

## KRYTERIA KOŃCA (binarne)
- K1: wszystkie klucze z listy zmienione w PL i EN albo jawnie wyłączone z powodem; tabela przed/po.
- K2: strażnik (test): wartości locales nie zawierają camelCase, snake_case, UPPER_SNAKE, nazw plików, backticków ani wzorca funkcja(); jawna, krótka lista wyjątków z powodem; wyjątek bez trafienia czerwieni. Czerwony na BAZIE.
- K3: odstępstwa od weba w tools/i18n-web-divergence.json jako osobny rodzaj wpisu z powodem odsyłającym do decyzji właściciela; SHA weba bez zmian, porównania reszty plików i ekranów nadal ścisłe. Rozszerzenie reguł nie może osłabić istniejących rodzajów wpisów.
- K4: harness:newgame i surowe repin (ui2c, ui3b, ui3c, ui3d) bez nieopisanych różnic: liczby jak na BAZIE albo jawne wpisy.
- K5: test pełnych tekstów (wpisanych ręcznie) dla co najmniej 15 kluczy z różnych rodzin, PL i EN, przez prawdziwy @fluent/bundle.
- K6: dowód wizualny (granica 6a): prawdziwy Chromium, co najmniej 3 ekrany (start gry, panel handlu miasta, panel porządku), przed i po; tekst mieści się w układzie przy 1280x720 i 360x640. PNG poza repo.
- K7: przebieg CI po pushu przez dział; NIE WYKONANO w raportach agentów, nie jest powodem DECISION_REQUIRED.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Nie pisz „wszystkie”, jeśli tabela nie ma wiersza dla każdego klucza. Podaj, które pliki przeczytano w całości, a które we fragmentach.

## ALLOWLISTA
locales/{pl,en}/*.ftl (korzeń repo); w src-tauri/frontend-v2: tools/i18n-web-divergence.json, i18n-overlay.mjs, i18n-*.test.mjs, i18n-parity.exceptions.json, tools/dom-harness/ (wpisy oczekiwanych różnic, plural-variants.*, run-repin-ui2c/ui3b/ui3c/ui3d.mjs tylko podłączenie), manifesty repin-* tylko gdy zmiana src tego wymaga; src/** wyłącznie wywołania kluczy z listy i teksty na sztywno z tej samej listy; testy; raporty w runs/<ID>/. Bez zmian w gra/, Rust i workflow.

## BRAMKI
Wszystkie kroki z .github/workflows/frontend-v2.yml po kolei, node --test wszystkich *.test.mjs, git diff --check. Nowy kod i komentarze po angielsku. Trailer commitu wyłącznie „Co-Authored-By: Claude <noreply@anthropic.com>” (rozstrzygnięte przez dział). Raport etapu zapisz jako plik .md w runs/<ID>/ (10-operator-r1.md, 11-evaluator-r1.md, 12-obrona-r1.md, 13-final-control-r1.md).

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Decyzja produktowa lub zmiana progu → DECISION_REQUIRED. Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
