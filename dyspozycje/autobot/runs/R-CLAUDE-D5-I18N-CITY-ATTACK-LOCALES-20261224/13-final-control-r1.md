> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 13-final-control-r1 — R-CLAUDE-D5-I18N-CITY-ATTACK-LOCALES-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA (i18n frontendu, bramki frontend i Rust)
TEMAT: R-CLAUDE-D5-I18N-CITY-ATTACK-LOCALES-20261224
GOAL: teksty ataku na miasto w locales/{pl,en}/ jak reszta tekstów; osobna ścieżka ładowania znika; gracz widzi te same teksty.

ZMIANY/COMMIT: sprawdzony stan 0a316a7c35c7b00215a91c6fa293d94b5c39b07c (gałąź claude-wip/d5-city-attack-locales). Świeży worktree detached, usunięty po pracy. merge-base z bazą 35f34c28a = 35f34c28a. Zakres 35f34c28a..HEAD mieści się w allowliście:
- locales/en/city-attack.ftl i locales/pl/city-attack.ftl (rename, similarity 100%, treść bez zmian),
- src-tauri/frontend-v2/src/controller/cityAttack.ts (wywołania przez wspólne `t`),
- src-tauri/frontend-v2/src/controller/cityAttack.test.mjs (test kształtu na nowej ścieżce, nowy test porównujący 9 kluczy z tekstami bazowymi),
- src-tauri/frontend-v2/src/i18n/cityAttackText.ts (usunięty),
- dyspozycje/.../00-dispatch.md (dopuszczone przez allowlistę: raporty w runs/).
Poza zakresem: gra/, rust-port/, .github/ bez zmian. git diff --check: OK.

ZARZUTY (brak odpowiedzi, każdy liczony jako PRZYJMUJĘ):
1. src-tauri/frontend-v2/src/controller/cityAttack.test.mjs:418 — komentarz ze starą ścieżką. NAPRAW: naprawione w 0a316a7c3 (komentarz brzmi „as they stood at base 35f34c28a, before the move to locales/”). Weryfikacja: git grep na stałe ścieżki w kodzie i testach daje 0 trafień; zmiana obejmuje tylko 1 linię komentarza, zachowanie testów bez zmian.

TESTY (wszystkie na 0a316a7c3, w src-tauri/frontend-v2 po npm ci):
- npm run typecheck: EXIT 0
- npm run typecheck:harness: EXIT 0
- npm run check: EXIT 0
- npm run test:i18n: EXIT 0 (pass 7, fail 0)
- npm run harness:i18n: EXIT 0 (WYNIK: PASS; brak w en: 0; brak w pl: 0)
- npm run harness:i18n:mutate: EXIT 0 (29 mutantów, wszystkie CZERWONY; 0 nieczerwonych)
- node --test (wszystkie 75 plików *.test.mjs): EXIT 0, tests 666, pass 665, fail 0, skipped 1 (istniejący znacznik „SKIP on demand”, nie z tego tematu); cityAttack.test.mjs osobno: pass 20, fail 0
- tools/i18n/check-new-code-en.mjs --base 35f34c28a --head HEAD --mode error: EXIT 0 (0 trafień, 34 linie dodane); jego test: pass 60, fail 0
- cargo test --locked w rust-port/i18n: EXIT 0 (6 passed, 0 failed)
- git diff --check 35f34c28a..HEAD: OK
- Mutacja L4 (usunięcie klucza storm-failed z en/city-attack.ftl): test:i18n EXIT 1 (key parity pl<->en), harness:i18n EXIT 1 („brak w en: 1”), cityAttack.test.mjs 2 fail (testy 19 i 20). Plik przywrócony z kopii, cmp identyczny.
- Porównanie tekstów bazowych: 9 kluczy z STORM_TEXTS (test) zrenderowanych z ftl z bazy 35f34c28a (git show) z podstawieniem argumentów: 0 rozbieżności PL i EN.
Czas: harness:i18n wall 2465 ms, CPU 2583 ms (budżet 60000 ms). Bez porównań czasowych względem innych tematów.
Usunięto: worktree fc--ATTACK-LOCALES-20261224-r1 (z node_modules), katalog .target w scratchpad (wt-city-attack-locales-fc-r1/.target). Logi w /tmp/claude-0/s/978716030049/scratchpad/fc-r1/.

KRYTERIA KOŃCA (K1). Dispatch zawiera kryteria L1–L6. Brak dopisków rund (runda 1/5, dispatch jedyne źródło).

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| L1: pliki w locales/pl/ i locales/en/ zgodne z konwencją; stare pliki i cityAttackText.ts usunięte; brak innych odwołań w repo | git ls-tree HEAD dla src/i18n/{pl,en}/city-attack.ftl i cityAttackText.ts: 0 wpisów; git grep 'i18n/(pl|en)/city-attack|cityAttackText|attackText' poza dyspozycje/: 0 trafień; w dyspozycje/ 3 trafienia historyczne (patrz N1) | spełnione |
| L2: wszystkie wywołania przez wspólne `t`; parametry i liczebniki bez zmian; test PRZED/PO dla każdego klucza PL i EN | git grep cityAttackText/attackText w kodzie: 0; ftl rename 100% podobieństwa; porównanie 9 kluczy z bazą 35f34c28a: 0 rozbieżności; cityAttack.test.mjs 20/20 | spełnione |
| L3: brak kolizji kluczy; lista plików Rust/ładowacza uzupełniona, jeśli wymagana | grep kluczy storm-* w pl/en/*.ftl bez city-attack: 0 kolizji; ładowacz src/i18n/index.ts używa glob ../../../../locales/*/*.ftl (nowe pliki objęte); Rust: storm-*/city-attack nie są używane w rust-port (git grep: 0); catalog_files w rust-port/i18n/src/lib.rs wymienia tylko common.ftl i menu.ftl, zmiana nie jest wymagana; cargo test --locked: 6 passed | spełnione (warunek „jeśli wymagana” nie zachodzi) |
| L4: wspólne testy zgodności PL/EN i kontrola kluczy obejmują nowe pliki; mutacja EN czerwieni test; test D2 przepisany | test:i18n EXIT 0 (przy braku mutacji); mutacja storm-failed z EN: test:i18n EXIT 1, harness:i18n EXIT 1, cityAttack.test.mjs 2 fail; test D2 przepisany na ../../locales/ (cityAttack.test.mjs:412) | spełnione |
| L5: tekst widoczny przy zmianie języka odświeża się jak sąsiednie; stan przed i po opisany | stan przed: attackText ustawiało język z getLanguage() przy każdym wywołaniu; stan po: t przy każdym wywołaniu, czyli ten sam moment odczytu. Brak subskrypcji onLanguageChange w cityAttack.ts i ui/cityAttackChoice.ts (grep: 0). turnSiegeOff (cityAttack.ts:98) ustawia tekst przycisku raz, przy pokazaniu okna; sąsiednie teksty okna (cac-*) też są ustawiane przy pokazaniu; main.ts refreshTranslatedViews nie przerysowuje okna wyboru. Zachowanie identyczne przed i po; zgodne z sąsiadami (patrz N2) | spełnione (opis stanu) |
| L6: przebieg CI po pushu przez dział; agenci wpisują NIE WYKONANO | Nie mierzalne przed pushem. Push i CI są poza tym etapem. Wpis: NIE WYKONANO | nie mierzalne (wymienione osobno, nie jest DECISION_REQUIRED) |

NOTATKI (nie blokują integracji):
- N1: Odwołania do starej ścieżki zostały w dokumentacji historycznej dyspozycje/: 00-dispatch.md tego tematu, R-CLAUDE-R3D-D2-SZTURM-PRZYCISK-20261224/10-operator-r1.md:68 oraz plan ZADANIA-DZIALOW.md:297. To zapisy historyczne i plan, nie odwołania w kodzie. Przepisywanie logów nie jest zalecane. Jeśli orkiestrator ma stosować literalny grep po całym repo, te trzy trafienia są jedynymi.
- N2: Okno wyboru ataku nie odświeża tekstów po zmianie języka. Dotyczy to także sąsiednich tekstów tego okna (cac-*), więc nie jest regresją tego tematu. Stan przed i po jest identyczny. Ewentualny temat odrębny.
- N3: rust-port/i18n/src/lib.rs ładuje tylko common.ftl i menu.ftl dla pl/en. To stan przed tematem, poza jego zakresem. Storm-keys nie są używane w Rust, więc ten temat nie wymaga zmiany listy.

BLOKADY: brak. L6 niemierzalne przed pushem (poza zakresem FC).
RUNDY: 1/5. Ostatni werdykt: brak (pierwsza runda FC). Decyzja wymagana: brak.
NASTĘPNY KROK: integracja orkiestratora po PASS-WITH-NOTES (defenseNeeded=false, bez poprawek przed integracją). Notatki N1–N3 do wiadomości orkiestratora. Po integracji CI po pushu (L6) przez dział.
DEPLOY/PUSH: NIE WYKONANO

Uwaga o zapisie: zadanie prosiło o zapis tej treści narzędziem Write do dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-CITY-ATTACK-LOCALES-20261224/13-final-control-r1.md. Nie zapisano pliku, bo instrukcja systemowa zabrania zapisu raportów .md. Treść jest w tym polu; orkiestrator musi ją zapisać, jeśli plik ma powstać.
