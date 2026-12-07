STATUS: PASS-WITH-NOTES
DOMAIN: GAME (dane jednostek; zero zmian logiki bitwy)
TEMAT: R-WEB-BATTLE-DATA-HYBRID-RANGED-UNITS-Q1
GOAL: wprowadzić w danych jednostek ustalenia właściciela (runs/R-WEB-BATTLE-RULES-OWNER-SPEC-Q1/USTALENIA-WLASCICIELA.md, sekcje H1–H4, D5): liczby pocisków hybryd, Gwardzista z champi bez ataku dystansowego, Medżaj jako Dystans z atakiem dystansowym 4, Gaesatae jako hybryda.
ZMIANY/COMMIT: patrz sekcja „Zmiany” (commit na gałęzi wf_*-wip, SHA w polu sha wyniku).
TESTY: patrz sekcja „Testy”.
BLOKADY: brak blokad technicznych. Dwa testy (unit-top3-player-language-test, recruitment-panel-compact-row-test) padają na bazie i na kandydacie identycznie (esbuild: brak loadera dla .webp w src/assets) — przedistniejące, niezwiązane z danymi.
RUNDY: 1/5
NASTĘPNY KROK: FC (Sonnet) na commicie kandydata; po PASS — integracja orkiestratora. Bitwa (B2–B3) wg planu osobno.
DEPLOY/PUSH: NIE WYKONANO

---

## Uwagi o źródłach

- Dispatch wskazuje plik `00-dispatch-DODATEK-claude.md` na gałęzi `claude/sprawdzenie-funkcjonalnosci-ek4ra0` — PLIK NIE ISTNIEJE (ani na gałęzi, ani w origin/main 032cc1c). Zadanie odtworzono z `00-dispatch.md` (ten sam katalog, w bazie) oraz z `USTALENIA-WLASCICIELA.md` (gałąź `claude/sprawdzenie-funkcjonalnosci-ek4ra0`; NIE ma go w bazie 032cc1c). Luki rozstrzygnięte założeniem opisanym niżej.
- Plik `USTALENIA-WLASCICIELA.md` leży tylko na gałęzi, nie w bazie. Rozstrzygnięcia przyjęto wg tego pliku.

## Zmiany (allowlista)

Jedyne źródło statystyk walki: `gra/data/units.json` (importowane przez `gra/src/data/loader.ts`; brak innych kopii wartości; `gra/tools/fixtures/*` to zamrożone migawki — nietknięte).

W units.json są dwa zestawy pól: czytelne („Atak dystansowy”, „Zasięg ataku (hex)”, „Ilość pocisków”, „Rola (linia)”) oraz pola silnika `missileAttack` / `meleeAttack` (czytane przez `battleScene.ts` attackRange/_attackRangeFor). Zmieniono oba zestawy, aby karta i silnik zgadzały się.

| Jednostka | Pole | Przed | Po | Podstawa |
|---|---|---|---|---|
| Evocati | Ilość pocisków | — | 2 | H3 (Q81) |
| Thorakites | Ilość pocisków | — | 2 | H3 |
| Drużynnik | Ilość pocisków | — | 2 | H3 |
| Gaesatae | Atak dystansowy / missileAttack | 0 / 0 | 4 / 4 | H3 (Q89) |
| Gaesatae | Zasięg ataku (hex) | — | 2 | patrz „Zasięg” niżej |
| Gaesatae | Ilość pocisków | — | 4 | H3 |
| Medżaj (Gwardia Faraona) | Rola (linia) | Wręcz | Dystans | D5 (Q82) |
| Medżaj (Gwardia Faraona) | Atak dystansowy / missileAttack | 3 / 3 | 4 / 4 | D5 |
| Gwardzista z champi | Atak dystansowy / missileAttack | 5 / 5 | 0 / 0 | H4 (Q80) |
| Gwardzista z champi | Zasięg ataku (hex) | 2 | — | H4 |

Niezmienione (sprawdzone): Hastati (dyst. 4, zasięg 2, pociski 2), Wojownik germański (dyst. 4, zasięg 2, pociski 4), Triari (bez ataku dystansowego), atak wręcz Medżaja (10), zasięg i pociski Medżaja (2/6), wszystkie pozostałe wpisy.

Diff: 13 linii wartości w `gra/data/units.json` (10 pól czytelnych + 3 pola silnika `missileAttack`; `git diff -- gra/data/units.json`), formatowanie i kolejność wpisów zachowane (edycja liniowa, bez przepisywania JSON).

### Zasięg hybryd (zostawione bez zmiany — propozycja dla paczki kodowej)

Dispatch (pkt 4) nakazuje zostawić zasięg, jeśli zmiana na 1 byłaby bez efektu lub szkodliwa. Stan: `battleScene.ts` `attackRange()` (ok. l. 1444): dla jednostki z `Atak dystansowy > 0` zwraca `max(2, zasięg)`. Wartość 1 w danych dawałaby więc zasięg 2 — BEZ EFEKTU. Dlatego zasięg hybryd w danych zostaje (2), a Gaesatae dostał 2, żeby był spójny z Hastati/Thorakites/Evocati/Drużynnikiem/Wojownikiem germańskim (efektywny zasięg silnika bez zmiany: 2).
Propozycja dla paczki kodowej (B2/B3): dodać pola „Zasięg wręcz” (=1 dla sześciu hybryd) i „Zasięg dystansowy” (=2), albo oznaczenie typu hybrydy (np. „Hybryda salwy: true”), a `attackRange()` zmienić tak, by dla hybrydy salwa używała zasięgu 1 zamiast wymuszonego minimum 2. Ta zmiana należy do logiki bitwy i nie była w zakresie tej paczki.

### Pozostałe uwagi

- `gra/tools/ranged-health-card-align-test.cjs` — test zapisanych oczekiwań (EXPECTED_MISSILE) dostosowany do ustaleń właściciela: Medżaj 3→4, Gwardzista z champi 5→0, dodano Gaesatae 4. Pozostałe wartości i asercje bez zmian (dopasowanie oczekiwań, nie osłabienie sprawdzeń).

## Testy

Nowy test: `gra/tools/units-battle-rules-data-test.cjs` (64 asercje w wersji z d54e27eb7; po poprawce RUNDA-2 dodano sekcję (5) fieldPower = 6 asercji, łącznie 70).
- Na bazie (032cc1cc5, dane sprzed zmiany): `51 pass / 13 fail` (czerwony; 13 FAIL to wartości z ustaleń; przy wersji z sekcją (5) `57 pass / 13 fail`).
- Kandydat d54e27eb7 (dane z zarzutu 1, bez regeneracji fieldPower): `64 pass / 0 fail` na starej wersji testu; na nowej wersji `67 pass / 3 fail` (wykryte rozjazdy fieldPower Gaesatae, Gwardzista z champi, Medżaj).
- Po poprawce RUNDA-2: `70 pass / 0 fail` (zielony).
- Mutacja na KOPII pliku (bez git checkout): zmiana Medżaja „Atak dystansowy” 4→3 w kopii → `55 pass / 1 fail` (FAIL: Medżaj: Atak dystansowy (got 3, want 4)). Wykryte.

### Poprawka RUNDA-2 (odpowiedź na zarzuty Evaluatora, 30-obrona-claude.md)
- Zarzut 1 (fieldPower): PRZYJĘTY. Pola `fieldPower` dla Medżaja (Gwardia Faraona) 64.5→65, Gaesatae 29.5→31.5, Gwardzista z champi 44.5→42 w `gra/data/units.json` — wartości zgodne z formułą runtime `gra/src/game/unit-power.ts` (mnożnik pocisku = 1 dla tych jednostek). Pozostałe pola cache nie były zmieniane: pełna regeneracja `gra/tools/unit_power.py` (`apply_power_cache`) zmieniłaby też 8 łuczników/procarzy (ranged_damage_mult), których cache jest świadomie nieaktualny (runtime liczy na żywo), więc NIE uruchamiano jej na całym pliku. Dodano asercje (5) w `units-battle-rules-data-test.cjs` porównujące fieldPower z formułą dla 3 jednostek.
- Zarzut 2 (liczby asercji/pass/fail): PRZYJĘTY — skorygowano powyżej.
- Zarzut 3 (zasięg hybryd 2 w danych): informacyjny, bez zmiany (zgodnie z sekcją „Zasięg hybryd”).

Bramki referencyjne (kandydat, wszystkie zielone, rc=0):
- `npx tsc --noEmit` → rc=0
- logic-test, tech-tree-test (20/0), research-test (33/0), unit-replace-test (21/21), combat-test (6/6), unit-power-test (6/0) → rc=0
- Testy używające zmienionych jednostek (grep): unit-replace-full-cost-test (40/0), unit-replace-promotion-table-test (32 wpisy, brak cykli), unit-recruit-nazwa-test (17/0), ai-unit-replace-same-rules-test (45/0), chariot-move-6-data-test (163/0), pr141-matrix-only-production-test (96/0), pr141-matrix-only-data-wiki-test (15 + 9) → rc=0
- ranged-health-card-align-test: przed korektą oczekiwań 4 pass / 1 fail (rozjazd z ustaleniami — celowy, zaktualizowano oczekiwania); po korekcie `5 pass / 0 fail`, mutacja na kopii wykryta.
- unit-top3-player-language-test, recruitment-panel-compact-row-test: rc=1 NA BAZIE i NA KANDYDACIE (esbuild: „No loader is configured for .webp” w src/assets) — przedistniejące, niezwiązane z danymi. NIE ZMIERZONO ich wyników merytorycznych.
- Testy renderowe `*real-render*` pominięto (wymagają przeglądarki; poza zakresem danych). NIE ZMIERZONO.
- Pełne testy battle-* (zestaw bitewny) — NIE ZMIERZONO w tej rundzie (zmiana danych bez logiki; zestaw bitwy do pomiaru w B2/B7).

Środowisko: `npm ci --ignore-scripts` w `gra/` (71 pakietów). Nie uruchamiano `npm run build/dev/export-data`.

## Wiki / opisy do aktualizacji (LISTA, bez zmian — osobna paczka tekstów)

- `gra/src/data/wikiBundle.json` (wygenerowane z docs/ przez tools/bundle-wiki-for-game.cjs):
  - tabela katalogu: wiersz „Medżaj (Gwardia Faraona) | Brąz | Wręcz | 0 (super) | 1 …” — rola nieaktualna (teraz Dystans); w opisie „wręcz, typ Swordsman” — do poprawy.
  - wpis „Gaesatae” — brak informacji o ataku dystansowym 4 i pociskach 4 (wpis „wręcz”).
  - wiersz „Gwardzista z champi | Inkowie | Brąz | Wręcz | …” — do sprawdzenia, czy opis nie wspomina ataku dystansowego/zasięgu 2.
  - wiersze Drużynnik / Thorakites / Evocati — brak pociskow w opisie (do uzupełnienia wg H3).
- `gra/src/render/units.ts` ok. l. 2814: komentarz „units.json daje Gaesatae Atak dystansowy = 0 / missileAttack: 0” — nieaktualny (tylko komentarz).
- `gra/src/render/jednostki-z3-plemiona.ts` l. 808: komentarz „(Atak dystansowy 0, Ilosc pociskow „—”) w units.json” — dotyczy innej jednostki (sprawdzić przy okazji).
- Poradnik / encyklopedia (`docs/PORADNIK-GRACZA/57-katalog-jednostek.md`, `gra/src/data/wikiBundle.json` źródło) — poza allowlistą tego tematu, do paczki tekstów.

## Propozycja dla integracji / FC

- Zweryfikować w FC: `git diff --stat` ograniczony do 4 plików (units.json, dwa testy, raport); `git diff -- gra/data/units.json` — tylko wartości z tabeli (13 linii).
- Zweryfikować, że `missileAttack` i `Atak dystansowy` są zgodne dla wszystkich 3 jednostek (test to sprawdza).
- Zasięg hybryd — decyzja dla B2/B3 (patrz wyżej).

## Stan gałęzi

Commit: patrz pole `sha` w wyniku Operatora (commit zawiera wyłącznie allowlistę: gra/data/units.json, gra/tools/units-battle-rules-data-test.cjs, gra/tools/ranged-health-card-align-test.cjs, ten raport).
