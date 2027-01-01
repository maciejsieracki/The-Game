STATUS: BLOCK
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-KLUCZE-DYPLOMACJA-20270101
GOAL: Poz. 215 (od D3-41): dodać brakujące klucze i18n dla dwóch komunikatów walidacji koszyka PW (dar bez pozycji, wymiana bez żadnej pozycji), teksty PL 1:1 z weba (pin 07d2fbd72), EN zgodnie z zasadami katalogu.

ZMIANY/COMMIT: brak zmian w kodzie i locales (świadomie, patrz BLOKADY). Jedyny commit: raport tego runu w gałęzi claude-wip/d5-idyp (worktree /tmp/claude-0/s/978716030049/scratchpad/wt-idyp). Allowlista nie została naruszona; gra/ nietknięte (tylko git show / git grep na pinie).

K1 (ustalenia, plik:linia):
- Tekst 1 (dar, web): gra/src/game/diplomacy-trade-validation.ts:22 = 'Dodaj co najmniej jedną pozycję do daru' (pin 07d2fbd72).
- Tekst 2 (wymiana, web): gra/src/game/diplomacy-trade-validation.ts:30 = 'Dodaj co najmniej jedną pozycję w „Co oddaję" lub „Co dostaję"' (pin 07d2fbd72).
- Miejsce użycia w porcie: src-tauri/frontend-v2/src/ui/diplomacyTradeBasket.ts:1345 (gałąź gift) i :1348 (gałąź trade) wołają validateTradeBasketSidesQ; ta funkcja (linie 35-36) deleguje do diplomacyQueries().validateTradeBasketSides.
- Dostawca reguły: src-tauri/frontend-v2/src/controller/diplomacyQueries.ts:34 (interfejs zapytania; wskazany jako zapytanie do silnika Rust) oraz :99 (atrapa MOCK, zawsze valid:true). W repo NIE MA implementacji tej walidacji po stronie Rust (grep po *.rs: brak validate_trade_basket_sides / tekstów), więc komunikat nie ma skąd wyjść w UI.
- Klucze dtbt-* w locales/{pl,en}/ui-diplomacy.ftl (np. dtbt-nie-mozna-wycenic-pozycji-2, l. 240 pl / 238 en) to istniejący wzorzec; nowe klucze nie istnieją (grep po całym repo: 0 trafień na gift_needs / trade_needs / needs_give).

POWÓD BLOCK (K2, zgodnie z dispatchem: wyświetlenie wymaga zmiany w src/controller lub Rust → BLOCK z listą, nie ruszać):
1. Wyświetlenie komunikatu wymaga zmiany src-tauri/frontend-v2/src/controller/diplomacyQueries.ts (atrapa :99 i/lub implementacja zapytania) oraz strony Rust (silnik) — poza allowlistą tego tematu.
2. Dodanie samych kluczy bez użycia byłoby martwymi kluczami: test „czerwienieje po usunięciu klucza" (K2) nie mógłby być spełniony, a nieużywany klucz zaburza kontrolę kluczy nieużywanych.
3. Nazwy z dispatchu (diplomacy.basket.gift_needs_give_item, diplomacy.basket.trade_needs_any_item) są niezgodne z Fluent: identyfikatory Fluent mogą zawierać wyłącznie litery, cyfry, „-” i „_”, bez kropek. Przyjęty w porcie wzorzec to prefiks dtbt- z myślnikami. Wymagana decyzja orkiestratora co do nazw (propozycja do rozważenia: dtbt-dar-wymaga-pozycji, dtbt-wymiana-wymaga-pozycji; to tylko propozycja, nie wykonano).

TESTY:
- git diff --check (worktree): czysto (exit 0).
- Bramka języka: node tools/i18n/check-new-code-en.mjs --base dcc58aa69ea6f2e0ad54d2482fb5322430cbbcce → 0 trafień, 0 ostrzeżeń, 0 dodanych linii w zakresie (bez zmian kodu).
- Pomiar PRZED = PO: brak zmian, więc brak różnicy w testach i18n / node --test. Nie uruchamiano npm ci ani cargo (nie było potrzeby; brak katalogu CARGO_TARGET_DIR do usunięcia).

BLOKADY:
- Wymagana zmiana poza allowlistą: src-tauri/frontend-v2/src/controller/diplomacyQueries.ts (:34, :99) oraz implementacja walidacji stron koszyka po stronie Rust (silnik, brak obecnie w repo).
- Decyzja nazw kluczy (Fluent bez kropek).

RUNDY: 1/10 (runda 1; BLOCK techniczny, nie FAIL: zakres wymaga poszerzenia allowlisty).

NASTĘPNY KROK: orchestrator decyduje: (a) poszerzyć allowlistę o controller/diplomacyQueries.ts i wskazać miejsce implementacji Rust, albo (b) rozdzielić temat: osobno klucze + teksty (bez użycia, tylko gdy dopuszczone), osobno wpięcie wyświetlania; oraz (c) zatwierdzić nazwy kluczy w stylu dtbt-*. Po decyzji Operator wykonuje rundę 2/10.

DEPLOY/PUSH: NIE WYKONANO
