STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-UI-SALT-WORKS-TERRAIN-FIELD-DEVKEY-Q1
GOAL: pole „Teren” (i „Warunek”) karty ulepszenia bez kluczy technicznych; żadne pole widoczne graczowi nie ma „(klucz=wartość)” (zakres GOAL w części wiki: patrz zarzut 1 — ODRZUCONY w tym temacie).
ZMIANY/COMMIT: kandydat bazowy 76d736f9b; obrona = commit z tym raportem (git add po ścieżkach: gra/tools/improvement-card-terrain-label-test.cjs, runs/.../30-obrona-claude.md). Kod adaptera (improvementAdapter.ts) i terrain-improvements.json NIE zmienione w obronie (zarzut 2 rozwiązany wyłącznie w teście).

ODPOWIEDZI NA ZARZUTY:
1. ODRZUCAM (zakres/allowlista). Dowód: wikiBundle.json generuje narzędzie gra/tools/bundle-wiki-for-game.cjs z katalogów docs/PORADNIK-GRACZA i docs/encyklopedia (stałe PORADNIK_DIR/ENCY_DIR, OUT = gra/src/data/wikiBundle.json). Naprawa tekstu „złoże soli (Pustynia/Równina — hex.zloze=sol)” wymaga edycji plików docs/ — poza ALLOWLISTĄ dispatchu (improvementAdapter.ts, terrain-improvements.json, nowe gra/tools/improvement-card-*-test.cjs, runs/**). Dispatch dopuszcza wiki tylko „jeśli teksty wiki się zmienią”, co tutaj wymagałoby zmiany poza allowlistą = FAIL. Konflikt do decyzji orkiestratora: GOAL pisze „żadne pole wyświetlane graczowi”, a allowlista nie obejmuje wiki. Proponuję osobny temat R-WEB-* (wiki/docs: hex.zloze w poradniku i encyklopedii, narzędzie bundle-wiki-for-game.cjs). Ten sam błąd w wiki: dotyczy także innych wpisów hex.* — do zebrania w tym tamtym temacie.
2. PRZYJMUJĘ i naprawiam. Dodano w gra/tools/improvement-card-terrain-label-test.cjs blok [4]: test czyta src/ui/entityCards/improvementAdapter.ts i sprawdza, że wiersz Teren woła sanitizeTerrainProse(text(improvement.teren)) oraz wiersz Warunek woła sanitizeTerrainProse(text(improvement.warunek)). Mutacja M3 (usunięcie sanitizera w wierszu Teren, potem przywrócenie pliku z git): 52 pass / 1 FAIL „[4] adapter: wiersz Teren woła sanitizeTerrainProse”, exit 1. Po przywróceniu: 53 pass / 0 fail, exit 0.
3. PRZYJMUJĘ. Tabela K1 (plik | pole | wartość | renderowane) — niżej. Dodatkowe bramki uruchomione przeze mnie (surowe wyjście):
   - tsc --noEmit: 1 błąd, znany src/ui/eventViewport.ts(38,24) TS2488 (poza tematem)
   - logic-test: LOGIC OK (213/213)
   - tech-tree-test: 20 pass, 0 fail
   - research-test: ALL GREEN
   - unit-replace-test: WSZYSTKIE TESTY ZIELONE (21/21)
   - combat-test: All sanity checks passed.
   - wiki-rules-text-guard-test: GREEN 18 PASS / 0 FAIL (3 zakazane nieobecne PASS)
   - terrain-names-display-guard: PASS=14 FAIL=0
   - terrain-names-equivalence: PASS=23 FAIL=0
   - resource-zero-mark-test: 19 pass / 0 fail
   - improvement-card-terrain-label-test: 53 pass / 0 fail
   K5 render na żywo kart ulepszeń: NIE ZMIERZONO (dopuszczone przez dispatch; brak przeglądarki w tej rundzie).
4. ODRZUCAM (zmiana NIE wykonana). Dowód: warunek soli po sanitizacji zawiera „sól — wyłącznie wybrzeże morskie (kanon: złoża soli przy brzegu)”. Nawias nie ma znaku „=”, nie ma „hex.”, „legacy” ani snake_case; nie jest zapisem „(klucz=wartość)” zakazanym w GOAL. Test [2] potwierdza ten oczekiwany tekst. Decyzja, czy to zostawić, należy do orkiestratora (patrz UWAGI).

TABELA K1 (pliki/pola z kluczami technicznymi, źródło: grep „hex\.|=” po gra/data/terrain-improvements.json):
| plik | pole | wartość (fragment) | renderowane? |
|---|---|---|---|
| terrain-improvements.json | teren (Warzelnia soli, l. 267) | „Płytkie morze, złoże soli (hex.zloze=sol)” | TAK — Teren, przez sanitizeTerrainProse |
| terrain-improvements.json | warunek (Warzelnia soli, l. 268) | „… lub hex.zloze=sol” | TAK — Warunek, przez sanitizeTerrainProse |
| terrain-improvements.json | teren (Kopalnia miedzi, l. 337) | „… złoże miedzi (hex.zloze=miedz) lub legacy ZlozeRudy” | TAK — Teren |
| terrain-improvements.json | teren (l. 357) | „… złoże żelaza (hex.zloze=zelazo)” | TAK — Teren |
| terrain-improvements.json | teren (l. 377) | „… złoże cyny (hex.zloze=cyna)” | TAK — Teren |
| terrain-improvements.json | teren (l. 397) | „… złoże złota (hex.zloze=zloto)” | TAK — Teren |
| terrain-improvements.json | uwagi, surowiecOdblokowany_uwaga, cywilizacje_uwaga, bonus_ruch_uwaga, _komentarz | notatki dev z „=”/„ABC-”/„R-…” | NIE — adapter nie renderuje tych pól (komentarz w adapterze: tech_uwaga/cywilizacje_uwaga nie są doklejane); pełnej ścieżki renderu każdego pola NIE ZMIERZONO |
| wikiBundle.json (gra/src/data/) | treść wiki (Warzelnia / sól) | „złoże soli (Pustynia/Równina — hex.zloze=sol)” | TAK (wiki dla gracza) — NIE naprawione w tym temacie (zarzut 1) |

ZMIANA ZAKRESU: brak zmiany danych gry i logiki budowy (terrain-improvements.json bez zmian; improvementAdapter.ts bez zmian w obronie).
BLOKADY: naprawa wiki (zarzut 1) poza allowlistą — wymaga osobnego tematu lub zgody na rozszerzenie allowlisty przez orkiestratora.
UWAGI-DLA-ORKIESTRATORA:
- Zarzut 1 (wiki) to realny błąd gracza w wiki; trzeba osobnego R-WEB-* z allowlistą docs/ + regeneracja wikiBundle narzędziem.
- Pozycja 4 (kanon w warunku soli) — decyzja orkiestratora; nie jest kluczem technicznym.
- Zakres GOAL „żadne pole wyświetlane graczowi” jest szerszy niż allowlista; rozstrzygnąć przed FC.
RUNDY: 1/5 (obrona)
NASTĘPNY KROK: Final Control (test [4] + odpowiedzi na zarzuty 1 i 4 do decyzji orkiestratora)
DEPLOY/PUSH: NIE WYKONANO
