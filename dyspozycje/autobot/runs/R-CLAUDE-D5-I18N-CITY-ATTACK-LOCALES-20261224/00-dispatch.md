# 00-dispatch — R-CLAUDE-D5-I18N-CITY-ATTACK-LOCALES-20261224

TEMAT: R-CLAUDE-D5-I18N-CITY-ATTACK-LOCALES-20261224 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-24
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 35f34c28a741b761a8e6ca874d3a70e7da39a456
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-city-attack-locales, gałąź claude-wip/d5-city-attack-locales

## WYZWALACZ
Rejestr D5 poz. 67. Teksty komunikatów ataku na miasto (D2-44) leżą w src-tauri/frontend-v2/src/i18n/{pl,en}/city-attack.ftl i czyta je osobna funkcja src/i18n/cityAttackText.ts. Powstały poza wspólnym katalogiem tylko dlatego, że D2 nie zmieniało locales/. Pominęły je więc wspólne testy tłumaczeń, a zmiana języka może działać inaczej niż dla reszty tekstów. Komentarz w cityAttackText.ts opisuje docelowy stan: pliki w locales/<lang>/ i zwykłe `t`.

## GOAL
Teksty ataku na miasto są w locales/{pl,en}/ jak wszystkie inne, a osobna ścieżka ładowania znika; gracz widzi dokładnie te same teksty.

## KRYTERIA KOŃCA (binarne)
- L1: pliki w locales/pl/ i locales/en/ (nazwa zgodna z konwencją katalogu); stare pliki i cityAttackText.ts usunięte; brak innych odwołań do nich w repo (grep).
- L2: wszystkie wywołania używają wspólnego `t`; parametry i formy liczebnikowe bez zmian. Test porównuje tekst przed i po dla każdego klucza, w PL i EN, z parametrami użytymi w kodzie (teksty PRZED zapisz z kodu bazowego, nie z nowych plików).
- L3: brak kolizji kluczy z istniejącymi plikami locales/; jeśli wspólny ładowacz lub Rust (rust-port/i18n, include_str!) wymaga listy plików, jest uzupełniona i sprawdzona testem.
- L4: wspólne testy zgodności PL/EN, harness:i18n i kontrola kluczy obejmują nowe pliki: usunięcie jednego klucza z EN czerwieni istniejący test (mutacja). Test D2 w cityAttack.test.mjs:411 porównujący kształt plików przepisany na nową ścieżkę albo usunięty z powodem, jeśli wspólny test sprawdza to samo.
- L5: jeżeli tekst może być widoczny przy zmianie języka, odświeża się tak jak sąsiednie teksty; stan przed i po opisany.
- L6: przebieg CI po pushu przez dział; agenci wpisują NIE WYKONANO; to nie jest powód DECISION_REQUIRED.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Teksty przed i po porównane programem, nie wzrokowo. Grep po całym repo, nie tylko po katalogu frontendu.

## ALLOWLISTA
locales/{pl,en}/** (tylko przeniesione teksty), src-tauri/frontend-v2/src/i18n/** , src/controller/cityAttack.ts i siegeEnd.ts oraz ich testy, inne pliki frontendu, które wołają cityAttackText (tylko wywołania), src-tauri/frontend-v2/tools/** (tylko listy i testy i18n), rust-port/i18n (tylko lista plików, jeśli konieczna), raporty w runs/<ID>/. Bez zmian treści tekstów, workflow, silnika i gra/.

## BRAMKI
We frontend-v2 (npm ci dozwolone): typecheck, typecheck:harness, check, test:i18n, harness:i18n, harness:i18n:mutate, node --test wszystkich *.test.mjs; cargo test --locked w rust-port/i18n; git diff --check; tools/i18n/check-new-code-en.mjs. Kod i komentarze po angielsku. Trailery z argumentów Workflow. Raporty jako .md w runs/<ID>/ (10-operator-r1.md, 11-evaluator-r1.md, 12-obrona-r1.md, 13-final-control-r1.md).

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.
