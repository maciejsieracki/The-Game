STATUS: PASS-WITH-NOTES
DOMAIN: GAME (teksty; zero zmian wartości liczbowych jednostek i logiki bitwy)
TEMAT: R-WEB-TEXT-JAVELIN-POWER-SYNC-AND-MEDJAY-Q1
GOAL: teksty zgodne z danymi po Q92 (siła rzutu, pociski, rola Medżaja, fieldPower w dokumentacji).
BAZA: 1b739050f84e44a6ff62510b5f4760aaf71e569f (detach), runda 1/5, Operator HAIKU.

ZMIANY/COMMIT:
- gra/data/units.json (tylko pola tekstowe): Hastati Top3 tytuł "Atak dystansowy 3" -> "Atak dystansowy 6" (dane: 6); Medżaj Top3 "jedna z dwóch super-jednostek" -> "jedna z trzech" (super z atakiem dystansowym: Medżaj 4, Wojownik germański 4, Evocati 6).
- gra/src/data/wikiBundle.json: regenerowany przez `node gra/tools/bundle-wiki-for-game.cjs` (1 linia zmieniona).
- docs/encyklopedia/jednostki/medzaj-gwardia-faraona.md: Siła w polu 64.5 -> 65 (3 miejsca); linia "Słabsza od strony: masowe dystansowce z tyłu" -> "kawaleria w zwarciu, flanki" (ta sama gałąź co generator dla roli Dystans w tools/generate-encyklopedia.cjs).
- docs/encyklopedia/jednostki/hastati.md: Siła w polu 57.5 -> 58.5 (3 miejsca).
- docs/encyklopedia/jednostki/gaesatae.md: Siła w polu 29.5 -> 31.5 (3 miejsca).
- docs/PORADNIK-GRACZA/13-cywilizacje.md l.192: "Medżaj — elitarna piechota ochrony centrum" -> "elitarny łucznik (jednostka dystansowa) ochrony centrum, z mocnym zwarciem".
- docs/PORADNIK-GRACZA/57-katalog-jednostek.md: Moc (tabela i opisy) dla Medżaja 64.5/55.5 -> 65, Hastati 57.5/50 -> 58.5, Gaesatae 29.5/24 -> 31.5, Wojownik germański 37/32 -> 37, Drużynnik 36 -> 34.5, Thorakites 41 -> 40.
- gra/tools/unit-descriptions-hybrid-test.cjs: nowa sekcja (8) — asercje na Top3 Hastati/Medżaja, Siłę w polu Medżaja/Hastati/Gaesatae w encyklopedii, brak szablonu „masowe dystansowce” u Medżaja, opis Medżaja jako łucznika w poradniku 13.
- Commit: SHA w polu sha raportu orkiestratora (commit zawiera ten plik).

TESTY (surowe wyniki, uruchomione w worktree):
- node tools/unit-descriptions-hybrid-test.cjs: 53 pass / 0 fail (wcześniej 52/1 na błędnym regexie w nowej asercji, poprawione).
- Mutacja na kopii units.json (Top3 Hastati z powrotem "Atak dystansowy 3"): 51 pass / 2 fail, exit 1 — asercja wykrywa regresję.
- node tools/units-battle-rules-data-test.cjs: 76 pass / 0 fail.
- node tools/wiki-rules-text-guard-test.cjs: 18 PASS, 3 PASS, 0 FAIL.
- node tools/unit-top3-player-language-test.cjs: exit 0 (wszystkie sekcje Top3 sprawdzone).
- npx tsc --noEmit: exit 0.
- logic-test: LOGIC OK (213/213); tech-tree-test: 20/0; research-test: 33/0; unit-replace-test: 21/21; combat-test: 6/6.
- git diff --check: OK.
- NIE ZMIERZONO: render w przeglądarce (zmiany tekstowe, bez testu wizualnego).
- Nie uruchamiano npm run build/dev/export-data w gra/. Zainstalowano `npm ci --ignore-scripts` w gra/ (tylko do testów).

BLOKADY: brak blokad technicznych. Dodatek orkiestratora (00-dispatch-DODATEK-claude.md) NIE istnieje ani w origin/claude/sprawdzenie-funkcjonalnosci-ek4ra0, ani w 1b739050f — zadanie odczytano z 00-dispatch.md (GOAL, ALLOWLISTA, TESTY).

RUNDY: 1/5. Ostatni werdykt: brak (Operator).
NASTĘPNY KROK: Evaluator (SONNET) — przegląd diffu względem allowlisty; decyzja o zakresie 57-katalog (patrz UWAGI).
DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA (poza zakresem / do rozstrzygnięcia):
1. docs/PORADNIK-GRACZA/57-katalog-jednostek.md: kolumna Moc ma nadal nieaktualne wartości dla innych jednostek (wg footnote „weryfikacja 2026-07-23”) — poza zakresem, zmienione tylko 6 jednostek z dispatchu.
2. gra/tools/zelazo-super-rzym-grecja-real-render-test.cjs:765 asercja (0b) wymaga Hastati „Atak dystansowy 3” — po zmianie danych (Q92) już nie przechodzi; plik spoza allowlisty tematu, wymaga osobnego tematu.
3. gra/data/units.json, Evocati Opis: "Jedyna super-jednostka w tej partii" jest nieprawdziwe (w danych 8 jednostek Klasa=Super). Tekst nie dotyczy dystansu, nie ruszony.
4. Linia „Słabsza od strony” w encyklopedii dla Medżaja pochodzi z szablonu generatora (tools/generate-encyklopedia.cjs). Jeśli encyklopedię regeneruje generator, zmiana jest z nim zgodna; w przeciwnym razie generator wymaga tej samej poprawki.
5. Strony encyklopedii dla Thorakites, Drużynnik i Evocati nie istnieją w docs/encyklopedia/jednostki (nie zmieniano).
