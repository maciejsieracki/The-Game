# R-WEB-TEXT-HYBRID-RANGED-UNIT-DESCRIPTIONS-Q1 — obrona Operatora (runda 2, kandydat 7377ebaab)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (teksty opisów jednostek; zero zmian wartości liczbowych i logiki)
TEMAT: R-WEB-TEXT-HYBRID-RANGED-UNIT-DESCRIPTIONS-Q1
GOAL: opis Medżaja zgodny z klasą Dystans (łucznik) w poradniku, encyklopedii i wikiBundle; testy tekstów zielone, także test Top3, który w raporcie 10 był NIE_ZMIERZONO.
BAZA: 7377ebaab (kandydat), poprawki w tej rundzie nad nim.

## Odpowiedzi na zarzuty Evaluatora (98bf2a483)

1. Poradnik `docs/PORADNIK-GRACZA/57-katalog-jednostek.md` l.55 (tabela zbiorcza): PRZYJMUJĘ. Było `| Medżaj (Gwardia Faraona) | Brąz | Wręcz |`, jest `| ... | Brąz | Dystans |`. Dowód zgodności: `gra/data/units.json` → `"Rola (linia)": "Dystans"`, `"Zasięg ataku (hex)": 2`, `"Atak dystansowy": 4`.
2. Encyklopedia `docs/encyklopedia/jednostki/medzaj-gwardia-faraona.md`: PRZYJMUJĘ część „Wręcz". L.18 wiki-S zmieniony na `(Dystans, Brąz)`, `**Powiązane:**` zmienione z `Wręcz` na `Dystans` (wzorzec: `ucznik-egipski.md` l.37 ma `Dystans`). Wiki bundle przegenerowany (patrz niżej).
   - „Bonus vs włócznik +15%": ODRZUCAM. Dowód: `units.json` → `"Bonus vs Spearman %": 15`. Bonus bojowy zgadza się z danymi i nie przeczy klasie dystansowej.
   - „Słabsza od strony: masowe dystansowce z tyłu": ODRZUCAM. To notka taktyczna o przeciwnikach, nie klasyfikacja jednostki. Nie koliduje z sekcją Rola (Dystans). Jedynym źródłem klasy jest pole `Rola (linia)`, które tu sprzeczności nie ma.
3. Pełne bramki: PRZYJMUJĘ. `unit-top3-player-language-test` był NIE_ZMIERZONO, bo esbuild nie miał loadera dla `.webp`. To błąd narzędzia, nie gry. Poprawka: w `gra/tools/unit-top3-player-language-test.cjs` dodano `'.webp': 'dataurl'` (ten sam wzorzec, którego używa 6 innych testów w `gra/tools/`). Wynik po poprawce: patrz TESTY.
4. Brak `00-dispatch-DODATEK-claude.md` na gałęzi dispatchu: ODRZUCAM jako defekt zmiany. Sprawdzone: `git ls-tree origin/claude/sprawdzenie-funkcjonalnosci-ek4ra0 dyspozycje/autobot/runs/R-WEB-TEXT-HYBRID-RANGED-UNIT-DESCRIPTIONS-Q1/` zwraca tylko `00-dispatch.md` (blob 41492d7). Zakres zadania przeczytany z pełnego `00-dispatch.md` (GOAL, TESTY, ALLOWLISTA, ZAKAZY). Brak pliku dodatku nie zmienia wymagań. Do wiadomości orkiestratora (UWAGI).

## Zmiany w tej rundzie

- `docs/PORADNIK-GRACZA/57-katalog-jednostek.md`: klasa Medżaja Wręcz → Dystans.
- `docs/encyklopedia/jednostki/medzaj-gwardia-faraona.md`: wiki-S i Powiązane Wręcz → Dystans.
- `gra/src/data/wikiBundle.json`: wygenerowany przez `node gra/tools/bundle-wiki-for-game.cjs --output <scratch>` (sam generator, bez `npm run build/dev/export-data`) i skopiowany. Porównanie strukturalne przed kopią: jedyne różnice to pola Medżaja w `encyklopedia/77` (wikiS, full) i `poradnik/20/content`, czyli dokładnie zmienione linie.
- `gra/tools/unit-top3-player-language-test.cjs`: loader `.webp`.
- Ten raport.

## TESTY (surowe wyniki, ta runda, katalog gra/)

- `npx tsc --noEmit`: exit 0, bez wyjścia.
- `node tools/logic-test.cjs`: `LOGIC OK (213/213)`, exit 0.
- `node tools/tech-tree-test.cjs`: `tech-tree-test: 20 pass, 0 fail`, exit 0.
- `node tools/research-test.cjs`: `PASSED: 33 / FAILED: 0 / TOTAL: 33`, `ALL GREEN`, exit 0.
- `node tools/unit-replace-test.cjs`: `WSZYSTKIE TESTY ZIELONE (21/21)`, exit 0.
- `node tools/combat-test.cjs`: `COMBAT TEST: 6/6 pass`, exit 0.
- `node tools/wiki-rules-text-guard-test.cjs`: `GREEN: ... 18 fraz PASS, 3 zakazanych nieobecnych PASS, 0 FAIL`, exit 0.
- `node tools/unit-descriptions-hybrid-test.cjs`: `42 pass / 0 fail`, exit 0.
- `node tools/unit-top3-player-language-test.cjs` (po poprawce loadera): `rendered labels translated; all 75 Top3 sections checked; unknown label and source data preserved`, exit 0. Wcześniej: `Error: Build failed with 3 errors` (brak loadera .webp, tylko w narzędziu).
- Mutacja: nie wykonana w tej rundzie (zarzut jej nie dotyczył; test hybrydowy ma asercje kluczowych słów).
- Nie uruchamiano: `npm run build`, `dev`, `export-data` (zakaz).

## Uwagi (poza zakresem zarzutów)

- Medżaj w docs i wiki podaje siłę w polu 64.5, a `units.json` ma `"fieldPower": 65`. Rozbieżność jest przedistniejąca. Zmiana wartości liczbowych jest zakazana, więc nie ruszano. Do rozstrzygnięcia przez orkiestratora.
- Brak pliku DODATEK w gałęzi dispatchu (pkt 4 wyżej).

BLOKADY: brak.
RUNDY: obrona 2 (obrona 1 wykonana wcześniej przez poprzedniego operatora).
NASTĘPNY KROK: Evaluator (ponowna ocena) → Final Control.
DEPLOY/PUSH: NIE WYKONANO
