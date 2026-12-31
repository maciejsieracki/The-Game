STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-ERA-FORMA-20261230
GOAL: W EN i PL numer epoki bez nazwy ma w każdym miejscu jedną formę zgodną ze wzorem z locales/pl („Epoka 3”), bez podwójnej etykiety. Formy „Era: <nazwa epoki>” zostają bez zmian (poz. 92).
ZMIANY/COMMIT: commit na gałęzi claude-wip/d5-era-forma (worktree /tmp/claude-0/s/978716030049/scratchpad/wt-era-forma), SHA w polu commit odpowiedzi. Allowlista zachowana: locales/ bez zmian, gra/ bez zmian, nic nie wypchnięte.
  Zmienione pliki:
  - src-tauri/frontend-v2/src/ui/entityCards/buildingAdapter.ts: epochLabelNum fallback „Era: N” → „Era N” (k01a-fundament-epoka); nowa epochChipLabel (pigułka nagłówka: „Era: Kamień” dla epoki nazwanej, „Era 4” bez drugiej etykiety); headerChips używa epochChipLabel.
  - src-tauri/frontend-v2/src/ui/cityPanel/k04b-stock.ts: tag epoki w pasku wojskowym: nazwana „Era: Stone”, bez nazwy „Era 4” (zamiast „Era: Era 4”).
  - src-tauri/frontend-v2/tools/dom-harness/i18n-era-forma.test.mjs (nowy): test złożonych wyników EN/PL dla każdego miejsca, test pinów źródła, test braku podwójnej etykiety.
  - src-tauri/frontend-v2/tools/dom-harness/i18n-resztki-46.test.mjs: piny numeryczne zaktualizowane do nowej formy (k04b, buildingAdapter, komentarz decyzji).
  - src-tauri/frontend-v2/tools/repin-r4-exclusions.json: lista różnic buildingAdapter.ts (onlyPort 83→91, +7 linii portu, −1 linia weba, klasy kod_portu_lokalny/komentarze/struktura_nawiasy, nowy portSha256/portBytes). Wymagane, bo bramka wyłączeń czerwieni każdą zmianę portu poza listą.
  - src-tauri/frontend-v2/tools/verify-repin-r4-exclusions.test.mjs: oczekiwana liczba wyłączeń 2296 → 2304 z uzasadnieniem w komentarzu.
  - dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-ERA-FORMA-20261230/10-operator-r1.md (ten raport).
  Nie zmieniono: k07a-fundament.ts (już zgodny: „Era 3” / „Epoka 3”), k01a-fundament.ts, locales/*.
  Nie zmieniono k05b-karty.ts — patrz BLOKADY.

E1 (spis miejsc w src/ui, które składają numer epoki) — PRZED → PO, wynik zmierzony przez złożenie kluczy z locales/ dla epoki 4 (epoka 1-3 mają nazwę):
  | miejsce | PRZED EN | PRZED PL | PO EN | PO PL |
  | k07a-fundament.ts:254 (wzorzec) | Era 4 | Epoka 4 | Era 4 | Epoka 4 |
  | k01a-fundament.ts:725 epochLabelNum (+ buildingAdapter:260, k05b-karty:415 wartość wiersza) | Era: 4 (wiersz) | Epoka 4 | Era 4 | Epoka 4 |
  | buildingAdapter.ts:336 pigułka nagłówka, numer | Era: Era: 4 | Epoka Epoka 4 | Era 4 | Epoka 4 |
  | buildingAdapter.ts pigułka nagłówka, nazwa | Era: Stone | Epoka Kamień | Era: Stone | Epoka Kamień (bez zmian) |
  | k04b-stock.ts:94-97 pasek wojskowy, numer | Era: Era: 4 | Epoka Epoka 4 | Era 4 | Epoka 4 |
  | k04b-stock.ts pasek wojskowy, nazwa | Era: Stone | Epoka Kamień | Era: Stone | Epoka Kamień (bez zmian) |
  | k05b-karty.ts:176 linia karty, numer | era: era 4 | epoka epoka 4 | BEZ ZMIAN (patrz BLOKADY) | BEZ ZMIAN |
  | k05b-karty.ts:176 linia karty, nazwa | Era: stone | Epoka kamień | bez zmian | bez zmian |
  Uwaga: wiersze „PRZED” z podwójną etykietą odtworzono z kodu sprzed zmiany (fallback epochLabelNum/bar-epoka i prefiks), nie z gry.
  Miejsca małymi literami w środku zdania (k03-cards kcs-epoka „era 4”, k05b-jednostki „era 4”, k08d/k04c „(era N)”) zostawiono: to ten sam wzorzec co PL („epoka 4”), a nie złożenie z podwójną etykietą.
  Poza zakresem, do decyzji: techDiscoveryNotice.ts:535, :893 („Advance to era: 4” dla epoki bez nazwy, surowy numer po etykiecie z dwukropkiem). Zmiana wymagałaby zmiany klucza tdne-awans-do-epoki także dla formy nazwanej („Advance to era: Bronze”, przypięta w testach).

E2 — jedna forma: zrobione dla buildingAdapter i k04b-stock. Napisy zapasowe nie mają już podwójnej etykiety. Formy nazwane „Era: <nazwa>” bez zmian (poz. 92).

E3 — testy:
  - tools/dom-harness/i18n-era-forma.test.mjs: 5/5 zielone (wyniki EN/PL dla każdego miejsca, brak podwójnej etykiety, piny źródła, dwukropkowe klucze tylko dla formy nazwanej).
  - Mutacje (przywrócenie starego kodu w pliku roboczym, potem przywrócenie kopii; pliki po mutacji porównane cmp = identyczne):
    - stary fallback k04b (klucz z dwukropkiem) → 3 testy czerwone;
    - stary nagłówek buildingAdapter (podwójny prefiks) → 1 test czerwony;
    - stary fallback k05b (zawinięta etykieta) → 1 test czerwony (przed wycofaniem k05b, patrz BLOKADY).
  - tools/dom-harness/i18n-resztki-46.test.mjs: 28/28 zielone po aktualizacji pinów (łącznie z i18n-era-forma: 33/33).

E4 — bramki (npm run w src-tauri/frontend-v2, po zmianach):
  - typecheck: EXIT 0 (ponownie po ostatniej zmianie: EXIT 0)
  - typecheck:harness: EXIT 0
  - check: EXIT 0 (verify-pin-copies niezgodnych=0; repin-ui2 niezgodnych=0; repin-ui3 niezgodnych=0; repin-r4-exclusions niezgodnych=0; K05B bez zmian)
  - test:i18n: EXIT 0 (17/17)
  - harness:i18n: EXIT 0; harness:i18n:mutate: EXIT 0 (M32 czerwony jak oczekiwano)
  - harness:newgame: EXIT 0
  - repin ui2c / ui2e / ui3b / ui3c / ui3d: EXIT 0, różnic=0 każdy. Uruchomione z --web-dir = git archive 9b019a7d8 gra/src gra/data (npm-skrypty bez argumentu kończą się użyciem, EXIT 2).
  - pełny node --test: każdy plik *.test.mjs / *.test.ts w tools/ i src/ osobno (105 plików). Jedyny czerwony: verify-repin-r4-exclusions.test.mjs (oczekiwano 2296, było 2304) — naprawione w tym commicie, po poprawce plik zielony (54/54).
  - KOD-EN: node tools/i18n/check-new-code-en.mjs --base 1382b18a67cc95356b895a59ea1ba06e91f236c4 → EXIT 0, 0 trafień, 0 dodanych linii w zakresie.
  - git diff --check: EXIT 0.
  - Cargo: nie uruchamiano (dispatch: niepotrzebne). Brak katalogu .target do usunięcia.

BLOKADY:
  1. k05b-karty.ts:176 (linia karty budynku, numer epoki) — NIE ZMIENIONO. Blok 7121-7243 w k05b-karty.ts jest bajtową kopią weba (verify-k05b-copies.mjs, manifest repin-ui2g kblocks, rev 9b019a7d8). Zmiana tego bloku czerwieni bramkę KBLOK CONTENT k05b (próbowano: EXIT 1, "długość: pin 123 linii, port 126"). Pozostaje dwukrotna etykieta w EN „Era: era 4” i w PL „Epoka epoka 4” dla epoki bez nazwy. DECYZJA: (a) zaakceptować odstępstwo od bajtowej kopii w tym jednym bloku (wymaga zmiany verify-k05b-copies.mjs i manifestu kblocks, plus wpisu w liście różnic), albo (b) zostawić jako znany wyjątek webu. Nie rozstrzygam sam: zmiana dotyka pinu.
  2. techDiscoveryNotice.ts:535/:893 „Advance to era: 4” — poza tym raportem, patrz E1 (wymaga decyzji o kluczu nazwanym).
  3. Bramki repin-ui2c/2e/3b/3c/3d wymagają --web-dir; w tej sesji użyto archiwum pinu 9b019a7d8. Nie zmieniano niczego w gra/.

RUNDY: 1/10
NASTĘPNY KROK: decyzja właściciela w sprawie blokady 1 (k05b, bajtowa kopia webu). Po decyzji: ewentualna runda 2 (jedna zmiana w k05b + zmiana bramki kopii) i ponowne bramki. Do tego czasu temat nie wchodzi do Evaluatora jako PASS.
DEPLOY/PUSH: NIE WYKONANO
