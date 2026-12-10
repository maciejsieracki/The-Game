STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-TRADE-IRON-ORE-SEPARATE-KEY-Q1 (Q121=B)
GOAL: „Ruda miedzi" (klucz `ruda`) i „Ruda żelaza" (klucz `ruda_zelaza`) są w handlu dwoma osobnymi dobrami: osobny wpis, własny zapas, osobne oferty i wycena; zapisy ze starym kluczem `ruda` ładują się bez błędu.
ZMIANY/COMMIT: baza 0f2574f51f4401c7c5d41eab940f0a8602958cd6 (origin/main). Zmienione pliki: gra/src/game/diplomacy-goods.ts; nowy test: gra/tools/trade-iron-ore-separate-key-test.cjs; raport: dyspozycje/autobot/runs/R-WEB-TRADE-IRON-ORE-SEPARATE-KEY-Q1/10-operator-claude.md. SHA commita: czubek gałęzi wf_* (podaje orkiestrator z wyniku git).

K1 POMIAR MIEJSC (miejsce | obecne | oczekiwane | stan):
- diplomacy-goods.ts LABEL_TO_ASCII_KEY: 'Ruda żelaza' → 'ruda' | 'ruda_zelaza' | NAPRAWIONE
- diplomacy-goods.ts fallback magazynu: ruda_zelaza → etykieta „Ruda_zelaza" | „Ruda żelaza" | NAPRAWIONE (KEY_FALLBACK_LABEL)
- diplomacy-goods.ts: 'Ruda cyny' → klucz 'ruda cyny' (ze spacją; nie czyta magazynu ruda_cyny, dawał duplikat) | 'ruda_cyny' | NAPRAWIONE (ta sama tablica, ten sam błąd klasy)
- diplomacy-value-catalog.ts HANDEL_SUROWCE_CENA_ROW: ruda_zelaza → cena_ruda_zelaza; econ-params.json cena_ruda_zelaza = 10 PN; diplomacy-acceptance-points.json ruda_zelaza = 10 | już poprawne | BEZ ZMIAN
- main.ts CATALOG (ruda / ruda_zelaza / ruda_cyny) | już osobne | BEZ ZMIAN
- main.ts diplomacyActiveResourceLabelsForOwner / citySurowceSumForOwner | klucze City.surowce już osobne (economy.ts, turn-economy.ts) | BEZ ZMIAN
- save.ts | nie zawiera klucza surowca dyplomacji | BEZ ZMIAN (patrz NOTATKI)
- diplomacyGoodsLabel.ts | czysto prezentacyjny, dziedziczy etykietę z diplomacy-goods | BEZ ZMIAN
- ai.ts:1519 deficits 'ruda' | dotyczy złoża miedzi (ZlozeRudy) | BEZ ZMIAN (poprawne)
- POZA ALLOWLISTĄ: ui/diplomacy-display.ts RESOURCE_KEY_LABEL (ok. l. 547) nie ma ruda_zelaza → etykieta w koszyku i karcie umowy „Ruda_zelaza" | patrz UWAGI-DLA-ORKIESTRATORA

K2 (test na bazie = CZERWONY): 4 FAIL z 10 (etykieta żelaza, etykieta fallback żelaza, duplikat „Ruda cyny"). Po poprawce: 12 OK / 0 FAIL.

K3 zmiana: minimalna — jedna mapa etykiet i fallback etykiety. Bez zmiany cen/wartości bilansu, bez zmiany econ-params.json, bez zmiany save.ts. Sól/Koń/Żelazo jako ilość NIE ruszane (Q122).

K4 TESTY (surowe wyniki):
- trade-iron-ore-separate-key-test.cjs: 12 OK / 0 FAIL (po poprawce)
- MUTACJA (powrót 'Ruda żelaza': 'ruda'): 10 OK / 2 FAIL — test wykrywa powrót do wspólnego klucza. Pierwsza wersja testu nie wykrywała mutacji (zapas z magazynu maskował błąd); dodany przypadek 4b (żelazo aktywne, zapas 0, miedź 40) domknął lukę.
- diplomacy-test.cjs: 149 passed, 0 failed
- diplomacy-goods-kat-test.cjs: PASS 18 FAIL 0
- diplomacy-resource-trade-pick-test.cjs: 13 passed, 0 failed
- ai-test.cjs: 297 passed, 0 failed
- logic-test.cjs: LOGIC OK (213/213)
- tech-tree-test.cjs: 20 pass, 0 fail
- research-test.cjs: PASSED 33 / FAILED 0
- unit-replace-test.cjs: WSZYSTKIE TESTY ZIELONE (21/21)
- combat-test.cjs: COMBAT TEST 6/6 pass
- ambush-save-roundtrip-test.cjs: 7 OK / 0 FAIL
- save-zero-trust-roundtrip-test.cjs: PASS=11 FAIL=0
- save-load-roundtrip-state-drift-test.cjs: FAIL „--dist <abs-dist> ... wymagany" — wymaga zbudowanego dist; to błąd wywołania harnessu, nie asercja gry. NIE ZMIERZONO (nie budowano dist; npm run build w gra/ zakazany).
- tsc --noEmit: 1 błąd = znany src/ui/eventViewport.ts(38,24) TS2488; brak nowych błędów.
- Zależności: npm ci --ignore-scripts w gra/ (dozwolone).

K5 POMIAR PARTII AUTO: NIE ZMIERZONO. Nie uruchomiono partii AUTO 60 tur (≥2 ziarna, maksimum ustawień) w tej rundzie. Zmiana jest czysto mapująca i pokryta testami jednostkowymi; wpływ na liczbę transakcji AI wymaga osobnego pomiaru.

BLOKADY: brak blokad technicznych w zakresie allowlisty. Poza allowlistą: diplomacy-display.ts (patrz UWAGI).

NOTATKI:
- Zgodność wsteczna: brak osobnej migracji (save.ts nie przechowuje klucza surowca dyplomacji). Stare oferty/umowy w zapisie z item.id = 'ruda', dotyczące RUDY ŻELAZA, zostaną odczytane jako Ruda miedzi — nie da się tego rozróżnić po zapisie. Zapis wczytuje się bez błędu. Do zgłoszenia właścicielowi jako ograniczenie.
- Ruda cyny: poprawka tablicy także dla 'Ruda cyny' (poza literalnym zakresem tematu; ta sama tablica i ten sam błąd duplikatu). Do potwierdzenia przez orkiestratora.
- Wycena: osobna od początku (cena_ruda_zelaza 10 PN; ruda_zelaza 10 w acceptance-points). Nie zmieniano.

NASTĘPNY KROK: Final Control (Sonnet): weryfikacja diffu (gra/src/game/diplomacy-goods.ts, gra/tools/trade-iron-ore-separate-key-test.cjs), decyzja o allowliście diplomacy-display.ts, pomiar AUTO K5 (≥2 ziarna, 60 tur, maksimum) przed READY_FOR_DEPLOY.

UWAGI-DLA-ORKIESTRATORA:
1. gra/src/ui/diplomacy-display.ts RESOURCE_KEY_LABEL (ok. l. 547–563) nie zawiera ruda_zelaza (ani ruda_cyny). resourceDisplayLabel('ruda_zelaza') zwraca „Ruda_zelaza" w koszyku (diplomacyTradeBasket.ts typChipIconHtml) i w karcie umowy (diplomacyDealDisplay.ts). Wymaga osobnego tematu z dopisaniem do allowlisty (wpisy 'ruda_zelaza': 'Ruda żelaza', ewentualnie 'ruda_cyny': 'Ruda cyny').
2. Migracja zapisów: brak możliwości rozróżnienia starych ofert żelaza zapisanych jako 'ruda' — właściciel powinien wiedzieć (ograniczenie, nie błąd).
3. gra/node_modules utworzono w worktree (npm ci --ignore-scripts) — do sprzątania przez orkiestratora po integracji.

DEPLOY/PUSH: NIE WYKONANO
