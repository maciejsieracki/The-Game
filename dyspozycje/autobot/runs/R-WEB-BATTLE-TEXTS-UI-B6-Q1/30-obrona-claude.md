STATUS: BLOCK (częściowo: część zarzutów przyjęta i wykonana w tej rundzie; pozostają K1 (pełny audyt UI), K2 pkt 1–2 (rubryki WRĘCZ/RZUT i tooltipy), K5 (zrzuty PNG))
DOMAIN: GAME (teksty/UI/dokumentacja; zero zmian logiki i liczb bitwy)
TEMAT: R-WEB-BATTLE-TEXTS-UI-B6-Q1
GOAL: teksty i UI bitwy zgodne z USTALENIAMI Z1–Z10 oraz danymi jednostek
ZMIANY/COMMIT: ac7b74a33 (poprzedni: 1c63450ab). Pliki: docs/encyklopedia/pojecia/ruch-i-cios-w-bitwie.md (wiersz „Zwarcie (zablokowanie)”), docs/PORADNIK-GRACZA/57-katalog-jednostek.md (Dystans: zasada zwarcia), docs/PORADNIK-GRACZA/13-cywilizacje.md (Medżaj: usunięte „z mocnym zwarciem”, zastąpione danymi wręcz 10), gra/data/units.json (Evocati: „Jedyna super-jednostka” → „Super-jednostka”, Top3 tytuł „Klasa Super (jedna z dziewięciu)”; wyłącznie pola tekstowe), gra/src/data/wikiBundle.json (wyłącznie przez node gra/tools/bundle-wiki-for-game.cjs), gra/tools/wiki-rules-text-guard-test.cjs (+5 fraz zwarcia, +2 zakazane), gra/tools/zelazo-super-rzym-grecja-real-render-test.cjs (oczekiwanie (0b) Hastati: dystans 6, zasięg 1 zamiast 3/2 — zgodne z units.json i Q92).

Zarzuty (odpowiedzi):
1. Zakres/BLOCK — PRZYJMUJĘ: część K2–K4 wykonana i zacommitowana w tej rundzie.
2. K2 pkt 1 (dwie rubryki WRĘCZ/RZUT w UI/wiki/poradniku) — PRZYJMUJĘ, NIE WYKONANE. Powód: dane nie zawierają zasięgu rzutu osobno (hybrydy mają Zasięg ataku 1 i Atak dystansowy = siłę rzutu, 4 lub 6); dodanie rubryki zasięgu rzutu wymaga decyzji o wartości, której brak w ustaleniach.
3. K2 pkt 2 (tooltipy zasięgu rzutu vs wręcz) — PRZYJMUJĘ, NIE WYKONANE (ten sam powód co pkt 2).
4. K2 pkt 3 (zasada zwarcia w poradniku/wiki; poprawka 57-katalog-jednostek.md:17 i 13-cywilizacje.md:192) — WYKONANE: zasada w encyklopedii (ruch-i-cios-w-bitwie.md), 57:17 wskazuje na nią, 13:192 usunięte „z mocnym zwarciem”. Uwaga: wiersz zasady zawiera wyjątki z dispatchu (konnica/rydwany, machiny i mury); konkretne reguły machin nie są tu rozpisane.
5. K2 pkt 4 (Evocati „jedyna super-jednostka”) — WYKONANE: dane mają 9 jednostek Super-jednostka=TAK (Hieros Lochos, Triari, Hu Ben Wei, uThulwana, Królewska Gwardia, Medżaj, Gwardia Królewska Sumeru, Wojownik germański, Evocati); zdanie Opis i tytuł Top3 poprawione.
6. K2 pkt 5 (test zelazo-super) — WYKONANE w kodzie testu: oczekiwanie (0b) dopasowane do units.json (Hastati ma Atak dystansowy 6, zasięg 1, 2 pociski). NIE ZMIERZONO: pełny przebieg renderu (wymaga Playwright/Chromium; nie uruchamiano).
7. K1 niekompletny (gra/src/ui/**, wikiBundle, ruch-i-cios) — PRZYJMUJĘ, NIE WYKONANE w pełni: przejrzano tylko wpisy z K1-audyt.md i ruch-i-cios; pełna tabela plik:linia dla gra/src/ui/** nie została zrobiona.
8. K3 (strażnik rozszerzony o zasadę zwarcia i zakazane sformułowania) — WYKONANE: wiki-rules-text-guard-test.cjs ma teraz 28 fraz wymaganych i 5 zakazanych (w tym „Jedyna super-jednostka w tej partii”, „z mocnym zwarciem”). Frazy „zasięg 2 wręcz” NIE dodano (patrz pkt 11). Dowód: na bazie ebfb05805 bundle → RED (6 FAIL), na kandydacie → GREEN.
9. K4 (bramki nie uruchomione) — PRZYJMUJĘ i WYKONANE (wyniki poniżej).
10. K5 (PNG panelu jednostki hybrydowej) — PRZYJMUJĘ, NIE WYKONANE: nie zmieniono UI, więc zgodnie z dispatchem: NIE ZMIERZONO.
11. Medżaj zasięg 2 przy roli Dystans — ODRZUCAM z DOWODEM na tym etapie: gra/tools/units-battle-rules-data-test.cjs (linie 84–93) asercją wymaga „Zasięg ataku = 2 (bez zmian)” i „Atak wręcz 10 (bez zmian)”; zmiana wartości złamałaby ustalony test danych i jest decyzją liczbową, nie tekstową. Pozostaje otwarte do rozstrzygnięcia przez właściciela (DECISION): czy Medżaj ma zasięg 1 czy 2.

Zastrzeżenie: tekst zasady zwarcia opisuje ustalenia z dispatchu (Z3, Q107=A, Q108=B). Nie zweryfikowano źródłowego pliku runs/R-WEB-BATTLE-RULES-OWNER-SPEC-Q1/USTALENIA-WLASCICIELA.md (nieczytany w tej rundzie).

TESTY (surowe wyniki, commit ac7b74a33, katalog gra/):
- npx tsc --noEmit: 1 błąd, znany: src/ui/eventViewport.ts(38,24) TS2488 (dozwolony wyjątek). Pozostałe 0.
- node tools/wiki-rules-text-guard-test.cjs: GREEN 28 fraz PASS, 5 zakazanych nieobecnych PASS, 0 FAIL. Na bazie ebfb05805 (argument ścieżki): RED 6 FAIL.
- node tools/unit-descriptions-hybrid-test.cjs: 54 pass / 0 fail
- node tools/units-battle-rules-data-test.cjs: 76 pass / 0 fail
- node tools/logic-test.cjs: LOGIC OK (213/213)
- node tools/research-test.cjs: ALL GREEN
- node tools/tech-tree-test.cjs: 20 pass, 0 fail
- node tools/combat-test.cjs: All sanity checks passed.
- node tools/unit-power-test.cjs: 6 pass, 0 fail; unit-power-sort-test.cjs: 13 pass, 0 fail
- node tools/unit-replace-test.cjs: 21/21; unit-replace-full-cost-test.cjs: 40/0; unit-replace-archer-slinger-test.cjs: 51/0; unit-replace-multitype-walk-test.cjs: 25/0; unit-replace-promotion-table-test.cjs: PASS; unit-replace-army-multi-select-test.cjs: część Chromium NIE_ZMIERZONO (brak playwright w piaskownicy).
- node tools/wiki-no-dev-keys-guard-test.cjs: GREEN 3 wzorce bez trafień.
- node tools/zelazo-super-rzym-grecja-real-render-test.cjs: NIE_ZMIERZONO (render Chromium nie uruchamiano).

BLOKADY: (a) pełny audyt UI gra/src/ui/** (K1) i rubryki WRĘCZ/RZUT + tooltipy (K2 pkt 1–2): brak danych o zasięgu rzutu osobno — wymaga decyzji właściciela/orkiestratora; (b) K5 PNG: NIE ZMIERZONO; (c) Medżaj zasięg 2 — DECISION (test danych wymaga 2).
RUNDY: 2/5 (runda 1: BLOCK częściowy 1c63450ab; runda 2: ta).
NASTĘPNY KROK: runda 3 — (1) decyzja o zasięgu rzutu hybryd (dane lub pytanie ABC), (2) pełny audyt K1 gra/src/ui/**, (3) K5 po wdrożeniu rubryk, (4) decyzja Medżaj zasięg 1 vs 2.
UWAGI-DLA-ORKIESTRATORA: wykonano `npm ci --ignore-scripts` w gra/ (worktree; node_modules nie jest commitowany). Nie uruchamiano npm run build/dev/export-data.
DEPLOY/PUSH: NIE WYKONANO
