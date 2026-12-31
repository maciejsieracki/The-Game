# 13-final-control-r1 — R-CLAUDE-D5-CI-IGNOROWANE-MACIERZ-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-IGNOROWANE-MACIERZ-20261231
GOAL: Żaden test nie jest tracony przez limit joba: suma limitów w każdej części mieści się w jej timeout.
ZMIANY/COMMIT: Stan oceniany: 4d4f2fc15d1f974c65bcacc065b18cd3b12c9ebb (gałąź claude-wip/d5-macierz, baza 625e500a8d9f6aa685dfd9642d9dce8fd069f11d, merge-base zgodny). Diff bazy: 6 plików, +320/−23: .github/workflows/tauri-gpu3d.yml, tools/ignorowane-testy.mjs, tools/ignorowane-testy.test.mjs oraz pliki katalogu runu (dispatch, raporty). Poza allowlistą: job `ignorowane-plan` (nowy) i zmiana strategii w jobie `ignorowane` (matrix). Nie czytałem treści katalogu raportów (zakres zadania); pliki runu oceniam tylko po nazwach w diffie. Brak zmian w gra/. Nie poprawiałem kodu, nie commitowałem.
TESTY: Pomiary na świeżym worktree w stanie 4d4f2fc (usunięty po pracy):
- `node tools/ignorowane-testy.mjs --straznik`: rc=0, „OK: 17 #[ignore] w zrodle, 17 wpisow na liscie".
- `node tools/ignorowane-testy.mjs --grupy`: rc=0, 5 grup (patrz tabela K1/K2).
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: rc=0, 763 pass, 0 fail.
- `actionlint .github/workflows/tauri-gpu3d.yml`: rc=0.
- `git diff --check 625e500a..4d4f2fc`: rc=0.
- `node tools/i18n/check-new-code-en.mjs --base 625e500a --head 4d4f2fc`: 0 trafień, 11 ostrzeżeń (niebloki­rujące): polskie identyfikatory „sprawdz*" w nowych nazwach testów i kodzie `tools/ignorowane-testy.test.mjs`, linie 501–511.
- Mutacja K3 (w worktree, potem `git checkout`): timeout-minutes joba `ignorowane` 360→200 → rc=1, „group src-tauri|gpu3d|lib|dev: timeout-minutes 200 is too short: tests + build + setup reserve = 15300 s, limit 12000 s". Usunięcie `--grupa "$GRUPA"` z kroku uruchomieniowego → rc=1, „job ignorowane: the run step must select one build group with --uruchom --grupa". Po przywróceniu pliku: rc=0.

Tabela kryteriów końca (K1–K4 z dispatchu; dopisków rund brak):

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: limity z listy i suma | Węzeł odczytuje `tools/ignorowane-testy-lista.json`: 17 wpisów, każdy `limitSekund` = 900; suma 15300 s = 255 min. Stary worst case = 255 min + 5 × 3600 s budowy (300 min) = 555 min > 360 (potwierdza wyzwalacz). | spełnione |
| K1: zmierzone czasy testów | Lista nie zawiera pola z czasem zmierzonym (POLA_WPISU: id, crate, plik, funkcja, pelnaNazwa, cel, feature, profil, powod, dzial, gpu, zapisuje, srodowisko, limitSekund, opis). Zmierzonych czasów nie ma w repo ani w diffie; brak dostępu do logów przebiegów CI. | NIEMIERZALNE tutaj: powód — brak danych o czasach w repo; limity są górną granicą |
| K2: macierz po grupach budowy | `--grupy`: 5 grup: src-tauri|gpu3d|lib|dev (9 testów: T01,T02,T03,T08,T09,T10,T11,T16,T17); src-tauri|gpu3d|lib|release (5: T04–T07,T15); renderer|-|test:pick_terrain_accel|release (T12); renderer|-|test:view_frame_objects|release (T13); renderer|gpu|test:view_frame_objects|dev (T14). Suma 9+5+1+1+1 = 17 = liczba wpisów; każdy wpis w dokładnie jednej grupie (test `planGrup: every entry of the real list is in exactly one build group`, zielony). | spełnione |
| K2: zbiór uruchamianych testów identyczny | Grupy to podział listy po kluczu budowy (`grupaBudowy`), a `filtrujGrupe` wybiera wpisy po kluczu; suma części = cała lista (17 ID, jak wyżej). Test `filtrujGrupe: ...` zielony. | spełnione |
| K2: liczba części mała | 5 grup (plus job planu). Liczba części jak w zakresie dispatchu. | spełnione |
| K2: koszt budów z szacunkiem minut | Dispatch wymaga opisu szacunkiem; kod i komentarz workflow opisują narzut konfiguracji jako „Estimate, not a measurement". Szacunek +30–40 min Operatora to szacunek, nie pomiar (zarzut 4). Treści raportu Operatora nie oceniałem. | spełnione jako szacunek (nie pomiar) |
| K3: każdy wpis w dokładnie jednej części | Grupa = klucz budowy wyprowadzony z wpisu; test `planGrup ... exactly one build group` zielony. | spełnione |
| K3: suma limitów + budowa + rezerwa mieści się w timeout | Największa grupa: 9 × 900 s + 3600 s budowy = 11700 s = 195 min; + rezerwa konfiguracji 3600 s = 15300 s = 255 min ≤ 360 min (`sprawdzBudzety` i `--straznik` zielone). | spełnione |
| K3: mutacja czerwieni | Patrz TESTY: timeout 200 → rc=1 (nazwa grupy i liczby); usunięcie `--grupa` → rc=1. | spełnione |
| K4: actionlint | rc=0 | spełnione |
| K4: node --test tools/*.test.mjs tools/i18n/*.test.mjs | 763 pass, 0 fail | spełnione |
| K4: strażniki workflow | `--straznik` rc=0; testy workflow w zestawie node --test zielone | spełnione |
| K4: KOD-EN (nowy kod po angielsku) | check-new-code-en: 0 trafień blokujących; 11 ostrzeżeń w `tools/ignorowane-testy.test.mjs` (polskie „sprawdz*" w nazwach testów). Komunikaty zarzutów 2 i 3 są już po angielsku w 4d4f2fc (patrz niżej). | spełnione (z ostrzeżeniami niebloki­rującymi) |
| K4: git diff --check | rc=0 | spełnione |

BLOKADY: Brak technicznych blokad. Niemierzalne w tej rundzie: zmierzone czasy testów (K1, brak danych w repo). Brak pushu, merge, PR; gra/ nietknięte.
RUNDY: 1/10. Ostatni werdykt: brak (pierwsza runda FC).

Orzeczenia per zarzut:

1. NAPRAW (dokumentacja/allowlista, bez zmiany kodu). Teza prawdziwa: w diffie są nowy job `ignorowane-plan` (tauri-gpu3d.yml, ok. linii 278–300) i strategia matrix w jobie `ignorowane` (linie ok. 311–314), a allowlista z dispatchu to „tylko job ignorowane". Zmiana jest technicznie konieczna dla K2 (matrix czerpie klucze grup z outputu jobu planu), więc nie jest to błąd kodu, ale wykracza poza zapisany zakres. Wymagana poprawka przed integracją: udokumentować job `ignorowane-plan` w ZMIANY/BLOKADY raportu Operatora albo rozszerzyć allowlistę o ten job z uzasadnieniem. Nie oceniam treści raportu Operatora (poza zakresem), więc nie stwierdzam, czy już to zapisano.

2. ODDAL. Teza fałszywa na stanie 4d4f2fc: tools/ignorowane-testy.mjs:400 zwraca `ignorowane-testy: --grupa needs a group key (see --grupy)` — po angielsku. Polski tekst z zarzutu już nie występuje w nowym kodzie (poprawiono w obronie).

3. ODDAL. Teza fałszywa na stanie 4d4f2fc: tools/ignorowane-testy.mjs:601 zwraca `ignorowane-testy: error: cannot read ${WORKFLOW_PLIK}: ${err.message}` — po angielsku. Komunikat z linii 577 (`blad: nie mozna wczytac ${LISTA_PLIK}`) jest istniejący (w bazie 625e500a), poza diffem; nie wymaga zmiany.

4. ODDAL. Informacyjne, bez poprawki. Koszt +30–40 min to szacunek zgodny z K2 (nie pomiar).

Uwagi niebloki­rujące (nie wymagają poprawki przed integracją): 11 ostrzeżeń KOD-EN o polskich identyfikatorach `sprawdz*` w tools/ignorowane-testy.test.mjs (linie 501–511) — można zmienić na angielskie przy okazji, ale checker ich nie blokuje. Identyfikatory w tym pliku są w większości polskie zgodnie z istniejącym stylem (np. `straznik`, `znajdzIgnorowane`).

NASTĘPNY KROK: Obrona runda 2 (defenseNeeded=true): udokumentować lub dodać do allowlisty job `ignorowane-plan` (zarzut 1); opcjonalnie zamienić identyfikatory `sprawdz*` w nowym teście na angielskie. Po obronie kolejna runda FC, a potem Evaluator i integracja orkiestratora. Brak READY_FOR_DEPLOY w tej rundzie.
DEPLOY/PUSH: NIE WYKONANO
