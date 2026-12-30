# 17 — Final Control, runda 2

STATUS: FAIL
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-3D-RUST-SPIS-20261230
GOAL: Pełny spis tekstów po polsku w rendererze, kliencie i silniku (etap 1, bez zmian kodu), z którego da się rozpisać zmiany na działy.
ZMIANY/COMMIT: Oceniany stan 68a17d1b64b822ce78cd6bdc9f56d8434a3ec1bc (claude-wip/d5-teksty-3d). Baza dbfaf6865a01321d0d68dd3917aaf23a618ec077 (merge-base zgodny). `git diff --name-only` względem bazy: wyłącznie katalog runu (00-dispatch.md, 10-operator-r1.md, 12-obrona-r1.md, 14-operator-r2.md, 16-obrona-r2.md, SPIS.md, skan-teksty.py). Zero zmian w kodzie, zero zmian w gra/. `git diff --check`: czysto.
TESTY: Pomiary w świeżym worktree (detached 68a17d1b64), patrz tabela K1 poniżej. Skan `python3 -I skan-teksty.py` odtwarza liczby z SPIS: renderer/src 43, client/src 1, engine/src 369 (razem 413). Tryb `--logi`: 1. Skan dla atrybutów `#[...]` z polskim literałem: engine/src 50, renderer/src 0, client/src 0. Parser tabel SPIS: 413 wierszy, A 44 / B 369, tekst 406, NIE TEKST GRY 7, NIEWIDOCZNE 60, NIEROZSTRZYGNIĘTE 346, widoczne potwierdzone 0; dokładne dopasowanie `tak` 133 (wszystkie 133 zweryfikowane wobec locales/pl/*.ftl), podciąg 22 (wszystkie 22 to rzeczywiste podciągi), brak 251, format 84. Parytet web tak 234 / nie 31 / nieustalony 141; testy tak 208 / nie 57 / nieustalony 141. Wszystkie liczby z §Liczby zgodne z tabelami. Brak nieistniejących kluczy w kolumnie `tak`.
BLOKADY: Kompletność spisu nie jest spełniona — patrz ustalenie 1 (metoda skanu pomija widoczne teksty). Nie uruchamiano bramek Rust (cargo) — runda nie zmienia kodu.
RUNDY: 2/10
NASTĘPNY KROK: Runda 3 Operatora: rozszerzyć skan i spis o brakujące wpisy (ustalenie 1), potem ponowna ocena Evaluatora i Final Control.
DEPLOY/PUSH: NIE WYKONANO

## Rozstrzygnięcie zarzutów (per numer)

1. NAPRAW — wykonane w r2 i zweryfikowane. Wiersze A 22, 23, 24, 26, 27, 30, 32 mają klucze `tile-improvement-kopalnia_miedzi`, `_kopalnia_zelaza`, `_kopalnia_cyny`, `_kopalnia_zlota`, `_oboz_lowiecki`, `_lodzie_rybackie`, `_droga_brukowana`. Każdy klucz istnieje w locales/pl i ma wartość równą literałowi.
2. NAPRAW — wykonane. Wiersze B 349 i 358 (capital_labels.rs:86 i :121) mają `tile-resource-ruda_zelaza` (istnieje, wartość równa) oraz `hctp-ruda-zelaza`. Klucz `tile-resource-ruda` nie występuje w tabeli.
3. NAPRAW — wykonane. Dopasowanie dokładne: 133 `tak`, 22 `podciąg (do potwierdzenia)`, 251 brak. Test: żaden wpis `nie` ani `-` nie ma literału równego wartości w locales/pl, a 22 podciągi są rzeczywistymi podciągami. Liczby przeliczone.
4. NAPRAW — wykonane. `skan-teksty.py` pomija linie `#[...]`. Tabela B po przeliczeniu: 369 (było 419). Usunięte 50 wpisów, zgodne z 50 trafieniami w niezależnym sprawdzeniu. Zarzut trafny w całości.
5. NAPRAW — wykonane. Wiersz A 39 (siege_towers.rs:422) jest w NIE TEKST GRY jako identyfikator wewnętrzny. Potwierdzone w kodzie: `tower_projectile_kind` (siege_towers.rs:420–424) przekazuje `nazwa` jako zapasowy argument do `projectile_kind`, które zwraca enum `ProjectileKind` (dynamics.rs:142–165). Napis nie trafia na ekran.
6. NAPRAW po stronie orkiestratora (zarzut trafny, odpowiedź wymaga korekty). SHA `9744e18b1b4f1fc8a4a0d1f9d4e4a0a6c0b2d6d1` z dispatchu nie istnieje (`git cat-file` zwraca błąd). Istnieje `9744e18b1bef17b09ae68ba7efd6e1db2e800869` (commit r1 spisu, przodek HEAD). Odpowiedź 6 twierdzi, że faktyczny HEAD gałęzi to 9744…; to nieprawda. `git rev-parse claude-wip/d5-teksty-3d` daje 68a17d1b64b822ce78cd6bdc9f56d8434a3ec1bc. Oceniany commit w dispatchu powinien być 68a17d1b64b822ce78cd6bdc9f56d8434a3ec1bc.

## Ustalenie 1 (nowe, realna wada) — skan pomija widoczne teksty

Metoda K2 łapie literał tylko wtedy, gdy zawiera polski znak diakrytyczny w postaci surowego znaku UTF-8, albo słowo z listy `pl_words`. Dwa braki:

a) Escape `\u{...}` nie jest dekodowany. Literał `"Wojownik z mieczem i tarcz\u{105}"` nie ma surowego diakrytyku i zwykle nie trafia na listę. Efekt: 44 literały zawierające `\u{...}` z polskimi znakami nie są w SPIS (sprawdzenie `check4.py`). Są to głównie nazwy w `renderer/src/models/unit_core/routing.rs:711–792` (tabela `UNIT_MODEL_TABLE`, klucze PL `Jednostka`, z ostrzeżeniem, że to mapowanie identyfikatorów; wymaga klasyfikacji). Są też `engine/src/domain/siege_tactics_inputs_unit.rs:222, :277, :296, :300` i `engine/src/domain/siege_battle_adapter_unit.rs:210` (etykiety „Próg dezercji (% health)” itp.; wymagają sprawdzenia, czy trafiają na ekran lub są kluczami). `renderer/src/raster/text/upper_table.rs:68–126` to znaki (NIE TEKST GRY).

b) Polskie słowa bez diakrytyki spoza listy. Zweryfikowane na kodzie, widoczne:
   - `renderer/src/cities/overlay/stat_chip.rs:456` `"Produkcja wstrzymana"` — linia w tej samej funkcji `hover_row_line` co wiersz 2 SPIS (stat_chip.rs:459), który jest w SPIS. Wpisu brak.
   - `renderer/src/models/improvements/registry.rs:183` `"Warzelnia soli"` — nazwa ulepszenia, taka sama klasa jak wiersze 22–32 SPIS (registry.rs:169–179), brak wpisu.
   - `renderer/src/models/unit_core/routing.rs:731` i kolejne `"Wojownik z toporem"`, `"Rydwan konny"`, itd. — jak w ustaleniu a).

Skutek: SPIS nie spełnia K1 („każdy tekst”) i K2 („obejmuje też teksty bez polskich znaków”). Liczby §Liczby są arytmetycznie spójne, ale odnoszą się do niepełnej populacji. Sam zapis w SPIS („ograniczenie przyznane wprost”) nie zwalnia z K2, bo dispatch wymaga objęcia tekstów bez polskich znaków, a nie ich deklarowania.

Poprawka (runda 3): dekodować `\u{...}` przed skanem; rozszerzyć skan o słowa bez diakrytyki (albo przejść na klasyfikację każdego literału w plikach z widocznymi ścieżkami, z filtrem identyfikatorów); dopisać brakujące wpisy z łańcuchem; przeliczyć §Liczby; zaktualizować §Metoda i §Ograniczenia.

## Ustalenie 2 (drobne, NAPRAW w tej samej rundzie)

§Metoda, linia „Wynik: 85 formatów”, nie zgadza się z §Liczby (84) ani z tabelami (84 wiersze z formatem, wszystkie w tekście). Poprawić na 84.

## Ustalenie 3 (uwaga, bez blokady)

Zakres działów: dispatch podaje D1/D2/D6, SPIS używa przydziału z ZADANIA-DZIALOW (silnik D3/D4/D6). SPIS wskazuje to jako pytanie do orkiestratora. Client → D2 pozostaje do potwierdzenia. Zgodnie z dopiskiem rundy 1 to rozstrzygnięcie zostaje po stronie orkiestratora.

## Tabela kryteriów końca (K1 + dopiski rund) — pomiar na 68a17d1b

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: każdy tekst ma plik:linia, treść, widoczność, sposób powstania, klucz, dział | parser tabel: 413 wierszy, 11 kolumn każdy, pola niepuste; dział: D1 43, D3 1, D4 3, D6 365, D2 1 | spełnione co do formatu wpisów; NIESPEŁNIONE co do kompletności (ustalenie 1) |
| K1 dopisek r1: widoczność 1-skokowa oznaczona NIEROZSTRZYGNIĘTE, nie liczona jako widoczna | NIEROZSTRZYGNIĘTE 346, NIEWIDOCZNE 60, widoczne potwierdzone 0 | spełnione |
| K2: metoda powtarzalna (skrypt lub polecenia) | `python3 -I skan-teksty.py renderer/src` → 43; `client/src` → 1; `engine/src` → 369; `--logi` → 1 | spełnione (odtwarzalność) |
| K2: teksty bez polskich znaków objęte | `"Produkcja wstrzymana"` (stat_chip.rs:456) i `"Warzelnia soli"` (registry.rs:183) nieobjęte; 44 literały `\u{...}` nieobjęte (check4.py) | NIESPEŁNIONE |
| K2: testy, komentarze, logi wykluczone z uzasadnieniem | §Metoda i §Wykluczone logi; wyjątek `#[cfg(test)]` i katalogi tests sprawdzone w skrypcie | spełnione |
| K3: teksty będące częścią parytetu z webem lub fixtures oznaczone | kolumny web (tak 234 / nie 31 / - 141) i testy (tak 208 / nie 57 / - 141) wyliczone z tabeli | spełnione |
| K4: liczby widoczne / niewidoczne / nierozstrzygnięte | 60 / 0 / 346 (plus 7 NIE TEKST GRY = 413); tekst 406 | spełnione arytmetycznie; zależne od kompletności (ustalenie 1) |
| K4 (zakres z zarzutu 4): wykluczenie `#[...]` przeliczone we wszystkich kolumnach | attr w engine 50 (niezależne sprawdzenie), renderer 0, client 0; engine 419 → 369 | spełnione |
| Zarzuty 1–5: klucze, dokładne dopasowanie, wiersz 39 | sprawdzone (patrz §Rozstrzygnięcie) | spełnione |
| Allowlista: tylko katalog runu | `git diff --name-only dbfaf6865a…  68a17d1b…`: 7 plików w katalogu runu | spełnione |
| Zero zmian kodu i brak zmian w gra/ | jw.; brak plików poza katalogiem runu | spełnione |
| `git diff --check` | pusty wynik | spełnione |
| Zgodność dispatchu z HEAD (zarzut 6) | `git cat-file -t 9744e18b1b4f…` → błąd; `git rev-parse claude-wip/d5-teksty-3d` → 68a17d1b… | NIESPEŁNIONE (poza zakresem Operatora; orkiestrator poprawia dispatch) |
| Losowa weryfikacja łańcuchów widoczności do ekranu | nie wykonano; dopisek r1 dopuszcza 1 skok w etapie 1 | nie mierzalne w tej rundzie (dopisek) |
| Testy Rust/cargo i bramki kodu | nie uruchamiano; runda nie zmienia kodu | nie dotyczy tej rundy |

## Podsumowanie

Poprawki zarzutów 1–5 są wykonane i zweryfikowane. Zarzut 6 jest trafny, ale odpowiedź błędnie podaje HEAD jako 9744…; oceniany commit to 68a17d1b…. Realną wadą jest niekompletność skanu (ustalenie 1): spis pomija widoczne teksty i nie spełnia K2. Dlatego werdykt FAIL i konieczna runda 3.
