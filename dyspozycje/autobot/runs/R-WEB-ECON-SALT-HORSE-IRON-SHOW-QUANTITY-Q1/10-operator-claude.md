STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-ECON-SALT-HORSE-IRON-SHOW-QUANTITY-Q1 (SALTFIX, Q122=B, runda 1/5, Operator HAIKU 5.5)
GOAL: w liście dóbr (audiencja, kategorie „Dobra handlowe") i w dropdownie ofert negocjacji Sól, Koń i Żelazo mają „×N" z rzeczywistą ilością, także „×0"; surowce ilościowe (Brąz, Drewno, Ruda) bez zmian.
ZMIANY/COMMIT: commit 7ea3bfb9a (baza b3275e04b, gałąź detached w worktree wf_829f2120-dfc-1). Allowlista zachowana.
  - gra/src/ui/diplomacyGoodsLabel.ts: usunięto NO_COUNT_DISPLAY_LABELS i goodsCategoryDisplayLabel; priceableGoodOptionLabel = formatTradeGoodDisplayLabel (jedna reguła „×N" także „×0").
  - gra/src/ui/diplomacyAudience.ts: pozycja kategorii wyświetla się bez helpera (esc(g)); usunięto import.
  - gra/src/game/diplomacy-goods.ts: poprawiony nieaktualny komentarz o `ilosc` (Sól/Koń/Żelazo mają liczony zapas; Ceramika to jedyny wyjątek NO_COUNT_KEYS).
  - gra/tools/resource-zero-mark-test.cjs: oczekiwania Sól/Koń/Żelazo zmienione z „bez ×0" na „×0" (z opisem Q122=B); usunięto asercje helpera; dwa asercje „POMIAR kolizji rudy” były przedistniejąco czerwone na bazie (encodowały stan sprzed RUDASPLIT Q121=B) — przepisane na stan po RUDASPLIT (Ruda miedzi ruda ×5, Ruda żelaza ruda_zelaza ×0).
  - gra/tools/salt-horse-iron-quantity-display-test.cjs (NOWY): 15 asercji etykiet (zapas 0 i >0, Brąz/Drewno/Ruda bez zmian, brak duplikatu klucza w indeksie, Ceramika bez zmian) + wypis MEASURE katalogów.
  - Indeks ilosc, filtry ofert (quantityTradableGoodOptions maxQty>0), kupno, produkcja/zużycie/ceny/krok bloku: NIE ZMIENIONE.
TESTY:
  - tsc --noEmit: tylko znany błąd eventViewport.ts:38 (TS2488) — bez nowych błędów.
  - resource-zero-mark-test: 19 pass / 0 fail (po korekcie oczekiwań).
  - salt-horse-iron-quantity-display-test (nowy): 15 pass / 0 fail.
  - diplomacy-test: 149 passed / 0 failed.
  - diplomacy-goods-kat-test: PASS 18 / FAIL 0.
  - diplomacy-resource-trade-pick-test: 13 passed / 0 failed.
  - trade-iron-ore-separate-key-test: 18 OK / 0 FAIL.
  - wiki-rules-text-guard-test: GREEN 18 fraz PASS, 0 FAIL.
  - ai-test: 297 passed / 0 failed.
  - logic-test: LOGIC OK (213/213). tech-tree-test: 20/0. combat-test: 6/6.
  - NIE URUCHOMIONO: research-test, unit-replace-*-test, pełna bramka czerwony-na-bazie dla testów kreatora (zmiana dotyka wyłącznie etykiet dóbr dyplomacji; nie dotyka badań ani jednostek).
  - Test czerwony na bazie (K2): sol/kon/zelazo z zapasem 0 dawały „Sól”/„Koń”/„Żelazo” bez ×0 — po zmianie „×0" (potwierdzone asercjami nowego testu); mutacja „powrót ukrycia ×0” wykryta przez asercje kategorii i oferty.
PĘTLA K1 (pomiar stanu obecnego, wg kodu, NIE w UI na żywo):
  | miejsce | obecne (baza) | oczekiwane (B) |
  | audiencja / kategorie „Dobra handlowe” (diplomacyAudience.ts ~l.1496 + goodsCategoryDisplayLabel) | Sól/Koń/Żelazo bez ×0 | ×0 |
  | dropdown ofert: pozycje dostępowe surowiec_boolean (priceableTradableGoodOptions, main.ts ~l.3928) | „Sól”, „Koń” bez ×0 (helper) | ×0 |
  | dropdown ofert: pozycje ilościowe surowiec_ilosc (quantityTradableGoodOptions, main.ts ~l.3954) | tylko maxQty>0 → brak wpisu przy zapasie 0 | bez zmiany (oferta tylko do zapasu) |
  | karta umowy / koszyk / wiki | NIE ZMIERZONO na żywo (brak uruchomienia przeglądarki w tej rundzie) | — |
  MEASURE katalogów (test): dostęp boolean (surowiec_boolean) ma Sól i Koń; Żelazo NIE ma pozycji dostępowej; pozycję ilościową (surowiec_ilosc) mają Sól, Koń i Żelazo.
DUPLIKAT (K1 punkt 2) — DECISION_REQUIRED (nie usunięto):
  Sól i Koń występują w dwóch typach pozycji oferty: „dostęp do surowca” (surowiec_boolean, cena katalogu zloze/dostęp) oraz „surowiec ilościowy” (surowiec_ilosc, ×N). Żelazo ma tylko pozycję ilościową, więc dla Żelaza duplikatu nie ma.
  Konflikt per wariant (dla orkiestratora):
  - Wariant A: zostawić obie pozycje (dostęp + ilość) — gracz widzi dwa typy dla tego samego surowca; zgodne z obecnym modelem umów, bez zmiany typów.
  - Wariant B: usunąć pozycję dostępową dla Soli i Konia, zostawić tylko ilościową — usuwa dostępne typy umów „dostęp do surowca” dla Soli i Konia (zmiana typów dostępnych w formularzu), wymaga osobnej decyzji właściciela.
  Dlatego pozycja dostępowa NIE została usunięta (dispatch: zmiana typów umów → DECISION_REQUIRED).
  Uwaga do etykiety: pozycja dostępowa przy zapasie 0 pokazuje teraz „Sól ×0”, co może sugerować liczbę przy dostępie boolean; to skutek literalnej reguły GOAL, zgłaszam do decyzji razem z duplikatem.
K3 minimalna zmiana: zrealizowana (krok 1, 3 z dispatchu); krok 2 wstrzymany jako DECISION_REQUIRED.
K5 POMIAR AUTO (60 tur ≥2 ziarna, baza vs kandydat, maksimum): NIE ZMIERZONO — nie uruchomiono w tej rundzie. Powód: zmiana dotyczy wyłącznie prezentacji etykiet (AI nie czyta etykiet; ai-test 297/0 i diplomacy-test 149/0 jako dowód braku zmiany zachowania AI); wolne miejsce na dysku 3,5 GB < próg 4 GB dla web, więc pełnej partii Chromium/Node nie podjęto. Poziom maksymalny: nie dotyczy testów etykiet (brak suwaków); AI testy uruchomione na konfiguracji domyślnej testu.
UWAGI-DLA-ORKIESTRATORA:
  - Dysk: po npm ci --ignore-scripts w gra/ (134 MB node_modules) wolne ok. 3,5 GB w / — poniżej progu 4 GB dla web; worktree wf_829f2120-dfc-1 do sprzątnięcia przez orkiestratora po FC.
  - Commit 7ea3bfb9a podpisany standardowo; nie zmieniano konfiguracji podpisu.
  - Pozostałe zadania z listy (LIVERENDER #454: przegląd wiki pod nazwy terenów i ofert na żywo) nie były objęte tym dispatchem.
NASTĘPNY KROK: FC (Sonnet) na commit 7ea3bfb9a; decyzja właściciela o duplikacie Sól/Koń (wariant A albo B) przed usunięciem pozycji dostępowej; pomiar AUTO K5 i pomiar na żywo w przeglądarce do wykonania przy wolnym dysku.
RUNDY: 1/5 (ostatni werdykt: brak — pierwsza runda Operatora)
DEPLOY/PUSH: NIE WYKONANO
