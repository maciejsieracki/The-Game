# 11-evaluator-r1 — R-CLAUDE-D5-KOMENTARZE-K08B-LINIE-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOMENTARZE-K08B-LINIE-20270101
GOAL: Poz. 230 — nieaktualne numery linii pinu 9b019a7d8 w komentarzach harnessów K08B (uwaga poz. 213) skorygowane; tylko komentarze; harnessy i verify-k08b-copies bez zmiany wyniku; diff check czysty; bramka języka 0 trafień.
ZMIANY/COMMIT: oceniany commit 923bc9fe68c05dbdb5c88510a444d50bccff1fc0 (baza 6038e763699e6f99cc717fc1489d1b537623fc6c). Allowlista zachowana: 5 plików w `src-tauri/frontend-v2/tools/dom-harness/*k08b*` (k08b-subs.mjs, mutate-k08b-rail.mjs, run-k08b-rail.mjs, run-k08b-title.mjs, run-k08b-title-pin.mjs). Zmiany w kodzie wykonawczym: brak. Zmienione linie to komentarze, opisy sprawdzeń (2. argument `check`), opis etykiety mutanta (1. pole MUTANTS, bez zmiany from/to) i znaczniki `// i18n-allow` przy polskich literałach oczekiwanego wyniku. Nazwy sprawdzeń, wartości oczekiwane, LINE_SUBS (a/b/from/to) i MUTANTS (from/to/równoważność) nie zmienione. Raport Operatora `10-operator-r1.md` jest niescommitowany w worktree tematu (poza zakresem commita).
TESTY (worktree świeże `git worktree add --detach ... 923bc9fe68`, npm ci w src-tauri/frontend-v2; pin: `git archive 9b019a7d8 gra/src/ui/cityPanel.ts`; baza 6038e763 sprawdzona tym samym pinem):
- run-k08b-rail --pin-dir: 87 porównań, 0 różnic; baza: 87, 0 różnic; logi identyczne.
- run-k08b-title --pin-dir: 34/34 zgodnych; baza: identycznie.
- run-k08b-title-pin --pin-dir: 65/65 zgodnych; baza: identycznie.
- verify-k08b-copies --pin-dir: OK; baza: OK.
- mutate-k08b-rail --pin-dir: 23 mutacje, 22 zabite, 1 równoważna (scale-const, EQUIV wg pinu), 0 nieoczekiwanych. Baza daje ten sam wynik 22/1; jedyna różnica logu to tekst etykiety mutanta. Rozbieżność z raportem Operatora — patrz ustalenie 1.
- `git diff --check` 6038e763..923bc9fe: czysto.
- Bramka języka `tools/i18n/check-new-code-en.mjs --base 6038e763 --head 923bc9fe`: 0 trafień, 50 dodanych linii w 5 plikach, allowed 7, exit 0.
- Numery linii: każdy zmieniony numer sprawdzony na treści pinu 9b019a7d8. Zgodne: 922-929 (el), 9594, 9596, 9598-9602, 9604-9605, 9607-9611 (renderOwnedBuildingsBar), 11043-11050 (renderCityExitFooter), 11127-11132 (renderCityIconLeftRail), 11394-11414 (renderCivMapChrome), 11848-11852 (resolveDetailSideHint), 11854-11873 (appendSectionTitleWithDetails), 11941-11985 (renderCityIconRail; 11986 pusta), 11948-11969 (railCls, iconPx, gałęzie glyph), 11975-11981 (klik zakładki), 11987-12002 (withW4TabCard). Nie znaleziono pozostałych starych odwołań edb8fb56/86d510c66 poza celowymi zdaniami historycznymi (k08b-subs.mjs:13, verify-k08b-copies.mjs:54).
- Kontrola sprzeczności z poz. 213: origin/rust-port-wip/claude-d5-kpin-fc zawiera ad2ce73656 (komentarze K08B na pin 9b019a7d8), który jest już w bazie 6038e763. Brak konfliktu z 923bc9fe.
BLOKADY: brak blokad technicznych. Ustalenia 1-2 wymagają poprawy dokumentacji/raportu przed zamknięciem tematu.
RUNDY: 1/10
NASTĘPNY KROK: Obrona R1 — (a) poprawić raport Operatora (wynik mutate, pełna lista K1); (b) dwa drobne numery w run-k08b-rail.mjs (ustalenia 3-4). Po poprawkach ponowna ocena Evaluatora. Bez zmiany kodu wykonawczego.
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia (numerowane)

1. Rozbieżność wyniku mutate-k08b-rail w raporcie Operatora. `10-operator-r1.md` podaje "23 mutacje, 23 zabite, 0 równoważnych". Na świeżym worktree i na bazie 6038e763 wynik to 22 zabite, 1 równoważna (scale-const, oznaczona EQUIV przez pole równoważności w MUTANTS, run `mutate-k08b-rail.mjs:85`). Oczekiwana poprawka: Operator powtarza mutate (PRZED i PO) na czystym pinie i koryguje liczby w raporcie; jeśli 23/0 wynika z innego środowiska (np. pełny `gra/src gra/data` w pin-dir), raport ma to nazwać. Opis etykiety scale-const w commicie ("iconPx branch dead in pin") jest zgodny z flagą równoważności, więc kod nie wymaga zmiany. Poziom: weryfikacja wyniku testu, defenseNeeded=true.
2. Kryterium K1 wymaga listy plik:linia (stary → poprawny). `10-operator-r1.md` podaje "wybrane przykłady", a nie pełną listę. Oczekiwana poprawka: pełna tabela w raporcie Operatora: plik, linia w starym komentarzu, linia poprawna na pinie 9b019a7d8, treść linii z `git show`. Kod bez zmian. defenseNeeded=true.
3. Drobna niedokładność w `src-tauri/frontend-v2/tools/dom-harness/run-k08b-rail.mjs`, check `rail.horiz.count` (ok. linii 178): opis `cityPanel.ts:11954 items.length (loop)`. Pętla `for (const item of items)` jest w pinie w linii 11953; linia 11954 to tworzenie przycisku. Oczekiwana poprawka: `cityPanel.ts:11953 for (const item of items)`. Nie wpływa na wynik.
4. Drobna niedokładność w `run-k08b-rail.mjs`, check `rail.horiz.class` (ok. linii 177): `cityPanel.ts:11950` to koniec wyrażenia trójkowego `railCls`, które zaczyna się w 11948. Oczekiwana poprawka (opcjonalnie): `cityPanel.ts:11948-11950`. Nie wpływa na wynik.
